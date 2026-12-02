import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import { setupInterceptors } from './api/interceptors'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
setupInterceptors(router)

const authStore = useAuthStore(pinia)

async function initApp() {
  if (authStore.token) {
    try {
      await authStore.fetchProfile()
    } catch {
      authStore.clearSession()
    }
  }

  app.use(router)
  app.mount('#app')
}

initApp()
