import { defineStore } from 'pinia'
import { ordersApi } from '@/api/orders'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'

const extractErrorMessage = (err, fallback) => {
  return (
    err.response?.data?.error ||
    err.response?.data?.detail ||
    err.message ||
    fallback
  )
}

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],
    currentOrder: null,
    page: 1,
    count: 0,
    loading: false,
    submitting: false,
    cancellingId: null,
    error: null,
  }),

  actions: {
    clearOrders() {
      this.orders = []
      this.currentOrder = null
      this.page = 1
      this.count = 0
      this.error = null
    },

    async resolveCustomerId() {
      const authStore = useAuthStore()
      if (!authStore.token) {
        throw new Error('Debes iniciar sesión para gestionar tus pedidos.')
      }
      if (!authStore.user?.customer_id) {
        await authStore.fetchProfile()
      }
      if (!authStore.user?.customer_id) {
        throw new Error('Tu cuenta no tiene un perfil de cliente asociado.')
      }
      return authStore.user.customer_id
    },

    async fetchOrders(page = 1) {
      this.loading = true
      this.error = null
      try {
        const customerId = await this.resolveCustomerId()
        const { data } = await ordersApi.getOrders(customerId, page)
        this.orders = data.results || []
        this.page = data.page || page
        this.count = data.count || 0
      } catch (err) {
        this.error = extractErrorMessage(
          err,
          'No se pudo cargar el historial de pedidos.'
        )
      } finally {
        this.loading = false
      }
    },

    async fetchOrderDetail(orderId) {
      this.loading = true
      this.error = null
      try {
        const { data } = await ordersApi.getOrder(orderId)
        this.currentOrder = data
        return data
      } catch (err) {
        this.error =
          err.response?.status === 404
            ? 'El pedido solicitado no existe.'
            : extractErrorMessage(err, 'No se pudo cargar el detalle del pedido.')
        throw err
      } finally {
        this.loading = false
      }
    },

    async submitCheckout(deliveryData = {}) {
      const cartStore = useCartStore()
      if (!cartStore.cartId) {
        throw new Error('No hay un carrito activo para procesar.')
      }

      this.submitting = true
      this.error = null
      try {
        await this.resolveCustomerId()
        const { data } = await ordersApi.createOrder(cartStore.cartId, deliveryData)
        this.currentOrder = data
        cartStore.clearCartLocal()
        return data
      } catch (err) {
        this.error = extractErrorMessage(
          err,
          'No se pudo confirmar el pedido. Verifica el stock disponible.'
        )
        throw err
      } finally {
        this.submitting = false
      }
    },

    async cancelOrder(orderId) {
      this.cancellingId = orderId
      this.error = null
      try {
        const { data } = await ordersApi.cancelOrder(orderId)
        this.orders = this.orders.map((order) =>
          order.id === data.id ? data : order
        )
        if (this.currentOrder?.id === data.id) {
          this.currentOrder = data
        }
        return data
      } catch (err) {
        this.error = extractErrorMessage(
          err,
          'No se pudo cancelar el pedido.'
        )
        throw err
      } finally {
        this.cancellingId = null
      }
    },
  },
})