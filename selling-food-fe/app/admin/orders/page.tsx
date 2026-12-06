'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { orderApi, Order, OrderStatus } from '@/lib/api';
import {
  ORDER_STATUS_LIST,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/orderStatus';
import ReceiptModal from '@/components/ReceiptModal';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    orderApi
      .getAll((statusFilter || undefined) as OrderStatus | undefined)
      .then((r) => setOrders(r.data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const filtered = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.id).includes(q) ||
      (o.user?.name || '').toLowerCase().includes(q) ||
      (o.user?.email || '').toLowerCase().includes(q)
    );
  });

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    if (
      status === 'CANCELLED' &&
      !confirm(`Batalkan pesanan #${orderId}? Stok makanan akan dikembalikan.`)
    ) {
      return;
    }
    setUpdatingId(orderId);
    try {
      await orderApi.updateStatus(orderId, status);
      load();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Daftar Pesanan</h2>
          <p className="text-sm text-gray-400">
            {filtered.length} pesanan ditemukan
          </p>
        </div>
        <button
          onClick={load}
          className="text-sm bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 px-4 py-2 rounded-xl font-medium transition"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
            🔍
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari ID, nama, atau email..."
            className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        >
          <option value="">Semua Status</option>
          {ORDER_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].icon} {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 border border-red-100">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-36 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <div className="text-5xl mb-3">🛒</div>
          <p className="text-gray-400 font-medium">Belum ada pesanan</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const isLocked =
              order.status === 'CANCELLED' || order.status === 'COMPLETED';
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-gray-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-gray-800 text-base">
                        Pesanan #{order.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.badgeClass}`}
                      >
                        {meta.icon} {meta.label}
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
                        {order.orderType === 'DELIVERY'
                          ? '🛵 Delivery'
                          : '🏪 Pickup'}
                      </span>
                      {order.payment && (
                        <Link
                          href="/admin/payments"
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${PAYMENT_STATUS_META[order.payment.status].badgeClass}`}
                        >
                          {PAYMENT_STATUS_META[order.payment.status].icon}{' '}
                          {order.payment.method} •{' '}
                          {PAYMENT_STATUS_META[order.payment.status].label}
                        </Link>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-1.5">
                      Pemesan:{' '}
                      <span className="font-semibold text-gray-700">
                        {order.user?.name || `User #${order.userId}`}
                      </span>{' '}
                      ({order.user?.email}) •{' '}
                      {new Date(order.createdAt).toLocaleString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-400">Ubah Status:</label>
                    <select
                      value={order.status}
                      disabled={isLocked || updatingId === order.id}
                      onChange={(e) =>
                        handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      className="border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-400 disabled:opacity-60"
                    >
                      {ORDER_STATUS_LIST.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {order.address && (
                  <div className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl px-3.5 py-2.5">
                    <span className="font-semibold text-gray-700">Alamat:</span>{' '}
                    {order.address}
                  </div>
                )}

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {order.orderItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs bg-orange-50/40 rounded-xl px-3 py-2"
                    >
                      <span className="text-gray-700 font-medium">
                        {item.food?.name || `Food #${item.foodId}`} ×{' '}
                        {item.quantity}
                      </span>
                      <span className="font-semibold text-gray-800">
                        Rp {item.subtotal.toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setReceiptOrder(order)}
                    className="text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3.5 py-1.5 rounded-xl transition"
                  >
                    🧾 Cetak Struk
                  </button>
                  <div className="text-right">
                    <span className="text-xs text-gray-400 mr-2">Total:</span>
                    <span className="text-base font-extrabold text-orange-500">
                      Rp {order.totalPrice.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {receiptOrder && (
        <ReceiptModal
          order={receiptOrder}
          onClose={() => setReceiptOrder(null)}
        />
      )}
    </div>
  );
}
