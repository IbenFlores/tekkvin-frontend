import apiClient from './client'

export const ordersApi = {
  createOrder(cartId, deliveryData = {}) {
    return apiClient.post('/pedidos/', {
      cart_id: Number(cartId),
      delivery_method: deliveryData.delivery_method || 'envio_domicilio',
      delivery_address: deliveryData.delivery_address || '',
    })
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