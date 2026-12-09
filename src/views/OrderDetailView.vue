<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useOrdersStore } from '@/stores/orders'
import PriceTag from '@/components/PriceTag.vue'

const route = useRoute()
const router = useRouter()
const ordersStore = useOrdersStore()

const order = computed(() => ordersStore.currentOrder)
const justCreated = computed(() => route.query.creado === '1')

const deliveryLabel = computed(() => {
  if (!order.value) return ''
  if (order.value.delivery_method_display) {
    return order.value.delivery_method_display
  }
  return order.value.delivery_method === 'recojo_tienda'
    ? 'Recojo en tienda'
    : 'Envío a domicilio'
})

onMounted(() => {
  ordersStore.fetchOrderDetail(route.params.id)
})

const formatDate = (isoString) => {
  if (!isoString) return 'No disponible'
  return new Date(isoString).toLocaleString('es-PE', {
    dateStyle: 'long',
    timeStyle: 'short',
  })
}

const handleCancel = async () => {
  if (!order.value) return
  const confirmed = window.confirm(
    `¿Confirmas la cancelación del pedido #${order.value.id}?`
  )
  if (!confirmed) return
  await ordersStore.cancelOrder(order.value.id)
}
</script>

<template>
  <main class="order-detail-page">
    <div class="detail-topbar">
      <button type="button" class="back-link" @click="router.push('/pedidos')">
        ← Volver a mis pedidos
      </button>
    </div>

    <div v-if="justCreated && order" class="success-banner">
      ¡Tu pedido #{{ order.id }} fue registrado correctamente y el stock ha sido reservado!
    </div>

    <div v-if="ordersStore.error" class="error-banner">
      {{ ordersStore.error }}
    </div>

    <div v-if="ordersStore.loading && !order" class="state-panel">
      <div class="loader"></div>
      <p>Cargando comprobante del pedido...</p>
    </div>

    <section v-else-if="order" class="receipt-card">
      <div class="receipt-header">
        <div>
          <p class="eyebrow">COMPROBANTE DE PEDIDO</p>
          <h1>Pedido #{{ order.id }}</h1>
          <p class="receipt-date">Registrado el {{ formatDate(order.created) }}</p>
        </div>

        <span
          class="status-badge"
          :class="order.status === 'registrado' ? 'registered' : 'cancelled'"
        >
          {{ order.status === 'registrado' ? 'Registrado' : 'Cancelado' }}
        </span>
      </div>

      <div class="delivery-summary-box">
        <div>
          <span class="delivery-summary-label">Modalidad de entrega</span>
          <p class="delivery-summary-value">{{ deliveryLabel }}</p>
        </div>
        <div v-if="order.delivery_method === 'recojo_tienda'" class="delivery-summary-detail">
          Tienda Principal TEKKVIN — Cercado, Arequipa
        </div>
        <div v-else-if="order.delivery_address" class="delivery-summary-detail">
          Dirección: {{ order.delivery_address }}
        </div>
      </div>

      <div class="receipt-divider"></div>

      <h2>Productos del pedido</h2>

      <div class="receipt-items">
        <div
          v-for="item in order.items"
          :key="item.id"
          class="receipt-item-row"
        >
          <div class="item-monogram">
            {{ (item.name || 'P').charAt(0).toUpperCase() }}
          </div>

          <div class="item-info">
            <h3>{{ item.name }}</h3>
            <p>
              Cantidad: {{ item.quantity }} ×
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

      <div class="receipt-divider"></div>

      <div class="receipt-breakdown">
        <div class="breakdown-row">
          <span>Modalidad de entrega</span>
          <span>{{ deliveryLabel }}</span>
        </div>
        <div class="breakdown-row">
          <span>Subtotal</span>
          <span>S/ {{ Number(order.subtotal || 0).toFixed(2) }}</span>
        </div>
        <div v-if="order.coupon_code" class="breakdown-row discount-row">
          <span>Cupón {{ order.coupon_code }}</span>
          <span>− S/ {{ Number(order.coupon_discount || 0).toFixed(2) }}</span>
        </div>
      </div>

      <div class="receipt-footer">
        <div class="receipt-total">
          <span>Total del pedido</span>
          <strong>S/ {{ Number(order.total || 0).toFixed(2) }}</strong>
        </div>

        <div class="receipt-actions">
          <button
            type="button"
            class="primary-button"
            @click="router.push('/')"
          >
            Seguir comprando
          </button>

          <button
            v-if="order.status === 'registrado'"
            type="button"
            class="btn-cancel"
            :disabled="ordersStore.cancellingId === order.id"
            @click="handleCancel"
          >
            {{ ordersStore.cancellingId === order.id ? 'Cancelando...' : 'Cancelar pedido' }}
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.order-detail-page {
  max-width: 860px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3.5rem;
}

.detail-topbar {
  margin-bottom: 1.25rem;
}

.success-banner {
  background: #dcfce7;
  border: 1px solid #86efac;
  color: #166534;
  padding: 0.9rem 1.15rem;
  border-radius: 10px;
  font-size: 0.94rem;
  font-weight: 700;
  margin-bottom: 1.25rem;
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

.receipt-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 1.75rem;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.receipt-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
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

.receipt-header h1 {
  margin: 0;
  font-size: 1.85rem;
  font-weight: 800;
  color: #111827;
}

.receipt-date {
  margin: 0.3rem 0 0;
  font-size: 0.9rem;
  color: #6b7280;
}

.status-badge {
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
}

.status-badge.registered {
  background: #dcfce7;
  color: #166534;
}

.status-badge.cancelled {
  background: #f1f5f9;
  color: #475569;
}

.delivery-summary-box {
  margin-top: 1.25rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.95rem 1.1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.delivery-summary-label {
  font-size: 0.76rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}

.delivery-summary-value {
  margin: 0.2rem 0 0;
  font-size: 1rem;
  font-weight: 800;
  color: #0f172a;
}

.delivery-summary-detail {
  font-size: 0.88rem;
  font-weight: 600;
  color: #334155;
}

.receipt-divider {
  height: 1px;
  background: #e5e7eb;
  margin: 1.4rem 0;
}

.receipt-card h2 {
  margin: 0 0 1rem;
  font-size: 1.1rem;
  font-weight: 800;
  color: #111827;
}

.receipt-items {
  display: flex;
  flex-direction: column;
}

.receipt-item-row {
  display: grid;
  grid-template-columns: 48px 1fr auto;
  align-items: center;
  gap: 1rem;
  padding: 0.95rem 0;
  border-bottom: 1px solid #f1f5f9;
}

.receipt-item-row:last-child {
  border-bottom: none;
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

.item-info h3 {
  margin: 0 0 0.2rem;
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

.item-info p {
  margin: 0;
  font-size: 0.88rem;
  color: #6b7280;
}

.item-subtotal {
  font-size: 1.05rem;
  font-weight: 800;
  color: #111827;
}

.receipt-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.receipt-breakdown {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.breakdown-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.92rem;
  color: #4b5563;
}

.discount-row {
  color: #15803d;
  font-weight: 700;
}

.receipt-total {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.receipt-total span {
  font-size: 0.86rem;
  font-weight: 700;
  color: #6b7280;
}

.receipt-total strong {
  font-size: 1.65rem;
  font-weight: 800;
  color: var(--red, #e00025);
}

.receipt-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.btn-cancel {
  background: transparent;
  color: var(--red, #e00025);
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 0.72rem 1rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s;
}

.btn-cancel:hover:not(:disabled) {
  background: #fff1f2;
}

.btn-cancel:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>