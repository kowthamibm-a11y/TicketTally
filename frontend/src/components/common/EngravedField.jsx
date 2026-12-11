import React, { useMemo } from 'react';
import { hypotrochoid, fitPoints, pathOf } from '../../guilloche';

const FIGURES = [
  { R: 90, r: 7, d: 48, steps: 1300, spin: 'slow' },
  { R: 84, r: 13, d: 40, steps: 1100, spin: 'slower' },
];

const EngravedField = () => {
  const figures = useMemo(
    () =>
      FIGURES.map(({ R, r, d, steps, spin }) => ({
        spin,
        d: pathOf(fitPoints(hypotrochoid(R, r, d, steps), 96), 100, 100),
      })),
    []
  );

  return (
    <div className="engraved-field" aria-hidden="true">
      {figures.map((figure) => (
        <svg
          key={figure.spin}
          className={`engraved-figure engraved-figure--${figure.spin}`}
          viewBox="0 0 200 200"
          preserveAspectRatio="xMidYMid meet"
          focusable="false"
        >
          <path d={figure.d} />
        </svg>
      ))}
    </div>
  );
};

export default EngravedField;
