'use client';
import { useEffect, useState } from 'react';
import {
  paymentApi,
  resolveAssetUrl,
  Payment,
  PaymentMethod,
  PaymentStatus,
} from '@/lib/api';
import { PAYMENT_STATUS_LIST, PAYMENT_STATUS_META } from '@/lib/orderStatus';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [methodFilter, setMethodFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [verifyingId, setVerifyingId] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError('');
    paymentApi
      .getAll({
        status: (statusFilter || undefined) as PaymentStatus | undefined,
        method: (methodFilter || undefined) as PaymentMethod | undefined,
      })
      .then((r) => setPayments(r.data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter, methodFilter]);

  const filtered = payments.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.orderId).includes(q) ||
      String(p.id).includes(q) ||
      (p.order?.user?.name || '').toLowerCase().includes(q) ||
      (p.order?.user?.email || '').toLowerCase().includes(q)
    );
  });

  const handleVerify = async (id: number, status: 'PAID' | 'REJECTED') => {
    const msg =
      status === 'PAID'
        ? 'Konfirmasi pembayaran ini sebagai LUNAS? Jika pesanan masih PENDING akan otomatis dikonfirmasi.'
        : 'Tolak bukti pembayaran ini?';
    if (!confirm(msg)) return;

    setVerifyingId(id);
    try {
      await paymentApi.verify(id, status);
      load();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setVerifyingId(null);
    }
  };

  const totalPaid = payments
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.amount, 0);
  const waitingCount = payments.filter(
    (p) => p.status === 'WAITING_VERIFICATION',
  ).length;

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Daftar Pembayaran</h2>
          <p className="text-sm text-gray-400">
            {waitingCount} menunggu verifikasi • Total lunas: Rp{' '}
            {totalPaid.toLocaleString('id-ID')}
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
            placeholder="Cari order ID, nama, atau email..."
            className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        >
          <option value="">Semua Status</option>
          {PAYMENT_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {PAYMENT_STATUS_META[st].icon} {PAYMENT_STATUS_META[st].label}
            </option>
          ))}
        </select>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        >
          <option value="">Semua Metode</option>
          <option value="TRANSFER">🏦 Transfer</option>
          <option value="CASH">💵 Cash</option>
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
            <div key={i} className="bg-white rounded-2xl h-32 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <div className="text-5xl mb-3">💳</div>
          <p className="text-gray-400 font-medium">Belum ada data pembayaran</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => {
            const meta = PAYMENT_STATUS_META[p.status];
            const isCancelled = p.order?.status === 'CANCELLED';
            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-gray-800 text-base">
                        Pembayaran #{p.id} (Order #{p.orderId})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${meta.badgeClass}`}
                      >
                        {meta.icon} {meta.label}
                      </span>
                      <span className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-semibold">
                        {p.method === 'TRANSFER' ? '🏦 Transfer' : '💵 Cash'}
                      </span>
                      {isCancelled && (
                        <span className="text-xs bg-red-50 text-red-600 px-2.5 py-1 rounded-full font-semibold">
                          Order Dibatalkan
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-1.5">
                      Customer:{' '}
                      <span className="font-semibold text-gray-700">
                        {p.order?.user?.name || '-'}
                      </span>{' '}
                      ({p.order?.user?.email || '-'})
                      {p.paidAt && (
                        <>
                          {' '}
                          • Lunas pada{' '}
                          {new Date(p.paidAt).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-gray-400">Nominal</div>
                    <div className="text-lg font-extrabold text-orange-500">
                      Rp {p.amount.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    {p.paymentProof ? (
                      <button
                        type="button"
                        onClick={() => setPreviewUrl(resolveAssetUrl(p.paymentProof))}
                        className="text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl transition"
                      >
                        🖼️ Lihat Bukti Pembayaran
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400">
                        {p.method === 'CASH'
                          ? 'Pembayaran tunai (tanpa bukti upload)'
                          : 'Belum ada bukti transfer'}
                      </span>
                    )}
                  </div>

                  {!isCancelled && p.status !== 'PAID' && (
                    <div className="flex items-center gap-2">
                      {p.status !== 'REJECTED' && (
                        <button
                          type="button"
                          disabled={verifyingId === p.id}
                          onClick={() => handleVerify(p.id, 'REJECTED')}
                          className="text-xs font-semibold text-red-500 border border-red-200 hover:bg-red-50 px-3.5 py-2 rounded-xl transition disabled:opacity-50"
                        >
                          ❌ Tolak
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={verifyingId === p.id}
                        onClick={() => handleVerify(p.id, 'PAID')}
                        className="text-xs font-semibold text-white bg-green-500 hover:bg-green-600 px-4 py-2 rounded-xl transition shadow-sm disabled:opacity-50"
                      >
                        {verifyingId === p.id ? 'Memproses...' : '✅ Tandai Lunas'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Bukti Modal */}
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
    </div>
  );
}
