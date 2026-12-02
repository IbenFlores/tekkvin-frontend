import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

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
