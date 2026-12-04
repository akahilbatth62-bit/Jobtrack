const { api, insert, resetDb } = require('./helpers');

beforeEach(resetDb);

describe('GET /api/applications', () => {
  test('returns an empty list (not an error) when there is no data', async () => {
    const res = await api().get('/api/applications');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ count: 0, data: [] });
  });

  test('returns all applications with a count', async () => {
    insert({ company: 'A' });
    insert({ company: 'B' });

    const res = await api().get('/api/applications');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.data).toHaveLength(2);
  });

  test('filters by status', async () => {
    insert({ company: 'A', status: 'Interview' });
    insert({ company: 'B', status: 'Rejected' });
    insert({ company: 'C', status: 'Interview' });

    const res = await api().get('/api/applications?status=Interview');
    expect(res.body.count).toBe(2);
    expect(res.body.data.every((a) => a.status === 'Interview')).toBe(true);
  });

  test('returns 400 for an unknown status filter', async () => {
    const res = await api().get('/api/applications?status=Pending');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Invalid status filter/);
  });

  test('searches company and role, case-insensitively', async () => {
    insert({ company: 'Shopify', role: 'Backend Developer' });
    insert({ company: 'Stripe', role: 'QA Analyst' });
    insert({ company: 'Netflix', role: 'Frontend Developer' });

    const byCompany = await api().get('/api/applications?search=shop');
    expect(byCompany.body.data.map((a) => a.company)).toEqual(['Shopify']);

    const byRole = await api().get('/api/applications?search=DEVELOPER');
    expect(byRole.body.count).toBe(2);
  });

  test('treats % and _ in a search as literal characters', async () => {
    insert({ company: 'Fifty Percent Co', role: 'Dev' });
    insert({ company: '100% Remote Ltd', role: 'Dev' });

    const res = await api().get('/api/applications?search=%25'); // %25 is "%" URL-encoded
    expect(res.body.data.map((a) => a.company)).toEqual(['100% Remote Ltd']);
  });

  test('combines status filter and search', async () => {
    insert({ company: 'Google', status: 'Interview' });
    insert({ company: 'Google', status: 'Rejected' });

    const res = await api().get('/api/applications?status=Rejected&search=goo');
    expect(res.body.count).toBe(1);
    expect(res.body.data[0].status).toBe('Rejected');
  });

  test('sorts by date applied, newest first by default, with empty dates last', async () => {
    insert({ company: 'Old', dateApplied: '2026-01-10' });
    insert({ company: 'NoDate', dateApplied: null, status: 'Wishlist' });
    insert({ company: 'New', dateApplied: '2026-03-05' });

    const res = await api().get('/api/applications');
    expect(res.body.data.map((a) => a.company)).toEqual(['New', 'Old', 'NoDate']);
  });

  test('sorts by date applied ascending with order=asc', async () => {
    insert({ company: 'Old', dateApplied: '2026-01-10' });
    insert({ company: 'New', dateApplied: '2026-03-05' });
    insert({ company: 'NoDate', dateApplied: null, status: 'Wishlist' });

    const res = await api().get('/api/applications?sort=dateApplied&order=asc');
    expect(res.body.data.map((a) => a.company)).toEqual(['Old', 'New', 'NoDate']);
  });

  test('returns 400 for a sort field outside the whitelist (SQL injection attempt)', async () => {
    const res = await api().get('/api/applications?sort=company;DROP TABLE applications');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Invalid sort field/);
  });

  test('returns 400 for an invalid order', async () => {
    const res = await api().get('/api/applications?order=sideways');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/applications/:id', () => {
  test('returns one application', async () => {
    const created = insert({ company: 'Wayne Enterprises' });

    const res = await api().get(`/api/applications/${created.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(created);
  });

  test('returns 404 when the id does not exist', async () => {
    const res = await api().get('/api/applications/9999');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Application with id 9999 not found');
  });

  test.each(['abc', '0', '-1', '1.5'])('returns 400 for invalid id "%s"', async (id) => {
    const res = await api().get(`/api/applications/${id}`);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Id must be a positive whole number');
  });
});
