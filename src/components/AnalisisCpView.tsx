import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Download,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import type {
  AnalisisCpContent,
  AnalisisCpMetaOptions,
  BookRecord,
  ChapterRecord,
  LearningMediaRecord,
} from '../types';
import { buildAnalisisCpDocHtml, normalizeAnalisisCpContent } from '../utils/eduLogic';
import { buildAnalisisCpPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';
import { AnalisisCpOfficialSheet } from './AnalisisCpOfficialSheet';

interface AnalisisCpViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  analisisCpList: LearningMediaRecord[];
  selectedBookId: string | null;
  currentUserName?: string;
  onGenerateAnalisisCp: (
    book: BookRecord,
    targetChapters: ChapterRecord[],
    analisisCpMeta?: AnalisisCpMetaOptions,
  ) => Promise<void>;
  onUpdateAnalisisCp: (
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) => Promise<void>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onGoUpload: () => void;
}

export function AnalisisCpView({
  books,
  chapters,
  analisisCpList,
  selectedBookId,
  currentUserName = '',
  onGenerateAnalisisCp,
  onUpdateAnalisisCp,
  onOpenPrintPreview,
  onNotify,
  onGoUpload,
}: AnalisisCpViewProps) {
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
  const [activeId, setActiveId] = useState<string | null>(analisisCpList[0]?.mediaId ?? null);

  // Collapsible KOP, Identitas & Pengesahan form
  const [showMetaForm, setShowMetaForm] = useState(false);
  const [kop, setKop] = useState('');
  const [satuanPendidikan, setSatuanPendidikan] = useState('');
  const [tahunPelajaran, setTahunPelajaran] = useState('2026/2027');
  const [namaGuru, setNamaGuru] = useState(currentUserName);
  const [nipNuptk, setNipNuptk] = useState('');
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState('');
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState('');
  const [tempatTanggal, setTempatTanggal] = useState('');

  const activeRecord =
    analisisCpList.find((item) => item.mediaId === activeId) ?? analisisCpList[0] ?? null;
  const rawAnalisis = activeRecord?.content as unknown as AnalisisCpContent | undefined;
  const analisis = activeRecord
    ? normalizeAnalisisCpContent(rawAnalisis, activeBook?.subject ?? activeRecord.title)
    : null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <ClipboardCheck className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Analisis Capaian Pembelajaran (CP)</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah buku pelajaran PDF terlebih dahulu agar AI dapat menyusun dokumen Analisis CP
          lengkap Bagian A–G (Identitas, Rasional, Tujuan, Karakteristik &amp; Elemen CP, CP Fase,
          Penjabaran KKO, Profil Pelajar Pancasila, serta Pengesahan) berdasarkan buku sumber.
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
      await onGenerateAnalisisCp(activeBook, targetChapters, {
        kop,
        satuanPendidikan,
        tahunPelajaran,
        namaGuru,
        nipNuptk,
        namaKepalaSekolah,
        nipKepalaSekolah,
        tempatTanggal,
      });
      setActiveId(null);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleApplyMetaToActive() {
    if (!activeRecord || !analisis) return;
    setIsApplyingMeta(true);
    try {
      const existingContent = (activeRecord.content ?? {}) as Record<string, unknown>;
      const existingIdentitas =
        (existingContent.identitas as Record<string, unknown> | undefined) ?? {};
      const existingPengesahan =
        (existingContent.pengesahan as Record<string, unknown> | undefined) ?? {};

      const nextNamaGuru = namaGuru.trim() || analisis.identitas.namaGuru;
      const nextNipGuru = nipNuptk.trim() || analisis.identitas.nipNuptk;

      await onUpdateAnalisisCp(activeRecord.mediaId, {
        title: activeRecord.title,
        isShared: activeRecord.isShared,
        content: {
          ...existingContent,
          kop: kop.trim() || analisis.kop,
          identitas: {
            ...existingIdentitas,
            satuanPendidikan: satuanPendidikan.trim() || analisis.identitas.satuanPendidikan,
            tahunPelajaran: tahunPelajaran.trim() || analisis.identitas.tahunPelajaran,
            namaGuru: nextNamaGuru,
            nipNuptk: nextNipGuru,
          },
          pengesahan: {
            ...existingPengesahan,
            tempatTanggal: tempatTanggal.trim() || analisis.pengesahan.tempatTanggal,
            namaKepalaSekolah: namaKepalaSekolah.trim() || analisis.pengesahan.namaKepalaSekolah,
            nipKepalaSekolah: nipKepalaSekolah.trim() || analisis.pengesahan.nipKepalaSekolah,
            namaGuru: nextNamaGuru,
            nipGuru: nextNipGuru,
          },
        },
      });
      onNotify(
        'success',
        'Identitas & Pengesahan Analisis CP Diperbarui',
        'Perubahan KOP, identitas guru/satuan pendidikan, dan tanda tangan pengesahan telah diterapkan.',
      );
    } finally {
      setIsApplyingMeta(false);
    }
  }

  function handleDownloadWordDoc() {
    if (!activeRecord || !analisis) return;
    const html = buildAnalisisCpDocHtml(analisis, activeRecord.sourceReferences);
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Analisis_CP_${analisis.identitas.mataPelajaran.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      'success',
      'Dokumen Word Analisis CP Diunduh',
      'Format Analisis CP (.doc) lengkap Bagian A–G & pengesahan siap dibuka di Word.',
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            Analisis Capaian Pembelajaran (CP) · Format Resmi Bagian A–G &amp; Pengesahan
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Analisis CP
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih Buku untuk Analisis CP"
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
            aria-label="Pilih Cakupan Bab untuk Analisis CP"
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
            {isGenerating ? 'Menyusun Analisis CP...' : 'Generate Analisis CP'}
          </button>
        </div>
      </div>

      {/* Collapsible KOP, Identitas & Pengesahan Form */}
      {showMetaForm && (
        <section className="glass-panel rounded-2xl p-5 space-y-4 no-print">
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-900">
              KOP Surat &amp; Bagian A (Identitas)
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
              <div className="space-y-1 lg:col-span-2">
                <label htmlFor="acp-kop" className="text-[11px] font-bold text-slate-700 block">
                  KOP Header Sekolah (opsional)
                </label>
                <input
                  id="acp-kop"
                  type="text"
                  placeholder="Contoh: DINAS PENDIDIKAN — SDN MERDEKA 01"
                  value={kop}
                  onChange={(e) => setKop(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="acp-satuan" className="text-[11px] font-bold text-slate-700 block">
                  Satuan Pendidikan
                </label>
                <input
                  id="acp-satuan"
                  type="text"
                  placeholder="Contoh: SDN Merdeka 01"
                  value={satuanPendidikan}
                  onChange={(e) => setSatuanPendidikan(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="acp-tahun" className="text-[11px] font-bold text-slate-700 block">
                  Tahun Pelajaran
                </label>
                <input
                  id="acp-tahun"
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
              {activeRecord && (
                <button
                  type="button"
                  disabled={isApplyingMeta}
                  onClick={() => void handleApplyMetaToActive()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {isApplyingMeta ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Terapkan ke Analisis CP Aktif
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="acp-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  1. Nama Kepala Sekolah
                </label>
                <input
                  id="acp-kepsek"
                  type="text"
                  placeholder="Contoh: Drs. Ahmad Fauzi, M.Pd."
                  value={namaKepalaSekolah}
                  onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="acp-nip-kepsek"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  NIP Kepala Sekolah
                </label>
                <input
                  id="acp-nip-kepsek"
                  type="text"
                  placeholder="Contoh: 197204101998021001"
                  value={nipKepalaSekolah}
                  onChange={(e) => setNipKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="acp-guru" className="text-[11px] font-bold text-slate-700 block">
                  2. Nama Guru
                </label>
                <input
                  id="acp-guru"
                  type="text"
                  placeholder="Contoh: Ibu Sari, S.Pd."
                  value={namaGuru}
                  onChange={(e) => setNamaGuru(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="acp-nip-nuptk"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  NIP / NUPTK Guru
                </label>
                <input
                  id="acp-nip-nuptk"
                  type="text"
                  placeholder="Contoh: 198905122015032001"
                  value={nipNuptk}
                  onChange={(e) => setNipNuptk(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="acp-tempat-tanggal"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  Tempat &amp; Tanggal Pengesahan
                </label>
                <input
                  id="acp-tempat-tanggal"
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

      {/* Saved Analisis CP Tabs */}
      {analisisCpList.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {analisisCpList.map((item) => (
            <button
              key={item.mediaId}
              type="button"
              onClick={() => setActiveId(item.mediaId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeRecord?.mediaId === item.mediaId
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
              Menyusun Analisis Capaian Pembelajaran (CP)...
            </h2>
            <p className="text-xs text-slate-600">
              Memetakan Bagian A (Identitas), Bagian B (Rasional), Bagian C (Tujuan), Bagian D
              (Karakteristik &amp; Elemen CP), Bagian E (CP Fase), Bagian F (Penjabaran KKO), dan
              Bagian G (Profil Pelajar Pancasila) dari buku sumber.
            </p>
          </div>
        </div>
      ) : analisis && activeRecord ? (
        <div className="space-y-4">
          {/* Document Action Toolbar */}
          <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-slate-600">
              Elemen CP:{' '}
              <span className="font-mono-num font-bold text-[#1B365D]">
                {analisis.karakteristikElemen.length} Elemen
              </span>
              <span className="mx-2 text-slate-300">|</span>
              Dimensi Profil:{' '}
              <span className="font-mono-num font-bold text-[#0F52BA]">
                {analisis.keterkaitanProfil.length} Dimensi
              </span>
              <span className="mx-2 text-slate-300">|</span>
              Format: <span className="font-semibold text-slate-800">A4 Potret (Bagian A–G)</span>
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
                    buildAnalisisCpPrintableDoc(analisis, activeRecord.sourceReferences),
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / Unduh PDF
              </button>
            </div>
          </div>

          <AnalisisCpOfficialSheet
            analisis={analisis}
            sourceReferences={activeRecord.sourceReferences}
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <ClipboardCheck className="w-9 h-9 text-[#0F52BA] mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Belum Ada Dokumen Analisis CP</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Pilih buku dan cakupan bab di atas (opsional: atur{' '}
            <strong>Identitas, KOP &amp; Pengesahan</strong>), lalu klik{' '}
            <strong>Generate Analisis CP</strong> untuk menyusun dokumen Analisis Capaian
            Pembelajaran lengkap Bagian A–G siap cetak dan unduh Word/PDF.
          </p>
        </div>
      )}
    </div>
  );
}
