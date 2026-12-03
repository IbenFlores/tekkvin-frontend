<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const errorMessage = ref('')

// Nombre completo para el encabezado (si no hay nombre, se usa el correo)
const fullName = computed(() => {
  const user = auth.user ?? {}
  const name = `${user.first_name || ''} ${user.last_name || ''}`.trim()
  return name || user.email || 'Usuario'
})

// Letra inicial para el avatar circular
const initial = computed(() => fullName.value.charAt(0).toUpperCase())

// Datos que se muestran: etiqueta + valor (o un texto alternativo si viene vacío/null)
const fields = computed(() => {
  const user = auth.user ?? {}
  return [
    { label: 'Nombre', value: user.first_name || '—' },
    { label: 'Apellido', value: user.last_name || '—' },
    { label: 'Correo electrónico', value: user.email || '—' },
    { label: 'Rol', value: user.role || 'Sin rol asignado' },
    { label: 'ID de cliente', value: user.customer_id ?? 'Sin cliente asociado' },
  ]
})

async function loadProfile() {
  loading.value = true
  errorMessage.value = ''

  try {
    await auth.fetchProfile()
  } catch (error) {
    // Si fue un 401, el interceptor global ya limpió la sesión y redirigió a /login.
    if (error.response?.status !== 401) {
      errorMessage.value = 'No se pudo cargar tu perfil. Intenta de nuevo más tarde.'
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadProfile)
</script>

<template>
  <main class="detail-page">
    <button class="back-link" @click="router.push('/')">
      ← Volver al catálogo
    </button>

    <!-- ESTADO DE CARGA -->
    <div v-if="loading" class="state-panel">
      <div class="loader"></div>
      <p>Cargando datos...</p>
    </div>

    <!-- ESTADO DE ERROR -->
    <div v-else-if="errorMessage" class="state-panel error-panel" role="alert">
      <h2>No se pudo cargar tu perfil</h2>
      <p>{{ errorMessage }}</p>
      <button class="primary-button" @click="loadProfile">
        Intentar nuevamente
      </button>
    </div>

    <!-- PERFIL -->
    <template v-else-if="auth.user">
      <!-- Portada oscura, igual que la del catálogo -->
      <section class="profile-hero">
        <div class="profile-avatar">{{ initial }}</div>

        <div class="profile-hero-text">
          <p class="eyebrow">MI CUENTA · TEKKVIN</p>
          <h1>{{ fullName }}</h1>
          <p class="profile-email">{{ auth.user.email }}</p>
        </div>

        <span class="profile-role">
          {{ auth.user.role || 'Sin rol' }}
        </span>
      </section>

      <!-- Datos de la cuenta -->
      <section class="profile-card">
        <p class="eyebrow">INFORMACIÓN PERSONAL</p>
        <h2>Datos de tu cuenta</h2>

        <dl class="profile-list">
          <div v-for="field in fields" :key="field.label" class="profile-row">
            <dt>{{ field.label }}</dt>
            <dd>{{ field.value }}</dd>
          </div>
        </dl>
      </section>
    </template>
  </main>
</template>

<style scoped>
/* Portada oscura (mismo degradado negro/rojo de .catalog-hero) */
.profile-hero {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 36px 6%;
  margin-bottom: 22px;
  border-radius: 15px;
  background:
    radial-gradient(circle at 85% 50%, rgba(224, 0, 37, 0.25), transparent 35%),
    linear-gradient(120deg, #050505, #202020);
  color: var(--white);
}

.profile-avatar {
  flex: 0 0 auto;
  width: 84px;
  height: 84px;
  display: grid;
  place-items: center;
  border: 2px solid var(--red);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  font-size: 2.2rem;
  font-weight: 900;
}

.profile-hero-text {
  min-width: 0;
  flex: 1;
}

.profile-hero .eyebrow {
  color: #ff334c;
  margin-bottom: 8px;
}

.profile-hero h1 {
  margin: 0;
  font-size: clamp(1.6rem, 3.5vw, 2.4rem);
  font-weight: 850;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.profile-email {
  margin: 8px 0 0;
  color: #c5c5c5;
  overflow-wrap: anywhere;
}

.profile-role {
  flex: 0 0 auto;
  padding: 6px 14px;
  border: 1px solid rgba(224, 0, 37, 0.6);
  border-radius: 20px;
  background: rgba(224, 0, 37, 0.15);
  color: #ff6b7d;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

/* Tarjeta blanca con los datos (mismo estilo que .detail-card) */
.profile-card {
  margin-bottom: 65px;
  padding: 34px;
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: 14px;
}

.profile-card h2 {
  margin: 0 0 18px;
  font-size: 1.5rem;
  color: var(--black);
}

.profile-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 40px;
  margin: 0;
}

.profile-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 0;
  border-bottom: 1px solid #f0f0f0;
}

.profile-row dt {
  color: #818181;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.profile-row dd {
  margin: 0;
  color: #252525;
  font-size: 1rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}

@media (max-width: 680px) {
  .profile-hero {
    flex-direction: column;
    align-items: flex-start;
    padding: 28px 22px;
  }

  .profile-card {
    padding: 20px;
  }

  .profile-list {
    grid-template-columns: 1fr;
  }
}
</style>
