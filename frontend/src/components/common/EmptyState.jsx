import React from 'react';

const EmptyState = ({ message = 'No data found' }) => (
  <div className="empty-state">
    <span className="empty-state-icon" role="img" aria-label="empty">
      📭
    </span>
    <p>{message}</p>
  </div>
);

export default EmptyState;
