'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  orderApi,
  paymentApi,
  resolveAssetUrl,
  Order,
  PaymentMethod,
} from '@/lib/api';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '@/lib/orderStatus';
import { useAuth } from '@/context/AuthContext';
import ReceiptModal from '@/components/ReceiptModal';

export default function MyOrdersPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  // Modal pembayaran
  const [payOrder, setPayOrder] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('TRANSFER');
  const [proofUrl, setProofUrl] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  // Preview gambar bukti bayar & struk
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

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

  const openPayModal = (order: Order) => {
    setPayOrder(order);
    setPayMethod(order.payment?.method ?? 'TRANSFER');
    setProofUrl(order.payment?.paymentProof ?? '');
    setProofFile(null);
    setPayError('');
  };

  const closePayModal = () => {
    setPayOrder(null);
    setProofFile(null);
    setPayError('');
  };

  const handleSubmitPayment = async () => {
    if (!payOrder) return;
    setPayError('');

    if (payMethod === 'TRANSFER' && !proofFile && !proofUrl.trim()) {
      setPayError('Upload gambar bukti transfer atau isi URL bukti pembayaran');
      return;
    }

    setPaying(true);
    try {
      let finalProof = proofUrl.trim() || undefined;
      if (payMethod === 'TRANSFER' && proofFile) {
        const uploadRes = await paymentApi.uploadProofFile(proofFile);
        finalProof = uploadRes.data.url;
      }

      if (payMethod === 'TRANSFER' && finalProof) {
        await paymentApi.submitProof(payOrder.id, {
          paymentProof: finalProof,
          method: 'TRANSFER',
        });
      } else {
        await paymentApi.createOrUpdate({
          orderId: payOrder.id,
          method: payMethod,
          ...(finalProof ? { paymentProof: finalProof } : {}),
        });
      }

      closePayModal();
      load();
    } catch (err: any) {
      setPayError(err.message);
    } finally {
      setPaying(false);
    }
  };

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
              Pantau status pesanan & pembayaranmu di sini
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
              const payMeta = order.payment
                ? PAYMENT_STATUS_META[order.payment.status]
                : null;
              const canPay =
                order.status !== 'CANCELLED' &&
                (!order.payment ||
                  order.payment.status === 'UNPAID' ||
                  order.payment.status === 'REJECTED');

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs hover:shadow-md transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-800">
                          Pesanan #{order.id}
                        </span>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full font-medium">
                          {order.orderType === 'DELIVERY'
                            ? '🛵 Delivery'
                            : '🏪 Pickup'}
                        </span>
                        {order.payment && payMeta && (
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${payMeta.badgeClass}`}
                          >
                            {payMeta.icon} {order.payment.method} • {payMeta.label}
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

                  {order.payment?.status === 'REJECTED' && (
                    <div className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
                      ⚠️ Bukti pembayaran ditolak admin. Silakan kirim ulang bukti pembayaran yang valid.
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

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        className="text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3.5 py-2 rounded-xl transition"
                      >
                        🧾 Struk
                      </button>
                      {order.payment?.paymentProof && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewUrl(resolveAssetUrl(order.payment?.paymentProof))
                          }
                          className="text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition"
                        >
                          🖼️ Lihat Bukti
                        </button>
                      )}
                      {canPay && (
                        <button
                          type="button"
                          onClick={() => openPayModal(order)}
                          className="text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 px-4 py-2 rounded-xl transition shadow-sm"
                        >
                          💳 {order.payment?.status === 'REJECTED' ? 'Bayar Ulang' : 'Bayar / Upload Bukti'}
                        </button>
                      )}
                      {order.status === 'PENDING' && (
                        <button
                          onClick={() => handleCancel(order.id)}
                          disabled={cancellingId === order.id}
                          className="text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 px-4 py-2 rounded-xl transition disabled:opacity-50"
                        >
                          {cancellingId === order.id
                            ? 'Membatalkan...'
                            : 'Batalkan'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Pembayaran */}
      {payOrder && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && closePayModal()}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-7 my-auto animate-scale-in">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-xl">
                  💳
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-800">
                    Pembayaran #{payOrder.id}
                  </h2>
                  <p className="text-xs text-gray-400">
                    Total: Rp {payOrder.totalPrice.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePayModal}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400"
              >
                ✕
              </button>
            </div>

            {payError && (
              <div className="bg-red-50 text-red-600 text-xs px-3.5 py-2.5 rounded-xl mb-4 border border-red-100">
                ⚠️ {payError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-2">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['TRANSFER', '🏦 Transfer Bank'],
                      ['CASH', '💵 Cash / Tunai'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPayMethod(val)}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-semibold transition ${
                        payMethod === val
                          ? 'border-orange-500 bg-orange-50 text-orange-600'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {payMethod === 'TRANSFER' ? (
                <>
                  <div className="bg-orange-50 border border-orange-100 rounded-2xl p-3.5 text-xs text-gray-700 space-y-1">
                    <div className="font-bold text-orange-600">
                      Informasi Rekening Transfer
                    </div>
                    <div>Bank BCA: <span className="font-semibold">1234567890</span> a/n MakanYuk</div>
                    <div>
                      Nominal:{' '}
                      <span className="font-bold text-orange-600">
                        Rp {payOrder.totalPrice.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-1.5">
                      Upload Gambar Bukti Transfer (JPG/PNG/WEBP, maks 5MB)
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setProofFile(file);
                      }}
                      className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-orange-600 hover:file:bg-orange-100 border border-gray-200 rounded-xl p-1.5"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-gray-600 block mb-1.5">
                      Atau URL Bukti Transfer
                    </label>
                    <input
                      type="text"
                      value={proofUrl}
                      onChange={(e) => setProofUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                </>
              ) : (
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs text-gray-600 leading-relaxed">
                  💵 Pembayaran dilakukan secara tunai (Cash) saat pesanan diantar atau diambil di tempat. Admin akan menandai lunas setelah pembayaran diterima.
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={closePayModal}
                className="px-4 py-2.5 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-600 font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={handleSubmitPayment}
                className="px-5 py-2.5 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold disabled:opacity-50 shadow-md shadow-orange-100"
              >
                {paying
                  ? 'Mengirim...'
                  : payMethod === 'TRANSFER'
                    ? 'Kirim Bukti Pembayaran'
                    : 'Simpan Metode Cash'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Bukti Pembayaran */}
      {previewUrl && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div className="bg-white rounded-3xl p-4 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-sm text-gray-800">
                Bukti Pembayaran
              </span>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
              >
                ✕
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Bukti pembayaran"
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-gray-50"
            />
          </div>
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
