import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../services/api';
import TicketList from './TicketList';
import Admitted from './Admitted';
import WalletLedger from './WalletLedger';
import useGateStream from '../../hooks/useGateStream';

const MyTickets = ({ refreshKey = 0 }) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [admitted, setAdmitted] = useState(null);
  const [ledgerKey, setLedgerKey] = useState(0);
  const seen = useRef(null);

  const loadTickets = useCallback(async (quiet = false) => {
    if (!quiet) {
      setLoading(true);
    }
    try {
      const req = api.get('/api/purchase/my');
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        const next = Array.isArray(res.data) ? res.data : [];
        if (seen.current) {
          const justIn = next.find(
            (t) => t.checkedInAt && seen.current[t.id] === false
          );
          if (justIn) {
            setAdmitted(justIn);
          }
        }
        seen.current = Object.fromEntries(next.map((t) => [t.id, !!t.checkedInAt]));
        setTickets(next);
        setError(null);
      }
    } catch (err) {
      if (!err || !err.response) {
        setError((err && err.friendlyMessage) || 'Network Failure');
      } else {
        const data = err.response.data;
        setError(
          data && data.message ? data.message : 'Could not load your tickets.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets, refreshKey]);

  useGateStream(
    useCallback(
      (type) => {
        if (type === 'scan' || type === 'transfer') {
          loadTickets(true);
        }
      },
      [loadTickets]
    )
  );

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) {
        loadTickets(true);
      }
    };
    const timer = setInterval(tick, 15000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [loadTickets]);

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this ticket? Your seat goes back on sale.')) {
      return;
    }
    const gone = tickets.find((ticket) => ticket.id === id);
    const refund = gone && gone.tier && gone.tier.price != null ? Number(gone.tier.price) : null;
    try {
      const req = api.delete(`/api/purchase/${id}`);
      const res = await (req || Promise.resolve());
      if (res) {
        setTickets((prev) => prev.filter((ticket) => ticket.id !== id));
        setMessage(
          refund
            ? `Ticket cancelled - ₹${refund.toFixed(2)} returned to your wallet.`
            : 'Ticket cancelled.'
        );
        window.dispatchEvent(new Event('tickettally:wallet'));
        setLedgerKey((k) => k + 1);
      }
    } catch (err) {
      if (!err || !err.response) {
        setError((err && err.friendlyMessage) || 'Network Failure');
      } else {
        const data = err.response.data;
        setError(
          data && data.message ? data.message : 'Could not cancel that ticket.'
        );
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading your tickets…</div>;
  }

  return (
    <div className="my-tickets">
      {admitted && (
        <Admitted ticket={admitted} onClose={() => setAdmitted(null)} />
      )}
      {message && <div className="feedback" role="status">{message}</div>}
      {error && <div className="error" role="alert">{error}</div>}
      <TicketList
        tickets={tickets}
        onCancel={handleCancel}
        onTransferred={() => loadTickets(true)}
      />
      <WalletLedger refreshKey={ledgerKey} />
    </div>
  );
};

export default MyTickets;
