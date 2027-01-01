import { apiClient } from './client.js';

export async function listEmployeesRequest(params) {
  const response = await apiClient.get('/employees', { params });
  return response.data.data;
}

export async function getEmployeeRequest(id) {
  const response = await apiClient.get(`/employees/${id}`);
  return response.data.data;
}

export async function createEmployeeRequest(payload) {
  const response = await apiClient.post('/employees', payload);
  return response.data.data;
}

export async function updateEmployeeRequest(id, payload) {
  const response = await apiClient.patch(`/employees/${id}`, payload);
  return response.data.data;
}

export async function deactivateEmployeeRequest(id) {
  const response = await apiClient.patch(`/employees/${id}/deactivate`);
  return response.data.data;
}

export async function activateEmployeeRequest(id) {
  const response = await apiClient.patch(`/employees/${id}/activate`);
  return response.data.data;
}

export async function resetEmployeePasswordRequest(id) {
  const response = await apiClient.post(`/employees/${id}/reset-password`);
  return response.data.data;
}

export async function employeeOptionsRequest() {
  return (await apiClient.get('/employees/options')).data.data.items;
}
