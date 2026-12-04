'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered') === '1';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(form);
      const { id, name, email, role, token } = res.data;
      login({ id, name, email, role, token: token || '' });
      router.push(role === 'ADMIN' ? '/admin' : '/');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-gray-100 p-8">
      <div className="mb-7">
        <h2 className="text-2xl font-bold text-gray-800">Selamat Datang!</h2>
        <p className="text-gray-400 text-sm mt-1">Masuk ke akun MakanYuk kamu</p>
      </div>

      {registered && !error && (
        <div className="flex items-center gap-2 bg-green-50 text-green-700 text-sm px-4 py-3 rounded-xl mb-5 border border-green-100">
          ✅ Registrasi berhasil! Silakan login dengan akun kamu.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-5 border border-red-100">
          <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-2">Email</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">📧</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-gray-50 transition"
              placeholder="email@contoh.com"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-700 block mb-2">Password</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">🔒</span>
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full border border-gray-200 rounded-xl pl-10 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-gray-50 transition"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPass ? '🙈' : '👁️'}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold py-3.5 rounded-xl transition-all shadow-md shadow-orange-200 hover:shadow-lg hover:shadow-orange-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Memproses...
            </span>
          ) : (
            'Masuk Sekarang'
          )}
        </button>
      </form>

      <div className="mt-6 text-center space-y-2">
        <p className="text-sm text-gray-500">
          Belum punya akun?{' '}
          <Link href="/register" className="text-orange-500 font-semibold hover:underline">
            Daftar gratis
          </Link>
        </p>
        <Link href="/" className="text-xs text-gray-400 hover:text-gray-600 block">
          ← Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 relative overflow-hidden flex-col items-center justify-center p-12">
        <div className="absolute top-0 left-0 w-full h-full opacity-10">
          <div className="absolute top-20 left-16 w-56 h-56 bg-white rounded-full blur-2xl" />
          <div className="absolute bottom-20 right-10 w-72 h-72 bg-yellow-200 rounded-full blur-3xl" />
        </div>
        <div className="relative text-center text-white">
          <div className="text-8xl mb-6 drop-shadow-lg">🍴</div>
          <h2 className="text-4xl font-extrabold mb-4">MakanYuk</h2>
          <p className="text-orange-100 text-lg max-w-xs leading-relaxed">
            Makanan lezat khas Malang siap diantar ke depan pintumu!
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-center">
            {[
              ['🍔', 'Makanan Berat'],
              ['🥤', 'Minuman'],
              ['🍰', 'Dessert'],
            ].map(([icon, label]) => (
              <div key={label} className="bg-white/15 backdrop-blur rounded-2xl p-4">
                <div className="text-3xl mb-1">{icon}</div>
                <div className="text-xs font-medium text-orange-100">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md animate-scale-in">
          <div className="lg:hidden text-center mb-8">
            <div className="text-5xl mb-2">🍴</div>
            <h1 className="text-2xl font-extrabold text-gray-800">MakanYuk</h1>
          </div>

          <Suspense fallback={<div className="bg-white rounded-3xl p-8 text-center text-gray-400">Memuat...</div>}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
