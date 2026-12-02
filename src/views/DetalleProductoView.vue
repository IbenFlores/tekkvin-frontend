<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { productService } from '../api/products'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()

const product = ref(null)
const loading = ref(true)
const error = ref('')

const quantity = ref(1)
const adding = ref(false)
const cartSuccess = ref('')
const cartError = ref('')

async function loadProduct() {
  loading.value = true
  error.value = ''

  try {
    product.value = await productService.getProduct(route.params.id)
  } catch (err) {
    console.error('Error al consultar producto:', err)

    error.value = err.response?.status === 404
      ? 'El producto no existe o ya no está disponible.'
      : 'No fue posible consultar el producto.'
  } finally {
    loading.value = false
  }
}

async function handleAddToCart() {
  if (!product.value) return

  if (!authStore.isAuthenticated) {
    router.push('/login')
    return
  }

  cartSuccess.value = ''
  cartError.value = ''
  adding.value = true

  const validQty = Math.max(1, Math.floor(Number(quantity.value) || 1))
  quantity.value = validQty

  try {
    await cartStore.addProduct(product.value.id, validQty)
    cartSuccess.value = 'Producto agregado al carrito.'
  } catch (err) {
    cartError.value = cartStore.error || 'No se pudo agregar el producto al carrito.'
  } finally {
    adding.value = false
  }
}

onMounted(loadProduct)
</script>

<template>
  <main class="detail-page">

    <button
      class="back-link"
      @click="router.push('/')"
    >
      ← Volver al catálogo
    </button>

    <div v-if="loading" class="state-panel">
      <div class="loader"></div>
      <p>Cargando información del producto...</p>
    </div>

    <div
      v-else-if="error"
      class="state-panel error-panel"
    >
      <h2>Producto no disponible</h2>
      <p>{{ error }}</p>

      <button
        class="primary-button"
        @click="router.push('/')"
      >
        Ir al catálogo
      </button>
    </div>

    <section
      v-else-if="product"
      class="detail-card"
    >

      <div class="detail-visual">

        <span class="visual-category">
          {{ product.category?.name || 'TEKKVIN' }}
        </span>

        <div class="detail-monogram">
          {{ (product.name || 'P').charAt(0).toUpperCase() }}
        </div>

      </div>

      <div class="detail-content">

        <p class="eyebrow">
          {{ product.brand?.name || 'SIN MARCA' }}
        </p>

        <h1>{{ product.name }}</h1>

        <p class="detail-sku">
          Código SKU: {{ product.sku || 'No registrado' }}
        </p>

        <div class="detail-price">
          S/ {{ Number(product.sale_price || 0).toFixed(2) }}
        </div>

        <div
          class="detail-stock"
          :class="{ unavailable: product.current_stock <= 0 }"
        >
          <span class="note-dot"></span>

          {{
            product.current_stock > 0
              ? `${product.current_stock} unidades disponibles`
              : 'Producto agotado'
          }}
        </div>

        <div class="cart-actions">
          <label class="qty-label" for="product-qty">Cantidad</label>
          <input
            id="product-qty"
            v-model.number="quantity"
            type="number"
            min="1"
            :max="product.current_stock || 1"
            :disabled="product.current_stock <= 0 || adding"
            class="qty-input"
          />

          <button
            type="button"
            class="primary-button add-cart-button"
            :disabled="product.current_stock <= 0 || adding"
            @click="handleAddToCart"
          >
            {{ adding ? 'Agregando...' : 'Agregar al carrito' }}
          </button>
        </div>

        <p v-if="cartSuccess" class="cart-feedback success">
          {{ cartSuccess }}
          <RouterLink to="/carrito">Ver carrito</RouterLink>
        </p>

        <p v-if="cartError" class="cart-feedback error">
          {{ cartError }}
        </p>

        <div class="detail-divider"></div>

        <h2>Información del producto</h2>

        <dl class="spec-list">

          <div>
            <dt>Categoría</dt>
            <dd>
              {{ product.category?.name || 'No especificada' }}
            </dd>
          </div>

          <div>
            <dt>Marca</dt>
            <dd>
              {{ product.brand?.name || 'No especificada' }}
            </dd>
          </div>

          <div>
            <dt>SKU</dt>
            <dd>{{ product.sku || 'No registrado' }}</dd>
          </div>

          <div>
            <dt>Stock</dt>
            <dd>{{ product.current_stock }}</dd>
          </div>

          <div>
            <dt>Stock mínimo</dt>
            <dd>{{ product.minimum_stock }}</dd>
          </div>

        </dl>

        <template v-if="product.technical_specifications">

          <h2 class="spec-heading">
            Especificaciones técnicas
          </h2>

          <dl class="spec-list">

            <div
              v-for="(value, key) in product.technical_specifications"
              :key="key"
            >
              <dt>{{ key.replaceAll('_', ' ') }}</dt>

              <dd>
                {{
                  typeof value === 'object'
                    ? JSON.stringify(value)
                    : value
                }}
              </dd>
            </div>

          </dl>

        </template>

      </div>

    </section>

  </main>
</template>

<style scoped>
.cart-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.25rem;
  flex-wrap: wrap;
}

.qty-label {
  font-size: 0.9rem;
  font-weight: 600;
}

.qty-input {
  width: 72px;
  padding: 0.5rem 0.6rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.95rem;
}

.add-cart-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.cart-feedback {
  margin-top: 0.75rem;
  padding: 0.6rem 0.9rem;
  border-radius: 6px;
  font-size: 0.9rem;
}

.cart-feedback.success {
  background: #dcfce7;
  color: #166534;
}

.cart-feedback.success a {
  margin-left: 0.5rem;
  font-weight: 600;
  text-decoration: underline;
}

.cart-feedback.error {
  background: #fee2e2;
  color: #991b1b;
}
</style>