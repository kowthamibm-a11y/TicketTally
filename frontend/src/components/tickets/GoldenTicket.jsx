import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Guilloche from '../common/Guilloche';
import { qrPath } from '../../ticket';
import formatWhen from '../../formatWhen';

const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FLAKES = 140;
const small = () => typeof window !== 'undefined' && window.innerWidth < 700;
const GOLD = ['#f3d18a', '#d9a86c', '#b98a58', '#f7e2b0', '#c9955e'];

export const useConfetti = (canvasRef, live, palette = GOLD) => {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!live || !canvas || reduced()) {
      return undefined;
    }
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const flakes = Array.from({ length: small() ? 60 : FLAKES }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const speed = 420 + Math.random() * 520;
      return {
        x: w / 2 + (Math.random() - 0.5) * 120,
        y: h * 0.62,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        w: 5 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 14,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    });

    let frame = 0;
    let last = 0;
    let elapsed = 0;
    const draw = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.04) : 0;
      last = now;
      elapsed += dt;
      ctx.clearRect(0, 0, w, h);
      const fade = elapsed > 2.6 ? Math.max(0, 1 - (elapsed - 2.6) / 1.2) : 1;
      flakes.forEach((f) => {
        f.vy += 900 * dt;
        f.vx *= 1 - 1.4 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rot += f.vr * dt;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = fade;
        ctx.fillStyle = f.color;
        ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h * Math.abs(Math.cos(f.rot * 1.7)) + 0.6);
        ctx.restore();
      });
      if (elapsed < 3.9) {
        frame = window.requestAnimationFrame(draw);
      }
    };
    frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, [canvasRef, live, palette]);
};

const GoldenTicket = ({ tickets, event, onClose }) => {
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef(null);
  const first = tickets[0] || {};
  const seats = tickets.map((t) => t.seatLabel).filter(Boolean);
  const qr = qrPath(first.serialNumber || 'TKT');
  const when = event && event.startTime ? formatWhen(event.startTime) : '';

  useConfetti(canvasRef, true);

  const close = () => {
    if (leaving) {
      return;
    }
    setLeaving(true);
    setTimeout(onClose, reduced() ? 0 : 260);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      className="golden-stage"
      data-leaving={leaving ? 'true' : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Booking confirmed"
      onClick={close}
    >
      <canvas ref={canvasRef} className="golden-confetti" aria-hidden="true" />
      <div className="golden-frame">
      <div className="golden-ticket">
        <Guilloche seed={first.serialNumber || first.id || 'gold'} className="guilloche golden-plate" />
        <div className="golden-body">
          <p className="golden-house">TicketTally · Admit {tickets.length > 1 ? tickets.length : 'One'}</p>
          <h2 className="golden-title">{first.eventTitle || (event && event.title) || 'Your event'}</h2>
          <p className="golden-meta">
            {[event && event.venue, when].filter(Boolean).join('  ·  ')}
          </p>
          <dl className="golden-facts">
            <dt>Tier</dt>
            <dd>{first.tierName || ''}</dd>
            <dt>{seats.length > 1 ? 'Seats' : 'Seat'}</dt>
            <dd>{seats.join(', ') || '—'}</dd>
            <dt>Holder</dt>
            <dd>{first.holderName || ''}</dd>
          </dl>
          <p className="golden-serial">{first.serialNumber}</p>
        </div>
        <div className="golden-stub" aria-hidden="true">
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges">
            <path d={qr.d} />
          </svg>
          <span>Scan at the gate</span>
        </div>
        <span className="golden-sheen" aria-hidden="true" />
      </div>
      </div>
      <p className="golden-cue">
        {tickets.length > 1 ? `${tickets.length} seats are yours` : 'The seat is yours'} · tap anywhere to continue
      </p>
    </div>,
    document.body
  );
};

export default GoldenTicket;
