import { apiClient } from './client.js';

export async function fetchDashboardSummaryRequest() {
  const response = await apiClient.get('/dashboard/summary');
  return response.data.data;
}
