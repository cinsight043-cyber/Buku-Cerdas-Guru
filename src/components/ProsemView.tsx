import { useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import type {
  BookRecord,
  ChapterRecord,
  LearningMediaRecord,
  ProsemContent,
  ProsemMetaOptions,
} from '../types';
import { buildProsemDocHtml, normalizeProsemContent } from '../utils/eduLogic';
import { buildProsemPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';
import { ProsemOfficialSheet } from './ProsemOfficialSheet';

interface ProsemViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  prosemList: LearningMediaRecord[];
  selectedBookId: string | null;
  currentUserName?: string;
  onGenerateProsem: (
    book: BookRecord,
    targetChapters: ChapterRecord[],
    prosemMeta?: ProsemMetaOptions,
  ) => Promise<void>;
  onUpdateProsem: (
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) => Promise<void>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onGoUpload: () => void;
}

export function ProsemView({
  books,
  chapters,
  prosemList,
  selectedBookId,
  currentUserName = '',
  onGenerateProsem,
  onUpdateProsem,
  onOpenPrintPreview,
  onNotify,
  onGoUpload,
}: ProsemViewProps) {
  const [bookId, setBookId] = useState(selectedBookId ?? books[0]?.bookId ?? '');
  const activeBook = books.find((b) => b.bookId === bookId) ?? books[0] ?? null;
  const bookChapters = activeBook
    ? chapters
        .filter((c) => c.bookId === activeBook.bookId)
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
    : [];

  const [scopeChapterId, setScopeChapterId] = useState<string>('all');
  const [semester, setSemester] = useState<1 | 2>(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplyingMeta, setIsApplyingMeta] = useState(false);
  const [activeProsemId, setActiveProsemId] = useState<string | null>(prosemList[0]?.mediaId ?? null);

  // Collapsible KOP, Identitas & Pengesahan form
  const [showMetaForm, setShowMetaForm] = useState(false);
  const [kop, setKop] = useState('');
  const [guruPengampu, setGuruPengampu] = useState(currentUserName);
  const [nipGuru, setNipGuru] = useState('');
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState('');
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState('');
  const [tempatTanggal, setTempatTanggal] = useState('');
  const [tahunPelajaran, setTahunPelajaran] = useState('2026/2027');
  const [jpPerMinggu, setJpPerMinggu] = useState<number>(3);

  const activeProsemRecord =
    prosemList.find((p) => p.mediaId === activeProsemId) ?? prosemList[0] ?? null;
  const rawProsem = activeProsemRecord?.content as unknown as ProsemContent | undefined;
  const prosem = activeProsemRecord
    ? normalizeProsemContent(rawProsem, activeBook?.subject ?? activeProsemRecord.title)
    : null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <CalendarDays className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Program Semester (PROSEM)</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah buku pelajaran PDF terlebih dahulu agar AI dapat menyusun Program Semester
          (matriks distribusi mingguan JP Aktif, Libur, PTS/STS, PAS/PAT, Catatan, serta Pengesahan)
          yang grounded pada buku sumber.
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
    if (!activeBook || bookChapters.length === 0) return;
    const targetChapters =
      scopeChapterId === 'all'
        ? bookChapters
        : bookChapters.filter((c) => c.chapterId === scopeChapterId);

    if (targetChapters.length === 0) return;
    setIsGenerating(true);
    try {
      await onGenerateProsem(activeBook, targetChapters, {
        kop,
        guruPengampu,
        nipGuru,
        namaKepalaSekolah,
        nipKepalaSekolah,
        tempatTanggal,
        tahunPelajaran,
        semester,
        jpPerMinggu,
      });
      setActiveProsemId(null);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleApplyMetaToActiveProsem() {
    if (!activeProsemRecord || !prosem) return;
    setIsApplyingMeta(true);
    try {
      const existingContent = (activeProsemRecord.content ?? {}) as Record<string, unknown>;
      const existingIdentitas =
        (existingContent.identitas as Record<string, unknown> | undefined) ?? {};
      const existingPengesahan =
        (existingContent.pengesahan as Record<string, unknown> | undefined) ?? {};

      const nextGuru = guruPengampu.trim() || prosem.identitas.guruPengampu;
      await onUpdateProsem(activeProsemRecord.mediaId, {
        title: activeProsemRecord.title,
        isShared: activeProsemRecord.isShared,
        content: {
          ...existingContent,
          kop: kop.trim() || prosem.kop,
          identitas: {
            ...existingIdentitas,
            guruPengampu: nextGuru,
            tahunPelajaran: tahunPelajaran.trim() || prosem.identitas.tahunPelajaran,
          },
          pengesahan: {
            ...existingPengesahan,
            tempatTanggal: tempatTanggal.trim() || prosem.pengesahan.tempatTanggal,
            namaKepalaSekolah: namaKepalaSekolah.trim() || prosem.pengesahan.namaKepalaSekolah,
            nipKepalaSekolah: nipKepalaSekolah.trim() || prosem.pengesahan.nipKepalaSekolah,
            namaGuru: nextGuru,
            nipGuru: nipGuru.trim() || prosem.pengesahan.nipGuru,
          },
        },
      });
      onNotify(
        'success',
        'Identitas & Pengesahan PROSEM Diperbarui',
        'Perubahan KOP, Guru Pengampu, Tahun Pelajaran, dan tanda tangan Kepala Sekolah & Guru telah diterapkan.',
      );
    } finally {
      setIsApplyingMeta(false);
    }
  }

  function handleDownloadWordDoc() {
    if (!activeProsemRecord || !prosem) return;
    const html = buildProsemDocHtml(prosem, activeProsemRecord.sourceReferences);
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PROSEM_Sem${prosem.identitas.semester}_${prosem.identitas.mataPelajaran.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 42)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      'success',
      'Dokumen Word PROSEM Diunduh',
      'Format Program Semester (.doc) lanskap lengkap matriks mingguan & pengesahan siap dibuka di Word.',
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            Program Semester (PROSEM) · Format Lanskap Resmi Matriks Mingguan &amp; Pengesahan
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Program Semester (PROSEM)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih Buku untuk PROSEM"
            value={activeBook.bookId}
            onChange={(e) => {
              setBookId(e.target.value);
              setScopeChapterId('all');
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
            aria-label="Pilih Cakupan Bab untuk PROSEM"
            value={scopeChapterId}
            onChange={(e) => setScopeChapterId(e.target.value)}
            className="max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="all">Seluruh Bab ({bookChapters.length} Bab)</option>
            {bookChapters.map((c) => (
              <option key={c.chapterId} value={c.chapterId}>
                Bab {c.chapterNumber}: {c.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Pilih Semester PROSEM"
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value) === 2 ? 2 : 1)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value={1}>Semester 1 (Ganjil)</option>
            <option value={2}>Semester 2 (Genap)</option>
          </select>

          <button
            type="button"
            onClick={() => setShowMetaForm((v) => !v)}
            aria-expanded={showMetaForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] cursor-pointer"
          >
            Identitas, KOP &amp; Pengesahan
            {showMetaForm ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            disabled={isGenerating || bookChapters.length === 0}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-xs font-bold hover:bg-[#0A3C8A] disabled:opacity-60 cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#FFC107]" />
            )}
            {isGenerating ? 'Menyusun PROSEM...' : 'Generate Program Semester (PROSEM)'}
          </button>
        </div>
      </div>

      {/* Collapsible KOP, Identitas & Pengesahan Form */}
      {showMetaForm && (
        <section className="glass-panel rounded-2xl p-5 space-y-4 no-print">
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-900">
              KOP Surat, Tahun Pelajaran &amp; JP per Minggu
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
              <div className="space-y-1 lg:col-span-2">
                <label htmlFor="prosem-kop" className="text-[11px] font-bold text-slate-700 block">
                  KOP Header Sekolah (opsional)
                </label>
                <input
                  id="prosem-kop"
                  type="text"
                  placeholder="Contoh: DINAS PENDIDIKAN — SDN MERDEKA 01"
                  value={kop}
                  onChange={(e) => setKop(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prosem-tahun" className="text-[11px] font-bold text-slate-700 block">
                  Tahun Pelajaran
                </label>
                <input
                  id="prosem-tahun"
                  type="text"
                  value={tahunPelajaran}
                  onChange={(e) => setTahunPelajaran(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="prosem-jp-minggu"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  JP / Minggu
                </label>
                <input
                  id="prosem-jp-minggu"
                  type="number"
                  min={1}
                  max={12}
                  value={jpPerMinggu}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setJpPerMinggu(Number.isFinite(n) && n >= 1 && n <= 12 ? n : 3);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200/80 pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-bold text-slate-900">
                Pengesahan (Tanda Tangan Kepala Sekolah &amp; Guru Pengampu)
              </p>
              {activeProsemRecord && (
                <button
                  type="button"
                  disabled={isApplyingMeta}
                  onClick={() => void handleApplyMetaToActiveProsem()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {isApplyingMeta ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Terapkan ke PROSEM Aktif
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="prosem-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  1. Nama Kepala Sekolah
                </label>
                <input
                  id="prosem-kepsek"
                  type="text"
                  placeholder="Contoh: Drs. Ahmad Fauzi, M.Pd."
                  value={namaKepalaSekolah}
                  onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="prosem-nip-kepsek"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  NIP Kepala Sekolah
                </label>
                <input
                  id="prosem-nip-kepsek"
                  type="text"
                  placeholder="Contoh: 197204101998021001"
                  value={nipKepalaSekolah}
                  onChange={(e) => setNipKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prosem-guru" className="text-[11px] font-bold text-slate-700 block">
                  2. Guru Pengampu
                </label>
                <input
                  id="prosem-guru"
                  type="text"
                  placeholder="Contoh: Ibu Sari, S.Pd."
                  value={guruPengampu}
                  onChange={(e) => setGuruPengampu(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="prosem-nip-guru"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  NIP Guru
                </label>
                <input
                  id="prosem-nip-guru"
                  type="text"
                  placeholder="Contoh: 198905122015032001"
                  value={nipGuru}
                  onChange={(e) => setNipGuru(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="prosem-tempat-tanggal"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  Tempat &amp; Tanggal Pengesahan
                </label>
                <input
                  id="prosem-tempat-tanggal"
                  type="text"
                  placeholder="Contoh: Jakarta, 14 Juli 2026"
                  value={tempatTanggal}
                  onChange={(e) => setTempatTanggal(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Saved PROSEM Tabs */}
      {prosemList.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {prosemList.map((item) => (
            <button
              key={item.mediaId}
              type="button"
              onClick={() => setActiveProsemId(item.mediaId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeProsemRecord?.mediaId === item.mediaId
                  ? 'bg-[#1B365D] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F52BA]'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>
      )}

      {isGenerating ? (
        <div className="glass-panel-strong rounded-3xl p-12 text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#0F52BA] animate-spin mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Menyusun Program Semester (PROSEM)...
            </h2>
            <p className="text-xs text-slate-600">
              Memetakan Tujuan Pembelajaran, distribusi JP mingguan pada 6 bulan Semester {semester},
              jadwal STS/SAS, catatan kalender pendidikan, serta pengesahan dari buku sumber.
            </p>
          </div>
        </div>
      ) : prosem && activeProsemRecord ? (
        <div className="space-y-4">
          {/* Document Action Toolbar */}
          <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-slate-600">
              Semester:{' '}
              <span className="font-bold text-[#1B365D]">{prosem.identitas.semesterLabel}</span>
              <span className="mx-2 text-slate-300">|</span>
              Cakupan:{' '}
              <span className="font-mono-num font-bold text-[#0F52BA]">
                {prosem.rows.length} TP · {prosem.totalJp} JP
              </span>
              <span className="mx-2 text-slate-300">|</span>
              Orientasi: <span className="font-semibold text-slate-800">A4 Lanskap</span>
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
                  onOpenPrintPreview(
                    buildProsemPrintableDoc(prosem, activeProsemRecord.sourceReferences),
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / Unduh PDF
              </button>
            </div>
          </div>

          <ProsemOfficialSheet
            prosem={prosem}
            sourceReferences={activeProsemRecord.sourceReferences}
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <CalendarDays className="w-9 h-9 text-[#0F52BA] mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Belum Ada Program Semester (PROSEM)</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Pilih buku, cakupan bab, dan <strong>Semester (1 Ganjil / 2 Genap)</strong> di atas
            (opsional: isi <strong>Identitas, KOP &amp; Pengesahan</strong>), lalu klik{' '}
            <strong>Generate Program Semester (PROSEM)</strong> untuk menyusun dokumen PROSEM
            lanskap siap cetak dan unduh Word/PDF.
          </p>
        </div>
      )}
    </div>
  );
}
