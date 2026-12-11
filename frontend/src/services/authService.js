import api from './api';

const authService = {
  async login(credentials) {
    const response = await api.post('/api/auth/login', credentials);
    const data = response && response.data;
    if (data) {
      localStorage.setItem('user', JSON.stringify(data));
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
    }
    return data;
  },

  logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  },
};

export default authService;
