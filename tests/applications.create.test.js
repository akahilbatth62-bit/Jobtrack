const { api, buildApplication, resetDb } = require('./helpers');

beforeEach(resetDb);

describe('POST /api/applications', () => {
  test('creates an application and returns 201 with the saved record', async () => {
    const input = buildApplication();
    const res = await api().post('/api/applications').send(input);

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/applications/${res.body.data.id}`);
    expect(res.body.data).toMatchObject(input);
    expect(res.body.data.id).toEqual(expect.any(Number));
    expect(res.body.data.createdAt).toBeDefined();
  });

  test('only company and role are required; status defaults to "Applied"', async () => {
    const res = await api().post('/api/applications').send({ company: 'Globex', role: 'QA Engineer' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('Applied');
    expect(res.body.data.location).toBeNull();
    expect(res.body.data.salaryMin).toBeNull();
  });

  test('trims whitespace and turns blank optional strings into null', async () => {
    const res = await api()
      .post('/api/applications')
      .send({ company: '  Initech  ', role: ' Tester ', location: '   ', notes: '' });

    expect(res.status).toBe(201);
    expect(res.body.data.company).toBe('Initech');
    expect(res.body.data.role).toBe('Tester');
    expect(res.body.data.location).toBeNull();
    expect(res.body.data.notes).toBeNull();
  });

  test('returns 400 with a message per missing required field', async () => {
    const res = await api().post('/api/applications').send({});

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        { field: 'company', message: 'Company is required' },
        { field: 'role', message: 'Role is required' },
      ]),
    );
  });

  test('rejects a whitespace-only company name', async () => {
    const res = await api().post('/api/applications').send(buildApplication({ company: '    ' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('company');
  });

  test('rejects an invalid status', async () => {
    const res = await api().post('/api/applications').send(buildApplication({ status: 'Ghosted' }));

    expect(res.status).toBe(400);
    expect(res.body.error.details).toContainEqual({
      field: 'status',
      message: 'Status must be one of: Wishlist, Applied, Interview, Offer, Rejected',
    });
  });

  test('status is case-sensitive ("applied" is not accepted)', async () => {
    const res = await api().post('/api/applications').send(buildApplication({ status: 'applied' }));
    expect(res.status).toBe(400);
  });

  test.each([
    ['wrong format', '04/12/2026'],
    ['impossible date', '2025-02-30'],
    ['not a string', 20250101],
  ])('rejects dateApplied with %s', async (_label, value) => {
    const res = await api().post('/api/applications').send(buildApplication({ dateApplied: value }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('dateApplied');
  });

  test('rejects a dateApplied in the future', async () => {
    const res = await api().post('/api/applications').send(buildApplication({ dateApplied: '2999-01-01' }));

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toBe('Date applied cannot be in the future');
  });

  test('accepts a leap day (2024-02-29)', async () => {
    const res = await api().post('/api/applications').send(buildApplication({ dateApplied: '2024-02-29' }));
    expect(res.status).toBe(201);
  });

  test.each(['not a url', 'ftp://files.example.com/job', 'javascript:alert(1)'])(
    'rejects job link "%s"',
    async (jobLink) => {
      const res = await api().post('/api/applications').send(buildApplication({ jobLink }));
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe('jobLink');
    },
  );

  test('rejects a salary range where min is greater than max', async () => {
    const res = await api()
      .post('/api/applications')
      .send(buildApplication({ salaryMin: 90000, salaryMax: 60000 }));

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('salaryMax');
  });

  test.each([
    ['negative', -1],
    ['decimal', 1000.5],
    ['string', '50000'],
  ])('rejects a %s salary', async (_label, salaryMin) => {
    const res = await api().post('/api/applications').send(buildApplication({ salaryMin, salaryMax: null }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('salaryMin');
  });

  test('rejects text longer than the maximum length', async () => {
    const res = await api().post('/api/applications').send(buildApplication({ company: 'x'.repeat(101) }));

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toBe('Company must be at most 100 characters');
  });

  test('rejects unknown fields to catch typos', async () => {
    const res = await api().post('/api/applications').send({ ...buildApplication(), compnay: 'Typo Inc' });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toContainEqual({ field: 'compnay', message: 'Unknown field "compnay"' });
  });

  test('reports ALL validation errors at once, not just the first', async () => {
    const res = await api()
      .post('/api/applications')
      .send({ company: '', role: '', status: 'Nope', jobLink: 'bad' });

    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role', 'status', 'jobLink']));
  });

  test('rejects a JSON array body', async () => {
    const res = await api().post('/api/applications').send([buildApplication()]);
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toBe('Request body must be a JSON object');
  });

  test('stores text as data, so SQL-looking input is harmless', async () => {
    const company = "Robert'); DROP TABLE applications;--";
    const res = await api().post('/api/applications').send(buildApplication({ company }));
    expect(res.status).toBe(201);

    const list = await api().get('/api/applications');
    expect(list.body.data[0].company).toBe(company);
  });
});
