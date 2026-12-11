import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import GateScanner from './GateScanner';
import jsQR from 'jsqr';
import api from '../../services/api';

jest.mock('../../services/api', () => ({ post: jest.fn() }));
jest.mock('jsqr', () => jest.fn());

const renderScanner = () =>
  render(
    <Provider store={configureStore({ reducer: { gate: (s = {}) => s } })}>
      <GateScanner />
    </Provider>
  );

const stopTrack = jest.fn();

beforeEach(() => {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: jest.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }),
    },
  });
  window.HTMLMediaElement.prototype.play = () => Promise.resolve();
  delete window.BarcodeDetector;
  api.post.mockResolvedValue({ data: { status: 'VALID', message: 'Valid Ticket' } });
});

test('falls back to jsQR when the browser has no BarcodeDetector', async () => {
  jsQR.mockReturnValue({ data: 'TKT-JS-2' });
  Object.defineProperty(window.HTMLMediaElement.prototype, 'readyState', { get: () => 4 });
  window.HTMLCanvasElement.prototype.getContext = () => ({
    drawImage: () => {},
    getImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
  });
  renderScanner();
  fireEvent.click(screen.getByRole('button', { name: 'Scan QR' }));
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith('/api/gate/scan?serialNumber=TKT-JS-2')
  );
});

test('camera decodes a QR and submits the serial to the gate', async () => {
  window.BarcodeDetector = function BarcodeDetector() {
    this.detect = jest.fn().mockResolvedValue([{ rawValue: 'TKT-QR-1' }]);
  };
  Object.defineProperty(window.HTMLMediaElement.prototype, 'readyState', { get: () => 4 });
  renderScanner();
  fireEvent.click(screen.getByRole('button', { name: 'Scan QR' }));
  expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
    video: { facingMode: 'environment' },
  });
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith('/api/gate/scan?serialNumber=TKT-QR-1')
  );
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Valid Ticket'));
  expect(stopTrack).toHaveBeenCalled();
});
