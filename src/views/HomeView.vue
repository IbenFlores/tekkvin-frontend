<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { productService } from '../api/products'
import PriceTag from '../components/PriceTag.vue'

const router = useRouter()

// =====================================================
// ESTADOS
// =====================================================

const products = ref([])
const catalogProducts = ref([])

const loading = ref(true)
const loadingCatalog = ref(true)
const error = ref('')

const selectedCategory = ref('')
const selectedBrand = ref('')
const selectedSpecs = ref({})
const search = ref('')
const sortBy = ref('featured')

// Galería de imágenes
const showGallery = ref(false)
const selectedProduct = ref(null)
const selectedImageIndex = ref(0)
const zoomed = ref(false)

// =====================================================
// NORMALIZACIÓN E IMÁGENES
// =====================================================

function normalizeProducts(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.results)) return response.results
  return []
}

function normalizeImageUrl(image) {
  if (!image) return null

  const candidate = typeof image === 'string'
    ? image
    : image.image_url || image.url || image.image || image.storage_path

  if (typeof candidate !== 'string') return null

  const url = candidate.trim()

  if (!/^https?:\/\//i.test(url)) return null

  return url
}

function productImages(product) {
  const rawImages = product?.images
  const images = Array.isArray(rawImages)
    ? rawImages
    : Array.isArray(rawImages?.results)
      ? rawImages.results
      : []

  return images
    .map((image, index) => ({
      ...((typeof image === 'object' && image !== null) ? image : {}),
      image_url: normalizeImageUrl(image),
      _originalIndex: index,
    }))
    .filter(image => image.image_url)
    .sort((a, b) => {
      const aPrimary = a.is_primary === true || a.is_primary === 1 || a.is_primary === 'true'
      const bPrimary = b.is_primary === true || b.is_primary === 1 || b.is_primary === 'true'

      if (aPrimary && !bPrimary) return -1
      if (!aPrimary && bPrimary) return 1

      return (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0)
        || a._originalIndex - b._originalIndex
    })
    .map(({ _originalIndex, ...image }) => image)
}

function productImage(product) {
  const images = productImages(product)
  if (images.length) return images[0].image_url

  return normalizeImageUrl(product?.main_image)
}

function handleImageError(event) {
  event.target.style.display = 'none'
}

// =====================================================
// CATEGORÍAS Y MARCAS
// =====================================================

const categories = computed(() => {
  const map = new Map()

  catalogProducts.value.forEach(product => {
    if (product.category?.id != null && product.category?.name) {
      map.set(product.category.id, product.category.name)
    }
  })

  return [...map.entries()].map(([id, name]) => ({ id, name }))
})

const brands = computed(() => {
  const map = new Map()

  catalogProducts.value.forEach(product => {
    if (product.brand?.id != null && product.brand?.name) {
      map.set(product.brand.id, product.brand.name)
    }
  })

  return [...map.entries()].map(([id, name]) => ({ id, name }))
})

// =====================================================
// ESPECIFICACIONES TÉCNICAS
// =====================================================

function getSpecifications(product) {
  const specs = product?.technical_specifications
  return specs && typeof specs === 'object' && !Array.isArray(specs) ? specs : {}
}

function formatFacetValue(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  return ''
}

function formatFacetLabel(key) {
  const labels = {
    cpu: 'Procesador',
    processor: 'Procesador',
    procesador: 'Procesador',
    ram: 'Memoria RAM',
    memoria_ram: 'Memoria RAM',
    storage: 'Almacenamiento',
    almacenamiento: 'Almacenamiento',
    panel: 'Tipo de panel',
    panel_type: 'Tipo de panel',
    tipo_panel: 'Tipo de panel',
    resolution: 'Resolución',
    resolucion: 'Resolución',
    refresh_rate: 'Frecuencia de actualización',
    frecuencia: 'Frecuencia de actualización',
    frecuencia_actualizacion: 'Frecuencia de actualización',
    screen_size: 'Tamaño de pantalla',
    tamano_pantalla: 'Tamaño de pantalla',
    pulgadas: 'Tamaño de pantalla',
    gpu: 'Tarjeta gráfica',
    graphics_card: 'Tarjeta gráfica',
    tarjeta_grafica: 'Tarjeta gráfica',
    vram: 'Memoria VRAM',
    manufacturer: 'Fabricante',
    fabricante: 'Fabricante',
    display_technology: 'Tecnología de pantalla',
    tecnologia_pantalla: 'Tecnología de pantalla',
    smart_tv: 'Smart TV',
  }

  const normalizedKey = key.toLowerCase()
  if (labels[normalizedKey]) return labels[normalizedKey]

  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, letter => letter.toUpperCase())
}

