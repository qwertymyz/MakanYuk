const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export function resolveAssetUrl(path?: string | null): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

function formatErrorMessage(message: unknown): string {
  if (Array.isArray(message)) {
    return message.join(', ');
  }
  if (typeof message === 'string' && message.trim()) {
    return message;
  }
  return 'Terjadi kesalahan pada server';
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const rawText = await res.text();
  let data: any = null;
  try {
    data = rawText ? JSON.parse(rawText) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new Error(formatErrorMessage(data?.message));
  }

  return data as T;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  return parseJsonResponse<T>(res);
}

// AUTH
export const authApi = {
  register: (body: object) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: object) =>
    request<{
      message: string;
      data: { id: number; name: string; email: string; role: string; token?: string };
    }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getProfiles: () => request<{ data: User[] }>('/auth/profiles'),
  createUser: (body: {
    name: string;
    email: string;
    password: string;
    role: 'ADMIN' | 'CUSTOMER';
  }) =>
    request<{ message: string; data: User }>('/auth/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateProfile: (id: number, body: { name?: string; email?: string }) =>
    request<{ message: string; data: User }>(`/auth/profile/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteProfile: (id: number) =>
    request(`/auth/profile/${id}`, { method: 'DELETE' }),
};

// CATEGORY
export const categoryApi = {
  getAll: () => request<{ data: Category[] }>('/categories'),
  getOne: (id: number) => request<{ data: Category }>(`/categories/${id}`),
  create: (body: object) =>
    request('/categories', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: number, body: object) =>
    request(`/categories/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: number) => request(`/categories/${id}`, { method: 'DELETE' }),
};

// FOOD
export const foodApi = {
  getAll: (params?: { categoryId?: number; available?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.categoryId) q.set('categoryId', String(params.categoryId));
    if (params?.available !== undefined) q.set('available', String(params.available));
    return request<{ data: Food[] }>(`/foods${q.toString() ? '?' + q : ''}`);
  },
  getOne: (id: number) => request<{ data: Food }>(`/foods/${id}`),
  create: (body: object) =>
    request('/foods', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: number, body: object) =>
    request(`/foods/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  toggle: (id: number) => request(`/foods/${id}/toggle`, { method: 'PATCH' }),
  remove: (id: number) => request(`/foods/${id}`, { method: 'DELETE' }),
};

// ORDER
export const orderApi = {
  create: (body: {
    orderType: OrderType;
    address?: string;
    paymentMethod?: PaymentMethod;
    items: { foodId: number; quantity: number }[];
  }) =>
    request<{ message: string; data: Order }>('/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getMy: () => request<{ data: Order[] }>('/orders/my'),
  getAll: (status?: OrderStatus) => {
    const q = new URLSearchParams();
    if (status) q.set('status', status);
    return request<{ data: Order[] }>(`/orders${q.toString() ? '?' + q : ''}`);
  },
  getOne: (id: number) => request<{ data: Order }>(`/orders/${id}`),
  updateStatus: (id: number, status: OrderStatus) =>
    request<{ message: string; data: Order }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  cancel: (id: number) =>
    request<{ message: string; data: Order }>(`/orders/${id}/cancel`, {
      method: 'PATCH',
    }),
};

// PAYMENT
export const paymentApi = {
  createOrUpdate: (body: {
    orderId: number;
    method: PaymentMethod;
    paymentProof?: string;
  }) =>
    request<{ message: string; data: Payment }>('/payments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  uploadProofFile: async (file: File) => {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE}/payments/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    return parseJsonResponse<{ message: string; data: { url: string } }>(res);
  },
  submitProof: (
    orderId: number,
    body: { paymentProof: string; method?: PaymentMethod },
  ) =>
    request<{ message: string; data: Payment }>(`/payments/order/${orderId}/proof`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getMy: () => request<{ data: Payment[] }>('/payments/my'),
  getAll: (params?: { status?: PaymentStatus; method?: PaymentMethod }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    if (params?.method) q.set('method', params.method);
    return request<{ data: Payment[] }>(`/payments${q.toString() ? '?' + q : ''}`);
  },
  getReport: () => request<{ data: RevenueReport }>('/payments/report'),
  getOne: (id: number) => request<{ data: Payment }>(`/payments/${id}`),
  verify: (id: number, status: 'PAID' | 'REJECTED') =>
    request<{ message: string; data: Payment }>(`/payments/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

// Types
export type OrderType = 'DELIVERY' | 'PICKUP';
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';
export type PaymentMethod = 'TRANSFER' | 'CASH';
export type PaymentStatus =
  | 'UNPAID'
  | 'WAITING_VERIFICATION'
  | 'PAID'
  | 'REJECTED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt?: string;
}
export interface Category {
  id: number;
  name: string;
  description?: string;
  _count?: { foods: number };
  foods?: Food[];
}
export interface Food {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  image?: string;
  origin: string;
  isAvailable: boolean;
  categoryId: number;
  category?: { id: number; name: string };
}
export interface OrderItem {
  id: number;
  orderId: number;
  foodId: number;
  quantity: number;
  price: number;
  subtotal: number;
  food?: {
    id: number;
    name: string;
    image?: string | null;
    origin?: string;
  };
}
export interface Payment {
  id: number;
  orderId: number;
  method: PaymentMethod;
  amount: number;
  paymentProof?: string | null;
  status: PaymentStatus;
  paidAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  order?: Order;
}
export interface RevenueReport {
  totalRevenue: number;
  todayRevenue: number;
  monthRevenue: number;
  paidCount: number;
  waitingCount: number;
  byMethod: {
    TRANSFER: number;
    CASH: number;
  };
  daily: { date: string; revenue: number }[];
}
export interface Order {
  id: number;
  userId: number;
  orderDate: string;
  totalPrice: number;
  orderType: OrderType;
  address?: string | null;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  user?: { id: number; name: string; email: string };
  orderItems: OrderItem[];
  payment?: Payment | null;
}
