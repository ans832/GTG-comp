import apiClient from './client';

export const authApi = {
  async login(payload) {
    const { data } = await apiClient.post('/auth/login', payload);
    return data.data.user;
  },
  async logout() {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },
  async me() {
    const { data } = await apiClient.get('/auth/me');
    return data.data.user;
  },
  async changePassword(payload) {
    const { data } = await apiClient.post('/auth/change-password', payload);
    return data;
  },
};
