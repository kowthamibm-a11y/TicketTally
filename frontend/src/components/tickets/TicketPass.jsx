import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { qrPath, ticketFields, downloadTicket, downloadIcs } from '../../ticket';
import api from '../../services/api';

const PER_ROW = 10;

export const seatPlan = (ticket) => {
  const tier = ticket.tier || {};
  const capacity = Number(tier.capacity) || 0;
  const label = ticket.seatLabel || '';
  const prefix = label.replace(/\d+$/, '');
  const n = Number(label.replace(/^\D+/, '')) || 0;
  if (!capacity || !n) {
    return null;
  }
  return {
    seats: Array.from({ length: capacity }, (_, i) => `${prefix}${i + 1}`),
    row: Math.ceil(n / PER_ROW),
    rows: Math.ceil(capacity / PER_ROW),
    col: ((n - 1) % PER_ROW) + 1,
    label,
  };
};

const TicketPass = ({ ticket, locate = false, onClose, onTransferred }) => {
  const [showSeat, setShowSeat] = useState(locate);
  const [note, setNote] = useState(null);

  const transfer = async () => {
    const email = window.prompt('Give this ticket to which @email.com account?');
    if (!email) {
      return;
    }
    try {
      const req = api.post(`/api/purchase/${ticket.id}/transfer`, { email: email.trim() });
      const res = await (req || Promise.resolve());
      if (res) {
        if (onTransferred) {
          onTransferred();
        }
        onClose();
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setNote((data && data.message) || (err && err.friendlyMessage) || 'Could not transfer.');
    }
  };
  const qr = qrPath(ticket.serialNumber || ticket.id || 'TKT');
  const fields = ticketFields(ticket);
  const title = (fields.find(([k]) => k === 'Event') || [])[1] || 'Your ticket';
  const plan = seatPlan(ticket);
  const used = !!ticket.checkedInAt;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return createPortal(
    <div
      className="pass-stage"
      role="dialog"
      aria-modal="true"
      aria-label={`Ticket ${ticket.serialNumber || ''}`}
    >
      <div
        className="pass"
        data-used={used ? 'true' : undefined}
        data-mode={plan && showSeat ? 'seat' : 'qr'}
      >
        <button type="button" className="pass-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="pass-side">
        <p className="pass-house">TicketTally · Admit One</p>
        <h2 className="pass-title">{title}</h2>
        <p className="pass-meta">
          {fields
            .filter(([k]) => k === 'Venue' || k === 'When')
            .map(([, v]) => v)
            .join('  ·  ')}
        </p>
        </div>

        <div className="pass-code">
        <div className="pass-qr">
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" role="img" aria-label="Ticket QR code">
            <path d={qr.d} />
          </svg>
          {used && <span className="pass-stamp">Used</span>}
        </div>
        <p className="pass-serial">{ticket.serialNumber}</p>
        <p className="pass-hint">Hold this screen up to the gate camera</p>
        </div>

        <div className="pass-side pass-side--details">
        <dl className="pass-facts">
          {fields
            .filter(([k]) => ['Tier', 'Seat', 'Holder', 'Status'].includes(k))
            .map(([k, v]) => (
              <React.Fragment key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </React.Fragment>
            ))}
        </dl>

        {plan && showSeat && (
          <div className="pass-seatmap">
            <div className="seat-stage">All eyes this way</div>
            <div className="seat-grid pass-grid" style={{ '--cols': PER_ROW }}>
              {plan.seats.map((seat) => (
                <span
                  key={seat}
                  className={`seat${seat === plan.label ? ' is-picked is-mine' : ''}`}
                >
                  {seat.replace(/^\D+/, '')}
                </span>
              ))}
            </div>
            <p className="pass-locate">
              Seat <strong>{plan.label}</strong> · row {plan.row} of {plan.rows}, seat {plan.col} from the left
            </p>
          </div>
        )}

        <div className="pass-actions">
          {plan && (
            <button type="button" className="ghost-btn" onClick={() => setShowSeat((on) => !on)}>
              {showSeat ? 'Hide seat map' : 'Find my seat'}
            </button>
          )}
          <button type="button" className="ghost-btn" onClick={() => downloadTicket(ticket)}>
            Download
          </button>
          {ticket.event && ticket.event.startTime && (
            <button type="button" className="ghost-btn" onClick={() => downloadIcs(ticket)}>
              Add to calendar
            </button>
          )}
          {!used && onTransferred && (
            <button type="button" className="ghost-btn" onClick={transfer}>
              Transfer
            </button>
          )}
        </div>
        {note && <p className="error pass-note" role="alert">{note}</p>}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TicketPass;
