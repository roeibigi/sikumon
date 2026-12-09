import { api } from './client.js';

export const inquiriesApi = {
  create: (data) => api('/inquiries', { method: 'POST', body: data }),
  list: (status) => api(`/inquiries${status ? `?status=${status}` : ''}`),
  updateStatus: (id, status) => api(`/inquiries/${id}`, { method: 'PUT', body: { status } }),
};
