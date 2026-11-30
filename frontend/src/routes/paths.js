export const PATHS = {
  HOME: '/',
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  REGISTER: '/register',
  REGISTER_PAYMENT: '/register/pago',
  PRODUCTS: '/products',
  PRODUCT_DETAIL: '/products/:id',
  CHECKOUT: '/checkout',
  PROFILE: '/profile',
  PREMIUM: '/premium',
  PREMIUM_PAYMENT: '/premium/pago',
  PAYMENT_METHODS: '/payment-methods',
  ADDRESSES: '/addresses',
  ORDERS: '/orders',
  ORDER_DETAIL: '/orders/:id',
  FAVORITES: '/favorites',
  WISHLIST: '/wishlist',
  ALERTS: '/alerts',
  INCIDENTS: '/incidents',
  INCIDENT_NEW: '/incidents/new',
  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_CLIENTS: '/admin/clients',
  ADMIN_SELLERS: '/admin/sellers',
  ADMIN_CATEGORIES: '/admin/categories',
  ADMIN_INCIDENTS: '/admin/incidents',
  ADMIN_STATISTICS: '/admin/statistics',
  ADMIN_ADMINS: '/admin/admins',
  ADMIN_NEW_ADMIN: '/admin/admins/new',
  SELLER_PRODUCTS: '/seller/products',
  SELLER_ORDERS: '/seller/orders',
  SELLER_ORDER_DETAIL: '/seller/orders/:id',
  SELLER_PRODUCT_NEW: '/seller/products/new',
  SELLER_PRODUCT_EDIT: '/seller/products/:id/edit',
  SELLER_STATISTICS: '/seller/statistics',
}

export const getProductDetailPath = (productId) => `/products/${encodeURIComponent(productId)}`

// Catálogo ya filtrado por una categoría (AB#530: «Nuevo en <categoría>» de una alerta)
export const getCatalogCategoryPath = (categoryId) => `${PATHS.PRODUCTS}?categoria=${encodeURIComponent(categoryId)}`

export const getProductReviewPath = (productId) =>
  `${getProductDetailPath(productId)}#valoraciones-producto`

export const getOrderDetailPath = (orderId) => `/orders/${encodeURIComponent(orderId)}`

export const getSellerProductEditPath = (productId) =>
  `/seller/products/${encodeURIComponent(productId)}/edit`

export const getSellerOrderDetailPath = (orderId) => `/seller/orders/${encodeURIComponent(orderId)}`