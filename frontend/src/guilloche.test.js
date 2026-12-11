import { seedOf, plateOf, hypotrochoid, pathOf, platePaths } from './guilloche';

test('the same serial always cuts the same plate', () => {
  expect(plateOf('TT-2026-0001')).toEqual(plateOf('TT-2026-0001'));
  expect(seedOf('TT-2026-0001')).not.toBe(seedOf('TT-2026-0002'));
});

test('plate parameters stay inside the engraving ranges', () => {
  const serials = ['TT-1', 'TT-2', 'a', '', '99999999', 'TT-2026-0417'];
  serials.forEach((serial) => {
    const { R, r, d, rings } = plateOf(serial);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThan(R);
    expect(d).toBeGreaterThan(0);
    expect(rings).toBeGreaterThanOrEqual(2);
  });
});

test('the curve closes on itself', () => {
  const points = hypotrochoid(96, 17, 44, 400);
  points.forEach(([x, y]) => {
    expect(Number.isFinite(x)).toBe(true);
    expect(Number.isFinite(y)).toBe(true);
  });
  const first = points[0];
  const last = points[points.length - 1];
  expect(Math.hypot(first[0] - last[0], first[1] - last[1])).toBeLessThan(0.01);
});

test('every plate is scaled back inside the viewBox', () => {
  const reach = ([x, y]) => Math.hypot(x - 100, y - 100);
  ['TT-2026-0001', 'TT-1', '', 'zzzz', '4820', 'a'].forEach((serial) => {
    platePaths(serial).forEach((d) => {
      const coords = d
        .slice(1, -1)
        .split(/[ML]/)
        .filter(Boolean)
        .map((pair) => pair.trim().split(' ').map(Number));
      coords.forEach((point) => {
        expect(reach(point)).toBeLessThanOrEqual(92.01);
      });
    });
  });
});

test('paths are closed svg data anchored on the centre', () => {
  const d = pathOf(hypotrochoid(90, 15, 30, 8), 100, 100);
  expect(d.startsWith('M')).toBe(true);
  expect(d.endsWith('Z')).toBe(true);
  expect(d).not.toMatch(/NaN/);
});

test('every seed yields drawable rings', () => {
  ['TT-2026-0001', 'x', '', '4820'].forEach((serial) => {
    const paths = platePaths(serial);
    expect(paths.length).toBeGreaterThanOrEqual(2);
    paths.forEach((d) => expect(d).not.toMatch(/NaN/));
  });
});
