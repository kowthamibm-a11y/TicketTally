const MANIFEST = 'tickettally:gate:manifest';
const QUEUE = 'tickettally:gate:queue';

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* storage full or blocked: offline mode simply will not persist */
  }
};

export const loadManifest = () => read(MANIFEST, null);

export const saveManifest = (rows) =>
  write(MANIFEST, {
    at: Date.now(),
    used: Object.fromEntries(rows.map((r) => [r.serialNumber, !!r.checkedIn])),
  });

export const clearManifest = () => localStorage.removeItem(MANIFEST);

export const queued = () => read(QUEUE, []);

export const clearQueue = () => write(QUEUE, []);

export const scanOffline = (serial) => {
  const m = loadManifest();
  if (!m || !(serial in m.used)) {
    return { status: 'DENIED', message: 'Access Denied', offline: true };
  }
  if (m.used[serial]) {
    return { status: 'DENIED', message: 'Already Used', offline: true };
  }
  m.used[serial] = true;
  write(MANIFEST, m);
  write(QUEUE, [...queued(), { serialNumber: serial, at: Date.now() }]);
  return { status: 'VALID', message: 'Valid Ticket (offline)', offline: true };
};
