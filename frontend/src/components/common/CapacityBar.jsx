import React from 'react';

const CapacityBar = ({ sold = 0, total = 0 }) => {
  const percentage = total > 0 ? Math.min(100, Math.round((sold / total) * 100)) : 0;

  return (
    <div className="capacity-bar" data-testid="capacity-bar">
      <div
        className="capacity-bar-fill"
        style={{ width: `${percentage}%` }}
        data-testid="capacity-bar-fill"
      />
      <span className="capacity-bar-label">
        {sold} / {total} ({percentage}%)
      </span>
    </div>
  );
};

export default CapacityBar;
