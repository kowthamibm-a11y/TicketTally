export function seedOf(text) {
  const s = String(text == null ? '' : text);
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function gcd(a, b) {
  let x = a;
  let y = b;
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function plateOf(text) {
  const s = seedOf(text);
  return {
    R: 84 + (s % 13),
    r: 13 + ((s >>> 7) % 15),
    d: 28 + ((s >>> 14) % 17),
    rings: 2 + ((s >>> 21) % 2),
  };
}

export function hypotrochoid(R, r, d, steps) {
  const k = (R - r) / r;
  const turns = r / gcd(R, r);
  const total = Math.max(2, Math.round(steps));
  const points = [];
  for (let i = 0; i <= total; i += 1) {
    const t = (i / total) * turns * Math.PI * 2;
    points.push([
      (R - r) * Math.cos(t) + d * Math.cos(k * t),
      (R - r) * Math.sin(t) - d * Math.sin(k * t),
    ]);
  }
  return points;
}

export function fitPoints(points, limit) {
  let max = 0;
  for (let i = 0; i < points.length; i += 1) {
    const reach = Math.hypot(points[i][0], points[i][1]);
    if (reach > max) {
      max = reach;
    }
  }
  if (max === 0 || max <= limit) {
    return points;
  }
  const k = limit / max;
  return points.map(([x, y]) => [x * k, y * k]);
}

export function pathOf(points, cx, cy) {
  let out = '';
  for (let i = 0; i < points.length; i += 1) {
    out += `${i ? 'L' : 'M'}${(cx + points[i][0]).toFixed(2)} ${(
      cy + points[i][1]
    ).toFixed(2)}`;
  }
  return `${out}Z`;
}

export function platePaths(text, cx = 100, cy = 100, steps = 560, limit = 92) {
  const { R, r, d, rings } = plateOf(text);
  const out = [];
  for (let i = 0; i < rings; i += 1) {
    const k = 1 - i * 0.15;
    const points = fitPoints(hypotrochoid(R, r, d, steps), limit * k);
    out.push(pathOf(points, cx, cy));
  }
  return out;
}
