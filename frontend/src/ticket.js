import QRCode from 'qrcode';
import formatWhen from './formatWhen';
import { platePaths } from './guilloche';

export const qrPath = (text) => {
  const { modules } = QRCode.create(String(text), { errorCorrectionLevel: 'M' });
  const { size, data } = modules;
  let d = '';
  for (let i = 0; i < data.length; i += 1) {
    if (data[i]) {
      d += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`;
    }
  }
  return { size, d };
};

export const ticketFields = (ticket) => {
  const event = ticket.event || {};
  const tier = ticket.tier || {};
  return [
    ['Event', ticket.eventTitle || event.title || ''],
    ['Venue', event.venue || ''],
    ['When', event.startTime ? formatWhen(event.startTime) : ''],
    ['Tier', ticket.tierName || tier.tierName || ''],
    ['Seat', ticket.seatLabel || ''],
    ['Price', tier.price != null ? `₹${Number(tier.price).toFixed(2)}` : ''],
    ['Holder', ticket.holderName || (ticket.holder && ticket.holder.fullName) || ''],
    ['Booked', ticket.purchaseTime ? formatWhen(ticket.purchaseTime) : ''],
    ['Status', ticket.checkedInAt ? `Used ${formatWhen(ticket.checkedInAt)}` : 'Valid'],
  ].filter(([, value]) => value);
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const ticketGlyph = (ctx, x, y, w, h) => {
  const notch = h * 0.22;
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.lineTo(x + w - 4, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 4);
  ctx.lineTo(x + w, y + h / 2 - notch);
  ctx.arc(x + w, y + h / 2, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - 4);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 4, y + h);
  ctx.lineTo(x + 4, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 4);
  ctx.lineTo(x, y + h / 2 + notch);
  ctx.arc(x, y + h / 2, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + 4);
  ctx.quadraticCurveTo(x, y, x + 4, y);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(255, 244, 222, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.66, y + 5);
  ctx.lineTo(x + w * 0.66, y + h - 5);
  ctx.stroke();
  ctx.restore();
};

export const ticketPng = (ticket) => {
  const S = 2;
  const W = 1000;
  const H = 400;
  const STUB = 300;
  const canvas = document.createElement('canvas');
  canvas.width = W * S;
  canvas.height = H * S;
  const ctx = canvas.getContext('2d');
  ctx.scale(S, S);
  const serif = "'Fraunces', Georgia, 'Times New Roman', serif";
  const sans = "'Archivo', 'Helvetica Neue', Arial, sans-serif";
  const mono = "'Azeret Mono', ui-monospace, Menlo, monospace";
  const ink = '#2f1d0e';
  const ink2 = '#6b4a2a';
  const seed = ticket.serialNumber || ticket.id || 'TKT';

  ctx.fillStyle = '#efe5da';
  ctx.fillRect(0, 0, W, H);

  const pad = 24;
  const bx = pad;
  const by = pad;
  const bw = W - pad * 2;
  const bh = H - pad * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(74, 52, 35, 0.28)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, bx, by, bw, bh, 16);
  const gold = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  gold.addColorStop(0, '#f7e2b0');
  gold.addColorStop(0.25, '#e9c98a');
  gold.addColorStop(0.5, '#d9a86c');
  gold.addColorStop(0.75, '#ecd09a');
  gold.addColorStop(1, '#f7e5bb');
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, bx, by, bw, bh, 16);
  ctx.clip();

  ctx.save();
  ctx.translate(bx + (bw - STUB) * 0.5, by + bh / 2);
  ctx.scale(1.9, 1.9);
  ctx.strokeStyle = 'rgba(74, 52, 35, 0.14)';
  ctx.lineWidth = 0.5;
  platePaths(seed, 0, 0).forEach((d) => ctx.stroke(new Path2D(d)));
  ctx.restore();

  const sx = bx + bw - STUB;
  ctx.fillStyle = 'rgba(255, 244, 222, 0.45)';
  ctx.fillRect(sx, by, STUB, bh);
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(74, 52, 35, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, by);
  ctx.lineTo(sx, by + bh);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  ctx.fillStyle = '#efe5da';
  ctx.beginPath();
  ctx.arc(sx, by, 16, 0, Math.PI * 2);
  ctx.arc(sx, by + bh, 16, 0, Math.PI * 2);
  ctx.fill();

  const tx = bx + 34;
  let ty = by + 46;
  ctx.fillStyle = '#6b4a2a';
  ticketGlyph(ctx, tx, ty - 17, 34, 22);
  ctx.fillStyle = ink2;
  ctx.font = `600 12px ${mono}`;
  ctx.letterSpacing = '4px';
  ctx.fillText('TICKETTALLY  ·  ADMIT ONE', tx + 46, ty);
  ctx.letterSpacing = '0px';

  ty += 58;
  ctx.fillStyle = ink;
  ctx.font = `600 40px ${serif}`;
  const titleRow = ticketFields(ticket).find(([k]) => k === 'Event');
  const title = titleRow ? titleRow[1] : 'Your event';
  ctx.fillText(title, tx, ty, bw - STUB - 70);

  ty += 18;
  ctx.fillStyle = 'rgba(74, 52, 35, 0.45)';
  ctx.fillRect(tx, ty, 60, 2);

  ty += 32;
  const rows = ticketFields(ticket).filter(([k]) => k !== 'Event');
  ctx.font = `500 11px ${mono}`;
  rows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = tx + col * 300;
    const cy = ty + row * 48;
    ctx.fillStyle = '#7d5a36';
    ctx.font = `500 10px ${mono}`;
    ctx.letterSpacing = '2px';
    ctx.fillText(label.toUpperCase(), cx, cy);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = ink;
    ctx.font = `600 16px ${sans}`;
    ctx.fillText(value, cx, cy + 20, 270);
  });

  const { size, d } = qrPath(seed);
  const qrSize = 210;
  const qx = sx + (STUB - qrSize) / 2;
  const qy = by + (bh - qrSize) / 2 - 18;
  ctx.fillStyle = '#fff8ea';
  roundRect(ctx, qx - 10, qy - 10, qrSize + 20, qrSize + 20, 8);
  ctx.fill();
  ctx.save();
  ctx.translate(qx, qy);
  ctx.scale(qrSize / size, qrSize / size);
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(d));
  ctx.restore();
  ctx.fillStyle = ink2;
  ctx.font = `600 10px ${mono}`;
  ctx.textAlign = 'center';
  ctx.letterSpacing = '3px';
  ctx.fillText('SCAN AT THE GATE', sx + STUB / 2, qy + qrSize + 40);
  ctx.letterSpacing = '0px';
  ctx.font = `500 11px ${mono}`;
  ctx.fillText(ticket.serialNumber || '', sx + STUB / 2, qy + qrSize + 62, STUB - 30);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
};

export const downloadTicket = (ticket) => {
  const a = document.createElement('a');
  a.href = ticketPng(ticket);
  a.download = `${ticket.serialNumber || 'ticket'}.png`;
  a.click();
};

const icsStamp = (value) => {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}00Z`;
};

export const ticketIcs = (ticket) => {
  const event = ticket.event || {};
  const start = event.startTime ? new Date(event.startTime) : null;
  if (!start || Number.isNaN(start.getTime())) {
    return null;
  }
  const end = new Date(start.getTime() + (Number(event.durationMinutes) || 120) * 60000);
  const esc = (v) => String(v || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TicketTally//EN',
    'BEGIN:VEVENT',
    `UID:${ticket.serialNumber || ticket.id}@tickettally`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${esc(ticket.eventTitle || event.title || 'Event')}`,
    `LOCATION:${esc(event.venue)}`,
    `DESCRIPTION:${esc(
      `Seat ${ticket.seatLabel || ''} · ${ticket.tierName || (ticket.tier && ticket.tier.tierName) || ''} · ${
        ticket.serialNumber || ''
      }`
    )}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

export const downloadIcs = (ticket) => {
  const ics = ticketIcs(ticket);
  if (!ics) {
    return;
  }
  const a = document.createElement('a');
  a.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
  a.download = `${ticket.serialNumber || 'event'}.ics`;
  a.click();
};
