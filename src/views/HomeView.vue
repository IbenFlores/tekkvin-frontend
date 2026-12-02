
<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { productService } from '../api/products'

const router = useRouter()

const products = ref([])
const loading = ref(true)
const error = ref('')

const selectedCategory = ref('')
const selectedBrand = ref('')
const search = ref('')
const sortBy = ref('featured')

// Obtener categorías disponibles a partir de los productos
const categories = computed(() => {
  const values = new Map()

  products.value.forEach(product => {
    if (product.category?.id != null) {
      values.set(product.category.id, product.category.name)
    }
  })

  return [...values].map(([id, name]) => ({ id, name }))
})

// Obtener marcas disponibles
const brands = computed(() => {
  const values = new Map()

  products.value.forEach(product => {
    if (product.brand?.id != null) {
      values.set(product.brand.id, product.brand.name)
    }
  })

  return [...values].map(([id, name]) => ({ id, name }))
})

// Aplicar búsqueda y ordenamiento
const visibleProducts = computed(() => {
  let result = products.value.filter(product => {
    const text = `
      ${product.name || ''}
      ${product.sku || ''}
      ${product.brand?.name || ''}
    `.toLowerCase()

    return text.includes(search.value.toLowerCase())
  })

  if (sortBy.value === 'price-asc') {
    result.sort((a, b) =>
      Number(a.sale_price) - Number(b.sale_price)
    )
  }

  if (sortBy.value === 'price-desc') {
    result.sort((a, b) =>
      Number(b.sale_price) - Number(a.sale_price)
    )
  }

  if (sortBy.value === 'name') {
    result.sort((a, b) =>
      a.name.localeCompare(b.name)
    )
  }

  return result
})

// Consultar el backend
async function loadProducts() {
  loading.value = true
  error.value = ''

  try {
    products.value = await productService.getProducts({
      category: selectedCategory.value,
      brand: selectedBrand.value,
    })
  } catch (err) {
    console.error('Error al cargar productos:', err)

    error.value =
      'No fue posible cargar los productos. Verifica la conexión con el servidor.'

    products.value = []
  } finally {
    loading.value = false
  }
}

// Cambiar de categoría o marca y volver a consultar
function applyFilters() {
  loadProducts()
}

// Limpiar filtros
function clearFilters() {
  selectedCategory.value = ''
  selectedBrand.value = ''
  search.value = ''
  sortBy.value = 'featured'

  loadProducts()
}

// Abrir el detalle del producto
function openProduct(product) {
  router.push({
    name: 'product-detail',
    params: { id: product.id },
  })
}

onMounted(loadProducts)
</script>

<template>
  <main class="catalog-page">

    <section class="catalog-hero">
      <div>
        <p class="eyebrow">TEKKVIN · TECNOLOGÍA</p>

        <h1>
          Encuentra tu próxima
          <br />
          <span>gran tecnología.</span>
        </h1>

        <p class="hero-copy">
          Explora nuestro catálogo de productos tecnológicos.
        </p>
      </div>

      <div class="hero-mark">T.</div>
    </section>

    <section class="catalog-heading">
      <div>
        <p class="eyebrow">NUESTRO CATÁLOGO</p>
        <h2>Productos destacados</h2>
        <p class="muted">
          Productos activos disponibles en nuestra tienda.
        </p>
      </div>

      <span class="result-count">
        {{ visibleProducts.length }} productos
      </span>
    </section>

    <section class="catalog-layout">

      <!-- Panel de filtros -->
      <aside class="filter-panel">

        <div class="filter-title">
          <h3>Filtros</h3>

          <button
            class="text-button"
            @click="clearFilters"
          >
            Limpiar
          </button>
        </div>

        <label class="field-label">
          Categoría
        </label>

        <select
          v-model="selectedCategory"
          class="filter-select"
          @change="applyFilters"
        >
          <option value="">Todas las categorías</option>

          <option
            v-for="category in categories"
            :key="category.id"
            :value="category.id"
          >
            {{ category.name }}
          </option>
        </select>

        <label class="field-label">
          Marca
        </label>

        <select
          v-model="selectedBrand"
          class="filter-select"
          @change="applyFilters"
        >
          <option value="">Todas las marcas</option>

          <option
            v-for="brand in brands"
            :key="brand.id"
            :value="brand.id"
          >
            {{ brand.name }}
          </option>
        </select>

        <div class="filter-note">
          Mostrando únicamente productos activos.
        </div>

      </aside>

      <!-- Catálogo -->
      <div class="products-area">

        <div class="toolbar">

          <label class="search-box">
            <span>⌕</span>

            <input
              v-model="search"
              type="search"
              placeholder="Buscar producto o marca..."
            />
          </label>

          <select
            v-model="sortBy"
            class="sort-select"
          >
            <option value="featured">
              Ordenar: destacados
            </option>

            <option value="price-asc">
              Precio: menor a mayor
            </option>

            <option value="price-desc">
              Precio: mayor a menor
            </option>

            <option value="name">
              Nombre: A-Z
            </option>
          </select>

        </div>

        <!-- Cargando -->
        <div v-if="loading" class="state-panel">
          <div class="loader"></div>
          <p>Cargando productos...</p>
        </div>

        <!-- Error -->
        <div
          v-else-if="error"
          class="state-panel error-panel"
        >
          <h3>No se pudo cargar el catálogo</h3>
          <p>{{ error }}</p>

          <button
            class="primary-button"
            @click="loadProducts"
          >
            Intentar nuevamente
          </button>
        </div>

        <!-- Productos -->
        <div
          v-else-if="visibleProducts.length"
          class="product-grid"
        >

          <article
            v-for="product in visibleProducts"
            :key="product.id"
            class="product-card"
          >

            <button
              class="product-card-button"
              @click="openProduct(product)"
            >

              <div class="product-visual">

                <span class="visual-category">
                  {{ product.category?.name || 'TEKKVIN' }}
                </span>

                <div class="product-monogram">
                  {{ (product.name || 'P').charAt(0).toUpperCase() }}
                </div>

                <span
                  class="stock-tag"
                  :class="{ 'out-stock': product.current_stock <= 0 }"
                >
                  {{
                    product.current_stock > 0
                      ? 'Disponible'
                      : 'Agotado'
                  }}
                </span>

              </div>

              <div class="product-info">

                <p class="product-brand">
                  {{ product.brand?.name || 'Sin marca' }}
                </p>

                <h3>{{ product.name }}</h3>

                <p class="product-sku">
                  SKU: {{ product.sku }}
                </p>

                <div class="product-card-bottom">
                  <strong>
                    S/ {{ Number(product.sale_price || 0).toFixed(2) }}
                  </strong>

                  <span class="view-link">
                    Ver detalle →
                  </span>
                </div>

              </div>

            </button>

          </article>

        </div>

        <!-- Sin resultados -->
        <div v-else class="state-panel">
          <h3>No encontramos productos</h3>

          <p>
            Prueba cambiando los filtros o el término de búsqueda.
          </p>

          <button
            class="secondary-button"
            @click="clearFilters"
          >
            Quitar filtros
          </button>
        </div>

      </div>

    </section>

  </main>
</template>