const categoryProducts = computed(() => {
  if (!selectedCategory.value) return []

  return catalogProducts.value.filter(product => {
    const matchesCategory =
      String(product.category?.id) === String(selectedCategory.value)
    const matchesBrand =
      !selectedBrand.value ||
      String(product.brand?.id) === String(selectedBrand.value)

    return matchesCategory && matchesBrand
  })
})

const availableSpecFilters = computed(() => {
  const facets = new Map()

  categoryProducts.value.forEach(product => {
    const specifications = getSpecifications(product)

    Object.entries(specifications).forEach(([key, value]) => {
      if (value === null || value === undefined) return
      const list = Array.isArray(value) ? value : [value]

      list.forEach(item => {
        const formatted = formatFacetValue(item).trim()
        if (!formatted) return

        if (!facets.has(key)) facets.set(key, new Set())
        facets.get(key).add(formatted)
      })
    })
  })

  return [...facets.entries()]
    .map(([key, values]) => ({
      key,
      label: formatFacetLabel(key),
      options: [...values].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      ),
    }))
    .sort((a, b) => a.label.localeCompare(b.label))
})

// =====================================================
// CARGA DE DATOS
// =====================================================

async function loadCatalogOptions() {
  loadingCatalog.value = true
  try {
    const response = await productService.getProducts()
    catalogProducts.value = normalizeProducts(response)
  } catch (err) {
    console.error('Error al cargar opciones del catálogo:', err)
  } finally {
    loadingCatalog.value = false
  }
}

async function loadProducts() {
  loading.value = true
  error.value = ''

  try {
    const params = {}
    if (selectedCategory.value) params.category = selectedCategory.value
    if (selectedBrand.value) params.brand = selectedBrand.value

    const response = await productService.getProducts(params)
    products.value = normalizeProducts(response)
  } catch (err) {
    console.error('Error al cargar productos:', err)
    error.value = 'No se pudieron cargar los productos. Verifica la conexión con el servidor.'
    products.value = []
  } finally {
    loading.value = false
  }
}

async function onCategoryChange() {
  selectedSpecs.value = {}
  await loadProducts()
}

async function onBrandChange() {
  selectedSpecs.value = {}
  await loadProducts()
}

// =====================================================
// FILTROS Y ORDENAMIENTO
// =====================================================

function matchesSpecifications(product) {
  const specifications = getSpecifications(product)

  return Object.entries(selectedSpecs.value).every(([key, selectedValue]) => {
    if (!selectedValue) return true

    const productValue = specifications[key]
    const list = Array.isArray(productValue) ? productValue : [productValue]
    return list.some(item => formatFacetValue(item) === selectedValue)
  })
}

