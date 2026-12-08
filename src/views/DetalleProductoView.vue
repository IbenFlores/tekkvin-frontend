
<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { productService } from '../api/products'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'
import PriceTag from '../components/PriceTag.vue'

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

const selectedImageIndex = ref(0)
const imageFailed = ref(false)

// Obtener URL de imagen
function getImageUrl(image) {
  if (!image) return null

  if (typeof image === 'string') {
    return image.startsWith('http://') || image.startsWith('https://')
      ? image
      : null
  }

  const url =
    image.image_url ||
    image.url ||
    image.src ||
    (typeof image.image === 'string' ? image.image : null)

  return typeof url === 'string' &&
    (url.startsWith('http://') || url.startsWith('https://'))
    ? url
    : null
}

// Imágenes del producto
const productImages = computed(() => {
  if (!product.value) return []

  const images = Array.isArray(product.value.images)
    ? product.value.images
    : []

  return images
    .filter(image => getImageUrl(image))
    .sort((a, b) => {
      if (a.is_primary && !b.is_primary) return -1
      if (!a.is_primary && b.is_primary) return 1
      return (a.sort_order ?? 0) - (b.sort_order ?? 0)
    })
})

// Imagen principal
const mainProductImage = computed(() => {
  if (productImages.value.length > 0) {
    const index = Math.min(
      selectedImageIndex.value,
      productImages.value.length - 1
    )

    return getImageUrl(productImages.value[index])
  }

  return getImageUrl(product.value?.main_image)
})

// Seleccionar imagen
function selectImage(index) {
  selectedImageIndex.value = index
  imageFailed.value = false
}

// Error de imagen
function handleDetailImageError(event) {
  console.error('Error al cargar imagen:', event.target.src)
  imageFailed.value = true
}

// Consultar producto
async function loadProduct() {
  loading.value = true
  error.value = ''
  product.value = null
  selectedImageIndex.value = 0
  imageFailed.value = false

  try {
    product.value = await productService.getProduct(route.params.id)

    console.log('Producto recibido:', product.value)
    console.log('Imágenes:', product.value?.images)
  } catch (err) {
    console.error('Error al consultar producto:', err)

    error.value = err.response?.status === 404
      ? 'El producto no existe o ya no está disponible.'
      : 'No fue posible consultar el producto.'
  } finally {
    loading.value = false
  }
}

// Agregar al carrito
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
    cartError.value =
      cartStore.error || 'No se pudo agregar el producto al carrito.'
  } finally {
    adding.value = false
  }
}

// Cargar producto al cambiar de ruta
watch(
  () => route.params.id,
  () => loadProduct(),
  { immediate: true }
)
</script>

<template>
  <main class="detail-page">

    <button class="back-link" @click="router.push('/')">
      ← Volver al catálogo
    </button>

    <!-- CARGANDO -->
    <div v-if="loading" class="state-panel">
      <div class="loader"></div>
      <p>Cargando información del producto...</p>
    </div>

    <!-- ERROR -->
    <div v-else-if="error" class="state-panel error-panel">
      <h2>Producto no disponible</h2>
      <p>{{ error }}</p>

      <button class="primary-button" @click="router.push('/')">
        Ir al catálogo
      </button>
    </div>

    <!-- DETALLE -->
    <section v-else-if="product" class="detail-card">

      <!-- GALERÍA -->
      <div class="detail-visual">

        <span class="visual-category">
          {{ product.category?.name || 'TEKKVIN' }}
        </span>

        <!-- Imagen principal -->
        <img
          v-if="mainProductImage && !imageFailed"
          :key="mainProductImage"
          :src="mainProductImage"
          :alt="product.name"
          class="detail-product-image"
          @error="handleDetailImageError"
        />

        <!-- Imagen alternativa -->
        <div v-else class="detail-monogram">
          {{ (product.name || 'P').charAt(0).toUpperCase() }}
        </div>

        <!-- Miniaturas -->
        <div
          v-if="productImages.length > 1"
          class="detail-thumbnails"
        >
          <button
            v-for="(image, index) in productImages"
            :key="image.id || index"
            type="button"
            class="detail-thumbnail"
            :class="{ active: selectedImageIndex === index }"
            @click="selectImage(index)"
          >
            <img
              :src="getImageUrl(image)"
              :alt="image.alt_text || `${product.name} - imagen ${index + 1}`"
            />
          </button>
        </div>

        <p
          v-if="productImages.length > 1"
          class="detail-image-counter"
        >
          Imagen {{ selectedImageIndex + 1 }} de {{ productImages.length }}
        </p>

      </div>

      <!-- INFORMACIÓN -->
      <div class="detail-content">

        <p class="eyebrow">
          {{ product.brand?.name || 'SIN MARCA' }}
        </p>

        <h1>{{ product.name }}</h1>

        <p class="detail-sku">
          Código SKU: {{ product.sku || 'No registrado' }}
        </p>

        <div class="detail-price">
          <PriceTag
            :price="product.final_price ?? product.sale_price"
            :list-price="product.has_discount ? product.sale_price : null"
            :percent="product.discount_percentage"
          />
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

        <!-- CARRITO -->
        <div class="cart-actions">

          <label class="qty-label" for="product-qty">
            Cantidad
          </label>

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

        <!-- INFORMACIÓN DEL PRODUCTO -->
        <h2>Información del producto</h2>

        <dl class="spec-list">

          <div>
            <dt>Categoría</dt>
            <dd>{{ product.category?.name || 'No especificada' }}</dd>
          </div>

          <div>
            <dt>Marca</dt>
            <dd>{{ product.brand?.name || 'No especificada' }}</dd>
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

        <!-- ESPECIFICACIONES -->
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
/* GALERÍA: CUADRO NEGRO MÁS PEQUEÑO */

.detail-visual {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;

  width: 100%;
  max-width: 380px;
  min-width: 0;
  min-height: 0;
  height: fit-content;

  margin: 0 auto;
  padding: 12px;

  box-sizing: border-box;
  border-radius: 12px;
}

/* IMAGEN PRINCIPAL */

.detail-product-image {
  display: block;
  width: 100%;
  height: 260px;
  max-height: 260px;
  min-height: 0;

  object-fit: contain;
  padding: 0;

  box-sizing: border-box;
}

/* MINIATURAS */

.detail-thumbnails {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;

  width: 100%;
  padding: 5px;

  box-sizing: border-box;
}

.detail-thumbnail {
  width: 58px;
  height: 50px;
  padding: 3px;

  overflow: hidden;
  background: #ffffff;
  border: 2px solid #d4d4d4;
  border-radius: 7px;

  cursor: pointer;
  transition: border-color 0.2s ease;
}

.detail-thumbnail:hover,
.detail-thumbnail.active {
  border-color: #dc2626;
}

.detail-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.detail-image-counter {
  margin: 0;
  color: #737373;
  font-size: 12px;
}

/* IMAGEN DE RESPALDO */

.detail-monogram {
  width: 100%;
  min-height: 180px;

  display: flex;
  align-items: center;
  justify-content: center;
}

/* CARRITO */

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
