'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  categoryApi,
  foodApi,
  orderApi,
  paymentApi,
  Payment,
  RevenueReport,
} from '@/lib/api';

function buildFallbackReport(payments: Payment[]): RevenueReport {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let totalRevenue = 0;
  let todayRevenue = 0;
  let monthRevenue = 0;
  let paidCount = 0;
  let waitingCount = 0;
  const byMethod = { TRANSFER: 0, CASH: 0 };

  const dailyMap = new Map<string, number>();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset,
    );
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    dailyMap.set(key, 0);
  }

  for (const p of payments) {
    if (p.status === 'WAITING_VERIFICATION') waitingCount++;
    if (p.status !== 'PAID') continue;

    paidCount++;
    totalRevenue += p.amount;
    byMethod[p.method] += p.amount;

    const rawDate = p.paidAt || p.updatedAt || p.createdAt;
    if (!rawDate) continue;
    const dt = new Date(rawDate);
    if (dt >= startOfToday) todayRevenue += p.amount;
    if (dt >= startOfMonth) monthRevenue += p.amount;

    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (dailyMap.has(key)) {
      dailyMap.set(key, (dailyMap.get(key) ?? 0) + p.amount);
    }
  }

  return {
    totalRevenue,
    todayRevenue,
    monthRevenue,
    paidCount,
    waitingCount,
    byMethod,
    daily: Array.from(dailyMap.entries()).map(([date, revenue]) => ({
      date,
      revenue,
    })),
  };
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    categories: 0,
    foods: 0,
    available: 0,
    orders: 0,
    pendingOrders: 0,
    waitingPayments: 0,
  });
  const [report, setReport] = useState<RevenueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.allSettled([
      categoryApi.getAll(),
      foodApi.getAll(),
      orderApi.getAll(),
      paymentApi.getReport(),
      paymentApi.getAll(),
    ])
      .then(([catsRes, foodsRes, ordersRes, reportRes, paymentsRes]) => {
        const cats = catsRes.status === 'fulfilled' ? catsRes.value.data : [];
        const foods = foodsRes.status === 'fulfilled' ? foodsRes.value.data : [];
        const orders = ordersRes.status === 'fulfilled' ? ordersRes.value.data : [];
        const payments =
          paymentsRes.status === 'fulfilled' ? paymentsRes.value.data : [];

        const resolvedReport =
          reportRes.status === 'fulfilled'
            ? reportRes.value.data
            : paymentsRes.status === 'fulfilled'
              ? buildFallbackReport(payments)
              : null;

        const avail = foods.filter((f) => f.isAvailable).length;
        const pending = orders.filter((o) => o.status === 'PENDING').length;

        setStats({
          categories: cats.length,
          foods: foods.length,
          available: avail,
          orders: orders.length,
          pendingOrders: pending,
          waitingPayments: resolvedReport?.waitingCount ?? 0,
        });
        setReport(resolvedReport);

        const firstFailure = [catsRes, foodsRes, ordersRes].find(
          (r): r is PromiseRejectedResult => r.status === 'rejected',
        );
        if (firstFailure) {
          setError(firstFailure.reason?.message || 'Sebagian data gagal dimuat');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    {
      label: 'Total Pesanan',
      value: stats.orders,
      icon: '🛒',
      from: 'from-amber-500',
      to: 'to-orange-400',
      href: '/admin/orders',
      desc: `${stats.pendingOrders} menunggu konfirmasi`,
    },
    {
      label: 'Verifikasi Bayar',
      value: stats.waitingPayments,
      icon: '💳',
      from: 'from-emerald-500',
      to: 'to-teal-400',
      href: '/admin/payments',
      desc: 'pembayaran menunggu cek',
    },
    {
      label: 'Total Kategori',
      value: stats.categories,
      icon: '📂',
      from: 'from-blue-500',
      to: 'to-blue-400',
      href: '/admin/categories',
      desc: 'kategori makanan',
    },
    {
      label: 'Total Makanan',
      value: stats.foods,
      icon: '🍔',
      from: 'from-orange-500',
      to: 'to-amber-400',
      href: '/admin/foods',
      desc: `${stats.available} tersedia`,
    },
  ];

  const quickActions = [
    {
      href: '/admin/orders',
      icon: '🛒',
      label: 'Kelola Pesanan',
      color: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-100',
    },
    {
      href: '/admin/payments',
      icon: '💳',
      label: 'Verifikasi Bayar',
      color:
        'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-100',
    },
    {
      href: '/admin/categories',
      icon: '📂',
      label: 'Tambah Kategori',
      color: 'bg-blue-50 text-blue-600 hover:bg-blue-100 border-blue-100',
    },
    {
      href: '/admin/foods',
      icon: '🍔',
      label: 'Tambah Makanan',
      color: 'bg-orange-50 text-orange-600 hover:bg-orange-100 border-orange-100',
    },
  ];

  const maxDailyRevenue = report
    ? Math.max(...report.daily.map((d) => d.revenue), 1)
    : 1;

  return (
    <div className="max-w-5xl space-y-6">
      {/* Greeting */}
      <div className="bg-gradient-to-br from-orange-500 to-amber-400 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 text-9xl opacity-10 leading-none -mt-4 -mr-2">
          🍴
        </div>
        <p className="text-orange-100 text-sm font-medium mb-1">
          Selamat datang kembali 👋
        </p>
        <h2 className="text-2xl font-extrabold mb-3">Dashboard MakanYuk</h2>
        <p className="text-orange-100 text-sm">
          Kelola pesanan, pembayaran, omzet, makanan, dan pengguna dari sini.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl border border-red-100">
          ⚠️ {error}
        </div>
      )}

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <Link href={card.href} key={card.label}>
              <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-lg hover:shadow-gray-100 hover:-translate-y-0.5 transition-all group">
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.from} ${card.to} flex items-center justify-center text-xl mb-3 shadow-md group-hover:scale-110 transition`}
                >
                  {card.icon}
                </div>
                <div className="text-3xl font-extrabold text-gray-800">
                  {card.value}
                </div>
                <div className="text-xs font-semibold text-gray-700 mt-0.5">
                  {card.label}
                </div>
                <div className="text-xs text-gray-400">{card.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Laporan Pendapatan (Omzet) */}
      {report && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-gray-800">💰 Laporan Pendapatan (Lunas)</h3>
              <p className="text-xs text-gray-400">
                Berdasarkan {report.paidCount} transaksi berstatus PAID
              </p>
            </div>
            <Link
              href="/admin/payments"
              className="text-xs font-semibold text-orange-500 hover:underline"
            >
              Lihat semua pembayaran →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-orange-50/70 border border-orange-100 rounded-2xl p-4">
              <div className="text-xs text-orange-600 font-semibold mb-1">
                Total Omzet
              </div>
              <div className="text-xl font-extrabold text-gray-800">
                Rp {report.totalRevenue.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4">
              <div className="text-xs text-emerald-600 font-semibold mb-1">
                Omzet Bulan Ini
              </div>
              <div className="text-xl font-extrabold text-gray-800">
                Rp {report.monthRevenue.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4">
              <div className="text-xs text-blue-600 font-semibold mb-1">
                Omzet Hari Ini
              </div>
              <div className="text-xl font-extrabold text-gray-800">
                Rp {report.todayRevenue.toLocaleString('id-ID')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end">
            {/* 7-day bar chart */}
            <div className="md:col-span-2">
              <div className="text-xs font-semibold text-gray-500 mb-3">
                Pendapatan 7 Hari Terakhir
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-32 bg-gray-50 rounded-2xl p-3">
                {report.daily.map((d) => {
                  const pct = Math.max(
                    6,
                    Math.round((d.revenue / maxDailyRevenue) * 100),
                  );
                  const shortDate = d.date.slice(5);
                  return (
                    <div
                      key={d.date}
                      className="flex flex-col items-center justify-end h-full gap-1"
                      title={`${d.date}: Rp ${d.revenue.toLocaleString('id-ID')}`}
                    >
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                            d.revenue > 0
                              ? 'bg-gradient-to-t from-orange-500 to-amber-400'
                              : 'bg-gray-200'
                          }`}
                          style={{ height: `${d.revenue > 0 ? pct : 6}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-gray-400">{shortDate}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Method Breakdown */}
            <div className="space-y-2.5 bg-gray-50 rounded-2xl p-4">
              <div className="text-xs font-semibold text-gray-500">
                Per Metode Bayar
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">🏦 Transfer</span>
                <span className="font-bold text-gray-800">
                  Rp {report.byMethod.TRANSFER.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">💵 Cash</span>
                <span className="font-bold text-gray-800">
                  Rp {report.byMethod.CASH.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="font-bold text-gray-800 mb-4">⚡ Aksi Cepat</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickActions.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className={`flex flex-col items-center gap-2 border rounded-xl p-4 text-center font-medium text-sm transition-all ${a.color}`}
            >
              <span className="text-2xl">{a.icon}</span>
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
