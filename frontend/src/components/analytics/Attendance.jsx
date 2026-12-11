import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import formatWhen from '../../formatWhen';
import useGateStream from '../../hooks/useGateStream';

const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

const Bar = ({ value, max, label, tone }) => (
  <div className="att-bar">
    <span className="att-bar-label">{label}</span>
    <span className="att-bar-track">
      <span
        className={`att-bar-fill att-bar-fill--${tone || 'sodium'}`}
        style={{ '--w': `${max ? Math.min(100, (value / max) * 100) : 0}%` }}
      />
    </span>
    <span className="att-bar-value">{value}</span>
  </div>
);

const Attendance = () => {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [data, setData] = useState(null);
  const [sales, setSales] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const req = api.get('/api/events?size=200');
        const res = await (req || Promise.resolve());
        const list = res && res.data ? res.data.content || res.data : [];
        setEvents(Array.isArray(list) ? list : []);
        if (Array.isArray(list) && list.length && !eventId) {
          setEventId(String(list[0].id));
        }
      } catch (err) {
        setError('Could not load events.');
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAttendance = useCallback(async () => {
    if (!eventId) {
      return;
    }
    try {
      const req = api.get(`/api/analytics/attendance/${eventId}`);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setData(res.data);
        setError(null);
      }
    } catch (err) {
      setError('Could not load attendance.');
    }
  }, [eventId]);

  const loadSales = useCallback(async () => {
    try {
      const req = api.get('/api/analytics/sales');
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setSales(res.data);
      }
    } catch (err) {
      /* the attendance panel stands on its own */
    }
  }, []);

  useEffect(() => {
    loadAttendance();
    loadSales();
  }, [loadAttendance, loadSales]);

  useGateStream(
    useCallback(
      (type) => {
        if (type === 'scan') {
          loadAttendance();
        }
      },
      [loadAttendance]
    )
  );

  const maxTier = sales ? Math.max(1, ...sales.byTier.map((t) => t.revenue)) : 1;
  const maxDay = sales ? Math.max(1, ...sales.byDay.map((d) => d.sold)) : 1;

  return (
    <div className="attendance">
      <h2>Attendance</h2>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="report-toolbar">
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          aria-label="Choose an event"
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
        {data && data.startTime && <span className="event-date">{formatWhen(data.startTime)}</span>}
      </div>

      {data && (
        <>
          <div className="att-stats">
            <div className="stat-card">
              <h4>Sold</h4>
              <p>{data.sold}</p>
            </div>
            <div className="stat-card">
              <h4>Admitted</h4>
              <p>{data.admitted}</p>
              <small>{pct(data.admitted, data.sold)}% of sold</small>
            </div>
            <div className="stat-card">
              <h4>No-show</h4>
              <p>{data.noShow}</p>
            </div>
            <div className="stat-card">
              <h4>Denied</h4>
              <p>{data.denied}</p>
              <small>of {data.scans} scans</small>
            </div>
          </div>
          <div className="att-tiers">
            {data.tiers.map((t) => (
              <div className="att-tier" key={t.tierName}>
                <div className="att-tier-head">
                  <span>{t.tierName}</span>
                  <span className="event-date">
                    {t.admitted}/{t.sold} in · {t.capacity} seats
                  </span>
                </div>
                <Bar label="Sold" value={t.sold} max={t.capacity || t.sold} />
                <Bar label="In" value={t.admitted} max={t.capacity || t.sold} tone="admit" />
              </div>
            ))}
          </div>
        </>
      )}

      {sales && (sales.byTier.length > 0 || sales.byDay.length > 0) && (
        <div className="sales-charts">
          <div className="sales-chart">
            <h3>Revenue by tier</h3>
            <div className="sales-rows">
              {sales.byTier.map((t) => (
                <div className="att-bar" key={t.tierName}>
                  <span className="att-bar-label">{t.tierName}</span>
                  <span className="att-bar-track">
                    <span className="att-bar-fill att-bar-fill--sodium" style={{ '--w': `${(t.revenue / maxTier) * 100}%` }} />
                  </span>
                  <span className="att-bar-value">{money.format(t.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="sales-chart">
            <h3>Tickets sold per day</h3>
            <div className="sales-columns" role="img" aria-label="Tickets sold per day">
              {sales.byDay.slice(-14).map((d) => (
                <div className="sales-col" key={d.day} title={`${d.day}: ${d.sold}`}>
                  <span className="sales-col-bar" style={{ '--h': `${(d.sold / maxDay) * 100}%` }} />
                  <span className="sales-col-day">{d.day.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
