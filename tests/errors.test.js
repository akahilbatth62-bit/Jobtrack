const { api } = require('./helpers');

describe('General API behaviour', () => {
  test('GET /api/health reports the server is up', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('unknown API routes return a JSON 404', async () => {
    const res = await api().get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.error.message).toBe('Route not found: GET /api/does-not-exist');
  });

  test('malformed JSON returns 400 instead of crashing', async () => {
    const res = await api()
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": "Acme",'); // cut off half-way

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Request body contains invalid JSON');
  });

  test('a body over the size limit returns 413', async () => {
    const res = await api()
      .post('/api/applications')
      .send({ company: 'A', role: 'B', notes: 'x'.repeat(200 * 1024) });
    expect(res.status).toBe(413);
  });

  test('does not reveal the server technology in headers', async () => {
    const res = await api().get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  test('serves the front-end at /', async () => {
    const res = await api().get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
  });
});
