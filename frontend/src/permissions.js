const CAPABILITIES = {
  SYSTEM_ADMIN: [
    'analytics',
    'reports',
    'users',
    'gate',
    'events:write',
    'tickets:all',
    'tickets:manage',
    'tickets:buy',
  ],
  EVENT_ORGANIZER: [
    'analytics',
    'reports',
    'events:write',
    'tickets:manage',
    'tickets:buy',
  ],
  GATE_CONTROLLER: ['gate', 'tickets:buy'],
  TICKET_HOLDER: ['tickets:buy'],
};

export const can = (user, capability) => {
  if (!user || !user.role) {
    return false;
  }
  const granted = CAPABILITIES[user.role];
  return !!granted && granted.indexOf(capability) !== -1;
};

export default CAPABILITIES;
