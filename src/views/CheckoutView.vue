<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useOrdersStore } from '@/stores/orders'
import PriceTag from '@/components/PriceTag.vue'
import CouponBox from '@/components/CouponBox.vue'

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const ordersStore = useOrdersStore()

const deliveryMethod = ref('envio_domicilio')
const deliveryAddress = ref('')
const deliveryError = ref('')

const deliveryMethodLabel = computed(() =>
  deliveryMethod.value === 'recojo_tienda'
    ? 'Recojo en tienda'
    : 'Envío a domicilio'
)

onMounted(async () => {
  ordersStore.error = null
  if (authStore.isAuthenticated && !authStore.user) {
    await authStore.fetchProfile()
  }
  await cartStore.fetchCart()
})

const selectDeliveryMethod = (method) => {
  deliveryMethod.value = method
  deliveryError.value = ''
}

const handleConfirmOrder = async () => {
  deliveryError.value = ''

  if (deliveryMethod.value === 'envio_domicilio' && !deliveryAddress.value.trim()) {
    deliveryError.value = 'Ingresa una dirección de entrega o selecciona recojo en tienda.'
    return
  }

  try {
    const order = await ordersStore.submitCheckout({
      delivery_method: deliveryMethod.value,
      delivery_address:
        deliveryMethod.value === 'envio_domicilio'
          ? deliveryAddress.value.trim()
          : '',
    })
    router.push({
      name: 'order-detail',
      params: { id: order.id },
      query: { creado: '1' },
    })
  } catch (err) {
    await cartStore.fetchCart()
  }
}
</script>

