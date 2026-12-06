'use client';
import { useEffect, useState } from 'react';
import { authApi, User } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [selected, setSelected] = useState<User | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CUSTOMER' as 'ADMIN' | 'CUSTOMER',
  });
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const load = () => {
    setLoading(true);
    setFetchError('');
    authApi
      .getProfiles()
      .then((r) => setUsers(r.data))
      .catch((err: Error) => setFetchError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const openCreate = () => {
    setSelected(null);
    setForm({ name: '', email: '', password: '', role: 'CUSTOMER' });
    setModalError('');
    setModalMode('create');
  };

  const openEdit = (u: User) => {
    setSelected(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
    });
    setModalError('');
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setSelected(null);
    setModalError('');
  };

  const handleSave = async () => {
    setModalError('');
    setSaving(true);
    try {
      if (modalMode === 'create') {
        await authApi.createUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });
      } else if (modalMode === 'edit' && selected) {
        await authApi.updateProfile(selected.id, {
          name: form.name.trim(),
          email: form.email.trim(),
        });
      }
      closeModal();
      load();
    } catch (err: any) {
      setModalError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (currentUser?.id === id) {
      alert('Tidak dapat menghapus akun yang sedang digunakan login.');
      return;
    }
    if (!confirm(`Hapus user "${name}"?`)) return;
    try {
      await authApi.deleteProfile(id);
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
          <h2 className="text-xl font-bold text-gray-800">Daftar Users</h2>
          <p className="text-sm text-gray-400">
            {filtered.length} dari {users.length} pengguna terdaftar
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition shadow-md shadow-orange-100"
        >
          <span>+</span> Tambah User
        </button>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
            🔍
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email..."
            className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
        >
          <option value="">Semua Role</option>
          <option value="ADMIN">ADMIN</option>
          <option value="CUSTOMER">CUSTOMER</option>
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
              <div className="w-10 h-10 bg-gray-100 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 bg-gray-100 rounded w-1/3" />
                <div className="h-2 bg-gray-100 rounded w-1/4" />
              </div>
              <div className="h-5 bg-gray-100 rounded-full w-20" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
          <div className="text-5xl mb-3">👥</div>
          <p className="text-gray-400 font-medium">Tidak ada user ditemukan</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-5 py-3.5 text-left">Pengguna</th>
                <th className="px-5 py-3.5 text-left">Role</th>
                <th className="px-5 py-3.5 text-left">Bergabung</th>
                <th className="px-5 py-3.5 text-left">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((u, i) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <tr
                    key={u.id}
                    className="hover:bg-orange-50/30 transition-colors animate-fade-in group"
                    style={{ animationDelay: `${i * 30}ms` }}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                            u.role === 'ADMIN'
                              ? 'bg-gradient-to-br from-orange-400 to-amber-400 text-white'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-800 flex items-center gap-2">
                            {u.name}
                            {isSelf && (
                              <span className="text-[11px] bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-medium">
                                Anda
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-400">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.role === 'ADMIN'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-blue-50 text-blue-600'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-400">
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '-'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 hover:bg-blue-50 text-blue-500 rounded-lg transition"
                          title="Edit"
                        >
                          ✏️
                        </button>
                        {!isSelf && (
                          <button
                            onClick={() => handleDelete(u.id, u.name)}
                            className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg transition"
                            title="Hapus"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Create / Edit User */}
      {modalMode && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-7 max-h-[90vh] overflow-y-auto my-auto animate-scale-in">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-xl">
                  👤
                </div>
                <h2 className="text-lg font-bold text-gray-800">
                  {modalMode === 'create' ? 'Tambah User Baru' : 'Edit User'}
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

            {modalError && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl mb-4 border border-red-100 flex items-center gap-2">
                ⚠️ {modalError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Nama <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 transition"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">
                  Email <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 transition"
                />
              </div>

              {modalMode === 'create' && (
                <>
                  <div>
                    <label className="text-sm font-semibold text-gray-700 block mb-2">
                      Password <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder="Minimal 6 karakter"
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 transition"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-700 block mb-2">
                      Role <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={form.role}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          role: e.target.value as 'ADMIN' | 'CUSTOMER',
                        })
                      }
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50 transition"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </div>
                </>
              )}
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
                disabled={
                  saving ||
                  !form.name.trim() ||
                  !form.email.trim() ||
                  (modalMode === 'create' && form.password.length < 6)
                }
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
