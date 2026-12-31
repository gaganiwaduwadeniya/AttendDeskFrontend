import { apiClient } from './client.js';

export async function fetchTodayAttendanceRequest() {
  const response = await apiClient.get('/attendance/today');
  return response.data.data;
}

export async function checkInRequest() {
  const response = await apiClient.post('/attendance/check-in');
  return response.data.data;
}

export async function checkOutRequest() {
  const response = await apiClient.post('/attendance/check-out');
  return response.data.data;
}

export async function fetchAttendanceHistoryRequest(month) {
  const response = await apiClient.get('/attendance/history', {
    params: month ? { month } : undefined,
  });
  return response.data.data;
}
