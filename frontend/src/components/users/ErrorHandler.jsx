import React from 'react';

const ErrorHandler = ({ error, onClear }) => {
  if (!error) {
    return null;
  }

  return (
    <div className="error-handler" role="alert">
      <span>{error}</span>
      <button type="button" onClick={onClear}>
        Dismiss
      </button>
    </div>
  );
};

export default ErrorHandler;
