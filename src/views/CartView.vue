<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import PriceTag from '@/components/PriceTag.vue'
import CouponBox from '@/components/CouponBox.vue'

const router = useRouter()
const cartStore = useCartStore()

onMounted(() => {
  cartStore.fetchCart()
})
</script>

<template>
  <main class="cart-page">
    <div class="cart-topbar">
      <button type="button" class="back-link" @click="router.push('/')">
        ← Volver al catálogo
      </button>
    </div>

    <div class="cart-header">
      <div>
        <p class="eyebrow">TU SELECCIÓN</p>
        <h1>Carrito de Compras</h1>
      </div>
      <span v-if="cartStore.items.length > 0" class="items-badge">
        {{ cartStore.totalItems }} {{ cartStore.totalItems === 1 ? 'artículo' : 'artículos' }}
      </span>
    </div>

    <div v-if="cartStore.error" class="error-banner">
      {{ cartStore.error }}
    </div>

    <div v-if="cartStore.loading && cartStore.items.length === 0" class="state-panel">
      <div class="loader"></div>
      <p>Cargando tu carrito...</p>
    </div>

    <div v-else-if="cartStore.items.length === 0" class="state-panel empty-panel">
      <p class="eyebrow">CARRITO VACÍO</p>
      <h2>Aún no has agregado productos</h2>
      <p class="empty-copy">
        Explora nuestro catálogo de tecnología y agrega tus productos favoritos para continuar.
      </p>
      <button type="button" class="primary-button" @click="router.push('/')">
        Explorar catálogo
      </button>
    </div>

    <div v-else class="cart-layout">
      <section class="cart-items-card">
        <div
          v-for="item in cartStore.items"
          :key="item.id"
          class="cart-item-row"
        >
          <div class="item-monogram">
            {{ (item.name || 'P').charAt(0).toUpperCase() }}
          </div>

          <div class="item-info">
            <h2 class="item-title">{{ item.name }}</h2>
            <p class="item-unit-price">
              Precio unitario:
              <PriceTag
                :price="item.unit_price"
                :list-price="item.list_price"
                :percent="item.discount_percentage"
              />
            </p>
          </div>

          <div class="qty-controls">
            <button
              type="button"
              class="qty-btn"
              :disabled="cartStore.loading"
              @click="cartStore.updateQuantity(item.id, item.quantity - 1)"
            >
              −
            </button>
            <span class="qty-value">{{ item.quantity }}</span>
            <button
              type="button"
              class="qty-btn"
              :disabled="cartStore.loading"
              @click="cartStore.updateQuantity(item.id, item.quantity + 1)"
            >
              +
            </button>
          </div>

          <div class="item-subtotal">
            S/ {{ Number(item.subtotal || 0).toFixed(2) }}
          </div>

          <button
            type="button"
            class="btn-remove"
            :disabled="cartStore.loading"
            @click="cartStore.removeItem(item.id)"
          >
            Eliminar
          </button>
        </div>
      </section>

      <aside class="cart-summary-card">
        <p class="eyebrow">RESUMEN</p>
        <h2>Detalle de compra</h2>

        <div class="summary-rows">
          <div class="summary-row">
            <span>Productos ({{ cartStore.totalItems }})</span>
            <span>S/ {{ Number(cartStore.listTotal).toFixed(2) }}</span>
          </div>
          <div v-if="cartStore.hasProductDiscount" class="summary-row discount-row">
            <span>Descuento en productos</span>
            <span>− S/ {{ Number(cartStore.productsDiscount).toFixed(2) }}</span>
          </div>
          <div v-if="cartStore.hasCouponDiscount" class="summary-row discount-row">
            <span>Cupón {{ cartStore.coupon?.code }}</span>
            <span>− S/ {{ Number(cartStore.couponDiscount).toFixed(2) }}</span>
          </div>
          <div class="summary-row">
            <span>Estado</span>
            <span class="status-pill">
              {{ cartStore.loading ? 'Actualizando...' : 'Listo para procesar' }}
            </span>
          </div>
        </div>

        <div class="summary-divider"></div>

        <CouponBox />

        <div class="summary-total">
          <span>Total a pagar</span>
          <span class="total-amount">S/ {{ Number(cartStore.total).toFixed(2) }}</span>
        </div>

        <button
          type="button"
          class="primary-button checkout-btn"
          :disabled="cartStore.loading"
          @click="router.push('/checkout')"
        >
          Continuar al Checkout
        </button>

        <button
          type="button"
          class="secondary-button"
          @click="router.push('/')"
        >
          Seguir comprando
        </button>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.cart-page {
  max-width: 1120px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3.5rem;
}

