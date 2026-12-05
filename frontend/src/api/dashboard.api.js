import apiClient from './client';

export const dashboardApi = {
  async getAdmin() {
    const { data } = await apiClient.get('/dashboard/admin');
    return data.data;
  },
  async getWorker(month) {
    const { data } = await apiClient.get('/dashboard/worker', {
      params: month ? { month } : {},
    });
    return data.data;
  },
};
