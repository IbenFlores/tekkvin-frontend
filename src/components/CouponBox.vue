<script setup>
import { ref } from 'vue'
import { useCartStore } from '@/stores/cart'

const cartStore = useCartStore()
const code = ref('')

const handleApply = async () => {
  if (!code.value.trim()) return
  const ok = await cartStore.applyCoupon(code.value)
  if (ok) code.value = ''
}
</script>

<template>
  <div class="coupon-box">
    <p class="coupon-label">¿Tienes un cupón?</p>

    <!-- Cupón ya aplicado -->
    <div v-if="cartStore.coupon" class="coupon-applied">
      <div>
        <strong>{{ cartStore.coupon.code }}</strong>
        <span v-if="cartStore.coupon.description">{{ cartStore.coupon.description }}</span>
      </div>
      <button
        type="button"
        class="coupon-remove"
        :disabled="cartStore.couponLoading"
        @click="cartStore.removeCoupon()"
      >
        Quitar
      </button>
    </div>

    <!-- Formulario (sin <form>, se usa Enter con @keyup) -->
    <div v-else class="coupon-form">
      <input
        v-model="code"
        type="text"
        class="coupon-input"
        placeholder="Código de cupón"
        maxlength="50"
        autocomplete="off"
        :disabled="cartStore.couponLoading"
        @keyup.enter="handleApply"
      />
      <button
        type="button"
        class="coupon-apply"
        :disabled="cartStore.couponLoading || !code.trim()"
        @click="handleApply"
      >
        {{ cartStore.couponLoading ? 'Verificando...' : 'Aplicar' }}
      </button>
    </div>

    <p v-if="cartStore.couponError" class="coupon-message error">
      {{ cartStore.couponError }}
    </p>
    <p v-else-if="cartStore.couponWarning" class="coupon-message warning">
      {{ cartStore.couponWarning }}
    </p>
  </div>
</template>

<style scoped>
.coupon-box {
  margin-bottom: 1.15rem;
}

.coupon-label {
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #6b7280;
}

.coupon-form {
  display: flex;
  gap: 0.5rem;
}

.coupon-input {
  flex: 1;
  min-width: 0;
  padding: 0.6rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  text-transform: uppercase;
  font-size: 0.9rem;
}

.coupon-input:focus {
  outline: none;
  border-color: var(--red, #e00025);
}

.coupon-apply {
  padding: 0.6rem 0.95rem;
  border: none;
  border-radius: 8px;
  background: #111111;
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
}

.coupon-apply:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.coupon-applied {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.65rem 0.85rem;
  background: #f0fdf4;
  border: 1px dashed #16a34a;
  border-radius: 8px;
}

.coupon-applied strong {
  display: block;
  color: #15803d;
  letter-spacing: 0.04em;
}

.coupon-applied span {
  font-size: 0.78rem;
  color: #4b5563;
}

.coupon-remove {
  background: transparent;
  border: none;
  color: #6b7280;
  font-size: 0.82rem;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

.coupon-message {
  margin: 0.5rem 0 0;
  font-size: 0.82rem;
  font-weight: 600;
}

.coupon-message.error {
  color: #b91c1c;
}

.coupon-message.warning {
  color: #b45309;
}
</style>
