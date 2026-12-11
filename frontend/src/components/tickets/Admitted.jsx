import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useConfetti } from './GoldenTicket';
import formatWhen from '../../formatWhen';

const PALETTE = ['#f3d18a', '#d9a86c', '#3d6b4f', '#6f9d7f', '#f7e2b0'];

const Admitted = ({ ticket, onClose }) => {
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef(null);
  const event = ticket.event || {};
  const name = (ticket.holder && ticket.holder.fullName) || ticket.holderName || '';
  const first = name.split(' ')[0];
  useConfetti(canvasRef, true, PALETTE);

  const close = () => {
    if (leaving) {
      return;
    }
    setLeaving(true);
    setTimeout(onClose, 260);
  };

  useEffect(() => {
    const timer = setTimeout(close, 9000);
    const onKey = () => close();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      className="admit-stage"
      data-leaving={leaving ? 'true' : undefined}
      role="status"
      aria-live="assertive"
      onClick={close}
    >
      <canvas ref={canvasRef} className="golden-confetti" aria-hidden="true" />
      <div className="admit-card">
        <svg className="admit-mark" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" />
          <path d="M36 62l16 16 32-36" />
        </svg>
        <p className="admit-kicker">Ticket approved</p>
        <h2 className="admit-title">Enjoy your event{first ? `, ${first}` : ''}</h2>
        <p className="admit-event">{ticket.eventTitle || event.title || ''}</p>
        <p className="admit-meta">
          {[
            ticket.seatLabel ? `Seat ${ticket.seatLabel}` : '',
            (ticket.tier && ticket.tier.tierName) || ticket.tierName || '',
            ticket.checkedInAt ? `Admitted ${formatWhen(ticket.checkedInAt)}` : '',
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
        <p className="admit-serial">{ticket.serialNumber}</p>
      </div>
      <p className="golden-cue">Tap anywhere to continue</p>
    </div>,
    document.body
  );
};

export default Admitted;
