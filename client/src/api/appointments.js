import { api } from './client.js';

export const appointmentsApi = {
  freeSlots: (date) => api(`/appointments/slots?date=${date}`),
  list: (date) => api(`/appointments${date ? `?date=${date}` : ''}`),
  get: (id) => api(`/appointments/${id}`),
  create: (startAt) => api('/appointments', { method: 'POST', body: { startAt } }),
  move: (id, startAt) => api(`/appointments/${id}`, { method: 'PUT', body: { startAt } }),
  cancel: (id) => api(`/appointments/${id}/cancel`, { method: 'PATCH' }),
};
