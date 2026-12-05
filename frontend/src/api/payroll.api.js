import apiClient from './client';

export const payrollApi = {
  async preview({ workerId, month }) {
    const { data } = await apiClient.get('/payrolls/preview', { params: { workerId, month } });
    return data.data;
  },
  async generate(payload) {
    const { data } = await apiClient.post('/payrolls/generate', payload);
    return data.data.payroll;
  },
  async list(params = {}) {
    const { data } = await apiClient.get('/payrolls', { params });
    return data.data.payrolls;
  },
  async getById(id) {
    const { data } = await apiClient.get(`/payrolls/${id}`);
    return data.data.payroll;
  },
  async approve(id) {
    const { data } = await apiClient.post(`/payrolls/${id}/approve`);
    return data.data.payroll;
  },
  async lock(id) {
    const { data } = await apiClient.post(`/payrolls/${id}/lock`);
    return data.data.payroll;
  },
  async reopen(id, reason) {
    const { data } = await apiClient.post(`/payrolls/${id}/reopen`, { reason });
    return data.data.payroll;
  },
};
