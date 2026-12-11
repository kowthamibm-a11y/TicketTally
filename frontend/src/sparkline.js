export function admitted(entry) {
  if (!entry) {
    return false;
  }
  return entry.status === 'VALID' || entry.message === 'Valid Ticket';
}

export function seriesOf(history, size = 24) {
  const recent = (history || []).slice(0, size).reverse();
  const series = [];
  let admits = 0;
  for (let i = 0; i < recent.length; i += 1) {
    if (admitted(recent[i])) {
      admits += 1;
    }
    series.push(admits / (i + 1));
  }
  return series;
}

export function polyline(series, width = 100, height = 30, pad = 2) {
  if (!series || series.length === 0) {
    return '';
  }
  if (series.length === 1) {
    const only = pad + (1 - series[0]) * (height - pad * 2);
    return `0,${only.toFixed(2)} ${width},${only.toFixed(2)}`;
  }
  const step = width / (series.length - 1);
  return series
    .map((value, i) => {
      const y = pad + (1 - Math.min(1, Math.max(0, value))) * (height - pad * 2);
      return `${(i * step).toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}

export function areaPath(series, width = 100, height = 30, pad = 2) {
  const points = polyline(series, width, height, pad);
  if (!points) {
    return '';
  }
  return `M0,${height} L${points.split(' ').join(' L')} L${width},${height} Z`;
}
