import { useState } from 'react';
import {
  CalendarCheck2,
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
  ProtaContent,
  ProtaMetaOptions,
} from '../types';
import { buildProtaDocHtml, normalizeProtaContent } from '../utils/eduLogic';
import { buildProtaPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';
import { ProtaOfficialSheet } from './ProtaOfficialSheet';

interface ProtaViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  protaList: LearningMediaRecord[];
  selectedBookId: string | null;
  currentUserName?: string;
  onGenerateProta: (
    book: BookRecord,
    targetChapters: ChapterRecord[],
    protaMeta?: ProtaMetaOptions,
  ) => Promise<void>;
  onUpdateProta: (
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) => Promise<void>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onGoUpload: () => void;
}

export function ProtaView({
  books,
  chapters,
  protaList,
  selectedBookId,
  currentUserName = '',
  onGenerateProta,
  onUpdateProta,
  onOpenPrintPreview,
  onNotify,
  onGoUpload,
}: ProtaViewProps) {
  const [bookId, setBookId] = useState(selectedBookId ?? books[0]?.bookId ?? '');
  const activeBook = books.find((b) => b.bookId === bookId) ?? books[0] ?? null;
  const bookChapters = activeBook
    ? chapters
        .filter((c) => c.bookId === activeBook.bookId)
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
    : [];

  const [scopeChapterId, setScopeChapterId] = useState<string>('all');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApplyingMeta, setIsApplyingMeta] = useState(false);
  const [activeProtaId, setActiveProtaId] = useState<string | null>(protaList[0]?.mediaId ?? null);

  // Collapsible KOP, Identitas & Pengesahan form
  const [showMetaForm, setShowMetaForm] = useState(false);
  const [kop, setKop] = useState('');
  const [satuanPendidikan, setSatuanPendidikan] = useState('');
  const [namaGuru, setNamaGuru] = useState(currentUserName);
  const [nipGuru, setNipGuru] = useState('');
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState('');
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState('');
  const [tempatTanggal, setTempatTanggal] = useState('');
  const [tahunPelajaran, setTahunPelajaran] = useState('2025/2026');
  const [alokasiWaktu, setAlokasiWaktu] = useState('');
  const [jpPerMinggu, setJpPerMinggu] = useState<number>(3);

  const activeProtaRecord =
    protaList.find((p) => p.mediaId === activeProtaId) ?? protaList[0] ?? null;
  const rawProta = activeProtaRecord?.content as unknown as ProtaContent | undefined;
  const prota = activeProtaRecord
    ? normalizeProtaContent(rawProta, activeBook?.subject ?? activeProtaRecord.title)
    : null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <CalendarCheck2 className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Program Tahunan (PROTA)</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah buku pelajaran PDF terlebih dahulu agar AI dapat menyusun Program Tahunan (Bagian A
          Identitas, Bagian B Distribusi Minggu Efektif, Bagian C Rencana Program Tahunan, serta
          Pengesahan) yang grounded pada buku sumber.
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
      await onGenerateProta(activeBook, targetChapters, {
        kop,
        satuanPendidikan,
        namaGuru,
        nipGuru,
        namaKepalaSekolah,
        nipKepalaSekolah,
        tempatTanggal,
        tahunPelajaran,
        alokasiWaktu,
        jpPerMinggu,
      });
      setActiveProtaId(null);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleApplyMetaToActiveProta() {
    if (!activeProtaRecord || !prota) return;
    setIsApplyingMeta(true);
    try {
      const existingContent = (activeProtaRecord.content ?? {}) as Record<string, unknown>;
      const existingIdentitas =
        (existingContent.identitas as Record<string, unknown> | undefined) ?? {};
      const existingPengesahan =
        (existingContent.pengesahan as Record<string, unknown> | undefined) ?? {};

      const nextNamaGuru = namaGuru.trim() || prota.pengesahan.namaGuru;
      await onUpdateProta(activeProtaRecord.mediaId, {
        title: activeProtaRecord.title,
        isShared: activeProtaRecord.isShared,
        content: {
          ...existingContent,
          kop: kop.trim() || prota.kop,
          identitas: {
            ...existingIdentitas,
            satuanPendidikan: satuanPendidikan.trim() || prota.identitas.satuanPendidikan,
            tahunPelajaran: tahunPelajaran.trim() || prota.identitas.tahunPelajaran,
            alokasiWaktu: alokasiWaktu.trim() || prota.identitas.alokasiWaktu,
            jpPerMinggu: jpPerMinggu || prota.identitas.jpPerMinggu,
          },
          pengesahan: {
            ...existingPengesahan,
            tempatTanggal: tempatTanggal.trim() || prota.pengesahan.tempatTanggal,
            namaKepalaSekolah: namaKepalaSekolah.trim() || prota.pengesahan.namaKepalaSekolah,
            nipKepalaSekolah: nipKepalaSekolah.trim() || prota.pengesahan.nipKepalaSekolah,
            namaGuru: nextNamaGuru,
            nipGuru: nipGuru.trim() || prota.pengesahan.nipGuru,
          },
        },
      });
      onNotify(
        'success',
        'Identitas & Pengesahan PROTA Diperbarui',
        'Perubahan KOP, identitas satuan pendidikan, JP/minggu, dan tanda tangan Kepala Sekolah & Guru telah diterapkan.',
      );
    } finally {
      setIsApplyingMeta(false);
    }
  }

  function handleDownloadWordDoc() {
    if (!activeProtaRecord || !prota) return;
    const html = buildProtaDocHtml(prota, activeProtaRecord.sourceReferences);
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PROTA_${prota.identitas.mataPelajaran.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      'success',
      'Dokumen Word PROTA Diunduh',
      'Format Program Tahunan (.doc) lengkap Bagian A–C & pengesahan siap dibuka di Word.',
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            Program Tahunan (PROTA) · Format Resmi Bagian A–C &amp; Distribusi Minggu Efektif
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Program Tahunan (PROTA)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih Buku untuk PROTA"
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
            aria-label="Pilih Cakupan Bab untuk PROTA"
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
            {isGenerating ? 'Menyusun PROTA...' : 'Generate Program Tahunan (PROTA)'}
          </button>
        </div>
      </div>

      {/* Collapsible KOP, Identitas & Pengesahan Form */}
      {showMetaForm && (
        <section className="glass-panel rounded-2xl p-5 space-y-4 no-print">
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-900">
              KOP Surat, Bagian A (Identitas) &amp; JP per Minggu
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-6 gap-3">
              <div className="space-y-1 lg:col-span-2">
                <label htmlFor="prota-kop" className="text-[11px] font-bold text-slate-700 block">
                  KOP Header Sekolah (opsional)
                </label>
                <input
                  id="prota-kop"
                  type="text"
                  placeholder="Contoh: DINAS PENDIDIKAN — SDN MERDEKA 01"
                  value={kop}
                  onChange={(e) => setKop(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-satuan" className="text-[11px] font-bold text-slate-700 block">
                  Satuan Pendidikan
                </label>
                <input
                  id="prota-satuan"
                  type="text"
                  placeholder="Contoh: SDN Merdeka 01"
                  value={satuanPendidikan}
                  onChange={(e) => setSatuanPendidikan(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-tahun" className="text-[11px] font-bold text-slate-700 block">
                  Tahun Pelajaran
                </label>
                <input
                  id="prota-tahun"
                  type="text"
                  value={tahunPelajaran}
                  onChange={(e) => setTahunPelajaran(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-jp-minggu" className="text-[11px] font-bold text-slate-700 block">
                  JP / Minggu
                </label>
                <input
                  id="prota-jp-minggu"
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
              <div className="space-y-1">
                <label htmlFor="prota-alokasi" className="text-[11px] font-bold text-slate-700 block">
                  Alokasi Waktu (opsional)
                </label>
                <input
                  id="prota-alokasi"
                  type="text"
                  placeholder="Otomatis total JP"
                  value={alokasiWaktu}
                  onChange={(e) => setAlokasiWaktu(e.target.value)}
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
              {activeProtaRecord && (
                <button
                  type="button"
                  disabled={isApplyingMeta}
                  onClick={() => void handleApplyMetaToActiveProta()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {isApplyingMeta ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Terapkan ke PROTA Aktif
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="prota-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  1. Nama Kepala Sekolah
                </label>
                <input
                  id="prota-kepsek"
                  type="text"
                  placeholder="Contoh: Drs. Ahmad Fauzi, M.Pd."
                  value={namaKepalaSekolah}
                  onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-nip-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  NIP Kepala Sekolah
                </label>
                <input
                  id="prota-nip-kepsek"
                  type="text"
                  placeholder="Contoh: 197204101998021001"
                  value={nipKepalaSekolah}
                  onChange={(e) => setNipKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-guru" className="text-[11px] font-bold text-slate-700 block">
                  2. Nama Guru
                </label>
                <input
                  id="prota-guru"
                  type="text"
                  placeholder="Contoh: Ibu Sari, S.Pd."
                  value={namaGuru}
                  onChange={(e) => setNamaGuru(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-nip-guru" className="text-[11px] font-bold text-slate-700 block">
                  NIP Guru
                </label>
                <input
                  id="prota-nip-guru"
                  type="text"
                  placeholder="Contoh: 198905122015032001"
                  value={nipGuru}
                  onChange={(e) => setNipGuru(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="prota-tempat-tanggal" className="text-[11px] font-bold text-slate-700 block">
                  Tempat &amp; Tanggal Pengesahan
                </label>
                <input
                  id="prota-tempat-tanggal"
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

      {/* Saved PROTA Tabs */}
      {protaList.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {protaList.map((item) => (
            <button
              key={item.mediaId}
              type="button"
              onClick={() => setActiveProtaId(item.mediaId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeProtaRecord?.mediaId === item.mediaId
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
              Menyusun Program Tahunan (PROTA)...
            </h2>
            <p className="text-xs text-slate-600">
              Memetakan Bagian A (Identitas), Bagian B (Distribusi Minggu Efektif Semester 1 &amp;
              2), Bagian C (Rencana Program Tahunan), dan Pengesahan dari buku sumber.
            </p>
          </div>
        </div>
      ) : prota && activeProtaRecord ? (
        <div className="space-y-4">
          {/* Document Action Toolbar */}
          <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-slate-600">
              Minggu Efektif:{' '}
              <span className="font-mono-num font-bold text-[#1B365D]">
                {prota.totalWeeks.efektif} Minggu ({prota.totalWeeks.jp} JP)
              </span>
              <span className="mx-2 text-slate-300">|</span>
              Rencana Program:{' '}
              <span className="font-mono-num font-bold text-[#0F52BA]">
                {prota.sem1Plans.length + prota.sem2Plans.length} TP · {prota.totalAlokasiJp} JP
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
                  onOpenPrintPreview(
                    buildProtaPrintableDoc(prota, activeProtaRecord.sourceReferences),
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / Unduh PDF
              </button>
            </div>
          </div>

          <ProtaOfficialSheet prota={prota} sourceReferences={activeProtaRecord.sourceReferences} />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <CalendarCheck2 className="w-9 h-9 text-[#0F52BA] mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Belum Ada Program Tahunan (PROTA)</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Pilih buku dan cakupan bab di atas (opsional: atur{' '}
            <strong>Identitas, KOP &amp; Pengesahan</strong> serta <strong>JP / Minggu</strong>),
            lalu klik <strong>Generate Program Tahunan (PROTA)</strong> untuk menyusun dokumen PROTA
            lengkap Bagian A–C siap cetak dan unduh Word/PDF.
          </p>
        </div>
      )}
    </div>
  );
}