const visibleProducts = computed(() => {
  const query = search.value.trim().toLowerCase()

  const filtered = products.value.filter(product => {
    const searchableText = [
      product.name,
      product.sku,
      product.brand?.name,
      product.category?.name,
      JSON.stringify(getSpecifications(product)),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchesSearch = !query || searchableText.includes(query)
    return matchesSearch && matchesSpecifications(product)
  })

  if (sortBy.value === 'price-asc') {
    return [...filtered].sort((a, b) => Number(a.final_price ?? a.sale_price) - Number(b.final_price ?? b.sale_price))
  }
  if (sortBy.value === 'price-desc') {
    return [...filtered].sort((a, b) => Number(b.final_price ?? b.sale_price) - Number(a.final_price ?? a.sale_price))
  }
  if (sortBy.value === 'name') {
    return [...filtered].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  }

  return filtered
})

function clearSpecifications() {
  selectedSpecs.value = {}
}

async function clearFilters() {
  selectedCategory.value = ''
  selectedBrand.value = ''
  selectedSpecs.value = {}
  search.value = ''
  sortBy.value = 'featured'
  await loadProducts()
}

// =====================================================
// GALERÍA DE IMÁGENES
// =====================================================

function openGallery(product) {
  if (!productImage(product)) return
  selectedProduct.value = product
  selectedImageIndex.value = 0
  zoomed.value = false
  showGallery.value = true
}

function closeGallery() {
  showGallery.value = false
  selectedProduct.value = null
  selectedImageIndex.value = 0
  zoomed.value = false
}

const selectedProductImages = computed(() => {
  if (!selectedProduct.value) return []

  const images = productImages(selectedProduct.value)
  if (images.length) return images

  const mainImage = productImage(selectedProduct.value)
  return mainImage
    ? [{
        image_url: mainImage,
        alt_text: selectedProduct.value.name,
        is_primary: true,
        sort_order: 0,
      }]
    : []
})

const currentGalleryImage = computed(() => {
  return selectedProductImages.value[selectedImageIndex.value]?.image_url || null
})

function selectGalleryImage(index) {
  selectedImageIndex.value = index
  zoomed.value = false
}

function previousImage() {
  const total = selectedProductImages.value.length
  if (!total) return
  selectedImageIndex.value = (selectedImageIndex.value - 1 + total) % total
  zoomed.value = false
}

function nextImage() {
  const total = selectedProductImages.value.length
  if (!total) return
  selectedImageIndex.value = (selectedImageIndex.value + 1) % total
  zoomed.value = false
}

function toggleZoom() {
  zoomed.value = !zoomed.value
}

function handleGalleryKeydown(event) {
  if (!showGallery.value) return
  if (event.key === 'Escape') closeGallery()
  if (event.key === 'ArrowLeft') previousImage()
  if (event.key === 'ArrowRight') nextImage()
}

watch(showGallery, isOpen => {
  if (isOpen) {
    window.addEventListener('keydown', handleGalleryKeydown)
  } else {
    window.removeEventListener('keydown', handleGalleryKeydown)
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGalleryKeydown)
})

// =====================================================
// NAVEGACIÓN Y FORMATO
// =====================================================

function openProduct(product) {
  router.push({
    name: 'product-detail',
    params: { id: product.id },
  })
}

function formatPrice(price) {
  const value = Number(price)
  if (!Number.isFinite(value)) return 'S/ 0.00'

  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
  }).format(value)
}

function stockLabel(stock) {
  const quantity = Number(stock || 0)
  if (quantity <= 0) return 'Agotado'
  if (quantity <= 5) return `Últimas ${quantity} unidades`
  return 'Disponible'
}

function stockClass(stock) {
  const quantity = Number(stock || 0)
  if (quantity <= 0) return 'stock-out'
  if (quantity <= 5) return 'stock-low'
  return 'stock-available'
}

onMounted(async () => {
  await Promise.all([
    loadCatalogOptions(),
    loadProducts(),
  ])
})
</script>

