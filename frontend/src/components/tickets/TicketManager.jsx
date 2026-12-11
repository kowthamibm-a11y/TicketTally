import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { can } from '../../permissions';
import EmptyState from '../common/EmptyState';
import PurchaseForm from './PurchaseForm';

const TicketManager = ({ refreshKey = 0 }) => {
  const [tickets, setTickets] = useState([]);
  const [message, setMessage] = useState(null);
  const [users, setUsers] = useState([]);
  const [filterUser, setFilterUser] = useState('');
  const [showBooking, setShowBooking] = useState(false);
  const [editing, setEditing] = useState(null);
  const user = useSelector((state) => (state.auth ? state.auth.user : null));
  const mayCancel = !user || can(user, 'tickets:manage');

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const loadTickets = async () => {
    try {
      const req = api.get(
        filterUser ? `/api/purchase/user/${filterUser}` : '/api/purchase/all'
      );
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setTickets(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      setMessage((err && err.friendlyMessage) || 'Network Failure');
    }
  };

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, filterUser]);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const req = api.get('/api/users');
        const res = await (req || Promise.resolve());
        if (res && Array.isArray(res.data)) {
          setUsers(res.data);
        }
      } catch (err) {
        setUsers([]);
      }
    };
    loadUsers();
  }, []);

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      const req = api.put(`/api/purchase/${editing.id}`, {
        serialNumber: editing.serialNumber,
        userId: editing.userId ? Number(editing.userId) : undefined,
      });
      const res = await (req || Promise.resolve());
      if (res) {
        setMessage('Ticket updated.');
        setEditing(null);
        await loadTickets();
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setMessage((data && data.message) || (err && err.friendlyMessage) || 'Network Failure');
    }
  };

  const handleCancel = async (id) => {
    try {
      const req = api.delete(`/api/purchase/${id}`);
      const res = await (req || Promise.resolve());
      if (res) {
        setMessage('Ticket cancelled successfully.');
        setTickets((prev) => prev.filter((ticket) => ticket.id !== id));
      }
    } catch (err) {
      setMessage('Network Failure');
    }
  };

  return (
    <div className="ticket-manager">
      <h2>Ticket Inventory</h2>
      <div className="report-toolbar">
        <select
          value={filterUser}
          onChange={(e) => setFilterUser(e.target.value)}
          aria-label="Filter by ticket owner"
        >
          <option value="">All owners</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.fullName || u.username} ({u.email})
            </option>
          ))}
        </select>
        <button
          type="button"
          className="primary-btn"
          onClick={() => setShowBooking((on) => !on)}
        >
          {showBooking ? 'Close' : '+ Manual Booking'}
        </button>
      </div>
      {showBooking && (
        <PurchaseForm
          users={users}
          onPurchased={() => {
            setShowBooking(false);
            loadTickets();
          }}
        />
      )}
      {message && <div className="feedback" role="status">{message}</div>}
      {editing && (
        <form className="user-form" onSubmit={handleEdit}>
          <label htmlFor="edit-ticket-serial">Serial Number</label>
          <input
            id="edit-ticket-serial"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={editing.serialNumber}
            onChange={(e) =>
              setEditing((prev) => ({ ...prev, serialNumber: e.target.value }))
            }
            required
          />
          <label htmlFor="edit-ticket-owner">Owner</label>
          <select
            id="edit-ticket-owner"
            value={editing.userId}
            onChange={(e) =>
              setEditing((prev) => ({ ...prev, userId: e.target.value }))
            }
          >
            <option value="">Keep current owner</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName || u.username} ({u.email})
              </option>
            ))}
          </select>
          <div className="form-actions">
            <button type="submit" className="primary-btn">
              Save Changes
            </button>
            <button type="button" className="ghost-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {tickets.length === 0 && <EmptyState message="No tickets sold yet." />}
      <ul>
        {tickets.map((ticket) => (
          <li key={ticket.id} className="ticket-row">
            <span>{ticket.serialNumber}</span>
            <span>
              {ticket.tier
                ? ticket.tier.tierName || ticket.tier.name || ''
                : ticket.tierName || ''}
            </span>
            <span>
              {ticket.holder
                ? ticket.holder.fullName || ''
                : ticket.holderName || ''}
            </span>
            {ticket.checkedInAt && <span className="ticket-used">Used</span>}
            {mayCancel && (
              <button
                type="button"
                className="edit-btn"
                aria-label={`Edit ticket ${ticket.serialNumber || ''}`}
                onClick={() =>
                  setEditing({
                    id: ticket.id,
                    serialNumber: ticket.serialNumber || '',
                    userId: ticket.user && ticket.user.id ? String(ticket.user.id) : '',
                  })
                }
              >
                Edit
              </button>
            )}
            {mayCancel && !ticket.checkedInAt && (
              <button
                type="button"
                aria-label={`Cancel ticket ${ticket.serialNumber || ''}`}
                onClick={() => handleCancel(ticket.id)}
              >
                Cancel
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TicketManager;
