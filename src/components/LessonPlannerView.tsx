import { useState } from 'react';
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  DIMENSI_PROFIL_LULUSAN,
  type BookRecord,
  type ChapterRecord,
  type LearningMediaRecord,
  type LessonPlanContent,
  type LessonPlanMetaOptions,
} from '../types';
import { buildLessonPlanDocHtml, normalizeLessonPlanContent } from '../utils/eduLogic';
import { buildRppPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';
import { RppOfficialSheet } from './RppOfficialSheet';

interface LessonPlannerViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  lessonPlans: LearningMediaRecord[];
  selectedBookId: string | null;
  selectedChapterId: string | null;
  currentUserName?: string;
  onGenerateLessonPlan: (
    book: BookRecord,
    chapter: ChapterRecord,
    rppMeta?: LessonPlanMetaOptions,
  ) => Promise<void>;
  onUpdateLessonPlan: (
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) => Promise<void>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onGoUpload: () => void;
}

export function LessonPlannerView({
  books,
  chapters,
  lessonPlans,
  selectedBookId,
  selectedChapterId,
  currentUserName = '',
  onGenerateLessonPlan,
  onUpdateLessonPlan,
  onOpenPrintPreview,
  onNotify,
  onGoUpload,
}: LessonPlannerViewProps) {
  const [bookId, setBookId] = useState(selectedBookId ?? books[0]?.bookId ?? '');
  const activeBook = books.find((b) => b.bookId === bookId) ?? books[0] ?? null;
  const bookChapters = activeBook
    ? chapters
        .filter((c) => c.bookId === activeBook.bookId)
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
    : [];

  const [chapterId, setChapterId] = useState(selectedChapterId ?? bookChapters[0]?.chapterId ?? '');
  const activeChapter =
    bookChapters.find((c) => c.chapterId === chapterId) ?? bookChapters[0] ?? null;
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplyingMeta, setIsApplyingMeta] = useState(false);
  const [activePlanId, setActivePlanId] = useState<string | null>(lessonPlans[0]?.mediaId ?? null);

  // Optional identity & signature fields matching Section A (Identitas Modul) & Pengesahan
  const [showMetaForm, setShowMetaForm] = useState(false);
  const [namaSekolah, setNamaSekolah] = useState('');
  const [namaPenyusun, setNamaPenyusun] = useState(currentUserName);
  const [nipGuru, setNipGuru] = useState('');
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState('');
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState('');
  const [tempatTanggal, setTempatTanggal] = useState('');
  const [semester, setSemester] = useState('Semester 1 (Ganjil)');
  const [alokasiWaktu, setAlokasiWaktu] = useState('2 x 35 menit');
  const [tahunPelajaran, setTahunPelajaran] = useState('2025/2026');

  const activePlanRecord =
    lessonPlans.find((p) => p.mediaId === activePlanId) ?? lessonPlans[0] ?? null;
  const rawPlan = activePlanRecord?.content as unknown as LessonPlanContent | undefined;
  const plan = activePlanRecord
    ? normalizeLessonPlanContent(rawPlan, activePlanRecord.title)
    : null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <CalendarRange className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">
          AI Lesson Planner (Perencanaan Pembelajaran Mendalam)
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah buku pelajaran PDF terlebih dahulu untuk menyusun Perencanaan Pembelajaran Mendalam
          (Deep Learning) yang grounded pada buku sumber.
        </p>
        <button
          type="button"
          onClick={onGoUpload}
          className="px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-sm font-semibold cursor-pointer"
        >
          Upload Buku PDF
        </button>
      </div>
    );
  }

  async function handleGenerate() {
    if (!activeBook || !activeChapter) return;
    setIsGenerating(true);
    try {
      await onGenerateLessonPlan(activeBook, activeChapter, {
        namaSekolah,
        namaPenyusun,
        nipGuru,
        namaKepalaSekolah,
        nipKepalaSekolah,
        tempatTanggal,
        semester,
        alokasiWaktu,
        tahunPelajaran,
      });
      setActivePlanId(null);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleApplyMetaToActivePlan() {
    if (!activePlanRecord || !plan) return;
    setIsApplyingMeta(true);
    try {
      const existingContent = (activePlanRecord.content ?? {}) as Record<string, unknown>;
      const existingIdentitas =
        (existingContent.identitas as Record<string, unknown> | undefined) ?? {};
      const existingPengesahan =
        (existingContent.pengesahan as Record<string, unknown> | undefined) ?? {};

      const nextNamaPenyusun = namaPenyusun.trim() || plan.identitas.namaPenyusun;
      const kelasParts = plan.identitas.kelasFaseSemester.split('/').map((p) => p.trim());
      const nextKelasFaseSemester =
        semester.trim() && kelasParts.length >= 2
          ? `${kelasParts[0]} / ${kelasParts[1]} / ${semester.trim()}`
          : plan.identitas.kelasFaseSemester;

      await onUpdateLessonPlan(activePlanRecord.mediaId, {
        title: activePlanRecord.title,
        isShared: activePlanRecord.isShared,
        content: {
          ...existingContent,
          identitas: {
            ...existingIdentitas,
            namaSekolah: namaSekolah.trim() || plan.identitas.namaSekolah,
            namaPenyusun: nextNamaPenyusun,
            kelasFaseSemester: nextKelasFaseSemester,
            alokasiWaktu: alokasiWaktu.trim() || plan.identitas.alokasiWaktu,
            tahunPelajaran: tahunPelajaran.trim() || plan.identitas.tahunPelajaran,
          },
          pengesahan: {
            ...existingPengesahan,
            tempatTanggal: tempatTanggal.trim() || plan.pengesahan.tempatTanggal,
            namaKepalaSekolah: namaKepalaSekolah.trim() || plan.pengesahan.namaKepalaSekolah,
            nipKepalaSekolah: nipKepalaSekolah.trim() || plan.pengesahan.nipKepalaSekolah,
            namaGuru: nextNamaPenyusun,
            nipGuru: nipGuru.trim() || plan.pengesahan.nipGuru,
          },
        },
      });
      onNotify(
        'success',
        'Identitas & Pengesahan Diperbarui',
        'Perubahan identitas sekolah dan tanda tangan Kepala Sekolah & Guru telah diterapkan ke RPP aktif.',
      );
    } finally {
      setIsApplyingMeta(false);
    }
  }

  async function handleToggleDimensi(dimensi: string) {
    if (!activePlanRecord || !plan) return;
    const currentSet = new Set(plan.dimensiProfilLulusan);
    if (currentSet.has(dimensi)) {
      currentSet.delete(dimensi);
    } else {
      currentSet.add(dimensi);
    }
    const nextList = DIMENSI_PROFIL_LULUSAN.filter((d) => currentSet.has(d));
    const existingContent = (activePlanRecord.content ?? {}) as Record<string, unknown>;
    const existingIdentifikasi =
      (existingContent.identifikasi as Record<string, unknown> | undefined) ?? {};
    await onUpdateLessonPlan(activePlanRecord.mediaId, {
      title: activePlanRecord.title,
      isShared: activePlanRecord.isShared,
      content: {
        ...existingContent,
        identifikasi: {
          ...existingIdentifikasi,
          dimensiProfilLulusan: nextList,
        },
      },
    });
  }

  function handleDownloadWordDoc() {
    if (!activePlanRecord || !plan) return;
    const html = buildLessonPlanDocHtml(plan, activePlanRecord.sourceReferences);
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Perencanaan_Pembelajaran_${plan.tema.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      'success',
      'Dokumen Word Diunduh',
      'Format Perencanaan Pembelajaran Mendalam (.doc) lengkap dengan kolom & lembar pengesahan siap dibuka di Word.',
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            AI Lesson Planner · Format Perencanaan Pembelajaran Mendalam (Deep Learning)
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            RPP / Modul Ajar Pembelajaran Mendalam
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih Buku untuk Modul Ajar"
            value={activeBook.bookId}
            onChange={(e) => {
              setBookId(e.target.value);
              setChapterId('');
            }}
            className="max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {books.map((b) => (
              <option key={b.bookId} value={b.bookId}>
                {b.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Pilih Bab untuk Modul Ajar"
            value={activeChapter?.chapterId ?? ''}
            onChange={(e) => setChapterId(e.target.value)}
            className="max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {bookChapters.map((c) => (
              <option key={c.chapterId} value={c.chapterId}>
                Bab {c.chapterNumber}: {c.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowMetaForm((v) => !v)}
            aria-expanded={showMetaForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] cursor-pointer"
          >
            Identitas &amp; Pengesahan
            {showMetaForm ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            disabled={isGenerating || !activeChapter}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-xs font-bold hover:bg-[#0A3C8A] disabled:opacity-60 cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#FFC107]" />
            )}
            {isGenerating ? 'Menyusun Perencanaan...' : 'Generate RPP / Modul Ajar'}
          </button>
        </div>
      </div>

      {/* Collapsible Identitas Modul & Pengesahan Customizer */}
      {showMetaForm && (
        <section className="glass-panel rounded-2xl p-5 space-y-4 no-print">
          <div>
            <p className="text-xs font-bold text-slate-900 mb-2.5">
              A. Identitas Modul
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="rpp-sekolah" className="text-[11px] font-bold text-slate-700 block">
                  Nama Sekolah
                </label>
                <input
                  id="rpp-sekolah"
                  type="text"
                  placeholder="Contoh: SDN 01 Merdeka"
                  value={namaSekolah}
                  onChange={(e) => setNamaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-penyusun" className="text-[11px] font-bold text-slate-700 block">
                  Nama Penyusun (Guru)
                </label>
                <input
                  id="rpp-penyusun"
                  type="text"
                  placeholder="Nama Guru Penyusun"
                  value={namaPenyusun}
                  onChange={(e) => setNamaPenyusun(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-semester" className="text-[11px] font-bold text-slate-700 block">
                  Semester
                </label>
                <input
                  id="rpp-semester"
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-alokasi" className="text-[11px] font-bold text-slate-700 block">
                  Alokasi Waktu
                </label>
                <input
                  id="rpp-alokasi"
                  type="text"
                  value={alokasiWaktu}
                  onChange={(e) => setAlokasiWaktu(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-tahun" className="text-[11px] font-bold text-slate-700 block">
                  Tahun Pelajaran
                </label>
                <input
                  id="rpp-tahun"
                  type="text"
                  value={tahunPelajaran}
                  onChange={(e) => setTahunPelajaran(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200/80 pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-bold text-slate-900">
                Pengesahan (Tanda Tangan Kepala Sekolah &amp; Guru)
              </p>
              {activePlanRecord && (
                <button
                  type="button"
                  disabled={isApplyingMeta}
                  onClick={() => void handleApplyMetaToActivePlan()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {isApplyingMeta ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Terapkan ke RPP Aktif
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="rpp-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  1. Nama Kepala Sekolah
                </label>
                <input
                  id="rpp-kepsek"
                  type="text"
                  placeholder="Contoh: Drs. Ahmad Fauzi, M.Pd."
                  value={namaKepalaSekolah}
                  onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-nip-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  NIP Kepala Sekolah
                </label>
                <input
                  id="rpp-nip-kepsek"
                  type="text"
                  placeholder="Contoh: 197204101998021001"
                  value={nipKepalaSekolah}
                  onChange={(e) => setNipKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-nip-guru" className="text-[11px] font-bold text-slate-700 block">
                  2. NIP Guru Mata Pelajaran
                </label>
                <input
                  id="rpp-nip-guru"
                  type="text"
                  placeholder="Contoh: 198905122015032001"
                  value={nipGuru}
                  onChange={(e) => setNipGuru(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpp-tempat-tanggal" className="text-[11px] font-bold text-slate-700 block">
                  Tempat &amp; Tanggal Pengesahan
                </label>
                <input
                  id="rpp-tempat-tanggal"
                  type="text"
                  placeholder="Contoh: Jakarta, 14 Desember 2026"
                  value={tempatTanggal}
                  onChange={(e) => setTempatTanggal(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Saved RPP Tabs */}
      {lessonPlans.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {lessonPlans.map((lp) => (
            <button
              key={lp.mediaId}
              type="button"
              onClick={() => setActivePlanId(lp.mediaId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activePlanRecord?.mediaId === lp.mediaId
                  ? 'bg-[#0F52BA] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F52BA]'
              }`}
            >
              {lp.title}
            </button>
          ))}
        </div>
      )}

      {isGenerating ? (
        <div className="glass-panel-strong rounded-3xl p-12 text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#0F52BA] animate-spin mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Menyusun Perencanaan Pembelajaran Mendalam (Deep Learning)...
            </h2>
            <p className="text-xs text-slate-600">
              Menyelaraskan Bagian A s.d. E (Identitas, Dimensi Profil Lulusan, Desain, Pengalaman
              Belajar, Asesmen, dan Lembar Pengesahan) dengan buku sumber.
            </p>
          </div>
        </div>
      ) : plan && activePlanRecord ? (
        <div className="space-y-4">
          {/* Document Action Toolbar */}
          <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-slate-600">
              Sumber Referensi Buku:{' '}
              <span className="font-mono-num font-bold text-[#0F52BA]">
                {activePlanRecord.sourceReferences.join(', ') || 'Sesuai Bab'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadWordDoc}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:border-[#0F52BA] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0F52BA]" />
                Unduh Word (.doc)
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenPrintPreview(buildRppPrintableDoc(plan, activePlanRecord.sourceReferences))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / Unduh PDF
              </button>
            </div>
          </div>

          <RppOfficialSheet
            plan={plan}
            sourceReferences={activePlanRecord.sourceReferences}
            interactive
            onToggleDimensi={(dimensi) => void handleToggleDimensi(dimensi)}
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <CalendarRange className="w-9 h-9 text-[#0F52BA] mx-auto" />
          <h3 className="text-base font-bold text-slate-900">
            Belum Ada Perencanaan Pembelajaran
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Pilih buku dan bab di atas (opsional: isi <strong>Identitas &amp; Pengesahan</strong>),
            lalu klik <strong>Generate RPP / Modul Ajar</strong> untuk menghasilkan dokumen
            Perencanaan Pembelajaran Mendalam (Bagian A–E + Pengesahan Kepala Sekolah &amp; Guru)
            siap cetak dan unduh Word.
          </p>
        </div>
      )}
    </div>
  );
}

