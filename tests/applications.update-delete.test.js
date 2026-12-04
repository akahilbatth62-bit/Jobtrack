const { api, buildApplication, insert, resetDb } = require('./helpers');

beforeEach(resetDb);

describe('PUT /api/applications/:id', () => {
  test('replaces an application and returns the updated record', async () => {
    const created = insert();
    const changes = buildApplication({ company: 'New Name', status: 'Interview' });

    const res = await api().put(`/api/applications/${created.id}`).send(changes);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject(changes);
    expect(res.body.data.id).toBe(created.id);
  });

  test('clears optional fields that are not sent (full replace)', async () => {
    const created = insert({ notes: 'Some notes' });

    const res = await api()
      .put(`/api/applications/${created.id}`)
      .send({ company: 'Acme', role: 'Dev', status: 'Applied' });

    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBeNull();
  });

  test('returns 400 when required fields are missing', async () => {
    const created = insert();
    const res = await api().put(`/api/applications/${created.id}`).send({ status: 'Offer' });

    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(expect.arrayContaining(['company', 'role']));
  });

  test('returns 404 for a missing id', async () => {
    const res = await api().put('/api/applications/12345').send(buildApplication());
    expect(res.status).toBe(404);
  });

  test('returns 400 (not 404) when both the id and the body are invalid', async () => {
    // The id is checked first, so the client learns about the most basic problem first.
    const res = await api().put('/api/applications/abc').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Id must be a positive whole number');
  });
});

describe('PATCH /api/applications/:id', () => {
  test('updates only the fields sent and leaves the others untouched', async () => {
    const created = insert({ company: 'Keep Me', status: 'Applied' });

    const res = await api().patch(`/api/applications/${created.id}`).send({ status: 'Offer' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('Offer');
    expect(res.body.data.company).toBe('Keep Me');
    expect(res.body.data.notes).toBe(created.notes);
  });

  test('cannot blank out a required field', async () => {
    const created = insert();
    const res = await api().patch(`/api/applications/${created.id}`).send({ company: '' });
    expect(res.status).toBe(400);
  });

  test('checks the salary range against the value already stored', async () => {
    const created = insert({ salaryMin: 50000, salaryMax: 60000 });

    // Only min is sent, but it is now above the stored max.
    const res = await api().patch(`/api/applications/${created.id}`).send({ salaryMin: 70000 });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('salaryMax');
  });

  test('returns 404 for a missing id', async () => {
    const res = await api().patch('/api/applications/777').send({ status: 'Offer' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  test('deletes an application and returns 204 with no body', async () => {
    const created = insert();

    const res = await api().delete(`/api/applications/${created.id}`);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');

    const after = await api().get(`/api/applications/${created.id}`);
    expect(after.status).toBe(404);
  });

  test('returns 404 when deleting the same application twice', async () => {
    const created = insert();
    await api().delete(`/api/applications/${created.id}`);

    const second = await api().delete(`/api/applications/${created.id}`);
    expect(second.status).toBe(404);
  });

  test('only deletes the requested application', async () => {
    const keep = insert({ company: 'Keep' });
    const drop = insert({ company: 'Drop' });

    await api().delete(`/api/applications/${drop.id}`);

    const list = await api().get('/api/applications');
    expect(list.body.data.map((a) => a.id)).toEqual([keep.id]);
  });
});
