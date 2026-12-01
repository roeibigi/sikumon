import { api } from './client.js';

export const authApi = {
  me: () => api('/auth/me'),
  login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }),
  register: (fullName, email, password) =>
    api('/auth/register', { method: 'POST', body: { fullName, email, password } }),
  logout: () => api('/auth/logout', { method: 'POST' }),
};