.cart-topbar {
  margin-bottom: 1.25rem;
}

.cart-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.75rem;
  flex-wrap: wrap;
}

.eyebrow {
  color: var(--red, #e00025);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin: 0 0 0.35rem;
}

.cart-header h1 {
  margin: 0;
  font-size: 1.95rem;
  font-weight: 800;
  color: #111827;
}

.items-badge {
  background: #111111;
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 700;
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
}

.error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  padding: 0.85rem 1.1rem;
  border-radius: 10px;
  font-size: 0.92rem;
  font-weight: 600;
  margin-bottom: 1.25rem;
}

.empty-panel {
  text-align: center;
  padding: 3.5rem 1.5rem;
}

.empty-panel h2 {
  margin: 0.25rem 0 0.6rem;
  font-size: 1.4rem;
  color: #111827;
}

.empty-copy {
  max-width: 440px;
  margin: 0 auto 1.5rem;
  color: #6b7280;
  font-size: 0.95rem;
}

.cart-layout {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 1.75rem;
  align-items: start;
}

.cart-items-card,
.cart-summary-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.cart-items-card {
  padding: 0.5rem 1.5rem;
}

.cart-item-row {
  display: grid;
  grid-template-columns: 54px 1fr auto auto auto;
  align-items: center;
  gap: 1.15rem;
  padding: 1.25rem 0;
  border-bottom: 1px solid #f1f5f9;
}

.cart-item-row:last-child {
  border-bottom: none;
}

.item-monogram {
  width: 54px;
  height: 54px;
  border-radius: 10px;
  background: #111111;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  font-weight: 800;
  border: 1px solid #262626;
}

.item-info {
  min-width: 0;
}

.item-title {
  margin: 0 0 0.3rem;
  font-size: 1.05rem;
  font-weight: 700;
  color: #111827;
}

.item-unit-price {
  margin: 0;
  font-size: 0.88rem;
  color: #6b7280;
}

.item-unit-price span {
  font-weight: 600;
  color: #374151;
}

.qty-controls {
  display: inline-flex;
  align-items: center;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  overflow: hidden;
  background: #f9fafb;
}

.qty-btn {
  width: 34px;
  height: 34px;
  border: none;
  background: transparent;
  color: #111827;
  font-size: 1.05rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}

.qty-btn:hover:not(:disabled) {
  background: #e5e7eb;
}

.qty-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.qty-value {
  min-width: 34px;
  text-align: center;
  font-weight: 700;
  font-size: 0.95rem;
  color: #111827;
}

.item-subtotal {
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--red, #e00025);
  min-width: 105px;
  text-align: right;
}

.btn-remove {
  background: transparent;
  border: 1px solid #e5e7eb;
  color: #6b7280;
  padding: 0.42rem 0.75rem;
  border-radius: 7px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-remove:hover:not(:disabled) {
  border-color: var(--red, #e00025);
  color: var(--red, #e00025);
  background: #fff1f2;
}

.btn-remove:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.cart-summary-card {
  padding: 1.5rem;
  position: sticky;
  top: 1.5rem;
}

.cart-summary-card h2 {
  margin: 0 0 1.25rem;
  font-size: 1.25rem;
  font-weight: 800;
  color: #111827;
}

.summary-rows {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.92rem;
  color: #4b5563;
}

.discount-row {
  color: #15803d;
  font-weight: 700;
}

.status-pill {
  font-size: 0.8rem;
  font-weight: 700;
  color: #15803d;
  background: #dcfce7;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
}

.summary-divider {
  height: 1px;
  background: #e5e7eb;
  margin: 1.15rem 0;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 1.35rem;
  font-weight: 700;
  color: #111827;
}

.total-amount {
  font-size: 1.45rem;
  font-weight: 800;
  color: var(--red, #e00025);
}

.checkout-btn {
  width: 100%;
  justify-content: center;
  text-align: center;
  padding: 0.85rem 1rem;
  font-size: 0.95rem;
  margin-bottom: 0.65rem;
}

.secondary-button {
  width: 100%;
  background: #ffffff;
  color: #111827;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0.72rem 1rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;
}

.secondary-button:hover {
  background: #f9fafb;
  border-color: #9ca3af;
}

@media (max-width: 900px) {
  .cart-layout {
    grid-template-columns: 1fr;
  }

  .cart-summary-card {
    position: static;
  }
}

@media (max-width: 640px) {
  .cart-item-row {
    grid-template-columns: 46px 1fr;
    gap: 0.75rem;
  }

  .qty-controls,
  .item-subtotal,
  .btn-remove {
    grid-column: 2;
    justify-self: start;
    text-align: left;
  }
}
</style>