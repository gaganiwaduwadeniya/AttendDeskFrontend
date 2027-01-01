import { apiClient } from './client.js';

export async function loginRequest(credentials) {
  const response = await apiClient.post('/auth/login', credentials);
  return response.data.data;
}

export async function logoutRequest() {
  const response = await apiClient.post('/auth/logout');
  return response.data.data;
}

export async function fetchMeRequest() {
  const response = await apiClient.get('/auth/me');
  return response.data.data;
}

export async function changePasswordRequest(payload) {
  const response = await apiClient.post('/auth/change-password', payload);
  return response.data.data;
}

export async function setupPasswordRequest(payload) {
  return (await apiClient.post('/auth/setup-password', payload)).data.data;
}
