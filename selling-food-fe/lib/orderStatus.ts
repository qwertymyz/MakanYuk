import { OrderStatus } from './api';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; icon: string }
> = {
  PENDING: {
    label: 'Menunggu Konfirmasi',
    badgeClass: 'bg-amber-100 text-amber-700',
    icon: '⏳',
  },
  CONFIRMED: {
    label: 'Dikonfirmasi',
    badgeClass: 'bg-blue-100 text-blue-700',
    icon: '✅',
  },
  PROCESSING: {
    label: 'Sedang Dimasak',
    badgeClass: 'bg-indigo-100 text-indigo-700',
    icon: '👨‍🍳',
  },
  READY: {
    label: 'Siap Diambil / Diantar',
    badgeClass: 'bg-teal-100 text-teal-700',
    icon: '📦',
  },
  COMPLETED: {
    label: 'Selesai',
    badgeClass: 'bg-green-100 text-green-700',
    icon: '🎉',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    badgeClass: 'bg-red-100 text-red-600',
    icon: '❌',
  },
};

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'READY',
  'COMPLETED',
  'CANCELLED',
];
