// assets/js/auth.js
// Auth utilities: login, register, logout, token handling

import { request } from './api.js';

export const Auth = {
  login: async (email, password) => {
    const data = await request('POST', '/api/auth/login', { email, password });
    if (data && data.token) {
      localStorage.setItem('jwt', data.token);
      return data;
    }
    throw new Error('Login failed');
  },

  register: async (payload) => {
    // payload should match backend DTO (patient or doctor fields)
    const data = await request('POST', '/api/auth/register', payload);
    return data;
  },

  logout: () => {
    localStorage.removeItem('jwt');
    // optional call to backend logout endpoint
    fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('jwt')}` } })
      .catch(() => {});
  },

  getToken: () => localStorage.getItem('jwt'),
  isAuthenticated: () => !!localStorage.getItem('jwt'),
};
