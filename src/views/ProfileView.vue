<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import apiClient from '@/api/client'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const errorMessage = ref('')
const loginLogs = ref([])
const logsLoading = ref(false)
const roleFilter = ref('ALL')

const fullName = computed(() => {
  const user = auth.user ?? {}
  const name = `${user.first_name || ''} ${user.last_name || ''}`.trim()
  return name || user.email || 'Usuario'
})

const initial = computed(() => fullName.value.charAt(0).toUpperCase())

const isStaffOrAdmin = computed(() => {
  const role = (auth.user?.role || '').toLowerCase()
  return ['administrador', 'empleado', 'admin'].includes(role)
})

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

const availableRoles = computed(() => {
  const roles = new Set(loginLogs.value.map((item) => item.role_name).filter(Boolean))
  return ['ALL', ...Array.from(roles)]
})

const filteredLogs = computed(() => {
  if (roleFilter.value === 'ALL') return loginLogs.value
  return loginLogs.value.filter((item) => item.role_name === roleFilter.value)
})

function formatDateTime(isoString) {
  if (!isoString) return '—'
  return new Date(isoString).toLocaleString('es-PE', {
    dateStyle: 'short',
    timeStyle: 'medium',
  })
}

async function loadLoginLogs() {
  logsLoading.value = true
  try {
    const { data } = await apiClient.get('/auth/login-logs/')
    loginLogs.value = Array.isArray(data) ? data : (data.results ?? [])
  } catch {
    loginLogs.value = []
  } finally {
    logsLoading.value = false
  }
}

async function loadProfile() {
  loading.value = true
  errorMessage.value = ''

  try {
    await auth.fetchProfile()
    await loadLoginLogs()
  } catch (error) {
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

    <div v-if="loading" class="state-panel">
      <div class="loader"></div>
      <p>Cargando datos...</p>
    </div>

    <div v-else-if="errorMessage" class="state-panel error-panel" role="alert">
      <h2>No se pudo cargar tu perfil</h2>
      <p>{{ errorMessage }}</p>
      <button class="primary-button" @click="loadProfile">
        Intentar nuevamente
      </button>
    </div>

    <template v-else-if="auth.user">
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

      <section class="profile-card">
        <div class="logs-header">
          <div>
            <p class="eyebrow">AUDITORÍA DE SEGURIDAD · F06</p>
            <h2>
              {{
                isStaffOrAdmin
                  ? 'Registro de inicios de sesión (Todos los roles)'
                  : 'Historial de inicios de sesión'
              }}
            </h2>
          </div>

          <div v-if="isStaffOrAdmin && availableRoles.length > 1" class="logs-filter">
            <label for="role-filter">Filtrar por rol:</label>
            <select id="role-filter" v-model="roleFilter">
              <option value="ALL">Todos ({{ loginLogs.length }})</option>
              <option v-for="role in availableRoles.slice(1)" :key="role" :value="role">
                {{ role }}
              </option>
            </select>
          </div>
        </div>

        <p v-if="logsLoading" class="logs-empty">Cargando registros de acceso...</p>
        <p v-else-if="!filteredLogs.length" class="logs-empty">
          Aún no hay inicios de sesión registrados.
        </p>

        <div v-else class="table-scroll">
          <table class="logs-table">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Usuario / Correo</th>
                <th>Rol</th>
                <th>Canal</th>
                <th>Estado</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="log in filteredLogs" :key="log.id">
                <td>{{ formatDateTime(log.login_at) }}</td>
                <td>
                  <strong>{{ log.full_name }}</strong>
                  <div class="log-email">{{ log.email_attempted }}</div>
                </td>
                <td>
                  <span class="badge-role">{{ log.role_name }}</span>
                </td>
                <td>{{ log.channel === 'DJANGO_ADMIN' ? 'Panel Admin' : 'Tienda Web' }}</td>
                <td>
                  <span
                    class="badge-status"
                    :class="log.status === 'SUCCESS' ? 'status-ok' : 'status-fail'"
                  >
                    {{ log.status === 'SUCCESS' ? 'Exitoso' : 'Fallido' }}
                  </span>
                </td>
                <td class="mono">{{ log.ip_address || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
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

.profile-card {
  margin-bottom: 28px;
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

.logs-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
}

.logs-header h2 {
  margin-bottom: 0;
}

.logs-filter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: #444;
}

.logs-filter select {
  padding: 0.4rem 0.75rem;
  border: 1px solid #d4d4d4;
  border-radius: 8px;
  background: #fff;
  font-size: 0.85rem;
}

.logs-empty {
  color: #6b7280;
  font-size: 0.95rem;
}

.table-scroll {
  overflow-x: auto;
}

.logs-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
  text-align: left;
}

.logs-table th {
  padding: 0.75rem 0.85rem;
  background: #f8f8f8;
  color: #555;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-bottom: 1px solid #e5e5e5;
}

.logs-table td {
  padding: 0.8rem 0.85rem;
  border-bottom: 1px solid #f0f0f0;
  color: #222;
  vertical-align: middle;
}

.log-email {
  font-size: 0.78rem;
  color: #6b7280;
}

.badge-role {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: #111;
  color: #fff;
  font-size: 0.72rem;
  font-weight: 700;
}

.badge-status {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
}

.status-ok {
  background: #dcfce7;
  color: #166534;
}

.status-fail {
  background: #fee2e2;
  color: #991b1b;
}

.mono {
  font-family: monospace;
  font-size: 0.82rem;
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
