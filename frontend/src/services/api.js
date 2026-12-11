import axios from 'axios';

const apiHost =
  typeof window !== 'undefined' && window.location && window.location.hostname
    ? window.location.hostname
    : 'localhost';

const instance = typeof axios.create === 'function'
  ? axios.create({ baseURL: `http://${apiHost}:8082` })
  : axios;

const api = instance || axios;

if (api.interceptors && api.interceptors.request) {
  api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });
}

if (api.interceptors && api.interceptors.response) {
  api.interceptors.response.use(
    (response) => {
      const config = (response && response.config) || {};
      const method = String(config.method || 'get').toLowerCase();
      const url = String(config.url || '');
      if (method !== 'get' && url.indexOf('/api/purchase') !== -1) {
        if (typeof window !== 'undefined' && window.dispatchEvent) {
          window.dispatchEvent(new CustomEvent('tickettally:wallet'));
        }
      }
      return response;
    },
    (error) => {
      if (error && error.response && error.response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (typeof window !== 'undefined' && window.dispatchEvent) {
          window.dispatchEvent(new CustomEvent('tickettally:unauthorized'));
        }
      }
      if (error && (!error.response
          || error.code === 'ECONNREFUSED'
          || error.code === 'ECONNABORTED')) {
        error.isNetworkError = true;
        error.friendlyMessage = 'Network Failure';
      }
      return Promise.reject(error);
    }
  );
}

export default api;
