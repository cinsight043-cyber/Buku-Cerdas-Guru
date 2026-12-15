import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Printer,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  BookRecord,
  ChapterRecord,
  LearningMediaRecord,
  TujuanPembelajaranContent,
  TujuanPembelajaranMetaOptions,
} from '../types';
import {
  buildTujuanPembelajaranDocHtml,
  normalizeTujuanPembelajaranContent,
} from '../utils/eduLogic';
import {
  buildTujuanPembelajaranPrintableDoc,
  type PrintableDocument,
} from '../utils/pdfPrintEngine';
import { TujuanPembelajaranOfficialSheet } from './TujuanPembelajaranOfficialSheet';

interface TujuanPembelajaranViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  tpList: LearningMediaRecord[];
  selectedBookId: string | null;
  currentUserName?: string;
  onGenerateTp: (
    book: BookRecord,
    targetChapters: ChapterRecord[],
    meta?: TujuanPembelajaranMetaOptions,
  ) => Promise<void>;
  onUpdateTp: (
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) => Promise<void>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
  onGoUpload: () => void;
}

export function TujuanPembelajaranView({
  books,
  chapters,
  tpList,
  selectedBookId,
  currentUserName = '',
  onGenerateTp,
  onUpdateTp,
  onOpenPrintPreview,
  onNotify,
  onGoUpload,
}: TujuanPembelajaranViewProps) {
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
  const [activeId, setActiveId] = useState<string | null>(tpList[0]?.mediaId ?? null);

  // Collapsible KOP, Kontrol Dokumen, Identitas & Pengesahan form
  const [showMetaForm, setShowMetaForm] = useState(false);
  const [kop, setKop] = useState('');
  const [noDokumen, setNoDokumen] = useState('');
  const [revisi, setRevisi] = useState('00');
  const [tglTerbit, setTglTerbit] = useState('14 Juli 2026');
  const [satuanPendidikan, setSatuanPendidikan] = useState('');
  const [tahunPelajaran, setTahunPelajaran] = useState('2026/2027');
  const [penyusun, setPenyusun] = useState(currentUserName);
  const [nipGuru, setNipGuru] = useState('');
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState('');
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState('');
  const [tempatTanggal, setTempatTanggal] = useState('');

  const activeRecord = tpList.find((item) => item.mediaId === activeId) ?? tpList[0] ?? null;
  const rawTp = activeRecord?.content as unknown as TujuanPembelajaranContent | undefined;
  const tp = activeRecord
    ? normalizeTujuanPembelajaranContent(rawTp, activeBook?.subject ?? activeRecord.title)
    : null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <Target className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Tujuan Pembelajaran (TP)</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah buku pelajaran PDF terlebih dahulu agar AI dapat menyusun dokumen Tujuan
          Pembelajaran (TP) resmi Bagian A–D lengkap dengan panduan kode, daftar TP, rekapitulasi
          alokasi waktu per elemen, dan lembar pengesahan.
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
      await onGenerateTp(activeBook, targetChapters, {
        kop,
        noDokumen,
        revisi,
        tglTerbit,
        satuanPendidikan,
        tahunPelajaran,
        penyusun,
        nipGuru,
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
    if (!activeRecord || !tp) return;
    setIsApplyingMeta(true);
    try {
      const existingContent = (activeRecord.content ?? {}) as Record<string, unknown>;
      const existingDokumen =
        (existingContent.dokumen as Record<string, unknown> | undefined) ?? {};
      const existingIdentitas =
        (existingContent.identitas as Record<string, unknown> | undefined) ?? {};
      const existingPengesahan =
        (existingContent.pengesahan as Record<string, unknown> | undefined) ?? {};

      const nextPenyusun = penyusun.trim() || tp.identitas.penyusun;
      const nextNipGuru = nipGuru.trim() || tp.pengesahan.nipGuru;

      await onUpdateTp(activeRecord.mediaId, {
        title: activeRecord.title,
        isShared: activeRecord.isShared,
        content: {
          ...existingContent,
          kop: kop.trim() || tp.kop,
          dokumen: {
            ...existingDokumen,
            noDokumen: noDokumen.trim() || tp.dokumen.noDokumen,
            revisi: revisi.trim() || tp.dokumen.revisi,
            tglTerbit: tglTerbit.trim() || tp.dokumen.tglTerbit,
          },
          identitas: {
            ...existingIdentitas,
            satuanPendidikan: satuanPendidikan.trim() || tp.identitas.satuanPendidikan,
            tahunPelajaran: tahunPelajaran.trim() || tp.identitas.tahunPelajaran,
            penyusun: nextPenyusun,
          },
          pengesahan: {
            ...existingPengesahan,
            tempatTanggal: tempatTanggal.trim() || tp.pengesahan.tempatTanggal,
            namaKepalaSekolah: namaKepalaSekolah.trim() || tp.pengesahan.namaKepalaSekolah,
            nipKepalaSekolah: nipKepalaSekolah.trim() || tp.pengesahan.nipKepalaSekolah,
            namaGuru: nextPenyusun,
            nipGuru: nextNipGuru,
          },
        },
      });
      onNotify(
        'success',
        'Identitas & Pengesahan TP Diperbarui',
        'Perubahan KOP, nomor dokumen, identitas perangkat, dan pengesahan telah diterapkan.',
      );
    } finally {
      setIsApplyingMeta(false);
    }
  }

  function handleDownloadWordDoc() {
    if (!activeRecord || !tp) return;
    const html = buildTujuanPembelajaranDocHtml(tp, activeRecord.sourceReferences);
    const blob = new Blob(['\ufeff', html], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tujuan_Pembelajaran_${tp.identitas.mataPelajaran.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48)}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      'success',
      'Dokumen Word TP Diunduh',
      'Format Tujuan Pembelajaran (.doc) lengkap Bagian A–D & pengesahan siap dibuka di Word.',
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            Tujuan Pembelajaran (TP) · Format Resmi Bagian A–D, Rekapitulasi JP &amp; Pengesahan
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Tujuan Pembelajaran
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih Buku untuk Tujuan Pembelajaran"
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
            aria-label="Pilih Cakupan Bab untuk Tujuan Pembelajaran"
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
            Identitas, Dokumen &amp; Pengesahan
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
            {isGenerating ? 'Menyusun Tujuan Pembelajaran...' : 'Generate Tujuan Pembelajaran'}
          </button>
        </div>
      </div>

      {/* Collapsible KOP, Kontrol Dokumen, Identitas & Pengesahan Form */}
      {showMetaForm && (
        <section className="glass-panel rounded-2xl p-5 space-y-4 no-print">
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-900">
              KOP, Kontrol Dokumen &amp; Bagian A (Identitas Perangkat)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1 lg:col-span-2">
                <label htmlFor="tp-kop" className="text-[11px] font-bold text-slate-700 block">
                  KOP Header Sekolah (opsional)
                </label>
                <input
                  id="tp-kop"
                  type="text"
                  placeholder="Contoh: DINAS PENDIDIKAN — SDN MERDEKA 01"
                  value={kop}
                  onChange={(e) => setKop(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="tp-no-dok" className="text-[11px] font-bold text-slate-700 block">
                  No. Dokumen (opsional)
                </label>
                <input
                  id="tp-no-dok"
                  type="text"
                  placeholder="Otomatis: ADM-TP-..."
                  value={noDokumen}
                  onChange={(e) => setNoDokumen(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label htmlFor="tp-revisi" className="text-[11px] font-bold text-slate-700 block">
                    Revisi
                  </label>
                  <input
                    id="tp-revisi"
                    type="text"
                    value={revisi}
                    onChange={(e) => setRevisi(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="tp-tgl-terbit"
                    className="text-[11px] font-bold text-slate-700 block"
                  >
                    Tgl. Terbit
                  </label>
                  <input
                    id="tp-tgl-terbit"
                    type="text"
                    value={tglTerbit}
                    onChange={(e) => setTglTerbit(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>
              <div className="space-y-1 lg:col-span-2">
                <label htmlFor="tp-satuan" className="text-[11px] font-bold text-slate-700 block">
                  Satuan Pendidikan
                </label>
                <input
                  id="tp-satuan"
                  type="text"
                  placeholder="Contoh: SDN Merdeka 01"
                  value={satuanPendidikan}
                  onChange={(e) => setSatuanPendidikan(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1 lg:col-span-2">
                <label htmlFor="tp-tahun" className="text-[11px] font-bold text-slate-700 block">
                  Tahun Pelajaran
                </label>
                <input
                  id="tp-tahun"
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
                Pengesahan (Tanda Tangan Kepala Sekolah &amp; Guru / Penyusun)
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
                  Terapkan ke TP Aktif
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="tp-kepsek" className="text-[11px] font-bold text-slate-700 block">
                  1. Nama Kepala Sekolah
                </label>
                <input
                  id="tp-kepsek"
                  type="text"
                  placeholder="Contoh: Drs. Ahmad Fauzi, M.Pd."
                  value={namaKepalaSekolah}
                  onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="tp-nip-kepsek"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  NIP Kepala Sekolah
                </label>
                <input
                  id="tp-nip-kepsek"
                  type="text"
                  placeholder="Contoh: 197204101998021001"
                  value={nipKepalaSekolah}
                  onChange={(e) => setNipKepalaSekolah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="tp-penyusun" className="text-[11px] font-bold text-slate-700 block">
                  2. Nama Penyusun / Guru
                </label>
                <input
                  id="tp-penyusun"
                  type="text"
                  placeholder="Contoh: Ibu Sari, S.Pd."
                  value={penyusun}
                  onChange={(e) => setPenyusun(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="tp-nip-guru" className="text-[11px] font-bold text-slate-700 block">
                  NIP Guru
                </label>
                <input
                  id="tp-nip-guru"
                  type="text"
                  placeholder="Contoh: 198905122015032001"
                  value={nipGuru}
                  onChange={(e) => setNipGuru(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="tp-tempat-tanggal"
                  className="text-[11px] font-bold text-slate-700 block"
                >
                  Tempat &amp; Tanggal Pengesahan
                </label>
                <input
                  id="tp-tempat-tanggal"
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

      {/* Saved Tujuan Pembelajaran Tabs */}
      {tpList.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {tpList.map((item) => (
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
              Menyusun Dokumen Tujuan Pembelajaran (TP)...
            </h2>
            <p className="text-xs text-slate-600">
              Memetakan Bagian A (Identitas Perangkat), Bagian B (Panduan Kode &amp; Elemen CP),
              Bagian C (Daftar Tujuan Pembelajaran &amp; Alokasi JP), dan Bagian D (Rekapitulasi
              Alokasi Waktu per Elemen) dari buku sumber.
            </p>
          </div>
        </div>
      ) : tp && activeRecord ? (
        <div className="space-y-4">
          {/* Document Action Toolbar */}
          <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="text-xs text-slate-600">
              Jumlah TP:{' '}
              <span className="font-mono-num font-bold text-[#1B365D]">{tp.totalTp} TP</span>
              <span className="mx-2 text-slate-300">|</span>
              Total Alokasi:{' '}
              <span className="font-mono-num font-bold text-[#0F52BA]">{tp.totalJp} JP</span>
              <span className="mx-2 text-slate-300">|</span>
              Elemen CP:{' '}
              <span className="font-mono-num font-bold text-slate-800">
                {tp.elemenCp.length} Elemen
              </span>
              <span className="mx-2 text-slate-300">|</span>
              Format: <span className="font-semibold text-slate-800">A4 Potret (Bagian A–D)</span>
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
                    buildTujuanPembelajaranPrintableDoc(tp, activeRecord.sourceReferences),
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / Unduh PDF
              </button>
            </div>
          </div>

          <TujuanPembelajaranOfficialSheet
            tp={tp}
            sourceReferences={activeRecord.sourceReferences}
          />
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <Target className="w-9 h-9 text-[#0F52BA] mx-auto" />
          <h3 className="text-base font-bold text-slate-900">
            Belum Ada Dokumen Tujuan Pembelajaran (TP)
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Pilih buku dan cakupan bab di atas (opsional: atur{' '}
            <strong>Identitas, Dokumen &amp; Pengesahan</strong>), lalu klik{' '}
            <strong>Generate Tujuan Pembelajaran</strong> untuk menyusun dokumen TP lengkap
            Bagian A–D siap cetak dan unduh Word/PDF.
          </p>
        </div>
      )}
    </div>
  );
}
