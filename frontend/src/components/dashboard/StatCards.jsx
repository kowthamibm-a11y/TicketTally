import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSystemStats } from '../../store/slices/analyticsSlice';
import { can } from '../../permissions';

const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const count = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
});

const DURATION = 900;

const settled = () =>
  typeof window === 'undefined' ||
  !window.matchMedia ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const useCountUp = (value) => {
  const target = Number.isFinite(value) ? value : 0;
  const [shown, setShown] = useState(settled() ? target : 0);
  const from = useRef(settled() ? target : 0);

  useEffect(() => {
    if (settled()) {
      from.current = target;
      setShown(target);
      return undefined;
    }
    const start = performance.now();
    const origin = from.current;
    if (origin === target) {
      return undefined;
    }
    let frame = window.requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / DURATION);
      const eased = 1 - (1 - t) ** 3;
      setShown(origin + (target - origin) * eased);
      if (t < 1) {
        frame = window.requestAnimationFrame(step);
      } else {
        from.current = target;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [target]);

  return shown;
};

const Figure = ({ value, format }) => {
  const shown = useCountUp(value);
  return <p>{format(shown)}</p>;
};

const StatCards = ({ stats }) => {
  const dispatch = useDispatch();
  const sliceStats = useSelector(
    (state) => (state.analytics && state.analytics.stats) || {}
  );
  const user = useSelector((state) => (state.auth ? state.auth.user : null));
  const allowed = !user || can(user, 'analytics');

  useEffect(() => {
    if (!stats && allowed) {
      dispatch(fetchSystemStats());
    }
  }, [dispatch, stats, allowed]);

  const data = stats || sliceStats;

  if (!allowed) {
    return null;
  }

  return (
    <div className="stat-cards">
      <div className="stat-card" id="stat-total-revenue">
        <h4>Total Revenue</h4>
        <Figure
          value={data.totalRevenue != null ? Number(data.totalRevenue) : 0}
          format={(n) => money.format(n)}
        />
      </div>
      <div className="stat-card" id="stat-total-tickets">
        <h4>Total Tickets Issued</h4>
        <Figure
          value={data.totalTickets != null ? Number(data.totalTickets) : 0}
          format={(n) => count.format(Math.round(n))}
        />
      </div>
      <div className="stat-card" id="stat-active-events">
        <h4>Concurrent Events</h4>
        <Figure
          value={data.totalEvents != null ? Number(data.totalEvents) : 0}
          format={(n) => count.format(Math.round(n))}
        />
      </div>
      <div className="stat-card" id="stat-gate-attempts">
        <h4>Total Gate Attempts</h4>
        <Figure
          value={
            data.totalGateAttempts != null ? Number(data.totalGateAttempts) : 0
          }
          format={(n) => count.format(Math.round(n))}
        />
      </div>
    </div>
  );
};

export default StatCards;
