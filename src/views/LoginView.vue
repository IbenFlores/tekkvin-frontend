<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import RecaptchaWidget from '@/components/RecaptchaWidget.vue'

const router = useRouter()
const authStore = useAuthStore()

const form = ref({
  email: '',
  password: '',
})

const captchaToken = ref('')
const recaptchaRef = ref(null)
const loading = ref(false)
const errorMessage = ref('')

const handleLogin = async () => {
  errorMessage.value = ''

  if (!captchaToken.value) {
    errorMessage.value = 'Por favor, completa la verificación CAPTCHA antes de continuar.'
    return
  }

  loading.value = true

  try {
    await authStore.login({
      email: form.value.email,
      password: form.value.password,
      captcha_token: captchaToken.value,
    })
    router.push('/')
  } catch (error) {
    recaptchaRef.value?.reset()
    captchaToken.value = ''
    const data = error.response?.data
    if (data?.captcha_token) {
      errorMessage.value = Array.isArray(data.captcha_token) ? data.captcha_token[0] : data.captcha_token
    } else if (data?.non_field_errors) {
      errorMessage.value = data.non_field_errors[0]
    } else if (data?.detail) {
      errorMessage.value = data.detail
    } else if (data?.email) {
      errorMessage.value = data.email[0]
    } else {
      errorMessage.value = 'No se pudo iniciar sesión. Verifica tus credenciales o la conexión.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="auth-container">
    <div class="auth-card">
      <h1>Iniciar sesión</h1>
      <p class="subtitle">Ingresa a tu cuenta de TEKKVIN</p>

      <div v-if="errorMessage" class="alert-error">
        {{ errorMessage }}
      </div>

      <form @submit.prevent="handleLogin" class="auth-form">
        <div class="form-group">
          <label for="email">Correo electrónico</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            placeholder="ejemplo@correo.com"
            required
          />
        </div>

        <div class="form-group">
          <label for="password">Contraseña</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            placeholder="••••••••"
            required
          />
        </div>

        <RecaptchaWidget
          ref="recaptchaRef"
          @verified="(token) => (captchaToken = token)"
          @expired="() => (captchaToken = '')"
        />

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Ingresando...' : 'Ingresar' }}
        </button>
      </form>

      <p class="auth-footer">
        ¿No tienes cuenta?
        <RouterLink to="/register">Regístrate aquí</RouterLink>
      </p>
    </div>
  </section>
</template>

<style scoped>
.auth-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 75vh;
  padding: 1.5rem;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  padding: 2rem;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  color: #0f052d;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

h1 {
  margin: 0 0 0.25rem;
  font-size: 1.6rem;
  font-weight: 700;
}

.subtitle {
  margin: 0 0 1.5rem;
  color: #64748b;
  font-size: 0.95rem;
}

.alert-error {
  background-color: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 1.25rem;
  font-size: 0.9rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #0c041a;
}

input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.65rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.2s;
}

input:focus {
  border-color: #2563eb;
}

.btn-primary {
  margin-top: 0.5rem;
  padding: 0.75rem;
  background-color: #eb3f25;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary:hover:not(:disabled) {
  background-color: #c82d16;
}

.btn-primary:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.auth-footer {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 0.9rem;
  color: #475569;
}

.auth-footer a {
  color: #2563eb;
  font-weight: 600;
  text-decoration: none;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>