<template>
  <main class="checkout-page">
    <div class="checkout-topbar">
      <button type="button" class="back-link" @click="router.push('/carrito')">
        ← Volver al carrito
      </button>
    </div>

    <div class="checkout-header">
      <p class="eyebrow">FINALIZAR COMPRA</p>
      <h1>Confirmación de Pedido</h1>
    </div>

    <div v-if="ordersStore.error" class="error-banner">
      {{ ordersStore.error }}
    </div>

    <div v-if="cartStore.loading && cartStore.items.length === 0" class="state-panel">
      <div class="loader"></div>
      <p>Verificando disponibilidad del carrito...</p>
    </div>

    <div v-else-if="cartStore.items.length === 0" class="state-panel empty-panel">
      <p class="eyebrow">SIN PRODUCTOS</p>
      <h2>No tienes artículos listos para comprar</h2>
      <p class="empty-copy">
        Agrega productos a tu carrito antes de proceder con la confirmación del pedido.
      </p>
      <button type="button" class="primary-button" @click="router.push('/')">
        Ir al catálogo
      </button>
    </div>

    <div v-else class="checkout-layout">
      <div class="checkout-main">
        <section class="panel-card">
          <p class="eyebrow">CLIENTE</p>
          <h2>Datos de facturación y entrega</h2>

          <div class="customer-grid">
            <div class="info-box">
              <span class="info-label">Titular</span>
              <span class="info-value">
                {{ authStore.user?.first_name }} {{ authStore.user?.last_name }}
              </span>
            </div>
            <div class="info-box">
              <span class="info-label">Correo electrónico</span>
              <span class="info-value">{{ authStore.user?.email }}</span>
            </div>
            <div class="info-box">
              <span class="info-label">ID de Cliente</span>
              <span class="info-value">#{{ authStore.user?.customer_id }}</span>
            </div>
            <div class="info-box">
              <span class="info-label">ID de Carrito</span>
              <span class="info-value">#{{ cartStore.cartId }}</span>
            </div>
          </div>
        </section>

        <section class="panel-card">
          <p class="eyebrow">MODALIDAD DE ENTREGA</p>
          <h2>¿Cómo deseas recibir tu pedido?</h2>

          <div class="delivery-options">
            <button
              type="button"
              class="delivery-option-card"
              :class="{ active: deliveryMethod === 'envio_domicilio' }"
              @click="selectDeliveryMethod('envio_domicilio')"
            >
              <div class="option-header">
                <span class="option-title">Envío a domicilio</span>
                <span class="option-radio">{{ deliveryMethod === 'envio_domicilio' ? '●' : '○' }}</span>
              </div>
              <p class="option-desc">
                Entrega en la dirección indicada dentro de la ciudad.
              </p>
            </button>

            <button
              type="button"
              class="delivery-option-card"
              :class="{ active: deliveryMethod === 'recojo_tienda' }"
              @click="selectDeliveryMethod('recojo_tienda')"
            >
              <div class="option-header">
                <span class="option-title">Recojo en tienda</span>
                <span class="option-radio">{{ deliveryMethod === 'recojo_tienda' ? '●' : '○' }}</span>
              </div>
              <p class="option-desc">
                Retira tu compra directamente en nuestra tienda física sin costo adicional.
              </p>
            </button>
          </div>

          <div v-if="deliveryMethod === 'envio_domicilio'" class="address-field-box">
            <label for="delivery-address" class="field-label">
              Dirección de entrega
            </label>
            <input
              id="delivery-address"
              v-model="deliveryAddress"
              type="text"
              maxlength="255"
              class="address-input"
              placeholder="Ej. Av. Ejército 710, Cayma, Arequipa"
            />
            <p v-if="deliveryError" class="field-error">{{ deliveryError }}</p>
          </div>

          <div v-else class="pickup-info-box">
            <span class="pickup-badge">Punto de recojo seleccionado</span>
            <p class="pickup-title">Tienda Principal TEKKVIN — Cercado, Arequipa</p>
            <p class="pickup-copy">
              Horario de atención: Lunes a Sábado de 9:00 a. m. a 7:00 p. m. Presenta tu número de pedido al acercarte a recoger tus productos.
            </p>
          </div>
        </section>

        <section class="panel-card">
          <p class="eyebrow">DETALLE DE PRODUCTOS</p>
          <h2>Artículos incluidos ({{ cartStore.totalItems }})</h2>

          <div class="order-items-list">
            <div
              v-for="item in cartStore.items"
              :key="item.id"
              class="order-item-row"
            >
              <div class="item-monogram">
                {{ (item.name || 'P').charAt(0).toUpperCase() }}
              </div>

              <div class="item-details">
                <h3>{{ item.name }}</h3>
                <p>
                  {{ item.quantity }} ×
                  <PriceTag
                    :price="item.unit_price"
                    :list-price="item.list_price"
                    :percent="item.discount_percentage"
                  />
                </p>
              </div>

              <div class="item-subtotal">
                S/ {{ Number(item.subtotal || 0).toFixed(2) }}
              </div>
            </div>
          </div>
        </section>
      </div>

      <aside class="summary-card">
        <p class="eyebrow">RESUMEN FINAL</p>
        <h2>Total del pedido</h2>

        <div class="summary-rows">
          <div class="summary-row">
            <span>Unidades</span>
            <span>{{ cartStore.totalItems }}</span>
          </div>
          <div class="summary-row">
            <span>Entrega</span>
            <span class="delivery-pill">{{ deliveryMethodLabel }}</span>
          </div>
          <div class="summary-row">
            <span>Subtotal</span>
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
            <span>Moneda</span>
            <span>Soles (PEN)</span>
          </div>
          <div class="summary-row">
            <span>Validación</span>
            <span class="stock-pill">Stock verificado</span>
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
          class="primary-button confirm-btn"
          :disabled="ordersStore.submitting || cartStore.loading"
          @click="handleConfirmOrder"
        >
          {{ ordersStore.submitting ? 'Procesando pedido...' : 'Confirmar Pedido' }}
        </button>

        <button
          type="button"
          class="secondary-button"
          :disabled="ordersStore.submitting"
          @click="router.push('/carrito')"
        >
          Modificar carrito
        </button>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.checkout-page {
  max-width: 1120px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3.5rem;
}

.checkout-topbar {
  margin-bottom: 1.25rem;
}

