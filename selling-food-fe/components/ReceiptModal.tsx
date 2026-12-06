'use client';
import { Order } from '@/lib/api';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '@/lib/orderStatus';

interface ReceiptModalProps {
  order: Order;
  onClose: () => void;
}

export default function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  const orderMeta = ORDER_STATUS_META[order.status];
  const payMeta = order.payment
    ? PAYMENT_STATUS_META[order.payment.status]
    : null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        id="receipt-print-area"
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 my-auto animate-scale-in"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-dashed border-gray-200 pb-4 mb-4">
          <div>
            <div className="text-lg font-extrabold text-orange-500">
              🍴 MakanYuk
            </div>
            <p className="text-xs text-gray-400">Nota / Struk Pemesanan</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        {/* Info Pesanan */}
        <div className="space-y-1.5 text-xs text-gray-600 border-b border-dashed border-gray-200 pb-4 mb-4">
          <div className="flex justify-between">
            <span className="text-gray-400">No. Pesanan</span>
            <span className="font-bold text-gray-800">#{order.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Tanggal</span>
            <span>
              {new Date(order.createdAt).toLocaleString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          {order.user && (
            <div className="flex justify-between">
              <span className="text-gray-400">Pemesan</span>
              <span className="font-medium text-gray-800">
                {order.user.name}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-400">Tipe</span>
            <span className="font-medium">{order.orderType}</span>
          </div>
          {order.address && (
            <div className="flex justify-between gap-4">
              <span className="text-gray-400 shrink-0">Alamat</span>
              <span className="text-right text-gray-700">{order.address}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-gray-400">Status Pesanan</span>
            <span className="font-semibold text-gray-800">{orderMeta.label}</span>
          </div>
          {order.payment && payMeta && (
            <div className="flex justify-between">
              <span className="text-gray-400">Pembayaran</span>
              <span className="font-semibold text-gray-800">
                {order.payment.method} ({payMeta.label})
              </span>
            </div>
          )}
        </div>

        {/* Item */}
        <div className="space-y-2 border-b border-dashed border-gray-200 pb-4 mb-4">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
            Rincian Item
          </div>
          {order.orderItems.map((item) => (
            <div key={item.id} className="flex justify-between text-xs">
              <div>
                <div className="font-semibold text-gray-800">
                  {item.food?.name || `Item #${item.foodId}`}
                </div>
                <div className="text-gray-400">
                  {item.quantity} × Rp {item.price.toLocaleString('id-ID')}
                </div>
              </div>
              <div className="font-semibold text-gray-800">
                Rp {item.subtotal.toLocaleString('id-ID')}
              </div>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="flex items-center justify-between mb-5">
          <span className="text-sm font-bold text-gray-700">Total Bayar</span>
          <span className="text-xl font-extrabold text-orange-500">
            Rp {order.totalPrice.toLocaleString('id-ID')}
          </span>
        </div>

        <p className="text-center text-[11px] text-gray-400 mb-4">
          Terima kasih telah memesan di MakanYuk!
        </p>

        {/* Action */}
        <div className="no-print flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2 text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-sm"
          >
            🖨️ Cetak Struk
          </button>
        </div>
      </div>
    </div>
  );
}
