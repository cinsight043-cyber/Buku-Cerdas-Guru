import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Layers,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ActivityLogRecord,
  BookRecord,
  ChapterRecord,
  LearningMediaRecord,
  QuizRecord,
  StudentResultRecord,
} from '../types';
import { computeDashboardMetrics, formatFileSize } from '../utils/eduLogic';

const HERO_ILLUSTRATION = '/src/assets/images/hero_bukucerdas_3d_1797244247019.jpg';

const MEDIA_LABELS: Record<string, string> = {
  materi: 'Materi Interaktif',
  presentasi: 'Presentasi',
  infografis: 'Infografis',
  kuis: 'Kuis Interaktif',
  flashcard: 'Flashcard',
  peta_konsep: 'Peta Konsep',
  lkpd: 'LKPD Digital',
  permainan: 'Permainan Edukasi',
  rpp: 'Modul Ajar / RPP',
  visual: 'Ilustrasi 3D',
};

interface DashboardViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  mediaList: LearningMediaRecord[];
  quizzes: QuizRecord[];
  studentResults: StudentResultRecord[];
  activityLogs: ActivityLogRecord[];
  onGoUpload: () => void;
  onSelectBook: (bookId: string) => void;
  onOpenStudioForBook: (bookId: string) => void;
  onDeleteBook: (bookId: string) => void;
}

