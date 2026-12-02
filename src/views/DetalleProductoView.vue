
<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { productService } from '../api/products'

const route = useRoute()
const router = useRouter()

const product = ref(null)
const loading = ref(true)
const error = ref('')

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
