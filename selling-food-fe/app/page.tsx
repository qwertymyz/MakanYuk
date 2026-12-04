'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  foodApi,
  categoryApi,
  orderApi,
  Food,
  Category,
  OrderType,
  PaymentMethod,
} from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

export default function HomePage() {
  const { user, logout } = useAuth();
  const {
    items: cartItems,
    totalItems,
    totalPrice,
    addItem,
    updateQty,
    removeItem,
    clearCart,
  } = useCart();
  const router = useRouter();

  const [foods, setFoods] = useState<Food[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | undefined>();
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [detailQty, setDetailQty] = useState(1);

  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>('DELIVERY');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    categoryApi.getAll().then((r) => setCategories(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setFoods([]);
    foodApi
      .getAll({ categoryId: selectedCat, available: true })
      .then((r) => {
        if (!cancelled) setFoods(r.data);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setFoods([]);
          setError(err.message || 'Gagal memuat menu');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCat]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 2500);
  };

  const handleAddToCart = (food: Food, qty = 1) => {
    if (food.stock <= 0) return;
    addItem(food, qty);
    showToast(`"${food.name}" ditambahkan ke keranjang`);
  };

  const handleCheckout = async () => {
    setCheckoutError('');
    if (!user || !user.token) {
      setCartOpen(false);
      router.push('/login');
      return;
    }
    if (cartItems.length === 0) return;
    if (orderType === 'DELIVERY' && !address.trim()) {
      setCheckoutError('Alamat pengiriman wajib diisi untuk pesanan Delivery');
      return;
    }

    setSubmitting(true);
    try {
      await orderApi.create({
        orderType,
        ...(address.trim() ? { address: address.trim() } : {}),
        paymentMethod,
        items: cartItems.map((i) => ({
          foodId: i.food.id,
          quantity: i.quantity,
        })),
      });
      clearCart();
      setAddress('');
      setCartOpen(false);
      router.push('/orders');
    } catch (err: any) {
      setCheckoutError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFoods = foods.filter((f) => {
    if (selectedCat !== undefined && f.categoryId !== selectedCat) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;

    const exactCategoryMatch = categories.find((c) => c.name.toLowerCase() === q);
    if (exactCategoryMatch) {
      return (
        f.categoryId === exactCategoryMatch.id ||
        f.name.toLowerCase().includes(q)
      );
    }

    return (
      f.name.toLowerCase().includes(q) ||
      (f.category?.name || '').toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      f.origin.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Navbar */}
      <nav
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled ? 'bg-white/95 backdrop-blur shadow-sm' : 'bg-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center text-white text-lg shadow-md group-hover:scale-105 transition">
              🍴
            </div>
            <span
              className={`font-bold text-lg transition ${
                scrolled ? 'text-gray-800' : 'text-white'
              }`}
            >
              MakanYuk
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            {/* Cart button */}
            <button
              type="button"
              onClick={() => {
                setCheckoutError('');
                setCartOpen(true);
              }}
              className={`relative flex items-center gap-1.5 text-sm font-semibold px-3.5 py-2 rounded-xl border transition ${
                scrolled
                  ? 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'
                  : 'bg-white/15 text-white border-white/30 hover:bg-white/25 backdrop-blur'
              }`}
            >
              <span>🛒</span>
              <span className="hidden sm:inline">Keranjang</span>
              {totalItems > 0 && (
                <span className="bg-orange-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  {totalItems}
                </span>
              )}
            </button>

            {user ? (
              <>
                <Link
                  href="/orders"
                  className={`text-sm font-medium px-3.5 py-2 rounded-xl transition ${
                    scrolled
                      ? 'text-gray-600 hover:bg-gray-100'
                      : 'text-white hover:bg-white/15'
                  }`}
                >
                  Pesanan
                </Link>
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    className="text-sm bg-white text-orange-500 border border-orange-200 px-3.5 py-2 rounded-xl hover:bg-orange-50 font-medium transition"
                  >
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={logout}
                  className={`text-sm px-3.5 py-2 rounded-xl font-medium border transition ${
                    scrolled
                      ? 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      : 'bg-white/10 text-white border-white/30 hover:bg-white/20 backdrop-blur'
                  }`}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={`text-sm font-medium px-4 py-2 rounded-xl transition ${
                    scrolled
                      ? 'text-gray-600 hover:bg-gray-100'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="text-sm bg-white text-orange-500 font-semibold px-4 py-2 rounded-xl hover:shadow-md transition"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 pt-32 pb-24 px-6 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-yellow-200 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto text-center animate-slide-up">
          <div className="inline-flex items-center gap-2 bg-white/20 text-white text-sm font-medium px-4 py-1.5 rounded-full mb-6 backdrop-blur">
            🔥 Makanan lezat khas Malang
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-5 leading-tight">
            Pesan Makanan
            <br />
            <span className="text-yellow-200">Favoritmu</span> Sekarang
          </h1>
          <p className="text-orange-100 text-lg md:text-xl mb-8 max-w-2xl mx-auto">
            Nikmati berbagai pilihan makanan lezat siap diantar ke depan pintumu
          </p>
          <a
            href="#menu"
            className="inline-flex items-center gap-2 bg-white text-orange-500 font-bold px-8 py-3.5 rounded-2xl hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            Lihat Menu
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </a>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 60L1440 60L1440 30C1200 60 960 0 720 20C480 40 240 10 0 30Z"
              fill="#f9fafb"
            />
          </svg>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="max-w-6xl w-full mx-auto px-6 py-12 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Menu Tersedia</h2>
            <p className="text-gray-500 text-sm mt-0.5">
              {filteredFoods.length} pilihan makanan untukmu
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari makanan atau kategori..."
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 transition"
            />
          </div>
        </div>

        {/* Filter Kategori */}
        <div className="flex gap-2 mb-8 flex-wrap">
          {[{ id: undefined, name: 'Semua' }, ...categories].map((c) => (
            <button
              key={c.id ?? 'all'}
              onClick={() => setSelectedCat(c.id)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all ${
                selectedCat === c.id
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-200 scale-105'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300 hover:text-orange-500'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-6 border border-red-100">
            ⚠️ {error} (Pastikan backend berjalan di port 3000)
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow-sm overflow-hidden animate-pulse">
                <div className="bg-gray-100 h-44" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-1/3" />
                  <div className="h-4 bg-gray-100 rounded w-2/3" />
                  <div className="h-3 bg-gray-100 rounded" />
                  <div className="h-3 bg-gray-100 rounded w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredFoods.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">🍽️</div>
            <p className="text-gray-400 text-lg">
              {search
                ? 'Tidak ada makanan yang cocok dengan pencarian'
                : 'Belum ada makanan di kategori ini'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredFoods.map((food, i) => (
              <div
                key={food.id}
                onClick={() => {
                  setSelectedFood(food);
                  setDetailQty(1);
                }}
                className="bg-white rounded-2xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group animate-fade-in cursor-pointer"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="relative bg-gradient-to-br from-orange-50 to-amber-50 h-44 overflow-hidden">
                  {food.image ? (
                    <img
                      src={food.image}
                      alt={food.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-6xl group-hover:scale-110 transition-transform duration-300">
                      🍽️
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <span
                      className={`backdrop-blur text-xs font-semibold px-2.5 py-1 rounded-full shadow ${
                        food.stock > 0
                          ? 'bg-white/90 text-gray-600'
                          : 'bg-red-500 text-white'
                      }`}
                    >
                      {food.stock > 0 ? `Stok: ${food.stock}` : 'Habis'}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="text-xs font-semibold text-orange-500 bg-orange-50 px-2 py-0.5 rounded-full">
                      {food.category?.name}
                    </span>
                    <span className="text-xs text-gray-400">• {food.origin}</span>
                  </div>
                  <h3 className="font-bold text-gray-800 mb-1 leading-tight">{food.name}</h3>
                  <p className="text-xs text-gray-400 mb-3 line-clamp-2 leading-relaxed">
                    {food.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-orange-500 text-lg">
                      Rp {food.price.toLocaleString('id-ID')}
                    </span>
                    <button
                      type="button"
                      disabled={food.stock <= 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart(food, 1);
                      }}
                      className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-gray-400 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition"
                    >
                      {food.stock > 0 ? '+ Pesan' : 'Habis'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-gray-900 text-white text-sm px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-scale-in">
          <span>✅ {toast}</span>
          <button
            onClick={() => {
              setToast('');
              setCartOpen(true);
            }}
            className="text-orange-400 font-semibold hover:underline"
          >
            Lihat Keranjang
          </button>
        </div>
      )}

      {/* Food Detail Modal */}
      {selectedFood && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setSelectedFood(null)}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in">
            <div className="relative bg-gradient-to-br from-orange-100 to-amber-50 h-52 flex items-center justify-center">
              {selectedFood.image ? (
                <img
                  src={selectedFood.image}
                  alt={selectedFood.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-7xl">🍽️</span>
              )}
              <button
                onClick={() => setSelectedFood(null)}
                className="absolute top-3 right-3 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center text-gray-600 shadow"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-semibold text-orange-500 bg-orange-50 px-2.5 py-1 rounded-full">
                  {selectedFood.category?.name}
                </span>
                <span className="text-xs text-gray-400">• Asal {selectedFood.origin}</span>
                <span className="text-xs text-gray-400 ml-auto">
                  Stok: {selectedFood.stock}
                </span>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">{selectedFood.name}</h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-5">
                {selectedFood.description}
              </p>
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-3">
                <div>
                  <div className="text-xs text-gray-400">Harga</div>
                  <div className="text-2xl font-extrabold text-orange-500">
                    Rp {(selectedFood.price * detailQty).toLocaleString('id-ID')}
                  </div>
                </div>
                {selectedFood.stock > 0 ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                        className="px-2.5 py-1.5 text-sm font-bold text-gray-600 hover:bg-gray-100"
                      >
                        -
                      </button>
                      <span className="px-2.5 text-sm font-semibold">{detailQty}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDetailQty((q) => Math.min(selectedFood.stock, q + 1))
                        }
                        className="px-2.5 py-1.5 text-sm font-bold text-gray-600 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleAddToCart(selectedFood, detailQty);
                        setSelectedFood(null);
                      }}
                      className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-md shadow-orange-100"
                    >
                      + Keranjang
                    </button>
                  </div>
                ) : (
                  <span className="bg-gray-100 text-gray-500 text-xs font-semibold px-4 py-2 rounded-xl">
                    Stok Habis
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-end"
          onClick={(e) => e.target === e.currentTarget && setCartOpen(false)}
        >
          <div className="bg-white w-full max-w-md h-dvh flex flex-col shadow-2xl">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800">🛒 Keranjang Belanja</h3>
                <p className="text-xs text-gray-400">{totalItems} item dipilih</p>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cartItems.length === 0 ? (
                <div className="text-center py-20 text-gray-400">
                  <div className="text-5xl mb-3">🍽️</div>
                  <p className="text-sm font-medium">Keranjang masih kosong</p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cartItems.map((item) => (
                      <div
                        key={item.food.id}
                        className="flex items-center gap-3 bg-gray-50 rounded-2xl p-3"
                      >
                        <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center text-2xl overflow-hidden shrink-0">
                          {item.food.image ? (
                            <img
                              src={item.food.image}
                              alt={item.food.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            '🍽️'
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-gray-800 truncate">
                            {item.food.name}
                          </div>
                          <div className="text-xs text-orange-500 font-bold">
                            Rp {(item.food.price * item.quantity).toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateQty(item.food.id, item.quantity - 1)}
                            className="w-7 h-7 rounded-lg bg-white border border-gray-200 text-sm font-bold hover:bg-gray-100"
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty(item.food.id, item.quantity + 1)}
                            disabled={item.quantity >= item.food.stock}
                            className="w-7 h-7 rounded-lg bg-white border border-gray-200 text-sm font-bold hover:bg-gray-100 disabled:opacity-40"
                          >
                            +
                          </button>
                          <button
                            onClick={() => removeItem(item.food.id)}
                            className="ml-1 text-red-400 hover:text-red-600 text-sm"
                            title="Hapus"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Opsi Pengiriman */}
                  <div className="pt-3 border-t border-gray-100 space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-2">
                        Metode Pengambilan
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            ['DELIVERY', '🛵 Delivery'],
                            ['PICKUP', '🏪 Pickup'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setOrderType(val)}
                            className={`py-2.5 px-3 rounded-xl border-2 text-xs font-semibold transition ${
                              orderType === val
                                ? 'border-orange-500 bg-orange-50 text-orange-600'
                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-1.5">
                        {orderType === 'DELIVERY' ? (
                          <>
                            Alamat Pengiriman <span className="text-red-400">*</span>
                          </>
                        ) : (
                          <>
                            Alamat / Catatan Pickup{' '}
                            <span className="text-gray-400 font-normal">(opsional)</span>
                          </>
                        )}
                      </label>
                      <textarea
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder={
                          orderType === 'DELIVERY'
                            ? 'Jl. Contoh No. 12, Malang...'
                            : 'Contoh: Alamat pemesan / jam ambil pesanan...'
                        }
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-2">
                        Metode Pembayaran
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            ['CASH', '💵 Cash'],
                            ['TRANSFER', '🏦 Transfer'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setPaymentMethod(val)}
                            className={`py-2.5 px-3 rounded-xl border-2 text-xs font-semibold transition ${
                              paymentMethod === val
                                ? 'border-orange-500 bg-orange-50 text-orange-600'
                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {checkoutError && (
                <div className="bg-red-50 text-red-600 text-xs px-3.5 py-2.5 rounded-xl border border-red-100">
                  ⚠️ {checkoutError}
                </div>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="p-5 border-t border-gray-100 space-y-3 bg-gray-50">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Total Harga</span>
                  <span className="text-xl font-extrabold text-orange-500">
                    Rp {totalPrice.toLocaleString('id-ID')}
                  </span>
                </div>
                {user && user.token ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckout}
                    className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold py-3 rounded-xl transition shadow-md shadow-orange-200 disabled:opacity-60"
                  >
                    {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setCartOpen(false)}
                    className="block text-center w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition shadow-md shadow-orange-200"
                  >
                    {user && !user.token
                      ? 'Login Ulang untuk Checkout'
                      : 'Login untuk Checkout'}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-16 py-8 text-center text-sm text-gray-400">
        <div className="flex items-center justify-center gap-2 mb-1">
          <span className="text-orange-500 font-bold">🍴 MakanYuk</span>
        </div>
        <p>© 2026 MakanYuk. Makanan lezat khas Malang.</p>
      </footer>
    </div>
  );
}
