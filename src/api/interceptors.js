import apiClient from '@/api/client';
import { useAuthStore } from '@/stores/auth';

// Endpoints donde un 401 NO significa "sesión expirada"
const PUBLIC_ENDPOINTS = ['/auth/login/', '/auth/register/'];

/**
 * Registra el manejo global de respuestas con error.
 * Se llama una sola vez desde main.js, cuando Pinia y el router ya están listos.
 */
export function setupInterceptors(router) {
  apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error.response?.status;
      const url = error.config?.url ?? '';
      const isPublicEndpoint = PUBLIC_ENDPOINTS.some((path) => url.includes(path));

      if (status === 401 && !isPublicEndpoint) {
        const auth = useAuthStore();

        // El token ya no sirve: se borra de Pinia y de localStorage.
        auth.clearSession();

        // Solo se redirige si el usuario está en una vista privada,
        const current = router.currentRoute.value;
        if (current.meta.requiresAuth && current.name !== 'login') {
          router.push({
            name: 'login',
            query: { redirect: current.fullPath, reason: 'expired' },
          });
        }
      }

      // Se vuelve a lanzar el error para que cada pantalla pueda mostrar su propio mensaje.
      return Promise.reject(error);
    },
  );
}