import apiClient from './client';

export const attendanceApi = {
  async getDaily(date) {
    const { data } = await apiClient.get('/attendance/daily', { params: { date } });
    return data.data;
  },
  async getMonthly({ month, workerId }) {
    const params = { month };
    if (workerId) params.workerId = workerId;
    const { data } = await apiClient.get('/attendance/monthly', { params });
    return data.data;
  },
  async mark(payload) {
    const { data } = await apiClient.post('/attendance', payload);
    return data.data.attendance;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/attendance/${id}`, payload);
    return data.data.attendance;
  },
  async unmark(id) {
    const { data } = await apiClient.delete(`/attendance/${id}`);
    return data;
  },
  async bulkMark(payload) {
    const { data } = await apiClient.post('/attendance/bulk', payload);
    return data.data.records;
  },
  async getAuditHistory(id) {
    const { data } = await apiClient.get(`/attendance/${id}/audit`);
    return data.data.logs;
  },
};
