<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

// Aviso cuando el usuario llega aquí porque su sesión expiró (401)
const sessionExpired = computed(() => route.query.reason === 'expired')

// Solo se acepta una ruta interna (empieza con "/" pero no con "//"),
// así nadie puede usar ?redirect=https://sitio-malo.com
function getSafeRedirect() {
  const target = route.query.redirect
  if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
    return target
  }
  return { name: 'profile' }
}

async function handleSubmit() {
  errorMessage.value = ''
  loading.value = true
  try {
    await auth.login({ email: email.value, password: password.value })
    router.push(getSafeRedirect())
  } catch (error) {
    const data = error.response?.data
    errorMessage.value =
      data?.non_field_errors?.[0] ||
      data?.detail ||
      (error.response ? 'No se pudo iniciar sesión.' : 'No se pudo conectar con el servidor.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="login">
    <h1>Iniciar sesión</h1>

    <p v-if="sessionExpired" class="login__notice" role="status">
      Tu sesión expiró. Inicia sesión nuevamente.
    </p>

    <form class="login__form" @submit.prevent="handleSubmit">
      <label>
        Correo electrónico
        <input v-model.trim="email" type="email" autocomplete="email" required />
      </label>

      <label>
        Contraseña
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>

      <p v-if="errorMessage" class="login__error" role="alert">{{ errorMessage }}</p>

      <button type="submit" :disabled="loading">
        {{ loading ? 'Ingresando…' : 'Ingresar' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.login__form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 22rem;
  margin-top: 1rem;
}

.login__form label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-weight: 600;
}

.login__form input {
  padding: 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
}

.login__notice {
  color: #b9770e;
}

.login__error {
  color: #c0392b;
}
</style>