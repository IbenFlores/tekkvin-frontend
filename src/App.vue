<script setup>
import { onMounted } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { useCartStore } from './stores/cart'

const cartStore = useCartStore()

onMounted(() => {
  cartStore.fetchCart()
})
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
      </nav>

      <div class="header-caption">
        TECNOLOGÍA PARA TI
      </div>
    </header>

    <RouterView />

    <footer class="site-footer">
      <span class="footer-logo">TEKKVIN.</span>
      <span>Tu espacio de tecnología.</span>
    </footer>

  </div>
</template>