export function DashboardView({
  books,
  chapters,
  mediaList,
  quizzes,
  studentResults,
  activityLogs,
  onGoUpload,
  onSelectBook,
  onOpenStudioForBook,
  onDeleteBook,
}: DashboardViewProps) {
  const metrics = computeDashboardMetrics(books, chapters, mediaList, quizzes, studentResults);

  const kpis = [
    {
      label: 'Total Buku Diunggah',
      value: metrics.totalBooks,
      detail: 'Dokumen PDF teranalisis',
      icon: BookOpen,
      tone: 'text-[#0F52BA] bg-[#0F52BA]/10',
    },
    {
      label: 'Materi & Bab Dibuat',
      value: metrics.totalMaterials,
      detail: 'Referensi nomor halaman',
      icon: FileText,
      tone: 'text-sky-700 bg-sky-100',
    },
    {
      label: 'Media Pembelajaran',
      value: metrics.totalMedia,
      detail: 'Slide, LKPD, infografis, game',
      icon: Layers,
      tone: 'text-amber-700 bg-amber-100',
    },
    {
      label: 'Kuis & Evaluasi',
      value: metrics.totalQuizzes,
      detail:
        studentResults.length > 0
          ? `Rata-rata nilai siswa: ${metrics.averageStudentScore}`
          : 'Siap dikerjakan siswa',
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-100',
    },
  ];

  const mediaEntries = Object.entries(metrics.mediaByType).sort((a, b) => b[1] - a[1]);
  const maxMediaCount = Math.max(1, ...mediaEntries.map(([, c]) => c));

  return (
    <div className="space-y-8">
      {/* Hero Banner — 2-column stretch split */}
      <section className="glass-panel rounded-3xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-[#0F52BA]">
                BUKUCERDAS AI · Platform Media Pembelajaran Otomatis
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                Satu Buku, Beragam Media Pembelajaran.
              </h1>
              <p className="text-slate-600 text-base leading-relaxed max-w-2xl">
                Unggah buku pelajaran PDF Anda, biarkan Gemini AI membaca dan mengekstrak bab,
                subbab, serta referensi halaman secara akurat, lalu hasilkan materi interaktif,
                slide presentasi, kuis, flashcard, peta konsep, LKPD, hingga permainan edukasi
                dalam hitungan detik.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGoUpload}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#0F52BA] text-white font-semibold text-sm hover:bg-[#0A3C8A] transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Buku Baru
              </button>
              <a
                href="/api/sample-pdf"
                download="Contoh_Buku_IPAS_Kelas5_Bukucerdas.pdf"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FFC107] text-slate-900 font-semibold text-sm hover:bg-[#F2B500] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Unduh PDF Contoh IPAS
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-gradient-to-br from-[#0F52BA]/10 via-sky-50 to-amber-50">
            <img
              src={HERO_ILLUSTRATION}
              alt="Ilustrasi 3D buku pelajaran terbuka berubah menjadi media pembelajaran digital BUKUCERDAS AI"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="Ringkasan Statistik" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="glass-panel rounded-2xl p-5 flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="text-3xl font-bold text-slate-900 font-mono-num mt-1.5">
                  {item.value}
                </p>
                <p className="text-xs text-slate-500 mt-1.5 truncate">{item.detail}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Content Grid: Recent Books + Usage Stats & Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent Books */}
        <section className="xl:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Buku Pelajaran Terbaru</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Semua materi dan media pembelajaran bersumber langsung dari PDF yang Anda unggah.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoUpload}
              className="text-xs font-semibold text-[#0F52BA] hover:text-[#0A3C8A] whitespace-nowrap shrink-0 cursor-pointer"
            >
              + Tambah PDF
            </button>
          </div>

          {books.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0F52BA]/10 text-[#0F52BA] flex items-center justify-center mx-auto">
                <BookOpen className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-base font-bold text-slate-900">
                  Belum Ada Buku Pelajaran yang Diunggah
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Unggah buku PDF pelajaran SD, SMP, atau SMA untuk memulai analisis bab otomatis
                  menggunakan Gemini AI. Anda juga dapat mencoba menggunakan PDF contoh IPAS Kelas V.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onGoUpload}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-sm font-semibold hover:bg-[#0A3C8A] transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Mulai Upload PDF
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {books.map((book) => {
                const bookChapters = chapters.filter((c) => c.bookId === book.bookId);
                const bookMedia = mediaList.filter((m) => m.bookId === book.bookId);
                return (
                  <div
                    key={book.bookId}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book.bookId)}
                        className="text-left text-base font-bold text-slate-900 hover:text-[#0F52BA] transition-colors block truncate cursor-pointer"
                      >
                        {book.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{book.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{book.grade}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{book.totalPages} Halaman</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{bookChapters.length} Bab</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{bookMedia.length} Media</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{formatFileSize(book.fileSize)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book.bookId)}
                        className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] hover:text-[#0F52BA] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Lihat Analisis
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStudioForBook(book.bookId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Buat Media
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBook(book.bookId)}
                        aria-label={`Hapus buku ${book.title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Usage Statistics + Activity History */}
        <div className="xl:col-span-4 space-y-6">
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Statistik Penggunaan Media</h2>
            {mediaEntries.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Distribusi media pembelajaran yang dihasilkan AI akan tampil di sini setelah Anda
                membuat media dari buku PDF.
              </p>
            ) : (
              <div className="space-y-3">
                {mediaEntries.map(([type, count]) => (
                  <div key={type} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {MEDIA_LABELS[type] ?? type}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900">{count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0F52BA] to-sky-500 transition-all"
                        style={{ width: `${Math.round((count / maxMediaCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Riwayat Aktivitas</h2>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>
            {activityLogs.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Belum ada aktivitas tercatat. Mulai dengan mengunggah buku pelajaran PDF pertama Anda.
              </p>
            ) : (
              <ol className="space-y-3">
                {activityLogs.slice(0, 6).map((log) => (
                  <li key={log.logId} className="text-xs border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                    <p className="font-semibold text-slate-800">{log.action}</p>
                    <p className="text-slate-600 truncate mt-0.5">{log.targetTitle}</p>
                    <p className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                      {new Date(log.createdAt).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="glass-panel rounded-2xl p-5 bg-gradient-to-br from-[#0F52BA] to-[#0A3C8A] text-white space-y-2.5">
            <p className="text-xs font-semibold text-[#FFC107]">Alur Cepat BUKUCERDAS AI</p>
            <p className="text-sm font-bold leading-snug">
              Upload PDF → Analisis AI → Pilih Bab → Generate 8 Media Siap Pakai
            </p>
            <button
              type="button"
              onClick={onGoUpload}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFC107] hover:underline pt-1 cursor-pointer"
            >
              Mulai sekarang <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
