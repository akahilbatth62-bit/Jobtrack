// Unit tests: these call helper functions directly, with no HTTP involved.
const { isValidISODate, addDays, toISODate } = require('../../src/utils/dates');
const { escapeCell, toCsv } = require('../../src/utils/csv');

describe('date helpers', () => {
  test.each([
    ['2024-02-29', true],
    ['2023-02-29', false], // 2023 is not a leap year
    ['2026-13-01', false],
    ['2026-1-5', false],
    ['', false],
    [null, false],
  ])('isValidISODate(%p) is %p', (value, expected) => {
    expect(isValidISODate(value)).toBe(expected);
  });

  test('addDays rolls over months and years', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('toISODate pads month and day with zeros', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('CSV helpers', () => {
  test.each([
    [null, ''],
    [42, '42'],
    ['plain', 'plain'],
    ['a,b', '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ['+SUM(A1)', "'+SUM(A1)"],
  ])('escapeCell(%p) -> %p', (input, expected) => {
    expect(escapeCell(input)).toBe(expected);
  });

  test('toCsv writes a header row and CRLF line endings', () => {
    const csv = toCsv([{ a: 1, b: 'x' }], [
      { key: 'a', header: 'A' },
      { key: 'b', header: 'B' },
    ]);
    expect(csv).toBe('A,B\r\n1,x\r\n');
  });
});
