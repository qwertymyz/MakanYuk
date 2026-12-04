'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { categoryApi, foodApi, orderApi } from '@/lib/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    categories: 0,
    foods: 0,
    available: 0,
    orders: 0,
    pendingOrders: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([categoryApi.getAll(), foodApi.getAll(), orderApi.getAll()])
      .then(([cats, foods, orders]) => {
        const avail = foods.data.filter((f) => f.isAvailable).length;
        const pending = orders.data.filter((o) => o.status === 'PENDING').length;
        setStats({
          categories: cats.data.length,
          foods: foods.data.length,
          available: avail,
          orders: orders.data.length,
          pendingOrders: pending,
        });
      })
      .catch((err: Error) => setError(err.message))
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
      desc: 'item makanan',
    },
    {
      label: 'Makanan Tersedia',
      value: stats.available,
      icon: '✅',
      from: 'from-green-500',
      to: 'to-emerald-400',
      href: '/admin/foods',
      desc: 'siap dipesan',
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
    {
      href: '/admin/users',
      icon: '👥',
      label: 'Kelola Users',
      color: 'bg-purple-50 text-purple-600 hover:bg-purple-100 border-purple-100',
    },
  ];

  return (
    <div className="max-w-5xl">
      {/* Greeting */}
      <div className="bg-gradient-to-br from-orange-500 to-amber-400 rounded-2xl p-6 mb-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 text-9xl opacity-10 leading-none -mt-4 -mr-2">
          🍴
        </div>
        <p className="text-orange-100 text-sm font-medium mb-1">
          Selamat datang kembali 👋
        </p>
        <h2 className="text-2xl font-extrabold mb-3">Dashboard MakanYuk</h2>
        <p className="text-orange-100 text-sm">
          Kelola pesanan, makanan, kategori, dan pengguna dari sini.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 border border-red-100">
          ⚠️ {error}
        </div>
      )}

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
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
