import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../lib/firebase';
import type {
  AppConfigRecord,
  BookRecord,
  LearningMediaRecord,
  QuizRecord,
  StudentResultRecord,
  UserProfile,
} from '../types';

interface AdminPanelViewProps {
  currentUser: UserProfile | null;
  users: UserProfile[];
  books: BookRecord[];
  mediaList: LearningMediaRecord[];
  quizzes: QuizRecord[];
  studentResults: StudentResultRecord[];
  appConfig: AppConfigRecord;
  geminiConfigured: boolean;
  onSaveAppConfig: (config: AppConfigRecord) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export function AdminPanelView({
  currentUser,
  users,
  books,
  mediaList,
  quizzes,
  studentResults,
  appConfig,
  geminiConfigured,
  onSaveAppConfig,
  onNotify,
}: AdminPanelViewProps) {
  const [maxPdfSizeMb, setMaxPdfSizeMb] = useState(appConfig.maxPdfSizeMb);
  const [categories, setCategories] = useState<string[]>(appConfig.subjectCategories);
  const [newCategory, setNewCategory] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const displayedUsers: UserProfile[] =
    users.length > 0
      ? users
      : currentUser
        ? [currentUser]
        : [
            {
              userId: 'preview_teacher',
              nama: 'Pengguna Sesi Lokal',
              email: 'Masuk dengan Google untuk sinkronisasi akun',
              role: 'guru',
              createdAt: new Date().toISOString(),
            },
          ];

  function handleAddCategory() {
    const clean = newCategory.trim();
    if (!clean) return;
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      onNotify('info', 'Kategori Sudah Ada', `Mata pelajaran "${clean}" sudah terdaftar.`);
      return;
    }
    setCategories((prev) => [...prev, clean]);
    setNewCategory('');
  }

  function handleRemoveCategory(cat: string) {
    setCategories((prev) => prev.filter((item) => item !== cat));
  }

  async function handleSaveConfig() {
    setIsSaving(true);
    try {
      const clampedSize = Math.max(1, Math.min(35, Number(maxPdfSizeMb) || 25));
      await onSaveAppConfig({
        configId: 'global',
        maxPdfSizeMb: clampedSize,
        subjectCategories: categories,
        updatedAt: new Date().toISOString(),
      });
      setMaxPdfSizeMb(clampedSize);
      onNotify(
        'success',
        'Konfigurasi Disimpan',
        `Batas PDF ${clampedSize} MB dan ${categories.length} kategori mata pelajaran telah aktif.`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  const totalAiRequests = books.length + mediaList.length + quizzes.length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#0F52BA]">Sistem Admin & Konfigurasi Platform</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
          Dashboard Administrator
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Kelola pengguna, kategori mata pelajaran, batas ukuran PDF, dan pantau penggunaan AI.
        </p>
      </div>

      {/* Admin KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Pengguna Terdaftar</p>
          <p className="text-3xl font-extrabold font-mono-num text-slate-900 mt-1">
            {displayedUsers.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-500">Buku PDF Diunggah</p>
          <p className="text-3xl font-extrabold font-mono-num text-[#0F52BA] mt-1">
            {books.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Media & Soal AI</p>
          <p className="text-3xl font-extrabold font-mono-num text-slate-900 mt-1">
            {mediaList.length + quizzes.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total Pemanggilan AI</p>
          <p className="text-3xl font-extrabold font-mono-num text-amber-700 mt-1">
            {totalAiRequests}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {studentResults.length} hasil kuis siswa tercatat
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Konfigurasi Aplikasi & Kategori Mata Pelajaran */}
        <section className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#0F52BA]" />
              Konfigurasi Aplikasi & Mata Pelajaran
            </h2>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveConfig()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-bold hover:bg-[#0A3C8A] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
            </button>
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-max-pdf" className="text-xs font-bold text-slate-800 block">
              Batas Maksimal Ukuran File PDF (1–35 MB)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="admin-max-pdf"
                type="number"
                min={1}
                max={35}
                value={maxPdfSizeMb}
                onChange={(e) => setMaxPdfSizeMb(Number(e.target.value))}
                className="w-28 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-mono-num font-bold text-slate-900"
              />
              <span className="text-xs text-slate-600">
                MB per dokumen PDF yang diunggah pada halaman Upload Buku.
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">
              Kategori Mata Pelajaran ({categories.length})
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                placeholder="Tambah kategori mata pelajaran baru..."
                aria-label="Tambah kategori mata pelajaran baru"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFC107] text-slate-900 text-xs font-bold hover:bg-[#F2B500] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {categories.map((cat) => (
                <div
                  key={cat}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs"
                >
                  <span className="font-medium text-slate-800">{cat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat)}
                    aria-label={`Hapus kategori ${cat}`}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Users & Integration Guide */}
        <div className="lg:col-span-5 space-y-6">
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F52BA]" />
              Manajemen Pengguna
            </h2>
            <div className="divide-y divide-slate-100">
              {displayedUsers.map((u) => (
                <div key={u.userId} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{u.nama}</p>
                    <p className="text-slate-500 truncate">{u.email}</p>
                  </div>
                  <span className="font-mono-num font-semibold text-[#0F52BA] uppercase shrink-0">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-panel rounded-2xl p-6 space-y-3.5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#0F52BA]" />
              Panduan Integrasi & Layanan Aktif
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Mesin AI Server-Side</dt>
                <dd className="font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {geminiConfigured ? 'Gemini API Terhubung' : 'Periksa Settings > Secrets'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Firebase Project</dt>
                <dd className="font-mono-num text-slate-800">{FIREBASE_PROJECT_ID}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Firestore Database</dt>
                <dd className="font-mono-num text-slate-800 truncate max-w-[180px]">
                  {FIRESTORE_DATABASE_ID}
                </dd>
              </div>
              <div className="flex items-start gap-2 pt-1 text-slate-600 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#0F52BA] shrink-0 mt-0.5" />
                <span>
                  Seluruh pemanggilan Gemini AI dijalankan secara aman di server (Express backend)
                  dan akses data Firestore dilindungi oleh Security Rules berbasis kepemilikan akun.
                </span>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
