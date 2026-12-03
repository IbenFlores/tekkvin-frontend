import apiClient from './client'

export const ordersApi = {
  createOrder(cartId) {
    return apiClient.post('/pedidos/', { cart_id: Number(cartId) })
  },

  getOrders(customerId, page = 1) {
    return apiClient.get('/pedidos/', {
      params: {
        customer_id: customerId,
        page,
      },
    })
  },

  getOrder(orderId) {
    return apiClient.get(`/pedidos/${orderId}/`)
  },

  cancelOrder(orderId) {
    return apiClient.patch(`/pedidos/${orderId}/cancelar/`)
  },
}