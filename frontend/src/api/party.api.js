import apiClient from './client';

export const partyApi = {
  async list(params = {}) {
    const { data } = await apiClient.get('/parties', { params });
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post('/parties', payload);
    return data.data.party;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/parties/${id}`, payload);
    return data.data.party;
  },
  async getLedger(id, params = {}) {
    const { data } = await apiClient.get(`/parties/${id}/ledger`, { params });
    return data.data;
  },
  async recordSupply(id, payload) {
    const { data } = await apiClient.post(`/parties/${id}/supplies`, payload);
    return data.data;
  },
  async recordPayment(id, payload) {
    const { data } = await apiClient.post(`/parties/${id}/payments`, payload);
    return data.data;
  },
};
