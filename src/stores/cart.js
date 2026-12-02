import { defineStore } from 'pinia';
import { cartApi } from '@/api/cart';
import { useAuthStore } from '@/stores/auth';

const extractErrorMessage = (err, fallback) => {
  return (
    err.response?.data?.error ||
    err.response?.data?.detail ||
    err.message ||
    fallback
  );
};

export const useCartStore = defineStore('cart', {
  state: () => ({
    cartId: localStorage.getItem('cart_id') || null,
    items: [],
    total: '0.00',
    loading: false,
    error: null,
  }),

  getters: {
    totalItems: (state) =>
      state.items.reduce((acc, item) => acc + Number(item.quantity || 0), 0),
  },

  actions: {
    applyCartResponse(data) {
      if (data.active === false) {
        this.clearCartLocal();
        return;
      }
      this.cartId = data.id;
      localStorage.setItem('cart_id', String(data.id));
      this.items = data.items || [];
      this.total = data.total || '0.00';
    },

    clearCartLocal() {
      this.cartId = null;
      this.items = [];
      this.total = '0.00';
      localStorage.removeItem('cart_id');
    },

    async resolveCustomerId() {
      const authStore = useAuthStore();
      if (!authStore.token) {
        throw new Error('Debes iniciar sesión para usar el carrito de compras.');
      }
      if (!authStore.user?.customer_id) {
        await authStore.fetchProfile();
      }
      if (!authStore.user?.customer_id) {
        throw new Error('Tu cuenta no tiene un perfil de cliente asociado.');
      }
      return authStore.user.customer_id;
    },

    async ensureCart() {
      const customerId = await this.resolveCustomerId();
      if (this.cartId) {
        return this.cartId;
      }
      const { data } = await cartApi.createCart(customerId);
      this.applyCartResponse(data);
      return this.cartId;
    },

    async fetchCart() {
      if (!this.cartId) return;
      this.loading = true;
      this.error = null;
      try {
        const authStore = useAuthStore();
        const { data } = await cartApi.getCart(this.cartId);
        if (
          authStore.user?.customer_id &&
          data.customer_id !== authStore.user.customer_id
        ) {
          this.clearCartLocal();
          return;
        }
        this.applyCartResponse(data);
      } catch (err) {
        if (err.response?.status === 404) {
          this.clearCartLocal();
        } else {
          this.error = extractErrorMessage(err, 'No se pudo cargar el carrito.');
        }
      } finally {
        this.loading = false;
      }
    },

    async addProduct(productId, quantity = 1) {
      this.loading = true;
      this.error = null;
      try {
        const id = await this.ensureCart();
        const { data } = await cartApi.addItem(id, productId, quantity);
        this.applyCartResponse(data);
      } catch (err) {
        this.error = extractErrorMessage(
          err,
          'No se pudo agregar el producto al carrito.'
        );
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async updateQuantity(itemId, quantity) {
      if (!this.cartId) return;
      if (quantity <= 0) {
        return this.removeItem(itemId);
      }
      this.loading = true;
      this.error = null;
      try {
        const { data } = await cartApi.updateItem(this.cartId, itemId, quantity);
        this.applyCartResponse(data);
      } catch (err) {
        this.error = extractErrorMessage(
          err,
          'No se pudo actualizar la cantidad del producto.'
        );
      } finally {
        this.loading = false;
      }
    },

    async removeItem(itemId) {
      if (!this.cartId) return;
      this.loading = true;
      this.error = null;
      try {
        const { data } = await cartApi.removeItem(this.cartId, itemId);
        this.applyCartResponse(data);
      } catch (err) {
        this.error = extractErrorMessage(
          err,
          'No se pudo eliminar el producto del carrito.'
        );
      } finally {
        this.loading = false;
      }
    },
  },
});