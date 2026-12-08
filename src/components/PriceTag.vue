<script setup>
import { computed } from 'vue'

// price      -> precio final (el que se paga)
// listPrice  -> precio original (sin descuento)
// percent    -> porcentaje de descuento (0 = sin descuento)
const props = defineProps({
  price: { type: [String, Number], default: 0 },
  listPrice: { type: [String, Number], default: null },
  percent: { type: [String, Number], default: 0 },
})

const hasDiscount = computed(() => Number(props.percent) > 0 && props.listPrice !== null)

const money = (value) => `S/ ${Number(value || 0).toFixed(2)}`

// 20.00 -> "20", 12.50 -> "12.5"
const percentLabel = computed(() => `-${Number(props.percent)}%`)
</script>

<template>
  <span class="price-tag">
    <span class="price-final" :class="{ discounted: hasDiscount }">{{ money(price) }}</span>
    <template v-if="hasDiscount">
      <span class="price-old">{{ money(listPrice) }}</span>
      <span class="price-badge">{{ percentLabel }}</span>
    </template>
  </span>
</template>

<style scoped>
.price-tag {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.2rem 0.5rem;
}

.price-final.discounted {
  color: var(--red, #e00025);
}

.price-old {
  font-size: 0.78em;
  font-weight: 600;
  color: #9ca3af;
  text-decoration: line-through;
}

.price-badge {
  font-size: 0.7rem;
  font-weight: 800;
  color: #ffffff;
  background: var(--red, #e00025);
  padding: 0.12rem 0.4rem;
  border-radius: 5px;
}
</style>
