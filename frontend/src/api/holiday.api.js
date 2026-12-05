import apiClient from './client';

export const holidayApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/holidays', { params });
    return data.data.holidays;
  },
  async create(payload) {
    const { data } = await apiClient.post('/holidays', payload);
    return data.data.holiday;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/holidays/${id}`, payload);
    return data.data.holiday;
  },
  async remove(id) {
    const { data } = await apiClient.delete(`/holidays/${id}`);
    return data;
  },
};
