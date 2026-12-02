<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useOrdersStore } from '@/stores/orders'

const authStore = useAuthStore()
const cartStore = useCartStore()
const ordersStore = useOrdersStore()
const router = useRouter()
const loggingOut = ref(false)

onMounted(async () => {
  if (authStore.isAuthenticated && !authStore.user) {
    try {
      await authStore.fetchProfile()
    } catch {
      authStore.clearSession()
    }
  }
  if (authStore.isAuthenticated) {
    cartStore.fetchCart()
  }
})

const handleLogout = async () => {
  loggingOut.value = true
  try {
    await authStore.logout()
  } catch {
    // Si el token ya expiró, el interceptor se encarga del 401
  } finally {
    cartStore.clearCartLocal()
    ordersStore.clearOrders()
    loggingOut.value = false
    router.push({ name: 'login' })
  }
}
</script>

<template>
  <div class="site-shell">
    <header class="site-header">
      <RouterLink to="/" class="brand-logo">
        TEKKVIN<span>.</span>
      </RouterLink>

      <nav class="main-nav">
        <RouterLink to="/">Catálogo</RouterLink>
        <RouterLink to="/carrito">Carrito ({{ cartStore.totalItems }})</RouterLink>
        <RouterLink v-if="authStore.isAuthenticated" to="/pedidos">Mis pedidos</RouterLink>
      </nav>

      <div class="header-actions">
        <span class="header-caption">TECNOLOGÍA PARA TI</span>

        <template v-if="!authStore.isAuthenticated">
          <RouterLink to="/login" class="nav-auth-link">Iniciar sesión</RouterLink>
          <RouterLink to="/register" class="btn-nav-register">Registrarse</RouterLink>
        </template>

        <template v-else>
          <RouterLink :to="{ name: 'profile' }" class="nav-auth-link">
            Hola, {{ authStore.user?.first_name || authStore.user?.email || 'Mi Perfil' }}
          </RouterLink>
          <button
            type="button"
            class="btn-logout"
            :disabled="loggingOut"
            @click="handleLogout"
          >
            {{ loggingOut ? 'Saliendo...' : 'Cerrar sesión' }}
          </button>
        </template>
      </div>
    </header>

    <main class="main-wrapper">
      <RouterView />
    </main>

    <footer class="site-footer">
      <span class="footer-logo">TEKKVIN.</span>
      <span>Tu espacio de tecnología.</span>
    </footer>
  </div>
</template>

<style scoped>
.main-nav {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.main-wrapper {
  flex: 1;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 1.15rem;
}

.nav-auth-link {
  color: #eeeeee;
  font-weight: 600;
  font-size: 0.9rem;
  transition: color 0.2s;
}

.nav-auth-link:hover,
.nav-auth-link.router-link-active {
  color: #ff253f;
}

.btn-nav-register {
  background-color: var(--red, #e00025);
  color: #ffffff;
  padding: 0.45rem 0.95rem;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.88rem;
  transition: background-color 0.2s;
}

.btn-nav-register:hover {
  background-color: var(--red-hover, #b8001e);
}

.btn-logout {
  background-color: var(--red, #e00025);
  color: #ffffff;
  border: none;
  padding: 0.45rem 0.95rem;
  border-radius: 6px;
  font-size: 0.88rem;
  font-weight: 700;
  transition: background-color 0.2s;
}

.btn-logout:hover:not(:disabled) {
  background-color: var(--red-hover, #b8001e);
}

.btn-logout:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .header-caption {
    display: none;
  }
}
</style>