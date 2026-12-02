<script setup>
import { ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const router = useRouter()
const loggingOut = ref(false)

const handleLogout = async () => {
  loggingOut.value = true
  try {
    await authStore.logout()
    router.push('/login')
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <header class="navbar">
    <div class="navbar-brand">
      <RouterLink to="/" class="brand-link">TEKKVIN</RouterLink>
    </div>

    <nav class="navbar-links">
      <RouterLink to="/">Inicio</RouterLink>

      <template v-if="!authStore.isAuthenticated">
        <RouterLink to="/login">Iniciar sesión</RouterLink>
        <RouterLink to="/register" class="btn-nav-register">Registrarse</RouterLink>
      </template>

      <template v-else>
        <span class="user-greeting">
          Hola, {{ authStore.user?.first_name || authStore.user?.email || 'Usuario' }}
        </span>
        <button
          type="button"
          class="btn-logout"
          :disabled="loggingOut"
          @click="handleLogout"
        >
          {{ loggingOut ? 'Saliendo...' : 'Cerrar sesión' }}
        </button>
      </template>
    </nav>
  </header>

  <main class="main-content">
    <RouterView />
  </main>
</template>

<style scoped>
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background-color: #000000;
  color: #f8fafc;
  border-bottom: 1px solid #1e293b;
}

.brand-link {
  font-size: 1.35rem;
  font-weight: 800;
  color: #ffffff;
  text-decoration: none;
  letter-spacing: 0.5px;
}

.navbar-links {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.navbar-links a {
  color: #cbd5e1;
  text-decoration: none;
  font-weight: 500;
  font-size: 0.95rem;
  transition: color 0.2s;
}

.navbar-links a:hover,
.navbar-links a.router-link-exact-active {
  color: #ffffff;
}

.btn-nav-register {
  background-color: #eb4d25;
  color: #ffffff !important;
  padding: 0.45rem 0.95rem;
  border-radius: 6px;
}

.btn-nav-register:hover {
  background-color: #1d4ed8;
}

.user-greeting {
  font-size: 0.9rem;
  color: #93c5fd;
  font-weight: 500;
}

.btn-logout {
  background-color: #dc2626;
  color: #ffffff;
  border: none;
  padding: 0.45rem 0.95rem;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-logout:hover:not(:disabled) {
  background-color: #b91c1c;
}

.btn-logout:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.main-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
}
</style>
