import { admitted, seriesOf, polyline, areaPath } from './sparkline';

const valid = { status: 'VALID' };
const byMessage = { message: 'Valid Ticket' };
const denied = { status: 'USED', message: 'Access Denied' };

test('admit rule matches the one GateScanner uses', () => {
  expect(admitted(valid)).toBe(true);
  expect(admitted(byMessage)).toBe(true);
  expect(admitted(denied)).toBe(false);
  expect(admitted(null)).toBe(false);
  expect(admitted({})).toBe(false);
});

test('history is newest-first, so the series is reversed into time order', () => {
  const history = [denied, valid, valid];
  expect(seriesOf(history)).toEqual([1, 1, 2 / 3]);
});

test('every rate stays between 0 and 1', () => {
  const history = [valid, denied, denied, valid, denied];
  seriesOf(history).forEach((rate) => {
    expect(rate).toBeGreaterThanOrEqual(0);
    expect(rate).toBeLessThanOrEqual(1);
  });
});

test('the window caps how many scans are plotted', () => {
  const history = new Array(50).fill(valid);
  expect(seriesOf(history, 24)).toHaveLength(24);
  expect(seriesOf(history, 5)).toHaveLength(5);
});

test('empty and single-scan histories do not produce broken geometry', () => {
  expect(seriesOf([])).toEqual([]);
  expect(polyline([])).toBe('');
  expect(areaPath([])).toBe('');
  expect(polyline([1])).not.toMatch(/NaN/);
});

test('points stay inside the viewBox and carry no NaN', () => {
  const series = seriesOf([valid, denied, valid, denied, valid]);
  const points = polyline(series, 100, 30);
  expect(points).not.toMatch(/NaN/);
  points.split(' ').forEach((pair) => {
    const [x, y] = pair.split(',').map(Number);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(100);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(30);
  });
});

test('the area closes back to the baseline', () => {
  const d = areaPath(seriesOf([valid, denied, valid]), 100, 30);
  expect(d.startsWith('M0,30')).toBe(true);
  expect(d.endsWith('L100,30 Z')).toBe(true);
});
