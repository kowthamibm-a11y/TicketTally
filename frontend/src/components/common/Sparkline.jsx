import React, { useMemo } from 'react';
import { admitted, seriesOf, polyline, areaPath } from '../../sparkline';

const W = 100;
const H = 30;

const Sparkline = ({ history = [], size = 24 }) => {
  const series = useMemo(() => seriesOf(history, size), [history, size]);

  if (series.length < 2) {
    return null;
  }

  const rate = series[series.length - 1];
  const last = admitted((history || [])[0]);

  return (
    <div className="sparkline" data-last={last ? 'admit' : 'refuse'}>
      <svg
        className="sparkline-plot"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path className="sparkline-area" d={areaPath(series, W, H)} />
        <polyline
          className="sparkline-line"
          points={polyline(series, W, H)}
        />
      </svg>
      <span className="sparkline-read">
        {Math.round(rate * 100)}% admitted
        <span className="sparkline-scope">last {series.length}</span>
      </span>
    </div>
  );
};

export default Sparkline;
