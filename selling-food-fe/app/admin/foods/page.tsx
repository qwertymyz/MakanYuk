'use client';
import { useEffect, useState } from 'react';
import { foodApi, categoryApi, Food, Category } from '@/lib/api';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stock: '',
  categoryId: '',
  origin: 'Malang',
  image: '',
  isAvailable: true,
};

export default function AdminFoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [selected, setSelected] = useState<Food | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('');
  const [filterAvail, setFilterAvail] = useState<string>('');

  const load = () => {
    setLoading(true);
    setFetchError('');
    Promise.all([foodApi.getAll(), categoryApi.getAll()])
      .then(([f, c]) => {
        setFoods(f.data);
        setCategories(c.data);
      })
      .catch((err: Error) => setFetchError(err.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const filtered = foods.filter((f) => {
    if (filterCat && String(f.categoryId) !== filterCat) return false;
    if (filterAvail === 'true' && !f.isAvailable) return false;
    if (filterAvail === 'false' && f.isAvailable) return false;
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

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setError('');
    setModal('create');
  };
  const openEdit = (f: Food) => {
    setSelected(f);
    setForm({
      name: f.name,
      description: f.description,
      price: String(f.price),
      stock: String(f.stock),
      categoryId: String(f.categoryId),
      origin: f.origin,
      image: f.image || '',
      isAvailable: f.isAvailable,
    });
    setError('');
    setModal('edit');
  };
  const closeModal = () => {
    setModal(null);
    setSelected(null);
  };

  const isFormValid =
    form.name.trim() !== '' &&
    form.description.trim() !== '' &&
    form.categoryId !== '' &&
    form.price !== '' &&
    form.stock !== '' &&
    Number(form.price) >= 0 &&
    Number(form.stock) >= 0;

  const handleSave = async () => {
    setError('');
    setSaving(true);
    const trimmedImage = form.image.trim();
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Math.trunc(Number(form.price)),
      stock: Math.trunc(Number(form.stock)),
      categoryId: Number(form.categoryId),
      origin: form.origin.trim() || 'Malang',
      ...(modal === 'create'
        ? trimmedImage
          ? { image: trimmedImage }
          : {}
        : { image: trimmedImage }),
      isAvailable: form.isAvailable,
    };
    try {
      if (modal === 'create') await foodApi.create(payload);
      else if (modal === 'edit' && selected) await foodApi.update(selected.id, payload);
      closeModal();
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await foodApi.toggle(id);
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Hapus makanan "${name}"?`)) return;
    try {
      await foodApi.remove(id);
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Daftar Makanan</h2>
          <p className="text-sm text-gray-400">
            {filtered.length} dari {foods.length} makanan
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition shadow-md shadow-orange-100"
        >
          <span>+</span> Tambah Makanan
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
            🔍
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari makanan..."
            className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
          />
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        >
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filterAvail}
          onChange={(e) => setFilterAvail(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        >
          <option value="">Semua Status</option>
          <option value="true">Tersedia</option>
          <option value="false">Tidak Tersedia</option>
        </select>
      </div>

      {fetchError && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 border border-red-100">
          ⚠️ {fetchError}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 px-5 py-4 border-b border-gray-50 animate-pulse"
            >
              <div className="w-10 h-10 bg-gray-100 rounded-xl" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 bg-gray-100 rounded w-1/3" />
                <div className="h-2 bg-gray-100 rounded w-1/4" />
              </div>
              <div className="h-3 bg-gray-100 rounded w-20" />
              <div className="h-3 bg-gray-100 rounded w-16" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <div className="text-5xl mb-3">🍔</div>
          <p className="text-gray-400 font-medium">
            {search || filterCat || filterAvail
              ? 'Makanan tidak ditemukan'
              : 'Belum ada makanan'}
          </p>
          {!search && !filterCat && !filterAvail && (
            <button
              onClick={openCreate}
              className="mt-4 text-orange-500 text-sm font-semibold hover:underline"
            >
              + Tambah sekarang
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3.5 text-left">Makanan</th>
                <th className="px-5 py-3.5 text-left">Kategori</th>
                <th className="px-5 py-3.5 text-left">Harga</th>
                <th className="px-5 py-3.5 text-left">Stok</th>
                <th className="px-5 py-3.5 text-left">Status</th>
                <th className="px-5 py-3.5 text-left">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((f, i) => (
                <tr
                  key={f.id}
                  className="hover:bg-orange-50/30 transition-colors animate-fade-in group"
                  style={{ animationDelay: `${i * 30}ms` }}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-xl overflow-hidden shrink-0">
                        {f.image ? (
                          <img
                            src={f.image}
                            alt={f.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          '🍽️'
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-800">{f.name}</div>
                        <div className="text-xs text-gray-400">{f.origin}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="bg-blue-50 text-blue-600 text-xs font-semibold px-2.5 py-1 rounded-full">
                      {f.category?.name || '-'}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-bold text-orange-500">
                    Rp {f.price.toLocaleString('id-ID')}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`font-semibold ${
                        f.stock < 10 ? 'text-red-500' : 'text-gray-700'
                      }`}
                    >
                      {f.stock}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleToggle(f.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        f.isAvailable
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      <span>{f.isAvailable ? '✅' : '❌'}</span>
                      {f.isAvailable ? 'Tersedia' : 'Tidak Tersedia'}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition">
                      <button
                        onClick={() => openEdit(f)}
                        className="p-1.5 hover:bg-blue-50 text-blue-500 rounded-lg transition"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(f.id, f.name)}
                        className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg transition"
                        title="Hapus"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 sm:p-7 max-h-[90vh] overflow-y-auto my-auto animate-scale-in">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-xl">
                  🍔
                </div>
                <h2 className="text-lg font-bold text-gray-800">
                  {modal === 'create' ? 'Tambah Makanan Baru' : 'Edit Makanan'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 border border-red-100 flex items-center gap-2">
                ⚠️ {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Nama Makanan <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                  placeholder="cth: Nasi Goreng Spesial"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Deskripsi <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 resize-none"
                  rows={2}
                  placeholder="Deskripsi makanan..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    Harga (Rp) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                    placeholder="15000"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    Stok <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                    placeholder="50"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Kategori <span className="text-red-400">*</span>
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                >
                  <option value="">Pilih kategori...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    Asal Kota
                  </label>
                  <input
                    type="text"
                    value={form.origin}
                    onChange={(e) => setForm({ ...form, origin: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                    placeholder="Malang"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    URL Gambar
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                    placeholder="https://..."
                  />
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.isAvailable}
                onClick={() => setForm({ ...form, isAvailable: !form.isAvailable })}
                className="w-full flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-gray-200 hover:border-orange-300 transition text-left"
              >
                <div
                  className={`w-10 h-6 rounded-full transition-all relative shrink-0 ${
                    form.isAvailable ? 'bg-orange-500' : 'bg-gray-200'
                  }`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                      form.isAvailable ? 'left-5' : 'left-1'
                    }`}
                  />
                </div>
                <span className="text-sm font-semibold text-gray-700">
                  Tersedia untuk dipesan
                </span>
              </button>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={closeModal}
                className="px-5 py-2.5 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 font-medium text-gray-600 transition"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !isFormValid}
                className="px-5 py-2.5 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold disabled:opacity-50 transition shadow-md shadow-orange-100"
              >
                {saving ? '⏳ Menyimpan...' : '✅ Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
