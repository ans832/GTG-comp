import apiClient from './client';

export const advanceApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/advances', { params });
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post('/advances', payload);
    return data.data.advance;
  },
};
