import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { deriveLifecycle } from '../../eventState';

const PurchaseForm = ({ onPurchased, users }) => {
  const manual = Array.isArray(users);
  const [userId, setUserId] = useState('');
  const [events, setEvents] = useState([]);
  const [tiers, setTiers] = useState([]);
  const [eventId, setEventId] = useState('');
  const [tierId, setTierId] = useState('');
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const req = api.get('/api/events?size=200');
        const res = await (req || Promise.resolve());
        if (res && res.data) {
          const data = res.data;
          const all = data.content || (Array.isArray(data) ? data : []);
          setEvents(
            all.filter((event) => {
              if (event.status && event.status !== 'PUBLISHED') {
                return false;
              }
              if (event.soldOut) {
                return false;
              }
              const lifecycle = deriveLifecycle(event);
              return (
                !lifecycle ||
                lifecycle.tone === 'upcoming' ||
                lifecycle.tone === 'ongoing'
              );
            })
          );
        }
      } catch (err) {
        setError('Network Failure');
      }
    };
    loadEvents();
  }, []);

  const loadTiers = useCallback(async () => {
    if (!eventId) {
      setTiers([]);
      return;
    }
    try {
      const req = api.get(`/api/events/${eventId}/tiers`);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        const data = res.data;
        setTiers(data.tiers || (Array.isArray(data) ? data : []));
      }
    } catch (err) {
      setTiers([]);
    }
  }, [eventId]);

  useEffect(() => {
    loadTiers();
  }, [loadTiers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const body = { eventId: Number(eventId), tierId: Number(tierId) };
      if (manual && userId) {
        body.userId = Number(userId);
      }
      const req = api.post(manual ? '/api/purchase/manual' : '/api/purchase', body);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setMessage(`Ticket issued: ${res.data.serialNumber || 'confirmed'}`);
        setTierId('');
        await loadTiers();
        if (onPurchased) {
          onPurchased(res.data);
        }
      }
    } catch (err) {
      if (!err || !err.response) {
        setError((err && err.friendlyMessage) || 'Network Failure');
      } else {
        const data = err.response.data;
        setError(
          data && data.message ? data.message : 'Could not buy that ticket.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="purchase-form">
      <h2>{manual ? 'Manual Booking' : 'Buy a Ticket'}</h2>
      {message && <div className="feedback" role="status">{message}</div>}
      {error && <div className="error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="purchase-event">Event</label>
        <select
          id="purchase-event"
          value={eventId}
          onChange={(e) => {
            setEventId(e.target.value);
            setTierId('');
            setMessage(null);
            setError(null);
          }}
          required
        >
          <option value="">
          {events.length ? 'Select an event' : 'No events on sale'}
        </option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title}
            </option>
          ))}
        </select>
        <label htmlFor="purchase-tier">Tier</label>
        <select
          id="purchase-tier"
          value={tierId}
          onChange={(e) => setTierId(e.target.value)}
          disabled={!eventId}
          required
        >
          <option value="">
            {eventId ? 'Select a tier' : 'Choose an event first'}
          </option>
          {tiers.map((tier, index) => {
            const number = tier.tierId != null ? tier.tierId : index + 1;
            const left =
              tier.remaining != null ? tier.remaining : tier.remainingQuantity;
            return (
              <option key={number} value={number} disabled={tier.soldOut}>
                {`${tier.tierName} - ${tier.price} (${
                  tier.soldOut ? 'sold out' : `${left} left`
                })`}
              </option>
            );
          })}
        </select>
        {manual && (
          <>
            <label htmlFor="purchase-user">Book for</label>
            <select
              id="purchase-user"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            >
              <option value="">Walk-in guest (no account)</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName || u.username} ({u.email})
                </option>
              ))}
            </select>
          </>
        )}
        <button
          type="submit"
          className="primary-btn"
          disabled={saving || !eventId || !tierId}
        >
          {saving ? 'Booking…' : manual ? 'Book Seat' : 'Buy Ticket'}
        </button>
      </form>
    </div>
  );
};

export default PurchaseForm;
