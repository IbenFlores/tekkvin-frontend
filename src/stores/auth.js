import { defineStore } from 'pinia';
import apiClient from '@/api/client';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    user: null,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
  },

  actions: {
    setSession(data) {
      this.token = data.token;
      localStorage.setItem('token', data.token);
    },

    clearSession() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('token');
    },

    async register(payload) {
      const { data } = await apiClient.post('/auth/register/', payload);
      this.setSession(data);
      await this.fetchProfile();
      return data;
    },

    async login(credentials) {
      const { data } = await apiClient.post('/auth/login/', credentials);
      this.setSession(data);
      await this.fetchProfile();
      return data;
    },

    async fetchProfile() {
      if (!this.token) return null;
      const { data } = await apiClient.get('/auth/profile/');
      this.user = data;
      return data;
    },

    async logout() {
      try {
        if (this.token) {
          await apiClient.post('/auth/logout/');
        }
      } finally {
        this.clearSession();
      }
    },
  },
});