<template>
  <main class="catalog-page">
    <!-- PORTADA NEGRA Y ROJA -->
    <section class="catalog-hero">
      <div class="hero-content">
        <p class="hero-eyebrow">TEKKVIN · TECNOLOGÍA</p>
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

    <!-- ENCABEZADO -->
    <section class="catalog-heading">
      <div>
        <p class="eyebrow">NUESTRO CATÁLOGO</p>
        <h2>Productos destacados</h2>
        <p class="muted">Productos activos disponibles en nuestra tienda.</p>
      </div>

      <span class="result-count">
        {{ visibleProducts.length }} {{ visibleProducts.length === 1 ? 'producto' : 'productos' }}
      </span>
    </section>

    <!-- DISTRIBUCIÓN PRINCIPAL -->
    <section class="catalog-layout">
      <!-- FILTROS GENERALES -->
      <aside class="filter-panel">
        <div class="filter-title">
          <h3>Filtros</h3>
          <button type="button" class="text-button" @click="clearFilters">
            Limpiar
          </button>
        </div>

        <label class="field-label" for="filter-category">Categoría</label>
        <select
          id="filter-category"
          v-model="selectedCategory"
          class="filter-select"
          @change="onCategoryChange"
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

        <label class="field-label" for="filter-brand">Marca</label>
        <select
          id="filter-brand"
          v-model="selectedBrand"
          class="filter-select"
          @change="onBrandChange"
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

      <!-- ÁREA DE PRODUCTOS -->
      <div class="products-area">
        <!-- BUSCADOR Y ORDENAMIENTO -->
        <div class="toolbar">
          <label class="search-box">
            <span>⌕</span>
            <input
              v-model="search"
              type="search"
              placeholder="Buscar producto, marca, SKU o especificación..."
            />
          </label>

          <select v-model="sortBy" class="sort-select" aria-label="Ordenar productos">
            <option value="featured">Ordenar: destacados</option>
            <option value="price-asc">Precio: menor a mayor</option>
            <option value="price-desc">Precio: mayor a menor</option>
            <option value="name">Nombre: A-Z</option>
          </select>
        </div>

        <!-- FILTROS TÉCNICOS HORIZONTALES -->
        <div v-if="selectedCategory" class="technical-toolbar">
          <div class="technical-toolbar-header">
            <div>
              <h3>Filtrar por características</h3>
              <p>Selecciona las especificaciones que buscas.</p>
            </div>

            <button
              v-if="Object.values(selectedSpecs).some(Boolean)"
              type="button"
              class="technical-clear-button"
              @click="clearSpecifications"
            >
              Limpiar características
            </button>
          </div>

          <div v-if="availableSpecFilters.length" class="technical-filters-horizontal">
            <div
              v-for="facet in availableSpecFilters"
              :key="facet.key"
              class="technical-filter-horizontal"
            >
              <label class="technical-field-label" :for="`facet-${facet.key}`">
                {{ facet.label }}
              </label>

              <select
                :id="`facet-${facet.key}`"
                v-model="selectedSpecs[facet.key]"
                class="technical-select"
              >
                <option value="">Todas</option>
                <option
                  v-for="option in facet.options"
                  :key="option"
                  :value="option"
                >
                  {{ option }}
                </option>
              </select>
            </div>
          </div>

          <p v-else class="technical-filter-note">
            Esta categoría todavía no tiene características técnicas registradas.
          </p>
        </div>

        <!-- CARGANDO -->
        <div v-if="loading" class="state-panel">
          <div class="loader"></div>
          <p>Cargando productos...</p>
        </div>

        <!-- ERROR -->
        <div v-else-if="error" class="state-panel error-panel">
          <h3>No se pudo cargar el catálogo</h3>
          <p>{{ error }}</p>
          <button type="button" class="primary-button" @click="loadProducts">
            Intentar nuevamente
          </button>
        </div>

        <!-- LISTADO DE PRODUCTOS -->
        <div v-else-if="visibleProducts.length" class="product-grid">
          <article
            v-for="product in visibleProducts"
            :key="product.id"
            class="product-card"
          >
            <div class="product-visual">
              <span class="visual-category">
                {{ product.category?.name || 'TEKKVIN' }}
              </span>

              <span v-if="product.has_discount" class="discount-badge">
                -{{ Number(product.discount_percentage) }}%
              </span>

              <img
                v-if="productImage(product)"
                :src="productImage(product)"
                :alt="product.name"
                class="product-image"
                loading="lazy"
                @error="handleImageError"
                @click="openGallery(product)"
              />

              <div v-else class="product-monogram" @click="openProduct(product)">
                {{ (product.name || 'P').charAt(0).toUpperCase() }}
              </div>

              <button
                v-if="productImages(product).length > 1"
                type="button"
                class="gallery-badge"
                @click.stop="openGallery(product)"
              >
                {{ productImages(product).length }} fotos
              </button>

              <span class="stock-text" :class="stockClass(product.current_stock)">
                {{ stockLabel(product.current_stock) }}
              </span>
            </div>

            <button
              type="button"
              class="product-card-button"
              @click="openProduct(product)"
            >
              <div class="product-info">
                <p class="product-brand">
                  {{ product.brand?.name || 'Sin marca' }}
                </p>

                <h3>{{ product.name }}</h3>

                <p class="product-sku">
                  SKU: {{ product.sku || 'No registrado' }}
                </p>

                <div class="product-card-bottom">
                  <PriceTag
                    class="card-price"
                    :price="product.final_price ?? product.sale_price"
                    :list-price="product.has_discount ? product.sale_price : null"
                    :percent="product.discount_percentage"
                  />
                  <span class="view-link">Ver detalle →</span>
                </div>
              </div>
            </button>
          </article>
        </div>

        <!-- SIN RESULTADOS -->
        <div v-else class="state-panel">
          <h3>No encontramos productos</h3>
          <p>Prueba cambiando los filtros o el término de búsqueda.</p>
          <button type="button" class="secondary-button" @click="clearFilters">
            Quitar filtros
          </button>
        </div>
      </div>
    </section>

    <!-- MODAL DE GALERÍA -->
    <Teleport to="body">
      <div
        v-if="showGallery"
        class="gallery-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="selectedProduct?.name || 'Galería de producto'"
        @click.self="closeGallery"
      >
        <div class="gallery-dialog">
          <div class="gallery-header">
            <div>
              <p class="gallery-brand">{{ selectedProduct?.brand?.name || 'TEKKVIN' }}</p>
              <h3>{{ selectedProduct?.name }}</h3>
            </div>

            <div class="gallery-actions">
              <button type="button" class="gallery-btn" @click="toggleZoom">
                {{ zoomed ? 'Ajustar' : 'Zoom' }}
              </button>
              <button
                type="button"
                class="gallery-close"
                aria-label="Cerrar galería"
                @click="closeGallery"
              >
                ✕
              </button>
            </div>
          </div>

          <div class="gallery-stage">
            <button
              v-if="selectedProductImages.length > 1"
              type="button"
              class="gallery-nav prev"
              aria-label="Imagen anterior"
              @click="previousImage"
            >
              ‹
            </button>

            <img
              v-if="currentGalleryImage"
              :src="currentGalleryImage"
              :alt="selectedProduct?.name || 'Imagen del producto'"
              class="gallery-main-image"
              :class="{ zoomed }"
              @click="toggleZoom"
            />

            <button
              v-if="selectedProductImages.length > 1"
              type="button"
              class="gallery-nav next"
              aria-label="Siguiente imagen"
              @click="nextImage"
            >
              ›
            </button>
          </div>

          <div v-if="selectedProductImages.length > 1" class="gallery-thumbs">
            <button
              v-for="(img, idx) in selectedProductImages"
              :key="img.id || `${img.image_url}-${idx}`"
              type="button"
              class="thumb-item"
              :class="{ active: idx === selectedImageIndex }"
              @click="selectGalleryImage(idx)"
            >
              <img
                :src="img.image_url"
                :alt="img.alt_text || selectedProduct?.name || 'Imagen del producto'"
                loading="lazy"
                @error="handleImageError"
              />
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </main>
</template>

