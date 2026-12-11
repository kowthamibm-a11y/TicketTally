import { qrPath, ticketFields } from './ticket';

test('qrPath encodes a serial into a square module grid', () => {
  const { size, d } = qrPath('TKT-ABC123');
  expect(size).toBe(21);
  expect(d.startsWith('M0 0h1v1h-1z')).toBe(true);
  expect(qrPath('TKT-ABC123').d).toBe(d);
  expect(qrPath('TKT-XYZ999').d).not.toBe(d);
});

test('ticketFields pulls every detail off a nested ticket', () => {
  const fields = Object.fromEntries(
    ticketFields({
      serialNumber: 'TKT-1',
      seatLabel: 'A1',
      purchaseTime: '2026-09-10T10:00:00',
      event: { title: 'Gig', venue: 'Arena', startTime: '2026-09-15T19:30:00' },
      tier: { tierName: 'VIP', price: 150 },
      holder: { fullName: 'Kowtham' },
    })
  );
  expect(fields.Event).toBe('Gig');
  expect(fields.Venue).toBe('Arena');
  expect(fields.Tier).toBe('VIP');
  expect(fields.Seat).toBe('A1');
  expect(fields.Price).toBe('₹150.00');
  expect(fields.Holder).toBe('Kowtham');
  expect(fields.Status).toBe('Valid');
  expect(fields.When).toContain('2026');
});