.checkout-header {
  margin-bottom: 1.75rem;
}

.eyebrow {
  color: var(--red, #e00025);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin: 0 0 0.35rem;
}

.checkout-header h1 {
  margin: 0;
  font-size: 1.95rem;
  font-weight: 800;
  color: #111827;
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

.checkout-layout {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 1.75rem;
  align-items: start;
}

.checkout-main {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.panel-card,
.summary-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 1.5rem;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.panel-card h2,
.summary-card h2 {
  margin: 0 0 1.25rem;
  font-size: 1.2rem;
  font-weight: 800;
  color: #111827;
}

.customer-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.info-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.85rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.info-label {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}

.info-value {
  font-size: 0.96rem;
  font-weight: 700;
  color: #0f172a;
  word-break: break-word;
}

.delivery-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.delivery-option-card {
  text-align: left;
  background: #f8fafc;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  padding: 1rem 1.1rem;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.delivery-option-card:hover {
  border-color: #cbd5e1;
}

.delivery-option-card.active {
  background: #fff1f2;
  border-color: var(--red, #e00025);
}

.option-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.4rem;
}

.option-title {
  font-size: 0.98rem;
  font-weight: 800;
  color: #111827;
}

.option-radio {
  font-size: 1rem;
  font-weight: 800;
  color: var(--red, #e00025);
}

.option-desc {
  margin: 0;
  font-size: 0.85rem;
  color: #4b5563;
  line-height: 1.4;
}

.address-field-box {
  margin-top: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.field-label {
  font-size: 0.85rem;
  font-weight: 700;
  color: #1f2937;
}

.address-input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #d1d5db;
  border-radius: 9px;
  padding: 0.72rem 0.9rem;
  font-size: 0.94rem;
  color: #111827;
}

.address-input:focus {
  outline: none;
  border-color: var(--red, #e00025);
}

.field-error {
  margin: 0;
  font-size: 0.84rem;
  font-weight: 600;
  color: #b91c1c;
}

.pickup-info-box {
  margin-top: 1.1rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 1rem 1.1rem;
}

.pickup-badge {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #1e40af;
  background: #dbeafe;
  padding: 0.22rem 0.6rem;
  border-radius: 999px;
  margin-bottom: 0.45rem;
}

.pickup-title {
  margin: 0 0 0.25rem;
  font-size: 0.96rem;
  font-weight: 800;
  color: #0f172a;
}

.pickup-copy {
  margin: 0;
  font-size: 0.86rem;
  color: #475569;
  line-height: 1.45;
}

.order-items-list {
  display: flex;
  flex-direction: column;
}

.order-item-row {
  display: grid;
  grid-template-columns: 48px 1fr auto;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
  border-bottom: 1px solid #f1f5f9;
}

.order-item-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.item-monogram {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  background: #111111;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  font-weight: 800;
}

.item-details h3 {
  margin: 0 0 0.2rem;
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

.item-details p {
  margin: 0;
  font-size: 0.88rem;
  color: #6b7280;
}

.item-subtotal {
  font-size: 1.02rem;
  font-weight: 800;
  color: #111827;
}

.summary-card {
  position: sticky;
  top: 1.5rem;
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

.delivery-pill {
  font-size: 0.8rem;
  font-weight: 700;
  color: #1e40af;
  background: #dbeafe;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
}

.stock-pill {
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

.confirm-btn {
  width: 100%;
  justify-content: center;
  text-align: center;
  padding: 0.85rem 1rem;
  font-size: 0.95rem;
  margin-bottom: 0.65rem;
}

.confirm-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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

.secondary-button:hover:not(:disabled) {
  background: #f9fafb;
  border-color: #9ca3af;
}

@media (max-width: 900px) {
  .checkout-layout {
    grid-template-columns: 1fr;
  }

  .summary-card {
    position: static;
  }
}

@media (max-width: 640px) {
  .customer-grid,
  .delivery-options {
    grid-template-columns: 1fr;
  }
}
</style>