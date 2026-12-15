import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  AlertCircle,
  BookCheck,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatFileSize, validatePdfUpload } from '../utils/eduLogic';

const UPLOAD_ILLUSTRATION = '/src/assets/images/upload_pdf_3d_1797244247561.jpg';

export interface AnalyzedUploadResult {
  fileName: string;
  fileSize: number;
  totalPages: number;
  analysis: {
    title: string;
    subject: string;
    grade: string;
    phase: string;
    tableOfContents: string[];
    chapters: Array<{
      chapterNumber: number;
      title: string;
      summary: string;
      learningObjectives: string[];
      subchapters: Array<{ title: string; summary: string; sourcePages: string }>;
      keyConcepts: Array<{ term: string; definition: string; sourcePage: string }>;
      exampleProblems: Array<{ question: string; solution: string; sourcePage: string }>;
      practiceExercises: Array<{ prompt: string; sourcePage: string }>;
      tablesAndIllustrations: Array<{
        title: string;
        type: 'tabel' | 'ilustrasi' | 'diagram';
        description: string;
        sourcePage: string;
      }>;
      sourcePages: string;
    }>;
  };
}

interface UploadBookViewProps {
  maxPdfSizeMb: number;
  onAnalysisComplete: (result: AnalyzedUploadResult) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

const ANALYSIS_STEPS = [
  'Memvalidasi struktur & halaman dokumen PDF',
  'Mengunggah dokumen ke mesin pemrosesan server',
  'Gemini AI membaca daftar isi, bab, subbab & konsep inti',
  'Menyusun hasil terstruktur dengan referensi nomor halaman',
];

export function UploadBookView({
  maxPdfSizeMb,
  onAnalysisComplete,
  onNotify,
}: UploadBookViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [pdfMeta, setPdfMeta] = useState<{
    title: string;
    author: string;
    pageSizeLabel: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoadingSample, setIsLoadingSample] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function inspectAndSetFile(file: File) {
    setValidationError(null);
    const check = validatePdfUpload(file.name, file.type, file.size, maxPdfSizeMb);
    if (!check.valid) {
      setValidationError(check.error ?? 'File PDF tidak valid.');
      onNotify('error', 'Validasi File Gagal', check.error);
      return;
    }

    try {
      const arrayBuf = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuf, { ignoreEncryption: true });
      const pages = pdfDoc.getPageCount();
      if (pages < 1) {
        setValidationError('Dokumen PDF tidak memiliki halaman yang dapat dibaca.');
        return;
      }

      const firstPage = pdfDoc.getPage(0);
      const { width, height } = firstPage.getSize();
      const widthMm = Math.round(width * 0.3528);
      const heightMm = Math.round(height * 0.3528);

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(file);
      setSelectedFile(file);
      setPreviewUrl(url);
      setPageCount(pages);
      setPdfMeta({
        title: pdfDoc.getTitle() || file.name.replace(/\.pdf$/i, ''),
        author: pdfDoc.getAuthor() || 'Akan dideteksi oleh AI Book Analyzer',
        pageSizeLabel: `${widthMm} × ${heightMm} mm`,
      });
      onNotify('info', 'PDF Siap Dianalisis', `${file.name} (${pages} halaman) siap diproses AI.`);
    } catch {
      const msg =
        'File PDF rusak, terenkripsi ketat, atau tidak valid. Pastikan file dapat dibuka dengan normal.';
      setValidationError(msg);
      onNotify('error', 'PDF Tidak Dapat Dibaca', msg);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void inspectAndSetFile(file);
    }
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void inspectAndSetFile(file);
    }
  }

  function handleRemoveFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setPageCount(null);
    setPdfMeta(null);
    setValidationError(null);
    setUploadProgress(0);
  }

  async function handleLoadSamplePdf() {
    setIsLoadingSample(true);
    setValidationError(null);
    try {
      const res = await fetch('/api/sample-pdf');
      if (!res.ok) throw new Error('Gagal mengunduh PDF contoh dari server.');
      const blob = await res.blob();
      const sampleFile = new File([blob], 'Contoh_Buku_IPAS_Kelas5_Bukucerdas.pdf', {
        type: 'application/pdf',
      });
      await inspectAndSetFile(sampleFile);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat PDF contoh.';
      setValidationError(msg);
      onNotify('error', 'Gagal Memuat Contoh PDF', msg);
    } finally {
      setIsLoadingSample(false);
    }
  }

  async function handleStartAnalysis() {
    if (!selectedFile) return;
    setIsProcessing(true);
    setValidationError(null);
    setUploadProgress(15);
    setActiveStepIndex(0);

    const progressTimer = window.setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) return prev;
        return prev + 7;
      });
      setActiveStepIndex((prev) => (prev < 2 ? prev + 1 : prev));
    }, 1800);

    try {
      const formData = new FormData();
      formData.append('pdf', selectedFile);
      formData.append('maxPdfSizeMb', String(maxPdfSizeMb));

      setActiveStepIndex(1);
      const response = await fetch('/api/books/analyze', {
        method: 'POST',
        body: formData,
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Gagal menganalisis dokumen PDF dengan AI.');
      }

      setActiveStepIndex(3);
      setUploadProgress(100);
      await onAnalysisComplete(payload as AnalyzedUploadResult);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kegagalan saat analisis AI.';
      setValidationError(msg);
      onNotify('error', 'Analisis Buku Gagal', msg);
    } finally {
      window.clearInterval(progressTimer);
      setIsProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">Langkah 1 dari 3 · Unggah Sumber Belajar</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Upload Buku Pelajaran PDF
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Unggah buku paket SD, SMP, atau SMA dalam format PDF (maksimal{' '}
            <span className="font-mono-num font-semibold text-slate-900">{maxPdfSizeMb} MB</span>).
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSamplePdf}
          disabled={isLoadingSample || isProcessing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC107] text-slate-900 font-semibold text-xs hover:bg-[#F2B500] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLoadingSample ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <BookCheck className="w-4 h-4" />
          )}
          Muat PDF Contoh IPAS Kelas V
        </button>
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Periksa Dokumen Anda</p>
            <p className="text-xs mt-0.5 text-red-800">{validationError}</p>
          </div>
        </div>
      )}

      {/* AI Processing Progress Panel */}
      {isProcessing ? (
        <section className="glass-panel-strong rounded-3xl p-8 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0F52BA] text-white flex items-center justify-center shrink-0">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  AI Book Analyzer Sedang Membaca Buku...
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedFile?.name} · {pageCount ?? 1} Halaman
                </p>
              </div>
            </div>
            <span className="font-mono-num text-2xl font-extrabold text-[#0F52BA]">
              {uploadProgress}%
            </span>
          </div>

          <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0F52BA] via-sky-500 to-[#FFC107] transition-all duration-500"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {ANALYSIS_STEPS.map((stepText, idx) => {
              const done = idx < activeStepIndex;
              const active = idx === activeStepIndex;
              return (
                <li
                  key={stepText}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-xs font-medium transition-colors ${
                    done
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      : active
                        ? 'bg-blue-50/80 border-[#0F52BA]/30 text-[#0F52BA]'
                        : 'bg-white/60 border-slate-200 text-slate-500'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : active ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#0F52BA] shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-slate-300 inline-block shrink-0" />
                  )}
                  <span>{stepText}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : !selectedFile ? (
        /* Drag & Drop Upload Zone */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`lg:col-span-7 glass-panel rounded-3xl p-8 sm:p-12 border-2 border-dashed flex flex-col items-center justify-center text-center gap-5 transition-colors ${
              isDragging
                ? 'border-[#0F52BA] bg-[#0F52BA]/5'
                : 'border-slate-300 hover:border-[#0F52BA]/60'
            }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-[#0F52BA]/10 text-[#0F52BA] flex items-center justify-center">
              <Upload className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h2 className="text-lg font-bold text-slate-900">
                Seret & Lepaskan File PDF Buku Pelajaran di Sini
              </h2>
              <p className="text-sm text-slate-600">
                Atau pilih dokumen dari perangkat Anda. Format diterima: PDF hingga {maxPdfSizeMb} MB.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="sr-only"
              id="pdf-book-upload-input"
            />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F52BA] text-white font-semibold text-sm hover:bg-[#0A3C8A] transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                Pilih File PDF
              </button>
            </div>

            <div className="text-xs text-slate-500 pt-2">
              Semua isi media pembelajaran dijamin berlandaskan dokumen PDF yang Anda unggah.
            </div>
          </div>

          <div className="lg:col-span-5 glass-panel rounded-3xl overflow-hidden flex flex-col">
            <div className="h-52 sm:h-60 bg-slate-100">
              <img
                src={UPLOAD_ILLUSTRATION}
                alt="Ilustrasi 3D dokumen PDF berubah menjadi media belajar interaktif"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                Yang Dilakukan AI Book Analyzer
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                <li>1. Mengidentifikasi judul, mata pelajaran, jenjang, kelas, dan fase buku.</li>
                <li>2. Membaca daftar isi serta memecah materi menjadi bab dan subbab terstruktur.</li>
                <li>3. Mengekstrak konsep kunci, contoh soal, latihan, tabel, dan tujuan pembelajaran.</li>
                <li>4. Mencatat nomor halaman sumber asli untuk setiap materi tanpa mengarang data.</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        /* Document Metadata + Visual Sheet Preview + Analyze Trigger */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 glass-panel-strong rounded-3xl p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0F52BA]/10 text-[#0F52BA] flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-emerald-700">Dokumen Valid & Siap Diproses</p>
                <h2 className="text-base font-bold text-slate-900 break-words mt-0.5">
                  {selectedFile.name}
                </h2>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 border-y border-slate-200/80 py-4 text-xs">
              <div>
                <dt className="text-slate-500">Ukuran File</dt>
                <dd className="font-mono-num font-bold text-slate-900 text-sm mt-0.5">
                  {formatFileSize(selectedFile.size)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jumlah Halaman</dt>
                <dd className="font-mono-num font-bold text-slate-900 text-sm mt-0.5">
                  {pageCount ?? '-'} Halaman
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Dimensi Halaman</dt>
                <dd className="font-mono-num font-semibold text-slate-800 mt-0.5">
                  {pdfMeta?.pageSizeLabel ?? 'A4'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Status AI</dt>
                <dd className="font-semibold text-[#0F52BA] mt-0.5">Siap Dianalisis</dd>
              </div>
            </dl>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="sr-only"
            />

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleStartAnalysis}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0F52BA] text-white font-bold text-sm hover:bg-[#0A3C8A] transition-colors shadow-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#FFC107]" />
                Analisis Buku dengan Gemini AI
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] hover:text-[#0F52BA] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Ganti File
                </button>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50/70 text-red-700 text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus File
                </button>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 glass-panel rounded-3xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">Pratinjau Struktur Dokumen PDF</h3>
              {previewUrl && (
                <a
                  href={previewUrl}
                  download={selectedFile.name}
                  className="text-xs font-semibold text-[#0F52BA] hover:underline whitespace-nowrap"
                >
                  Unduh Salinan PDF
                </a>
              )}
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-2xl bg-gradient-to-br from-[#0F52BA]/8 via-white to-amber-50/70 border border-slate-200/80 p-6 flex flex-col sm:flex-row items-center gap-6">
                <div className="w-28 h-36 rounded-2xl bg-gradient-to-br from-[#0F52BA] to-[#0A3C8A] text-white p-4 flex flex-col justify-between shadow-md shrink-0">
                  <span className="text-[10px] font-mono-num text-[#FFC107] font-bold">PDF</span>
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-14 rounded-full bg-white/80" />
                    <div className="h-1.5 w-16 rounded-full bg-white/50" />
                    <div className="h-1.5 w-10 rounded-full bg-white/40" />
                  </div>
                  <span className="text-[11px] font-mono-num text-blue-100">
                    {pageCount ?? 1} Hal.
                  </span>
                </div>

                <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0F52BA]">Tervalidasi Header %PDF</p>
                  <h4 className="text-lg font-extrabold text-slate-900 break-words">
                    {pdfMeta?.title || selectedFile.name}
                  </h4>
                  <p className="text-xs text-slate-600">
                    Ukuran: <span className="font-mono-num font-semibold">{formatFileSize(selectedFile.size)}</span> ·{' '}
                    <span className="font-mono-num font-semibold">{pageCount ?? 1} Halaman</span> ·{' '}
                    Dimensi <span className="font-mono-num">{pdfMeta?.pageSizeLabel ?? 'A4'}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {Array.from({ length: Math.min(pageCount ?? 1, 5) }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-white border border-slate-200 p-3 flex flex-col justify-between h-24"
                  >
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-3/4 rounded-full bg-[#0F52BA]/30" />
                      <div className="h-1 w-full rounded-full bg-slate-200" />
                      <div className="h-1 w-5/6 rounded-full bg-slate-200" />
                      <div className="h-1 w-2/3 rounded-full bg-slate-200" />
                    </div>
                    <span className="text-[10px] font-mono-num text-slate-500">Hal. {i + 1}</span>
                  </div>
                ))}
              </div>
              {(pageCount ?? 0) > 5 && (
                <p className="text-xs text-slate-500 font-mono-num">
                  + {(pageCount ?? 0) - 5} halaman lainnya siap dibaca secara bertahap oleh Gemini AI.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
