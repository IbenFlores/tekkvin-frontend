<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const emit = defineEmits(['verified', 'expired'])

const containerRef = ref(null)
const widgetId = ref(null)
const loadError = ref('')

// Clave pública oficial de pruebas de Google reCAPTCHA v2
const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'

function loadRecaptchaScript() {
  return new Promise((resolve, reject) => {
    if (window.grecaptcha && window.grecaptcha.render) {
      resolve(window.grecaptcha)
      return
    }

    const existingScript = document.getElementById('google-recaptcha-script')
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.grecaptcha))
      existingScript.addEventListener('error', reject)
      return
    }

    window.onRecaptchaApiLoaded = () => {
      resolve(window.grecaptcha)
    }

    const script = document.createElement('script')
    script.id = 'google-recaptcha-script'
    script.src = 'https://www.google.com/recaptcha/api.js?onload=onRecaptchaApiLoaded&render=explicit&hl=es'
    script.async = true
    script.defer = true
    script.onerror = () => reject(new Error('No se pudo cargar Google reCAPTCHA.'))
    document.head.appendChild(script)
  })
}

function reset() {
  if (window.grecaptcha && widgetId.value !== null) {
    window.grecaptcha.reset(widgetId.value)
  }
  emit('expired')
}

defineExpose({ reset })

onMounted(async () => {
  try {
    const grecaptcha = await loadRecaptchaScript()
    if (!containerRef.value) return
    widgetId.value = grecaptcha.render(containerRef.value, {
      sitekey: SITE_KEY,
      callback: (token) => emit('verified', token),
      'expired-callback': () => emit('expired'),
      'error-callback': () => emit('expired'),
    })
  } catch {
    loadError.value = 'No se pudo cargar el CAPTCHA. Verifica tu conexión a internet.'
  }
})

onBeforeUnmount(() => {
  widgetId.value = null
})
</script>

<template>
  <div class="recaptcha-wrapper">
    <div ref="containerRef"></div>
    <p v-if="loadError" class="recaptcha-error">{{ loadError }}</p>
  </div>
</template>

<style scoped>
.recaptcha-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0.25rem 0;
}

.recaptcha-error {
  margin: 0.4rem 0 0;
  color: #b91c1c;
  font-size: 0.82rem;
}
</style>
