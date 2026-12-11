import React, { useMemo } from 'react';
import { platePaths } from '../../guilloche';

const Guilloche = ({ seed, className = 'guilloche' }) => {
  const paths = useMemo(() => platePaths(seed), [seed]);

  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
};

export default Guilloche;
