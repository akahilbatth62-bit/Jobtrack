// Tests for the demo data used by "npm run seed" and the Render auto-seed.
const { seedDemoData, seedIfEmpty, SAMPLES } = require('../src/db/seed');
const { api, insert, resetDb, today } = require('./helpers');
const { validateApplication } = require('../src/utils/validation');

beforeEach(resetDb);

describe('demo seed data', () => {
  test('seedDemoData inserts every sample and replaces existing data', async () => {
    insert({ company: 'Will be removed' });

    expect(seedDemoData()).toBe(SAMPLES.length);

    const { body } = await api().get('/api/applications');
    expect(body.count).toBe(SAMPLES.length);
    expect(body.data.map((a) => a.company)).not.toContain('Will be removed');
  });

  test('seedIfEmpty seeds an empty database', () => {
    expect(seedIfEmpty()).toBe(SAMPLES.length);
  });

  test('seedIfEmpty never overwrites existing data', async () => {
    insert({ company: 'My real application' });

    expect(seedIfEmpty()).toBe(0);
    const { body } = await api().get('/api/applications');
    expect(body.data.map((a) => a.company)).toEqual(['My real application']);
  });

  test('every seeded application passes the API validation rules', async () => {
    seedDemoData();
    const { body } = await api().get('/api/applications');
    for (const app of body.data) {
      const { id, createdAt, updatedAt, ...fields } = app; // eslint-disable-line no-unused-vars
      expect(validateApplication(fields).errors).toEqual([]);
    }
  });

  test('demo data fills the dashboard: all statuses, upcoming and overdue follow-ups', async () => {
    seedDemoData();
    const { body } = await api().get('/api/stats');

    expect(Object.values(body.data.byStatus).every((n) => n > 0)).toBe(true);
    expect(body.data.upcomingFollowUps.length).toBeGreaterThan(0);
    expect(body.data.overdueFollowUps.length).toBeGreaterThan(0);
    expect(body.data.overdueFollowUps.every((a) => a.followUpDate < today())).toBe(true);
  });
});
