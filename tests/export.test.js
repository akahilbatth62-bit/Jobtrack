const { api, insert, resetDb } = require('./helpers');

beforeEach(resetDb);

/** Parse the CSV text into lines, without the UTF-8 byte-order mark. */
const lines = (text) => text.replace(/^\uFEFF/, '').trim().split('\r\n');

describe('GET /api/applications/export', () => {
  test('downloads a CSV file with a header row and one row per application', async () => {
    insert({ company: 'Acme' });
    insert({ company: 'Globex' });

    const res = await api().get('/api/applications/export');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="jobtrack-applications-.*\.csv"/);

    const rows = lines(res.text);
    expect(rows[0]).toMatch(/^ID,Company,Role,Location,Status/);
    expect(rows).toHaveLength(3);
  });

  test('quotes values containing commas, quotes and line breaks', async () => {
    insert({ company: 'Smith, Jones & Co', notes: 'Said "great fit"\nCall back' });

    const res = await api().get('/api/applications/export');
    expect(res.text).toContain('"Smith, Jones & Co"');
    expect(res.text).toContain('"Said ""great fit""\nCall back"');
  });

  test('neutralises spreadsheet formulas (CSV injection)', async () => {
    insert({ company: '=HYPERLINK("http://evil.example")' });

    const res = await api().get('/api/applications/export');
    expect(res.text).toContain(`"'=HYPERLINK(""http://evil.example"")"`);
  });

  test('respects the same status filter as the list endpoint', async () => {
    insert({ company: 'Kept', status: 'Offer' });
    insert({ company: 'Filtered', status: 'Applied' });

    const res = await api().get('/api/applications/export?status=Offer');
    const rows = lines(res.text);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain('Kept');
  });

  test('returns only the header row when there is no data', async () => {
    const res = await api().get('/api/applications/export');
    expect(lines(res.text)).toHaveLength(1);
  });
});
