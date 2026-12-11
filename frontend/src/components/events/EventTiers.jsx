import React, { useState, useEffect, useCallback } from 'react';
import GoldenTicket from '../tickets/GoldenTicket';
import api from '../../services/api';
import CapacityBar from '../common/CapacityBar';
import { deriveAvailability } from '../../eventState';

const priceFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MAX_PER_BOOKING = 10;

const readTier = (tier, index) => {
  const id = tier.tierId != null ? tier.tierId : index + 1;
  const remaining =
    tier.remaining != null ? tier.remaining : tier.remainingQuantity || 0;
  const capacity = tier.capacity != null ? tier.capacity : 0;
  const sold = tier.sold != null ? tier.sold : Math.max(0, capacity - remaining);
  return {
    id,
    remaining,
    capacity,
    sold,
    soldOut: !!tier.soldOut || remaining === 0,
    seats: Array.isArray(tier.seats) ? tier.seats : [],
    taken: Array.isArray(tier.takenSeats) ? tier.takenSeats : [],
  };
};

const EventTiers = ({ event, canBook, blockedReason, onBooked }) => {
  const [tiers, setTiers] = useState(null);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [booking, setBooking] = useState(false);
  const [celebrate, setCelebrate] = useState(null);
  const [openTier, setOpenTier] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [picked, setPicked] = useState([]);
  const [wallet, setWallet] = useState(null);

  const eventId = event.id;

  const loadTiers = useCallback(async () => {
    try {
      const req = api.get(`/api/events/${eventId}/tiers`);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        const data = res.data;
        setTiers(data.tiers || (Array.isArray(data) ? data : []));
        setError(null);
      }
    } catch (err) {
      setTiers([]);
      setError((err && err.friendlyMessage) || 'Could not load seats.');
    }
  }, [eventId]);

  useEffect(() => {
    loadTiers();
  }, [loadTiers]);

  const loadWallet = useCallback(async () => {
    try {
      const req = api.get('/api/auth/me');
      const res = await (req || Promise.resolve());
      if (res && res.data && res.data.walletBalance != null) {
        setWallet(res.data.walletBalance);
      }
    } catch (err) {
      setWallet(null);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  const chooseTier = (id) => {
    setOpenTier((current) => (current === id ? null : id));
    setPicked([]);
    setQuantity(1);
    setError(null);
  };

  /* Asking for more seats than are picked is fine; asking for fewer drops the
     ones picked first, which is what shrinking the number means. */
  const changeQuantity = (next) => {
    setQuantity(next);
    setPicked((current) => current.slice(-next));
  };

  const toggleSeat = (seat) => {
    setPicked((current) => {
      if (current.includes(seat)) {
        return current.filter((one) => one !== seat);
      }
      const room = current.length < quantity ? current : current.slice(1);
      return [...room, seat];
    });
  };

  const handleBook = async (tierId) => {
    setBooking(true);
    setError(null);

    try {
      const req = api.post('/api/purchase/batch', {
        eventId,
        tierId,
        seatLabels: picked,
      });
      const res = await (req || Promise.resolve());
      const booked = (res && res.data) || [];

      if (booked.length) {
        const seats = booked.map((one) => one.seatLabel).filter(Boolean);
        const last = booked[booked.length - 1];
        setMessage(
          `Booked ${booked.length} seat${booked.length > 1 ? 's' : ''} — ${seats.join(
            ', '
          )}${last && last.serialNumber ? ` (${last.serialNumber})` : ''}`
        );
        setCelebrate(booked);
        if (onBooked) {
          onBooked(last);
        }
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setError(
        (data && data.message) ||
          (err && err.friendlyMessage) ||
          'Could not book those seats.'
      );
    }

    setPicked([]);
    await loadTiers();
    await loadWallet();
    setBooking(false);
  };

  return (
    <div className="tier-panel">
      {celebrate && (
        <GoldenTicket
          tickets={celebrate}
          event={event}
          onClose={() => setCelebrate(null)}
        />
      )}
      {message && <div className="feedback" role="status">{message}</div>}
      {error && <div className="error" role="alert">{error}</div>}
      {tiers === null && <p className="tier-note">Loading seats...</p>}
      {tiers && tiers.length === 0 && (
        <p className="tier-note">No seats have been put on sale for this event.</p>
      )}
      {tiers &&
        tiers.map((tier, index) => {
          const { id, remaining, capacity, sold, soldOut, seats, taken } =
            readTier(tier, index);
          const availability = deriveAvailability({
            totalRemaining: remaining,
            totalCapacity: capacity,
            soldOut,
          });
          const isOpen = openTier === id;
          const cap = Math.min(MAX_PER_BOOKING, remaining || 1);
          const owed = (tier.price || 0) * picked.length;
          const tooDear = wallet != null && picked.length > 0 && owed > wallet;

          return (
            <div className="tier-block" key={id}>
              <div className="tier-row">
                <span className="tier-name">{tier.tierName}</span>
                <span className="tier-price">
                  {tier.price != null ? priceFormat.format(tier.price) : '—'}
                </span>
                <CapacityBar sold={sold} total={capacity} />
                {availability && (
                  <span className={`badge badge-${availability.tone}`}>
                    {availability.label}
                  </span>
                )}
                {canBook ? (
                  <button
                    type="button"
                    className="primary-btn"
                    disabled={soldOut || booking}
                    aria-expanded={isOpen}
                    onClick={() => chooseTier(id)}
                  >
                    {soldOut ? 'Sold out' : isOpen ? 'Close' : 'Select seats'}
                  </button>
                ) : (
                  <span className="tier-note">{blockedReason}</span>
                )}
              </div>

              {isOpen && canBook && !soldOut && (
                <div className="seat-picker">
                  <div className="seat-count">
                    <span className="seat-count-label">How many seats?</span>
                    <div className="seat-count-options" role="group">
                      {Array.from({ length: cap }, (unused, i) => i + 1).map(
                        (n) => (
                          <button
                            type="button"
                            key={n}
                            className={n === quantity ? 'is-active' : undefined}
                            aria-pressed={n === quantity}
                            onClick={() => changeQuantity(n)}
                          >
                            {n}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="seat-stage">All eyes this way</div>

                  <div className="seat-grid">
                    {seats.map((seat) => {
                      const isTaken = taken.includes(seat);
                      const isPicked = picked.includes(seat);
                      return (
                        <button
                          type="button"
                          key={seat}
                          className={`seat${isTaken ? ' is-taken' : ''}${
                            isPicked ? ' is-picked' : ''
                          }`}
                          disabled={isTaken || booking}
                          aria-pressed={isPicked}
                          aria-label={`Seat ${seat}${isTaken ? ', taken' : ''}`}
                          onClick={() => toggleSeat(seat)}
                        >
                          {seat.replace(/^\D+/, '')}
                        </button>
                      );
                    })}
                  </div>

                  <div className="seat-legend">
                    <span className="seat-key seat-key-free">Free</span>
                    <span className="seat-key seat-key-picked">Yours</span>
                    <span className="seat-key seat-key-taken">Taken</span>
                  </div>

                  <div className="seat-summary">
                    <span className="seat-chosen">
                      {picked.length
                        ? `${picked.length} of ${quantity}: ${picked.join(', ')}`
                        : `Pick ${quantity} seat${quantity > 1 ? 's' : ''}`}
                      {wallet != null && (
                        <span className="seat-wallet">
                          Wallet {priceFormat.format(wallet)}
                        </span>
                      )}
                    </span>
                    <span className="seat-total">
                      {tier.price != null
                        ? priceFormat.format(tier.price * picked.length)
                        : '—'}
                    </span>
                    <button
                      type="button"
                      className="primary-btn"
                      disabled={!picked.length || booking || tooDear}
                      onClick={() => handleBook(id)}
                    >
                      {booking
                        ? 'Booking...'
                        : tooDear
                        ? 'Not enough in wallet'
                        : `Book ${picked.length || ''}`.trim()}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
};

export default EventTiers;
