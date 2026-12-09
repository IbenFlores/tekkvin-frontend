<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useOrdersStore } from '@/stores/orders'

const router = useRouter()
const ordersStore = useOrdersStore()

onMounted(() => {
  ordersStore.fetchOrders(1)
})

const totalPages = computed(() => Math.max(1, Math.ceil(ordersStore.count / 20)))

const formatDate = (isoString) => {
  if (!isoString) return 'Fecha no disponible'
  return new Date(isoString).toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

const getDeliveryLabel = (order) => {
  if (order.delivery_method_display) return order.delivery_method_display
  return order.delivery_method === 'recojo_tienda'
    ? 'Recojo en tienda'
    : 'Envío a domicilio'
}

const handleCancel = async (orderId) => {
  const confirmed = window.confirm(
    `¿Seguro que deseas cancelar el pedido #${orderId}? El stock será devuelto al inventario.`
  )
  if (!confirmed) return
  await ordersStore.cancelOrder(orderId)
}
</script>

<template>
  <main class="orders-page">
    <div class="orders-topbar">
      <button type="button" class="back-link" @click="router.push('/')">
        ← Volver al catálogo
      </button>
    </div>

    <div class="orders-header">
      <div>
        <p class="eyebrow">HISTORIAL DE COMPRAS</p>
        <h1>Mis Pedidos</h1>
      </div>
      <span v-if="ordersStore.count > 0" class="count-badge">
        {{ ordersStore.count }} {{ ordersStore.count === 1 ? 'pedido' : 'pedidos' }}
      </span>
    </div>

    <div v-if="ordersStore.error" class="error-banner">
      {{ ordersStore.error }}
    </div>

    <div v-if="ordersStore.loading" class="state-panel">
      <div class="loader"></div>
      <p>Cargando tus pedidos...</p>
    </div>

    <div v-else-if="ordersStore.orders.length === 0" class="state-panel empty-panel">
      <p class="eyebrow">SIN PEDIDOS</p>
      <h2>Aún no has realizado compras</h2>
      <p class="empty-copy">
        Cuando confirmes un pedido desde tu carrito, aparecerá aquí con su detalle y estado.
      </p>
      <button type="button" class="primary-button" @click="router.push('/')">
        Explorar catálogo
      </button>
    </div>

    <div v-else class="orders-list">
      <article
        v-for="order in ordersStore.orders"
        :key="order.id"
        class="order-card"
      >
        <div class="order-card-top">
          <div>
            <span class="order-number">Pedido #{{ order.id }}</span>
            <p class="order-date">{{ formatDate(order.created) }}</p>
          </div>

          <div class="order-badges">
            <span
              class="delivery-badge"
              :class="order.delivery_method === 'recojo_tienda' ? 'pickup' : 'home'"
            >
              {{ getDeliveryLabel(order) }}
            </span>

            <span
              class="status-badge"
              :class="order.status === 'registrado' ? 'registered' : 'cancelled'"
            >
              {{ order.status === 'registrado' ? 'Registrado' : 'Cancelado' }}
            </span>
          </div>
        </div>

        <div class="order-items-preview">
          <span
            v-for="item in order.items"
            :key="item.id"
            class="item-chip"
          >
            {{ item.quantity }}× {{ item.name }}
          </span>
        </div>

        <div class="order-card-bottom">
          <div class="order-total">
            <span>Total:</span>
            <strong>S/ {{ Number(order.total || 0).toFixed(2) }}</strong>
          </div>

          <div class="order-actions">
            <button
              type="button"
              class="secondary-button"
              @click="router.push(`/pedidos/${order.id}`)"
            >
              Ver detalle
            </button>

            <button
              v-if="order.status === 'registrado'"
              type="button"
              class="btn-cancel"
              :disabled="ordersStore.cancellingId === order.id"
              @click="handleCancel(order.id)"
            >
              {{ ordersStore.cancellingId === order.id ? 'Cancelando...' : 'Cancelar pedido' }}
            </button>
          </div>
        </div>
      </article>

      <div v-if="totalPages > 1" class="pagination-bar">
        <button
          type="button"
          class="secondary-button"
          :disabled="ordersStore.page <= 1"
          @click="ordersStore.fetchOrders(ordersStore.page - 1)"
        >
          Anterior
        </button>
        <span>Página {{ ordersStore.page }} de {{ totalPages }}</span>
        <button
          type="button"
          class="secondary-button"
          :disabled="ordersStore.page >= totalPages"
          @click="ordersStore.fetchOrders(ordersStore.page + 1)"
        >
          Siguiente
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.orders-page {
  max-width: 980px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3.5rem;
}

.orders-topbar {
  margin-bottom: 1.25rem;
}

.orders-header {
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

.orders-header h1 {
  margin: 0;
  font-size: 1.95rem;
  font-weight: 800;
  color: #111827;
}

.count-badge {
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

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.order-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 1.35rem 1.5rem;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.order-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 0.9rem;
  flex-wrap: wrap;
}

.order-number {
  font-size: 1.15rem;
  font-weight: 800;
  color: #111827;
}

.order-date {
  margin: 0.2rem 0 0;
  font-size: 0.86rem;
  color: #6b7280;
}

.order-badges {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.delivery-badge {
  font-size: 0.76rem;
  font-weight: 800;
  padding: 0.32rem 0.75rem;
  border-radius: 999px;
}

.delivery-badge.pickup {
  background: #dbeafe;
  color: #1e40af;
}

.delivery-badge.home {
  background: #f3f4f6;
  color: #374151;
}

.status-badge {
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0.32rem 0.75rem;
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

.order-items-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.1rem;
}

.item-chip {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #334155;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 0.3rem 0.65rem;
  border-radius: 7px;
}

.order-card-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #f1f5f9;
  flex-wrap: wrap;
}

.order-total {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  font-size: 0.95rem;
  color: #4b5563;
}

.order-total strong {
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--red, #e00025);
}

.order-actions {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.secondary-button {
  background: #ffffff;
  color: #111827;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0.5rem 0.9rem;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s;
}

.secondary-button:hover:not(:disabled) {
  background: #f9fafb;
}

.btn-cancel {
  background: transparent;
  color: var(--red, #e00025);
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 0.5rem 0.9rem;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s;
}

.btn-cancel:hover:not(:disabled) {
  background: #fff1f2;
}

.btn-cancel:disabled,
.secondary-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.pagination-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  font-size: 0.9rem;
  font-weight: 600;
}
</style>