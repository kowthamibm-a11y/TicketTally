const RUNNING_HOURS = 3;

export const deriveLifecycle = (event, now = new Date()) => {
  if (!event) {
    return null;
  }

  const status = (event.status || '').toUpperCase();

  if (status === 'CANCELLED') {
    return { label: 'Cancelled', tone: 'cancelled' };
  }

  if (status === 'DRAFT') {
    return { label: 'Draft', tone: 'draft' };
  }

  if (!event.startTime) {
    return { label: 'Unscheduled', tone: 'draft' };
  }

  const start = new Date(event.startTime);

  if (Number.isNaN(start.getTime())) {
    return { label: 'Unscheduled', tone: 'draft' };
  }

  const end = new Date(start.getTime() + RUNNING_HOURS * 60 * 60 * 1000);

  if (now >= end) {
    return { label: 'Ended', tone: 'ended' };
  }

  if (now >= start) {
    return { label: 'Ongoing', tone: 'ongoing' };
  }

  return { label: 'Upcoming', tone: 'upcoming' };
};

export const deriveAvailability = (event) => {
  if (!event || event.totalRemaining == null) {
    return null;
  }

  if (event.soldOut || event.totalRemaining === 0) {
    return { label: 'Sold out', tone: 'soldout' };
  }

  const capacity = event.totalCapacity || 0;
  const threshold = capacity > 0 ? Math.max(1, Math.round(capacity * 0.1)) : 0;

  if (threshold && event.totalRemaining <= threshold) {
    return {
      label: `Only ${event.totalRemaining} left`,
      tone: 'limited',
    };
  }

  return { label: `${event.totalRemaining} available`, tone: 'available' };
};

export const EVENT_STATES = [
  'Upcoming',
  'Ongoing',
  'Ended',
  'Sold out',
  'Draft',
  'Cancelled',
];

export const matchesState = (event, wanted, now = new Date()) => {
  if (!wanted) {
    return true;
  }

  const lifecycle = deriveLifecycle(event, now);
  const availability = deriveAvailability(event);

  if (wanted === 'Sold out') {
    return !!availability && availability.tone === 'soldout';
  }

  return !!lifecycle && lifecycle.label === wanted;
};
