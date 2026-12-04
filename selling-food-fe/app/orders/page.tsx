'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { orderApi, Order } from '@/lib/api';
import { ORDER_STATUS_META } from '@/lib/orderStatus';
import { useAuth } from '@/context/AuthContext';

export default function MyOrdersPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    orderApi
      .getMy()
      .then((r) => setOrders(r.data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    load();
  }, [user, authLoading, router]);

  const handleCancel = async (orderId: number) => {
    if (!confirm(`Batalkan pesanan #${orderId}?`)) return;
    setCancellingId(orderId);
    try {
      await orderApi.cancel(orderId);
      load();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-400">
        Memuat pesanan...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center text-white text-lg shadow-md">
              🍴
            </div>
            <span className="font-bold text-lg text-gray-800">MakanYuk</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm text-gray-600 hover:text-orange-500 font-medium px-3 py-2 rounded-xl hover:bg-orange-50 transition"
            >
              🍽️ Menu
            </Link>
            {user.role === 'ADMIN' && (
              <Link
                href="/admin/orders"
                className="text-sm bg-orange-50 text-orange-600 px-3 py-2 rounded-xl font-medium hover:bg-orange-100 transition"
              >
                Dashboard
              </Link>
            )}
            <button
              onClick={logout}
              className="text-sm border border-gray-200 text-gray-600 px-4 py-2 rounded-xl hover:bg-gray-50 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Pesanan Saya</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Pantau status pesananmu di sini
            </p>
          </div>
          <Link
            href="/"
            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition shadow-md shadow-orange-100"
          >
            + Pesan Lagi
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-5 border border-red-100">
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl h-40 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
            <div className="text-6xl mb-4">🛒</div>
            <h2 className="text-lg font-bold text-gray-700 mb-1">
              Belum ada pesanan
            </h2>
            <p className="text-sm text-gray-400 mb-5">
              Yuk pilih makanan favoritmu dan buat pesanan pertamamu!
            </p>
            <Link
              href="/"
              className="inline-block bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition"
            >
              Lihat Menu
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusMeta = ORDER_STATUS_META[order.status];
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs hover:shadow-md transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-800">
                          Pesanan #{order.id}
                        </span>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full font-medium">
                          {order.orderType === 'DELIVERY'
                            ? '🛵 Delivery'
                            : '🏪 Pickup'}
                        </span>
                        {order.payment && (
                          <span className="text-xs bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded-full font-medium">
                            💳 {order.payment.method} ({order.payment.status})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        {new Date(order.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${statusMeta.badgeClass}`}
                    >
                      <span>{statusMeta.icon}</span>
                      {statusMeta.label}
                    </span>
                  </div>

                  {order.address && (
                    <div className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl px-3.5 py-2.5">
                      <span className="font-semibold text-gray-700">Alamat:</span>{' '}
                      {order.address}
                    </div>
                  )}

                  <div className="mt-4 space-y-2">
                    {order.orderItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-base overflow-hidden shrink-0">
                            {item.food?.image ? (
                              <img
                                src={item.food.image}
                                alt={item.food.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              '🍽️'
                            )}
                          </div>
                          <span className="text-gray-700 font-medium">
                            {item.food?.name || `Item #${item.foodId}`}
                          </span>
                          <span className="text-xs text-gray-400">
                            x{item.quantity}
                          </span>
                        </div>
                        <span className="text-gray-700 font-medium">
                          Rp {item.subtotal.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-gray-400 block">
                        Total Pembayaran
                      </span>
                      <span className="text-lg font-extrabold text-orange-500">
                        Rp {order.totalPrice.toLocaleString('id-ID')}
                      </span>
                    </div>
                    {order.status === 'PENDING' && (
                      <button
                        onClick={() => handleCancel(order.id)}
                        disabled={cancellingId === order.id}
                        className="text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 px-4 py-2 rounded-xl transition disabled:opacity-50"
                      >
                        {cancellingId === order.id
                          ? 'Membatalkan...'
                          : 'Batalkan Pesanan'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
