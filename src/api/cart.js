import apiClient from './client';

export const cartApi = {
  createCart(customerId) {
    return apiClient.post('/carritos/', { customer_id: customerId });
  },

  getCart(cartId) {
    return apiClient.get(`/carritos/${cartId}/`);
  },

  addItem(cartId, productId, quantity = 1) {
    return apiClient.post(`/carritos/${cartId}/items/`, {
      product_id: productId,
      quantity,
    });
  },

  updateItem(cartId, itemId, quantity) {
    return apiClient.patch(`/carritos/${cartId}/items/${itemId}/`, {
      quantity,
    });
  },

  removeItem(cartId, itemId) {
    return apiClient.delete(`/carritos/${cartId}/items/${itemId}/`);
  },

  applyCoupon(cartId, code) {
    return apiClient.post(`/carritos/${cartId}/cupon/`, { code });
  },

  removeCoupon(cartId) {
    return apiClient.delete(`/carritos/${cartId}/cupon/`);
  },
};