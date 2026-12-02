<script setup>
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cart';

const router = useRouter();
const cartStore = useCartStore();

onMounted(() => {
  cartStore.fetchCart();
});
</script>

<template>
  <section class="cart-container">
    <h1>Carrito de Compras</h1>

    <p v-if="cartStore.error" class="error-banner">{{ cartStore.error }}</p>
    <p v-if="cartStore.loading">Actualizando carrito...</p>

    <div v-else-if="cartStore.items.length === 0" class="empty-cart">
      <p>Tu carrito está vacío.</p>
      <router-link to="/">Volver al catálogo</router-link>
    </div>

    <div v-else class="cart-content">
      <table class="cart-table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio Unitario</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in cartStore.items" :key="item.id">
            <td>{{ item.name }}</td>
            <td>S/ {{ Number(item.unit_price || 0).toFixed(2) }}</td>
            <td class="qty-controls">
              <button
                type="button"
                :disabled="cartStore.loading"
                @click="cartStore.updateQuantity(item.id, item.quantity - 1)"
              >
                -
              </button>
              <span>{{ item.quantity }}</span>
              <button
                type="button"
                :disabled="cartStore.loading"
                @click="cartStore.updateQuantity(item.id, item.quantity + 1)"
              >
                +
              </button>
            </td>
            <td>S/ {{ Number(item.subtotal || 0).toFixed(2) }}</td>
            <td>
              <button
                type="button"
                class="btn-remove"
                :disabled="cartStore.loading"
                @click="cartStore.removeItem(item.id)"
              >
                Eliminar
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="cart-summary">
        <p><strong>Total de artículos:</strong> {{ cartStore.totalItems }}</p>
        <p><strong>Total a pagar:</strong> S/ {{ Number(cartStore.total).toFixed(2) }}</p>
        <button type="button" class="btn-checkout" @click="router.push('/checkout')">
          Continuar al Checkout
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cart-container {
  max-width: 900px;
  margin: 2rem auto;
  padding: 0 1rem;
}

.error-banner {
  background: #fee2e2;
  color: #991b1b;
  padding: 0.75rem 1rem;
  border-radius: 6px;
  margin-bottom: 1rem;
}

.cart-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 1.5rem;
}

.cart-table th,
.cart-table td {
  border-bottom: 1px solid #e2e8f0;
  padding: 0.75rem;
  text-align: left;
}

.qty-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.qty-controls button,
.btn-remove,
.btn-checkout {
  padding: 0.35rem 0.75rem;
  cursor: pointer;
}

.cart-summary {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
}
</style>