<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const loading = ref(true)
const errorMessage = ref('')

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

onMounted(async () => {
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
})
</script>

<template>
  <main class="profile">
    <h1>Mi perfil</h1>

    <p v-if="loading">Cargando datos…</p>
    <p v-else-if="errorMessage" class="profile__error" role="alert">{{ errorMessage }}</p>

    <dl v-else-if="auth.user" class="profile__list">
      <div v-for="field in fields" :key="field.label" class="profile__row">
        <dt>{{ field.label }}</dt>
        <dd>{{ field.value }}</dd>
      </div>
    </dl>
  </main>
</template>

<style scoped>
.profile__list {
  margin-top: 1rem;
}

.profile__row {
  display: flex;
  gap: 1rem;
  padding: 0.6rem 0;
  border-bottom: 1px solid var(--color-border);
}

.profile__row dt {
  flex: 0 0 11rem;
  font-weight: 600;
}

.profile__row dd {
  margin: 0;
}

.profile__error {
  color: #c0392b;
}
</style>