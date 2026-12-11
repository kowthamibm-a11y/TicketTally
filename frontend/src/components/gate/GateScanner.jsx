import React, { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import jsQR from 'jsqr';
import { scanTicket, fetchGateLogs } from '../../store/slices/gateSlice';
import api from '../../services/api';
import {
  loadManifest,
  saveManifest,
  clearManifest,
  queued,
  clearQueue,
  scanOffline,
} from '../../offlineGate';

const GateScanner = () => {
  const dispatch = useDispatch();
  const [serialNumber, setSerialNumber] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [camera, setCamera] = useState(false);
  const videoRef = useRef(null);
  const [offline, setOffline] = useState(() => !!loadManifest());
  const [pending, setPending] = useState(() => queued().length);
  const [online, setOnline] = useState(navigator.onLine !== false);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  const syncQueue = async () => {
    const items = queued();
    for (const item of items) {
      // eslint-disable-next-line no-await-in-loop
      await dispatch(scanTicket({ serialNumber: item.serialNumber }));
    }
    clearQueue();
    setPending(0);
    dispatch(fetchGateLogs());
  };

  useEffect(() => {
    if (online && pending > 0) {
      syncQueue();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  const toggleOffline = async () => {
    if (offline) {
      if (pending > 0 && !window.confirm(`${pending} offline scan(s) not synced yet. Leave anyway?`)) {
        return;
      }
      clearManifest();
      setOffline(false);
      return;
    }
    try {
      const req = api.get('/api/gate/manifest');
      const res = await (req || Promise.resolve());
      if (res && Array.isArray(res.data)) {
        saveManifest(res.data);
        setOffline(true);
        setResult({ ok: true, text: `${res.data.length} tickets cached for offline use`, serial: '' });
      }
    } catch (err) {
      setResult({ ok: false, text: 'Could not download the ticket list', serial: '' });
    }
  };

  const handleScan = async (e, scanned) => {
    if (e) {
      e.preventDefault();
    }
    const serial = (scanned || serialNumber).trim();
    if (!serial) {
      return;
    }
    if (offline && (!online || !navigator.onLine)) {
      const local = scanOffline(serial);
      setPending(queued().length);
      setResult({ ok: local.status === 'VALID', text: local.message, serial });
      setSerialNumber('');
      return;
    }
    setScanning(true);
    const outcome = await dispatch(scanTicket({ serialNumber: serial }));
    setScanning(false);
    dispatch(fetchGateLogs());
    const data = outcome && outcome.payload;
    if (!data || outcome.type.endsWith('/rejected')) {
      setResult({ ok: false, text: 'Access Denied', serial });
      return;
    }
    const ok = data.status === 'VALID' || data.message === 'Valid Ticket';
    setResult({
      ok,
      text: data.message || (ok ? 'Valid Ticket' : 'Access Denied'),
      serial,
    });
    setSerialNumber('');
  };

  useEffect(() => {
    if (!camera) {
      return undefined;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCamera(false);
      setResult({
        ok: false,
        text: window.isSecureContext
          ? 'No camera available on this device'
          : 'Camera needs a secure page - open http://localhost via USB port forwarding, or allow this address in chrome://flags/#unsafely-treat-insecure-origin-as-secure',
        serial: '',
      });
      return undefined;
    }
    let stream;
    let timer;
    let live = true;
    const detector =
      'BarcodeDetector' in window
        ? new window.BarcodeDetector({ formats: ['qr_code'] })
        : null;
    const canvas = document.createElement('canvas');

    const decode = async (video) => {
      if (detector) {
        const codes = await detector.detect(video).catch(() => []);
        return codes.length ? codes[0].rawValue : null;
      }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(data, width, height);
      return code ? code.data : null;
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        if (!live) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        videoRef.current.srcObject = s;
        timer = setInterval(async () => {
          const video = videoRef.current;
          if (!video || video.readyState < 2) {
            return;
          }
          const value = await decode(video);
          if (value && live) {
            setCamera(false);
            handleScan(null, value);
          }
        }, 250);
      })
      .catch(() => {
        setCamera(false);
        setResult({ ok: false, text: 'Camera unavailable', serial: '' });
      });
    return () => {
      live = false;
      clearInterval(timer);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  return (
    <div className="gate-scanner">
      <h2>Gate Scanner</h2>
      <form onSubmit={handleScan}>
        <input
          type="text"
          name="serialNumber"
          aria-label="Ticket serial number"
          autoComplete="off"
          spellCheck={false}
          placeholder="Scan or enter serial number"
          value={serialNumber}
          onChange={(e) => {
            setSerialNumber(e.target.value);
            setResult(null);
          }}
        />
        <button
          type="submit"
          className="primary-btn"
          disabled={scanning || !serialNumber.trim()}
        >
          {scanning ? 'Scanning…' : 'Scan'}
        </button>
        <button
          type="button"
          className="ghost-btn scan-qr-btn"
          onClick={() => {
            setResult(null);
            setCamera((on) => !on);
          }}
        >
          {camera ? 'Close camera' : 'Scan QR'}
        </button>
      </form>
      <div className="gate-offline">
        <button type="button" className="ghost-btn" onClick={toggleOffline}>
          {offline ? 'Leave offline mode' : 'Prepare for offline'}
        </button>
        {offline && (
          <span className={`gate-net ${online ? 'is-online' : 'is-offline'}`}>
            {online ? 'Online' : 'Offline - scans queue locally'}
            {pending > 0 ? ` · ${pending} waiting to sync` : ''}
          </span>
        )}
      </div>
      {camera && (
        <video
          ref={videoRef}
          className="scan-video"
          autoPlay
          playsInline
          muted
        />
      )}
      {result && (
        <div
          role="status"
          aria-live="assertive"
          className={result.ok ? 'scan-valid' : 'scan-denied'}
        >
          {result.text}
          <span className="scan-serial">{result.serial}</span>
        </div>
      )}
    </div>
  );
};

export default GateScanner;
