import apiClient from './client';

export const paymentApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/salary-payments', { params });
    return data.data.payments;
  },
  async record(payload) {
    const { data } = await apiClient.post('/salary-payments', payload);
    return data.data;
  },
  async correct(id, payload) {
    const { data } = await apiClient.post(`/salary-payments/${id}/correct`, payload);
    return data.data;
  },
};
