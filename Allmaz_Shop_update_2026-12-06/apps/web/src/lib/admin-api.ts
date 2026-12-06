import { getApiUrl } from './api-url';
import type { OrderStatus, OrderItemData, PaymentMethod } from './orders-api';

const API_URL = getApiUrl();

export interface AdminOrder {
  id: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  shippingAddress: string;
  phone: string;
  comment: string | null;
  totalCents: number;
  discountCents: number;
  items: OrderItemData[];
  user: { id: string; email: string; name: string | null };
  createdAt: string;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.message ?? 'Произошла ошибка';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  return data as T;
}

/** Отдельная функция для multipart-загрузки — нельзя ставить Content-Type вручную,
 *  браузер сам подставит правильный boundary для multipart/form-data */
async function uploadFile<T>(path: string, file: File): Promise<T> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.message ?? 'Произошла ошибка загрузки';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  return data as T;
}

export interface AdminProductMedia {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  url: string;
  filename: string | null;
  position: number;
}

export interface AdminProduct {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  priceCents: number;
  sku: string;
  stock: number;
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  media: AdminProductMedia[];
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}

export interface AdminPromoCode {
  id: string;
  code: string;
  discountType: 'PERCENT' | 'FIXED';
  value: number; // PERCENT — проценты, FIXED — копейки
  isActive: boolean;
  maxUses: number | null;
  usedCount: number;
  minOrderCents: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface PromoCodeInput {
  code: string;
  discountType: 'PERCENT' | 'FIXED';
  value: number;
  isActive: boolean;
  maxUses: number | null;
  minOrderCents: number;
  expiresAt: string | null;
}

export interface AdminReview {
  id: string;
  rating: number;
  text: string;
  createdAt: string;
  user: { id: string; email: string; name: string | null };
  product: { id: string; title: string; slug: string };
}

export type SalesStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface SalesReport {
  range: { from: string; to: string; days: number; timezone: string };
  totals: {
    revenueCents: number;
    ordersCount: number;
    averageCheckCents: number;
    discountCents: number;
  };
  previous: { from: string; to: string; revenueCents: number; ordersCount: number };
  pending: { count: number; cents: number };
  cancelled: { count: number; cents: number };
  byStatus: Record<SalesStatus, { count: number; cents: number }>;
  daily: Array<{ date: string; revenueCents: number; orders: number }>;
  topProducts: Array<{ productId: string; title: string; quantity: number; revenueCents: number }>;
  promoUsage: Array<{ code: string; orders: number; discountCents: number }>;
  lowStock: Array<{ id: string; title: string; sku: string; stock: number }>;
}

export interface SalesQuery {
  days?: number;
  from?: string;
  to?: string;
}

export interface AdminSiteSettings {
  shopName: string;
  legalName: string | null;
  inn: string | null;
  ogrn: string | null;
  legalAddress: string | null;
  storeAddress: string | null;
  phone: string | null;
  phoneNote: string | null;
  phone2: string | null;
  phone2Note: string | null;
  email: string | null;
  workingHours: string | null;
  vkUrl: string | null;
  telegramUrl: string | null;
  whatsappUrl: string | null;
  youtubeUrl: string | null;
  requisites: string | null;
  updatedAt: string;
}

export type SiteSettingsInput = Partial<Omit<AdminSiteSettings, 'updatedAt'>>;

export interface AdminSitePage {
  id: string;
  slug: string;
  title: string;
  content: string;
  isPublished: boolean;
  sortOrder: number;
  updatedAt: string;
  /** В тексте остались пометки «[УКАЖИТЕ …]» — страницу нельзя публиковать */
  hasTodo: boolean;
  /** Подстановки {{…}} из текста, для которых в настройках сайта нет данных */
  missingSettings: string[];
}

export interface SitePageInput {
  slug?: string;
  title?: string;
  content?: string;
  isPublished?: boolean;
  sortOrder?: number;
}

export interface SitePageList {
  placeholders: Array<{ key: string; label: string }>;
  items: AdminSitePage[];
}

export interface SitePagePreview {
  html: string;
  missingSettings: string[];
  hasTodo: boolean;
}

export type AdminNewsStatus = 'published' | 'scheduled' | 'draft';

export interface AdminNews {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  content: string;
  /** Значение поля «обложка»: ссылка хранилища, /uploads/... или внешняя ссылка */
  imageUrl: string | null;
  /** Готовый адрес картинки для предпросмотра */
  imageSrc: string | null;
  isPublished: boolean;
  publishedAt: string;
  status: AdminNewsStatus;
  updatedAt: string;
}

export interface NewsInput {
  title?: string;
  slug?: string | null;
  summary?: string | null;
  content?: string;
  imageUrl?: string | null;
  isPublished?: boolean;
  publishedAt?: string;
}

export interface NewsImageUpload {
  url: string;
  src: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface AdminStats {
  productsCount: number;
  categoriesCount: number;
  usersCount: number;
  outOfStockCount: number;
  pendingOrdersCount: number;
  /** Регистрации за последние 7 дней (по времени магазина) */
  registrations: { days: Array<{ date: string; count: number }>; total: number };
}

export interface ProductFormInput {
  title: string;
  slug?: string;
  description?: string;
  priceCents: number;
  sku: string;
  stock: number;
  categoryId?: string;
  images?: string[];
}

export interface AdminCarouselSettings {
  autoplay: boolean;
  intervalMs: number;
  showIndicators: boolean;
  showControls: boolean;
}

export interface AdminCarouselSlide {
  id: string;
  position: number;
  active: boolean;
  productId: string;
  product: {
    id: string;
    title: string;
    media: { url: string }[];
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: Pagination;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
}

function toQueryString(params: PaginationParams = {}): string {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.search) sp.set('search', params.search);
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const adminApi = {
  getStats: () => request<AdminStats>('/admin/stats'),
  getSalesReport: (query: SalesQuery) => {
    const qs = new URLSearchParams();
    if (query.from && query.to) {
      qs.set('from', query.from);
      qs.set('to', query.to);
    } else if (query.days) {
      qs.set('days', String(query.days));
    }
    const suffix = qs.toString();
    return request<SalesReport>(`/admin/stats/sales${suffix ? `?${suffix}` : ''}`);
  },

  // Товары
  listProducts: (params?: PaginationParams) =>
    request<PaginatedResult<AdminProduct>>(`/admin/products${toQueryString(params)}`),
  getProduct: (id: string) => request<AdminProduct>(`/admin/products/${id}`),
  createProduct: (data: ProductFormInput) =>
    request<AdminProduct>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateProduct: (id: string, data: Partial<ProductFormInput>) =>
    request<AdminProduct>(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: string) =>
    request(`/admin/products/${id}`, { method: 'DELETE' }),

  uploadProductMedia: (productId: string, file: File) =>
    uploadFile<AdminProductMedia>(`/admin/products/${productId}/media`, file),

  deleteProductMedia: (productId: string, mediaId: string) =>
    request(`/admin/products/${productId}/media/${mediaId}`, { method: 'DELETE' }),

  // Категории
  listCategories: (params?: PaginationParams) =>
    request<PaginatedResult<AdminCategory>>(`/admin/categories${toQueryString(params)}`),
  createCategory: (data: { name: string; slug?: string }) =>
    request<AdminCategory>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCategory: (id: string, data: { name?: string; slug?: string }) =>
    request<AdminCategory>(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteCategory: (id: string) =>
    request(`/admin/categories/${id}`, { method: 'DELETE' }),

  // Пользователи
  listPromoCodes: (params?: PaginationParams) =>
    request<PaginatedResult<AdminPromoCode>>(`/admin/promo-codes${toQueryString(params)}`),
  createPromoCode: (data: PromoCodeInput) =>
    request<AdminPromoCode>('/admin/promo-codes', { method: 'POST', body: JSON.stringify(data) }),
  updatePromoCode: (id: string, data: Partial<PromoCodeInput>) =>
    request<AdminPromoCode>(`/admin/promo-codes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deletePromoCode: (id: string) => request(`/admin/promo-codes/${id}`, { method: 'DELETE' }),

  listReviews: (params?: PaginationParams) =>
    request<PaginatedResult<AdminReview>>(`/admin/reviews${toQueryString(params)}`),
  deleteReview: (id: string) => request(`/admin/reviews/${id}`, { method: 'DELETE' }),

  getSiteSettings: () => request<AdminSiteSettings>('/admin/site/settings'),
  updateSiteSettings: (data: SiteSettingsInput) =>
    request<AdminSiteSettings>('/admin/site/settings', { method: 'PUT', body: JSON.stringify(data) }),
  listSitePages: () => request<SitePageList>('/admin/site/pages'),
  createSitePage: (data: SitePageInput) =>
    request<AdminSitePage>('/admin/site/pages', { method: 'POST', body: JSON.stringify(data) }),
  updateSitePage: (id: string, data: SitePageInput) =>
    request<AdminSitePage>(`/admin/site/pages/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSitePage: (id: string) => request(`/admin/site/pages/${id}`, { method: 'DELETE' }),
  previewSitePage: (content: string) =>
    request<SitePagePreview>('/admin/site/pages/preview', {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  listNews: (params?: PaginationParams) =>
    request<PaginatedResult<AdminNews>>(`/admin/news${toQueryString(params)}`),
  createNews: (data: NewsInput) =>
    request<AdminNews>('/admin/news', { method: 'POST', body: JSON.stringify(data) }),
  updateNews: (id: string, data: NewsInput) =>
    request<AdminNews>(`/admin/news/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNews: (id: string) => request(`/admin/news/${id}`, { method: 'DELETE' }),
  uploadNewsImage: (file: File) => uploadFile<NewsImageUpload>('/admin/news/image', file),

  listUsers: (params?: PaginationParams) =>
    request<PaginatedResult<AdminUser>>(`/admin/users${toQueryString(params)}`),
  updateUserRole: (id: string, role: 'USER' | 'ADMIN') =>
    request<AdminUser>(`/admin/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
  deleteUser: (id: string) => request(`/admin/users/${id}`, { method: 'DELETE' }),

  // Карусель
  getCarouselSettings: () => request<AdminCarouselSettings>('/admin/carousel/settings'),
  updateCarouselSettings: (data: Partial<AdminCarouselSettings>) =>
    request<AdminCarouselSettings>('/admin/carousel/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  listCarouselSlides: () => request<AdminCarouselSlide[]>('/admin/carousel/slides'),
  createCarouselSlide: (data: { productId: string; position?: number; active?: boolean }) =>
    request<AdminCarouselSlide>('/admin/carousel/slides', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateCarouselSlide: (id: string, data: { position?: number; active?: boolean }) =>
    request<AdminCarouselSlide>(`/admin/carousel/slides/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteCarouselSlide: (id: string) =>
    request(`/admin/carousel/slides/${id}`, { method: 'DELETE' }),

  // Заказы
  listOrders: (params?: PaginationParams) =>
    request<PaginatedResult<AdminOrder>>(`/admin/orders${toQueryString(params)}`),
  getOrder: (id: string) => request<AdminOrder>(`/admin/orders/${id}`),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    request<AdminOrder>(`/admin/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
};

export function formatPriceInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function parsePriceInput(value: string): number {
  return Math.round(parseFloat(value.replace(',', '.')) * 100);
}
