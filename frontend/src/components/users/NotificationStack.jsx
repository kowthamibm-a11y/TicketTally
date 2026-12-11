import React from 'react';

const NotificationStack = ({ notifications = [], onDismiss }) => {
  if (!notifications.length) {
    return null;
  }

  return (
    <div className="notification-stack">
      {notifications.map((notification, index) => (
        <div key={notification.id || index} className="notification">
          <span>{notification.message || notification}</span>
          {onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(notification.id || index)}
            >
              x
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default NotificationStack;
