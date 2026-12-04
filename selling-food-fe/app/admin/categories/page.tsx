'use client';
import { useEffect, useState } from 'react';
import { categoryApi, Category } from '@/lib/api';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [selected, setSelected] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setFetchError('');
    categoryApi
      .getAll()
      .then((r) => setCategories(r.data))
      .catch((err: Error) => setFetchError(err.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const filtered = categories.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setForm({ name: '', description: '' });
    setError('');
    setModal('create');
  };
  const openEdit = (c: Category) => {
    setSelected(c);
    setForm({ name: c.name, description: c.description || '' });
    setError('');
    setModal('edit');
  };
  const closeModal = () => {
    setModal(null);
    setSelected(null);
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
    };
    try {
      if (modal === 'create') await categoryApi.create(payload);
      else if (modal === 'edit' && selected) await categoryApi.update(selected.id, payload);
      closeModal();
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Hapus kategori "${name}"?`)) return;
    try {
      await categoryApi.remove(id);
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Daftar Kategori</h2>
          <p className="text-sm text-gray-400">{filtered.length} kategori tersedia</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition shadow-md shadow-orange-100"
        >
          <span className="text-base">+</span> Tambah Kategori
        </button>
      </div>

      {/* Search */}
      <div className="mb-5 max-w-xs relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
          🔍
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kategori..."
          className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        />
      </div>

      {fetchError && (
        <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 border border-red-100">
          ⚠️ {fetchError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-28 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <div className="text-5xl mb-3">📂</div>
          <p className="text-gray-400 font-medium">
            {search ? 'Kategori tidak ditemukan' : 'Belum ada kategori'}
          </p>
          {!search && (
            <button
              onClick={openCreate}
              className="mt-4 text-orange-500 text-sm font-semibold hover:underline"
            >
              + Tambah sekarang
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((c, i) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md hover:shadow-gray-100 transition-all animate-fade-in group"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center text-2xl shrink-0">
                    📂
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{c.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                      {c.description || 'Tidak ada deskripsi'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition">
                  <button
                    onClick={() => openEdit(c)}
                    className="p-2 hover:bg-blue-50 text-blue-500 rounded-lg transition"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(c.id, c.name)}
                    className="p-2 hover:bg-red-50 text-red-400 rounded-lg transition"
                    title="Hapus"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <span className="bg-blue-50 text-blue-600 text-xs font-semibold px-3 py-1 rounded-full">
                  {c._count?.foods ?? 0} makanan
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-7 max-h-[90vh] overflow-y-auto my-auto animate-scale-in">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-xl">
                  📂
                </div>
                <h2 className="text-lg font-bold text-gray-800">
                  {modal === 'create' ? 'Tambah Kategori Baru' : 'Edit Kategori'}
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
                  Nama Kategori <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 transition"
                  placeholder="cth: Makanan Berat"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Deskripsi <span className="text-gray-400 font-normal">(opsional)</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 resize-none transition"
                  rows={3}
                  placeholder="Deskripsi singkat kategori..."
                />
              </div>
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
                disabled={saving || !form.name.trim()}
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
