# TEKKVIN Frontend

---

## Contenido

1. [Información del proyecto](#1-información-del-proyecto)
2. [Arquitectura y flujo de datos](#2-arquitectura-y-flujo-de-datos)
3. [Rutas, vistas y estado global](#3-rutas-vistas-y-estado-global)
4. [Historial de hitos en `main`](#4-historial-de-hitos-en-main)

---

## 1. Información del proyecto

| | |
|---|---|
| **Título** | TEKKVIN Frontend |
| **Repositorio** | [IbenFlores/tekkvin-frontend](https://github.com/IbenFlores/tekkvin-frontend) |
| **Rama principal** | `main` |
| **Despliegue** | [tekkvin-frontend.vercel.app](https://tekkvin-frontend.vercel.app) |
| **Stack** | Vue 3 · Vite 8 · Pinia 4 · Vue Router 5 · Axios |
| **Despliegue (Vercel)** | [https://tekkvin-frontend.vercel.app](https://tekkvin-frontend.vercel.app) |

### Participantes

| Integrante | GitHub |
|---|---|
| Iben Flores | [@IbenFlores](https://github.com/IbenFlores) |
| Kevin Chambilla | [@kevins2417](https://github.com/kevins2417) |
| Cinthia Blanco | [@Cinthia0709](https://github.com/Cinthia0709) |
| Lucia Luna | [@Lunaal](https://github.com/Lunaal) |

### Descripción

TEKKVIN Frontend es la aplicación web SPA (Single Page Application) de la tienda en línea de productos tecnológicos. Consume la API REST de **TEKKVIN Backend** y cubre cuatro módulos principales:

| Módulo | Funcionalidad |
|---|---|
| **Autenticación** | Registro e inicio de sesión con Google reCAPTCHA v2, persistencia de sesión por token y vista de perfil. |
| **Catálogo** | Exploración de productos destacados, filtrado por categoría y marca, búsqueda por texto, ordenamiento y vista de detalle. |
| **Carrito** | Creación automática del carrito por cliente, gestión de cantidades, eliminación de ítems y aplicación de cupones de descuento. |
| **Pedidos y Checkout** | Confirmación de compra con selección de modalidad de entrega (**Envío a domicilio** o **Recojo en tienda**), comprobante detallado e historial con opción de cancelación. |

### Tecnología utilizada

| Ítem | Tecnología |
|---|---|
| **Desarrollo** | Git · GitHub |
| **Framework UI** | Vue 3 (`<script setup>`) |
| **Empaquetador** | Vite 8 |
| **Enrutamiento** | Vue Router 5 (`createWebHistory`) |
| **Estado global** | Pinia 4 |
| **Cliente HTTP** | Axios 1.21 (con interceptores de autenticación y sesión) |
| **Seguridad** | Google reCAPTCHA v2 |
| **Infraestructura** | Vercel (SPA con rewrites en `vercel.json`) |

### Endpoints consumidos

Todas las solicitudes parten desde `VITE_API_URL` (por defecto `/api` en desarrollo mediante el proxy de Vite):

| Método | Ruta relativa | Servicio | Descripción |
|---|---|---|---|
| `POST` | `/auth/register/` | `stores/auth.js` | Registro de cliente con verificación CAPTCHA |
| `POST` | `/auth/login/` | `stores/auth.js` | Inicio de sesión y obtención de `Token` |
| `GET` | `/products/` | `api/products.js` | Listado de productos con filtros opcionales (`category`, `brand`) |
| `GET` | `/products/:id/` | `api/products.js` | Ficha y galería de imágenes de un producto |
| `POST` | `/carritos/` | `api/cart.js` | Creación de carrito activo para el cliente |
| `GET` | `/carritos/:id/` | `api/cart.js` | Consulta del estado, ítems y totales del carrito |
| `POST` | `/carritos/:id/items/` | `api/cart.js` | Alta o acumulación de productos en el carrito |
| `PATCH` | `/carritos/:id/items/:itemId/` | `api/cart.js` | Actualización de cantidad de un ítem |
| `DELETE` | `/carritos/:id/items/:itemId/` | `api/cart.js` | Eliminación de un ítem del carrito |
| `POST` | `/carritos/:id/cupon/` | `api/cart.js` | Validación y aplicación de cupón de descuento |
| `DELETE` | `/carritos/:id/cupon/` | `api/cart.js` | Retiro del cupón aplicado |
| `POST` | `/pedidos/` | `api/orders.js` | Confirmación de pedido con `delivery_method` y `delivery_address` |
| `GET` | `/pedidos/` | `api/orders.js` | Historial paginado de pedidos del cliente (`customer_id`, `page`) |
| `GET` | `/pedidos/:id/` | `api/orders.js` | Comprobante detallado de un pedido |
| `PATCH` | `/pedidos/:id/cancelar/` | `api/orders.js` | Cancelación de pedido registrado con reposición de stock |

### Reglas de interfaz y navegación

**Sesión y seguridad**
- El token emitido por Django REST Framework se almacena en `localStorage` y se inyecta automáticamente en cada petición mediante el encabezado `Authorization: Token <token>`.
- El interceptor global de respuestas (`src/api/interceptors.js`) detecta respuestas `401 Unauthorized` en rutas privadas, limpia la sesión local en Pinia y redirige a `/login` conservando la ruta de destino (`redirect`).
- Las vistas `/login` y `/register` están restringidas únicamente a usuarios no autenticados (`meta.guestOnly`), mientras que `/carrito`, `/checkout`, `/pedidos`, `/pedidos/:id` y `/perfil` exigen sesión activa (`meta.requiresAuth`).

**Carrito y Checkout**
- El identificador del carrito activo (`cart_id`) se sincroniza con `localStorage` y se valida contra el `customer_id` del usuario autenticado al recargar.
- Durante la confirmación del pedido (`/checkout`), el cliente debe indicar la modalidad de entrega: **Envío a domicilio** (exige ingresar dirección de entrega) o **Recojo en tienda** (asigna el punto de recojo principal sin costo adicional).
- Al confirmarse el pedido, el estado local del carrito se reinicia y se redirige al comprobante (`/pedidos/:id?creado=1`).

### Estructura del proyecto

```text
tekkvin-frontend/
├── index.html                            # Plantilla HTML raíz
├── jsconfig.json                         # Alias de rutas (@ -> ./src)
├── package.json                          # Dependencias y scripts de Vite
├── package-lock.json                     # Árbol bloqueado de dependencias
├── vercel.json                           # Reglas de reescritura SPA para Vercel
├── vite.config.js                        # Configuración de Vite y proxy local /api
├── public/
│   ├── favicon.ico
│   └── images/                           # Recursos estáticos locales de respaldo
└── src/
    ├── main.js                           # Punto de entrada (Vue, Pinia, Router, Interceptores)
    ├── App.vue                           # Contenedor principal y barra de navegación
    ├── api/                              # Capa de comunicación HTTP con Axios
    │   ├── client.js                     # Instancia base de Axios e inyección de Token
    │   ├── interceptors.js               # Manejo global de errores 401 y expiración
    │   ├── products.js                   # Servicios de catálogo y detalle de productos
    │   ├── cart.js                       # Servicios de carrito y cupones
    │   └── orders.js                     # Servicios de creación, consulta y cancelación de pedidos
    ├── assets/                           # Hojas de estilo globales y recursos gráficos
    │   ├── base.css
    │   ├── main.css
    │   └── logo.svg
    ├── components/                       # Componentes reutilizables de interfaz
    │   ├── CouponBox.vue                 # Formulario y estado de cupones en carrito/checkout
    │   ├── PriceTag.vue                  # Renderizado de precio final, precio lista y descuento
    │   └── RecaptchaWidget.vue           # Integración con Google reCAPTCHA v2
    ├── router/
    │   └── index.js                      # Definición de rutas y guardias de navegación
    ├── stores/                           # Almacenes de estado global con Pinia
    │   ├── auth.js                       # Estado de usuario, token, login, registro y perfil
    │   ├── cart.js                       # Estado del carrito, ítems, totales y cupones
    │   └── orders.js                     # Estado del checkout, historial y detalle de pedidos
    └── views/                            # Vistas de página asociadas al router
        ├── HomeView.vue                  # Catálogo principal con filtros y búsqueda
        ├── DetalleProductoView.vue       # Detalle técnico e imágenes del producto
        ├── CartView.vue                  # Gestión del carrito de compras
        ├── CheckoutView.vue              # Confirmación de compra y modalidad de entrega
        ├── OrdersView.vue                # Historial paginado de pedidos del cliente
        ├── OrderDetailView.vue           # Comprobante detallado y cancelación de pedido
        ├── ProfileView.vue               # Información de la cuenta del cliente
        ├── LoginView.vue                 # Inicio de sesión con reCAPTCHA
        └── RegisterView.vue              # Registro de nuevo cliente con reCAPTCHA
```

### Instalación y ejecución

**Requisitos:** Node.js `^22.18.0` o `>=24.12.0` y una instancia activa de **TEKKVIN Backend**.

```bash
git clone https://github.com/IbenFlores/tekkvin-frontend.git
cd tekkvin-frontend
npm install
```

Para apuntar a un servidor distinto al proxy local (`http://127.0.0.1:8000`), crear un archivo `.env` en la raíz del proyecto:

```env
VITE_API_URL=http://127.0.0.1:8000/api
VITE_RECAPTCHA_SITE_KEY=6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI
```

Ejecución en modo desarrollo:

```bash
npm run dev
```

La aplicación queda disponible en `http://localhost:5173/`.

Compilación para producción:

```bash
npm run build
```

---

## 2. Arquitectura y flujo de datos

```text
[Vistas Vue (.vue)]
       │
       ▼
[Stores Pinia (auth, cart, orders)]
       │
       ▼
[Servicios API (client.js + interceptors.js)] ──► Header: Authorization: Token <token>
       │
       ▼  HTTPS / JSON (CORS)
[TEKKVIN Backend (Django REST Framework)] ──► [Supabase PostgreSQL + Storage]
```

---

## 3. Rutas, vistas y estado global

### Mapa de rutas (`src/router/index.js`)

| Ruta | Nombre | Vista | Acceso | Descripción |
|---|---|---|---|---|
| `/` | `home` | `HomeView.vue` | Público | Catálogo principal con filtros por categoría, marca y búsqueda |
| `/productos/:id` | `product-detail` | `DetalleProductoView.vue` | Público | Especificaciones técnicas, galería y disponibilidad del producto |
| `/login` | `login` | `LoginView.vue` | Solo invitados | Autenticación de usuario con reCAPTCHA |
| `/register` | `register` | `RegisterView.vue` | Solo invitados | Registro de cuenta y creación de perfil de cliente |
| `/carrito` | `cart` | `CartView.vue` | Autenticado | Edición de cantidades, eliminación de ítems y aplicación de cupones |
| `/checkout` | `checkout` | `CheckoutView.vue` | Autenticado | Selección de entrega (domicilio o recojo en tienda) y confirmación |
| `/pedidos` | `orders` | `OrdersView.vue` | Autenticado | Listado paginado de pedidos realizados y estado |
| `/pedidos/:id` | `order-detail` | `OrderDetailView.vue` | Autenticado | Comprobante del pedido, desglose de descuentos y cancelación |
| `/perfil` | `profile` | `ProfileView.vue` | Autenticado | Datos personales del titular y cierre de sesión |

### Stores de Pinia (`src/stores/`)

| Store | Estado principal | Acciones clave |
|---|---|---|
| `useAuthStore` | `token`, `user`, `loading`, `error` | `login`, `register`, `fetchProfile`, `logout`, `clearSession` |
| `useCartStore` | `cartId`, `items`, `total`, `listTotal`, `productsDiscount`, `coupon`, `couponDiscount` | `ensureCart`, `fetchCart`, `addProduct`, `updateQuantity`, `removeItem`, `applyCoupon`, `removeCoupon` |
| `useOrdersStore` | `orders`, `currentOrder`, `page`, `count`, `submitting`, `cancellingId` | `fetchOrders`, `fetchOrderDetail`, `submitCheckout`, `cancelOrder` |

---

## 4. Historial de hitos en `main`

Se listan los hitos principales implementados en la rama principal del frontend, en orden cronológico.

### Inicialización de la SPA con Vue 3 y Vite

Configuración base del proyecto con Vue 3, Vue Router 5, Pinia 4 y Axios, junto con el proxy local hacia Django y la estructura de vistas y almacenes.

---

### Catálogo de productos y vista de detalle

Implementación de `HomeView.vue` y `DetalleProductoView.vue` con consumo de `/api/products/`, renderizado de imágenes desde Supabase Storage, filtros por categoría y marca y visualización de precios con descuento (`PriceTag.vue`).

---

### Autenticación con Token y Google reCAPTCHA v2

Integración de registro e inicio de sesión (`LoginView.vue`, `RegisterView.vue`, `RecaptchaWidget.vue`), persistencia de sesión en `localStorage`, guardias de navegación en el router e interceptores globales de expiración (`401`).

---

### Carrito de compras y cupones de descuento

Gestión completa del carrito (`CartView.vue`, `useCartStore`) con creación automática por cliente, control de stock en cantidades y aplicación de códigos promocionales mediante `CouponBox.vue`.

---

### Checkout, historial de pedidos y recojo en tienda (F07)

Implementación del flujo de compra (`CheckoutView.vue`), selección entre envío a domicilio y recojo en tienda, generación de comprobante (`OrderDetailView.vue`), historial paginado (`OrdersView.vue`) y despliegue en Vercel mediante `vercel.json`.
