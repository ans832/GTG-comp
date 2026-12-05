import apiClient from './client';

export const reportApi = {
  async fetchReport(reportKey, params = {}) {
    const { data } = await apiClient.get(`/reports/${reportKey}`, { params });
    return data.data.rows;
  },
  getCsvDownloadUrl(reportKey, params = {}) {
    const base = import.meta.env.VITE_API_BASE_URL || '/api';
    const qs = new URLSearchParams({ ...params, format: 'csv' });
    return `${base}/reports/${reportKey}?${qs.toString()}`;
  },
};