<style scoped>
.catalog-page {
  max-width: 1280px;
  margin: 0 auto;
  padding: 28px 20px 64px;
  color: #171717;
  overflow: visible;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #dc2626;
}

.muted {
  margin: 6px 0 0;
  color: #737373;
  font-size: 14px;
}

/* =====================================================
   PORTADA NEGRA Y ROJA
===================================================== */

.catalog-hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 36px;
  background: linear-gradient(135deg, #09090b 0%, #18181b 65%, #2a090c 100%);
  border: 1px solid #27272a;
  border-radius: 16px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18);
  overflow: visible;
}

.hero-content {
  min-width: 0;
  overflow: visible;
}

.hero-eyebrow {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #ef4444;
}

.catalog-hero h1 {
  margin: 0;
  padding-top: 2px;
  font-size: clamp(2rem, 4vw, 3rem);
  line-height: 1.15;
  font-weight: 800;
  color: #ffffff;
  overflow: visible;
}

.catalog-hero h1 span {
  color: #ef4444;
}

.hero-copy {
  margin: 12px 0 0;
  color: #d4d4d8;
  font-size: 16px;
  line-height: 1.5;
}

.hero-mark {
  flex: 0 0 auto;
  width: 76px;
  height: 76px;
  display: grid;
  place-items: center;
  font-size: 36px;
  font-weight: 900;
  color: #ef4444;
  background: rgba(220, 38, 38, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 20px;
}

.catalog-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin: 32px 0 20px;
}

