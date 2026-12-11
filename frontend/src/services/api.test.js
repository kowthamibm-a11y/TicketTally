jest.mock('axios', () => require('../mocks/axios').default);

import mockAxios from '../mocks/axios';
import './api';

const onFulfilled = mockAxios.interceptors.response.use.mock.calls[0][0];
const onRejected = mockAxios.interceptors.response.use.mock.calls[0][1];
const onRequest = mockAxios.interceptors.request.use.mock.calls[0][0];

const walletSpy = jest.fn();

beforeEach(() => {
  walletSpy.mockClear();
  localStorage.clear();
  window.addEventListener('tickettally:wallet', walletSpy);
});

afterEach(() => {
  window.removeEventListener('tickettally:wallet', walletSpy);
});

const respond = (method, url) => onFulfilled({ config: { method, url } });

test('a purchase announces that the wallet moved', () => {
  respond('post', '/api/purchase/batch');
  expect(walletSpy).toHaveBeenCalledTimes(1);
});

test('a cancellation announces it too', () => {
  respond('delete', '/api/purchase/42');
  expect(walletSpy).toHaveBeenCalledTimes(1);
});

test('reading tickets does not announce a wallet change', () => {
  respond('get', '/api/purchase/my');
  expect(walletSpy).not.toHaveBeenCalled();
});

test('unrelated writes do not announce a wallet change', () => {
  respond('post', '/api/auth/login');
  respond('post', '/api/events');
  expect(walletSpy).not.toHaveBeenCalled();
});

test('a response with no config does not throw', () => {
  expect(() => onFulfilled({})).not.toThrow();
  expect(walletSpy).not.toHaveBeenCalled();
});

test('the request interceptor attaches a bearer token when one is stored', () => {
  localStorage.setItem('token', 'abc123');
  const config = onRequest({});
  expect(config.headers.Authorization).toBe('Bearer abc123');
});

test('no token means no Authorization header', () => {
  const config = onRequest({ headers: {} });
  expect(config.headers.Authorization).toBeUndefined();
});

test('a 401 clears the session and raises the unauthorized event', async () => {
  const kicked = jest.fn();
  window.addEventListener('tickettally:unauthorized', kicked);
  localStorage.setItem('token', 'abc123');
  localStorage.setItem('user', '{"id":1}');

  await expect(onRejected({ response: { status: 401 } })).rejects.toBeTruthy();

  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
  expect(kicked).toHaveBeenCalled();
  window.removeEventListener('tickettally:unauthorized', kicked);
});

test('a connection failure is tagged with a readable message', async () => {
  const err = { code: 'ECONNREFUSED' };
  await expect(onRejected(err)).rejects.toBe(err);
  expect(err.isNetworkError).toBe(true);
  expect(err.friendlyMessage).toBe('Network Failure');
});
