import { createRouter, createWebHistory } from 'vue-router'
import CartView from '../views/CartView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/productos/:id',
      name: 'product-detail',
      component: () => import('../views/DetalleProductoView.vue'),
      props: true,
    },
    {
      path: '/carrito',
      name: 'cart',
      component: CartView,
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],

  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
