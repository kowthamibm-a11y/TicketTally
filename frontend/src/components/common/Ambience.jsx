import React, { useEffect, useRef } from 'react';

const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const Ambience = ({ motes = 48, glow = 0.55, className = '' }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced() || !canvas.getContext) {
      return undefined;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return undefined;
    }
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let running = true;
    const dots = [];

    const spawn = (fromBottom) => ({
      x: Math.random(),
      y: fromBottom ? 1.05 : Math.random(),
      r: 0.6 + Math.random() * 1.6,
      v: 0.012 + Math.random() * 0.02,
      sway: Math.random() * Math.PI * 2,
      swayV: 0.2 + Math.random() * 0.5,
      tw: Math.random() * Math.PI * 2,
      twV: 0.6 + Math.random() * 1.2,
    });

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now) => {
      if (!running) {
        return;
      }
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        d.y -= d.v * dt;
        d.sway += d.swayV * dt;
        d.tw += d.twV * dt;
        if (d.y < -0.05) {
          dots[i] = spawn(true);
        }
        const x = d.x * width + Math.sin(d.sway) * 14;
        const y = d.y * height;
        const a = glow * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(d.tw)));
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(151, 102, 58, ${a.toFixed(3)})`;
        ctx.fill();
        if (d.r > 1.6) {
          ctx.beginPath();
          ctx.arc(x, y, d.r * 3.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(151, 102, 58, ${(a * 0.12).toFixed(3)})`;
          ctx.fill();
        }
      }
      frame = window.requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      running = !document.hidden;
      last = 0;
      if (running) {
        frame = window.requestAnimationFrame(draw);
      } else {
        window.cancelAnimationFrame(frame);
      }
    };

    size();
    for (let i = 0; i < motes; i += 1) {
      dots.push(spawn(false));
    }
    frame = window.requestAnimationFrame(draw);
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', size);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [motes, glow]);

  return (
    <div className={`ambience ${className}`} aria-hidden="true">
      <div className="ambience-lamp ambience-lamp--a" />
      <div className="ambience-lamp ambience-lamp--b" />
      <div className="ambience-lamp ambience-lamp--c" />
      <div className="ambience-spot" />
      <canvas ref={canvasRef} className="ambience-motes" />
    </div>
  );
};

export default Ambience;
