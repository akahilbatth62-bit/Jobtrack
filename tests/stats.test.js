const { api, insert, resetDb, today, addDays } = require('./helpers');

beforeEach(resetDb);

describe('GET /api/stats', () => {
  test('returns zeros (and no division-by-zero error) for an empty database', async () => {
    const res = await api().get('/api/stats');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 0,
      byStatus: { Wishlist: 0, Applied: 0, Interview: 0, Offer: 0, Rejected: 0 },
      responseRate: 0,
      upcomingFollowUps: [],
      overdueFollowUps: [],
    });
  });

  test('counts applications per status', async () => {
    ['Applied', 'Applied', 'Interview', 'Offer', 'Wishlist'].forEach((status) =>
      insert({ status, followUpDate: null }),
    );

    const { body } = await api().get('/api/stats');
    expect(body.data.total).toBe(5);
    expect(body.data.byStatus).toEqual({ Wishlist: 1, Applied: 2, Interview: 1, Offer: 1, Rejected: 0 });
  });

  test('response rate ignores Wishlist items and counts Interview/Offer/Rejected as responses', async () => {
    // 4 sent applications, 3 got a response -> 75%. The Wishlist item must not count.
    ['Applied', 'Interview', 'Offer', 'Rejected', 'Wishlist'].forEach((status) =>
      insert({ status, followUpDate: null }),
    );

    const { body } = await api().get('/api/stats');
    expect(body.data.responseRate).toBe(75);
  });

  test('response rate is rounded to one decimal place', async () => {
    // 1 response out of 3 sent = 33.333...% -> 33.3
    ['Applied', 'Applied', 'Interview'].forEach((status) => insert({ status, followUpDate: null }));

    const { body } = await api().get('/api/stats');
    expect(body.data.responseRate).toBe(33.3);
  });

  test('upcoming follow-ups include today through 7 days ahead, sorted by date', async () => {
    const now = today();
    insert({ company: 'In7Days', followUpDate: addDays(now, 7) });
    insert({ company: 'Today', followUpDate: now });
    insert({ company: 'In8Days', followUpDate: addDays(now, 8) });
    insert({ company: 'NoDate', followUpDate: null });

    const { body } = await api().get('/api/stats');
    expect(body.data.upcomingFollowUps.map((a) => a.company)).toEqual(['Today', 'In7Days']);
  });

  test('overdue follow-ups are dates before today, excluding rejected applications', async () => {
    const now = today();
    insert({ company: 'Yesterday', followUpDate: addDays(now, -1) });
    insert({ company: 'LastMonth', followUpDate: addDays(now, -30) });
    insert({ company: 'RejectedOld', followUpDate: addDays(now, -5), status: 'Rejected' });
    insert({ company: 'Today', followUpDate: now });

    const { body } = await api().get('/api/stats');
    expect(body.data.overdueFollowUps.map((a) => a.company)).toEqual(['LastMonth', 'Yesterday']);
  });
});
