import React from 'react';
import Sparkline from '../common/Sparkline';
import formatWhen from '../../formatWhen';

const RecentActivity = ({ history = [], limit = 10 }) => {
  const limited = (history || []).slice(0, limit);

  return (
    <div className="recent-activity">
      <h3>Recent Gate Activity</h3>
      <Sparkline history={history} />
      {limited.length === 0 ? (
        <p>No recent entry attempts recorded.</p>
      ) : (
        <ul>
          {limited.map((entry, index) => (
            <li
              key={entry.id || index}
              className={entry.status === 'VALID' ? 'gate-valid' : 'gate-denied'}
            >
              <span>{entry.result}</span>
              <span className="gate-serial">
                {entry.serialNumber || (entry.ticket && entry.ticket.serialNumber) || ''}
              </span>
              <span className="event-date">
                {entry.controllerName || entry.gateId
                  ? `${entry.controllerName || entry.gateId} · `
                  : ''}
                {entry.scanTime ? formatWhen(entry.scanTime) : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default RecentActivity;
