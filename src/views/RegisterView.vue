<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import RecaptchaWidget from '@/components/RecaptchaWidget.vue'

const router = useRouter()
const authStore = useAuthStore()

const form = ref({
  first_name: '',
  last_name: '',
  email: '',
  password: '',
})

const captchaToken = ref('')
const recaptchaRef = ref(null)
const loading = ref(false)
const errors = ref([])

const handleRegister = async () => {
  errors.value = []

  if (!captchaToken.value) {
    errors.value = ['Por favor, completa la verificación CAPTCHA antes de registrarte.']
    return
  }

  loading.value = true

  try {
    await authStore.register({
      first_name: form.value.first_name.trim(),
      last_name: form.value.last_name.trim(),
      email: form.value.email.trim(),
      password: form.value.password,
      captcha_token: captchaToken.value,
    })
    router.push('/')
  } catch (error) {
    recaptchaRef.value?.reset()
    captchaToken.value = ''
    const data = error.response?.data
    if (data && typeof data === 'object') {
      const collected = []
      for (const [, messages] of Object.entries(data)) {
        if (Array.isArray(messages)) {
          collected.push(...messages)
        } else if (typeof messages === 'string') {
          collected.push(messages)
        }
      }
      errors.value = collected.length
        ? collected
        : ['No se pudo completar el registro.']
    } else {
      errors.value = ['Error de conexión con el servidor.']
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="auth-container">
    <div class="auth-card">
      <h1>Crear cuenta</h1>
      <p class="subtitle">Regístrate en TEKKVIN para empezar a comprar</p>

      <div v-if="errors.length" class="alert-error">
        <ul>
          <li v-for="(err, index) in errors" :key="index">{{ err }}</li>
        </ul>
      </div>

      <form @submit.prevent="handleRegister" class="auth-form">
        <div class="form-row">
          <div class="form-group">
            <label for="first_name">Nombres</label>
            <input
              id="first_name"
              v-model="form.first_name"
              type="text"
              placeholder="Ana"
              required
            />
          </div>

          <div class="form-group">
            <label for="last_name">Apellidos</label>
            <input
              id="last_name"
              v-model="form.last_name"
              type="text"
              placeholder="Torres"
              required
            />
          </div>
        </div>

        <div class="form-group">
          <label for="email">Correo electrónico</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            placeholder="ana@example.com"
            required
          />
        </div>

        <div class="form-group">
          <label for="password">Contraseña</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            placeholder="Mínimo 8 caracteres, no común"
            required
          />
          <small class="hint">Usa al menos 8 caracteres combinando letras, números o símbolos.</small>
        </div>

        <RecaptchaWidget
          ref="recaptchaRef"
          @verified="(token) => (captchaToken = token)"
          @expired="() => (captchaToken = '')"
        />

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? 'Registrando...' : 'Registrarme' }}
        </button>
      </form>

      <p class="auth-footer">
        ¿Ya tienes una cuenta?
        <RouterLink to="/login">Inicia sesión</RouterLink>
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
  max-width: 460px;
  padding: 2rem;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  color: #1e293b;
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

.alert-error ul {
  margin: 0;
  padding-left: 1.2rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}

@media (max-width: 480px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #334155;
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

.hint {
  font-size: 0.78rem;
  color: #64748b;
}

.btn-primary {
  margin-top: 0.5rem;
  padding: 0.75rem;
  background-color: #2563eb;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary:hover:not(:disabled) {
  background-color: #1d4ed8;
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
