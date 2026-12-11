import React, { useState } from 'react';
import EmptyState from '../common/EmptyState';
import Guilloche from '../common/Guilloche';
import { qrPath, ticketFields, downloadTicket } from '../../ticket';
import TicketPass, { seatPlan } from './TicketPass';

const TicketQR = ({ text }) => {
  const { size, d } = qrPath(text);
  return (
    <svg
      className="ticket-qr"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ticket ${text}`}
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
};

const TicketList = ({ tickets = [], onCancel, onTransferred }) => {
  const [open, setOpen] = useState(null);
  const openTicket =
    open && tickets.find((t) => (t.id || t.serialNumber) === open.id);

  return (
  <div className="ticket-list">
    {openTicket && (
      <TicketPass
        ticket={openTicket}
        locate={open.locate}
        onClose={() => setOpen(null)}
        onTransferred={onTransferred}
      />
    )}
    <h2>My Digital Wallet</h2>
    {tickets.length === 0 ? (
      <EmptyState message="No data found" />
    ) : (
      <ul>
        {tickets.map((ticket, index) => (
          <li
            key={ticket.id || index}
            className="ticket-card ticket-card--tap"
            style={{ '--i': index }}
            role="button"
            tabIndex={0}
            aria-label={`Open ticket ${ticket.serialNumber || ''} full screen`}
            onClick={() => setOpen({ id: ticket.id || ticket.serialNumber, locate: false })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setOpen({ id: ticket.id || ticket.serialNumber, locate: false });
              }
            }}
          >
            <span>
              {ticket.serialNumber}
              <TicketQR text={ticket.serialNumber || ticket.id || index} />
            </span>
            <span>
              <dl className="ticket-details">
                {ticketFields(ticket).map(([label, value]) => (
                  <React.Fragment key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </span>
            {ticket.checkedInAt && (
              <span className="ticket-used">Used</span>
            )}
            {seatPlan(ticket) && (
              <button
                type="button"
                className="ghost-btn"
                aria-label={`Find seat for ticket ${ticket.serialNumber || ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen({ id: ticket.id || ticket.serialNumber, locate: true });
                }}
              >
                Find seat
              </button>
            )}
            <button
              type="button"
              className="ghost-btn"
              aria-label={`Download ticket ${ticket.serialNumber || ''}`}
              onClick={(e) => {
                e.stopPropagation();
                downloadTicket(ticket);
              }}
            >
              Download
            </button>
            {onCancel && !ticket.checkedInAt && (
              <button
                type="button"
                aria-label={`Cancel ticket ${ticket.serialNumber || ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onCancel(ticket.id);
                }}
              >
                Cancel
              </button>
            )}
            <Guilloche
              seed={ticket.serialNumber || ticket.id || index}
              className="guilloche ticket-plate"
            />
          </li>
        ))}
      </ul>
    )}
  </div>
  );
};

export default TicketList;
