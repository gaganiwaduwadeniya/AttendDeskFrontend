import { apiClient } from './client.js';

export async function fetchAttendanceReportRequest({ employeeId, month }) {
  const response = await apiClient.get('/reports/attendance', {
    params: { employeeId, month },
  });
  return response.data.data;
}

export async function fetchReportSummaryRequest(month) {
  const response = await apiClient.get('/reports/summary', {
    params: month ? { month } : undefined,
  });
  return response.data.data;
}

export async function exportAttendanceReportRequest({ employeeId, month, format }) {
  const response = await apiClient.get('/reports/attendance/export', {
    params: { employeeId, month, format },
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fallbackName = `attendance-${month}.${format}`;
  const filename = match?.[1] || fallbackName;

  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}
