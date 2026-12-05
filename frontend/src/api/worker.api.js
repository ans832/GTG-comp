import apiClient from './client';

export const workerApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/workers', { params });
    return data.data;
  },
  async getById(id) {
    const { data } = await apiClient.get(`/workers/${id}`);
    return data.data.worker;
  },
  async create(payload) {
    const { data } = await apiClient.post('/workers', payload);
    return data.data.worker;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/workers/${id}`, payload);
    return data.data.worker;
  },
  async toggleStatus(id, payload) {
    const { data } = await apiClient.patch(`/workers/${id}/status`, payload);
    return data.data.worker;
  },
  async resetPassword(id, newPassword) {
    const { data } = await apiClient.post(`/workers/${id}/reset-password`, { newPassword });
    return data;
  },
};