.catalog-heading h2 {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
}

.result-count {
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 600;
  color: #404040;
  background: #f5f5f5;
  border-radius: 999px;
  white-space: nowrap;
}

/* =====================================================
   LAYOUT PRINCIPAL Y PANEL LATERAL
===================================================== */

.catalog-layout {
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.filter-panel {
  position: sticky;
  top: 20px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #e5e5e5;
  border-radius: 12px;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.04);
}

.filter-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.filter-title h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.text-button {
  padding: 0;
  font-size: 13px;
  font-weight: 600;
  color: #dc2626;
  background: none;
  border: none;
  cursor: pointer;
}

.text-button:hover {
  color: #991b1b;
}

.field-label {
  display: block;
  margin: 14px 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: #404040;
}

.filter-select,
.sort-select {
  width: 100%;
  height: 42px;
  padding: 0 12px;
  font-size: 14px;
  color: #262626;
  background: #fafafa;
  border: 1px solid #d4d4d4;
  border-radius: 8px;
  outline: none;
  cursor: pointer;
}

.filter-select:focus,
.sort-select:focus {
  border-color: #dc2626;
  box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.1);
}

.filter-note {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #f0f0f0;
  font-size: 12px;
  color: #737373;
}

/* =====================================================
   BUSCADOR Y BARRA TÉCNICA
===================================================== */

.toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 12px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 42px;
  padding: 0 14px;
  background: #ffffff;
  border: 1px solid #d4d4d4;
  border-radius: 8px;
}

.search-box:focus-within {
  border-color: #dc2626;
  box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.1);
}

.search-box input {
  width: 100%;
  border: none;
  outline: none;
  font-size: 14px;
  color: #171717;
  background: transparent;
}

.technical-toolbar {
  width: 100%;
  box-sizing: border-box;
  margin: 20px 0 24px;
  padding: 20px;
  background: #ffffff;
  border: 1px solid #e5e5e5;
  border-radius: 12px;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.04);
}

.technical-toolbar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.technical-toolbar-header h3 {
  margin: 0;
  color: #171717;
  font-size: 17px;
  font-weight: 700;
}

.technical-toolbar-header p {
  margin: 5px 0 0;
  color: #737373;
  font-size: 13px;
}

.technical-filters-horizontal {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  width: 100%;
  overflow-x: auto;
  padding-bottom: 5px;
}

.technical-filter-horizontal {
  display: flex;
  flex-direction: column;
  flex: 1 1 160px;
  min-width: 150px;
  max-width: 240px;
  gap: 8px;
}

.technical-field-label {
  margin: 0;
  color: #404040;
  font-size: 12px;
  font-weight: 600;
}

.technical-select {
  width: 100%;
  min-width: 0;
  height: 42px;
  padding: 0 12px;
  color: #262626;
  background: #fafafa;
  border: 1px solid #d4d4d4;
  border-radius: 7px;
  outline: none;
  cursor: pointer;
}

.technical-select:hover {
  border-color: #a3a3a3;
}

.technical-select:focus {
  border-color: #dc2626;
  box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.1);
}

.technical-clear-button {
  color: #dc2626;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.technical-clear-button:hover {
  color: #991b1b;
}

.technical-filter-note {
  margin: 0;
  color: #737373;
  font-size: 13px;
}

/* =====================================================
   GRID Y TARJETAS DE PRODUCTO
===================================================== */

.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.product-card {
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid #e5e5e5;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.07);
}

.product-visual {
  position: relative;
  height: 190px;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.product-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  cursor: zoom-in;
}

.product-monogram {
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
  font-size: 28px;
  font-weight: 800;
  color: #dc2626;
  background: #fef2f2;
  border-radius: 16px;
  cursor: pointer;
}

.visual-category {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 700;
  color: #262626;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 999px;
  white-space: nowrap;
}

.product-visual .stock-text {
  position: absolute;
  bottom: 8px;
  right: 10px;
  z-index: 2;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.9);
  white-space: nowrap;
}

.stock-available {
  color: #15803d;
}

.stock-low {
  color: #ea580c;
}

.stock-out {
  color: #dc2626;
}

.gallery-badge {
  position: absolute;
  bottom: 8px;
  left: 10px;
  z-index: 2;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 700;
  color: #ffffff;
  background: rgba(23, 23, 23, 0.78);
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.product-card-button {
  flex: 1 1 auto;
  width: 100%;
  padding: 16px;
  text-align: left;
  background: transparent;
  border: none;
  cursor: pointer;
}

.product-info {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.product-brand {
  margin: 0 0 4px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  color: #dc2626;
}

.product-info h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #171717;
}

.product-sku {
  margin: 6px 0 14px;
  font-size: 12px;
  color: #737373;
}

.product-card-bottom {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.product-card-bottom strong {
  font-size: 17px;
  color: #171717;
}

.card-price {
  font-size: 17px;
  font-weight: 700;
  color: #171717;
}

.discount-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  padding: 4px 9px;
  font-size: 12px;
  font-weight: 800;
  color: #ffffff;
  background: #e00025;
  border-radius: 6px;
}

.view-link {
  font-size: 13px;
  font-weight: 600;
  color: #dc2626;
}

/* =====================================================
   ESTADOS Y BOTONES
===================================================== */

.state-panel {
  margin-top: 20px;
  padding: 40px 24px;
  text-align: center;
  background: #ffffff;
  border: 1px solid #e5e5e5;
  border-radius: 12px;
}

.error-panel h3 {
  color: #b91c1c;
}

.loader {
  width: 34px;
  height: 34px;
  margin: 0 auto 12px;
  border: 3px solid #f3f3f3;
  border-top-color: #dc2626;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.primary-button,
.secondary-button {
  margin-top: 12px;
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
}

.primary-button {
  color: #ffffff;
  background: #dc2626;
  border: none;
}

.secondary-button {
  color: #171717;
  background: #f5f5f5;
  border: 1px solid #d4d4d4;
}

/* =====================================================
   MODAL DE GALERÍA
===================================================== */

.gallery-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.78);
}

.gallery-dialog {
  width: min(920px, 100%);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  background: #171717;
  color: #ffffff;
  border-radius: 14px;
  overflow: hidden;
}

.gallery-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.gallery-brand {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  color: #f87171;
  text-transform: uppercase;
}

.gallery-header h3 {
  margin: 2px 0 0;
  font-size: 18px;
}

.gallery-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.gallery-btn,
.gallery-close {
  padding: 8px 12px;
  color: #ffffff;
  background: rgba(255, 255, 255, 0.12);
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.gallery-stage {
  position: relative;
  min-height: 360px;
  max-height: 62vh;
  display: grid;
  place-items: center;
  overflow: auto;
  background: #0a0a0a;
  border-radius: 10px;
}

.gallery-main-image {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
  transition: transform 0.2s ease;
  cursor: zoom-in;
}

.gallery-main-image.zoomed {
  max-width: none;
  max-height: none;
  transform: scale(1.65);
  cursor: zoom-out;
}

.gallery-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  font-size: 24px;
  color: #ffffff;
  background: rgba(23, 23, 23, 0.75);
  border: none;
  border-radius: 999px;
  cursor: pointer;
}

.gallery-nav.prev {
  left: 12px;
}

.gallery-nav.next {
  right: 12px;
}

.gallery-thumbs {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.thumb-item {
  flex: 0 0 72px;
  height: 54px;
  padding: 0;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 8px;
  background: #262626;
  cursor: pointer;
}

.thumb-item.active {
  border-color: #ef4444;
}

.thumb-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* =====================================================
   RESPONSIVE
===================================================== */

@media (max-width: 1024px) {
  .catalog-layout {
    grid-template-columns: 1fr;
  }

  .filter-panel {
    position: static;
  }

  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .toolbar {
    grid-template-columns: 1fr;
  }

  .technical-toolbar {
    padding: 15px;
  }

  .technical-toolbar-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .technical-filters-horizontal {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    overflow-x: visible;
  }

  .technical-filter-horizontal {
    min-width: 0;
    max-width: none;
  }
}

@media (max-width: 560px) {
  .catalog-hero {
    padding: 24px;
  }

  .hero-mark {
    display: none;
  }

  .product-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 420px) {
  .technical-filters-horizontal {
    grid-template-columns: 1fr;
  }
}
</style>