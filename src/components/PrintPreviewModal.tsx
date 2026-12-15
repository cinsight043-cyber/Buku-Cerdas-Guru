import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileCode2,
  FileText,
  Loader2,
  Printer,
  Square,
  X,
} from 'lucide-react';
import {
  buildStandalonePrintHtml,
  generatePrintablePdfBytes,
  type PrintableDocument,
} from '../utils/pdfPrintEngine';
import { RppOfficialSheet } from './RppOfficialSheet';
import { AtpOfficialSheet } from './AtpOfficialSheet';
import { ProtaOfficialSheet } from './ProtaOfficialSheet';
import { ProsemOfficialSheet } from './ProsemOfficialSheet';
import { AnalisisCpOfficialSheet } from './AnalisisCpOfficialSheet';
import { TujuanPembelajaranOfficialSheet } from './TujuanPembelajaranOfficialSheet';

interface PrintPreviewModalProps {
  document: PrintableDocument | null;
  onClose: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

function sanitizeFileName(raw: string): string {
  return (
    raw
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 64) || 'Dokumen_Bukucerdas'
  );
}

export function PrintPreviewModal({ document: docModel, onClose, onNotify }: PrintPreviewModalProps) {
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);
  const [printHint, setPrintHint] = useState<string | null>(null);

  useEffect(() => {
    if (!docModel) return;
    setPrintHint(null);
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [docModel, onClose]);

  if (!docModel) return null;

  const isSage = docModel.theme === 'rpp_sage';

  async function handleDownloadPdf() {
    if (!docModel) return;
    setIsBuildingPdf(true);
    try {
      const bytes = await generatePrintablePdfBytes(docModel);
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${sanitizeFileName(docModel.fileNameBase)}.pdf`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(
        'success',
        'PDF Siap Cetak Diunduh',
        `File "${sanitizeFileName(docModel.fileNameBase)}.pdf" berhasil dibuat dan siap dicetak.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyusun file PDF.';
      onNotify('error', 'Gagal Membuat PDF', msg);
    } finally {
      setIsBuildingPdf(false);
    }
  }

  function handleDownloadPrintHtml() {
    if (!docModel) return;
    const html = buildStandalonePrintHtml(docModel);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFileName(docModel.fileNameBase)}_Cetak.html`;
    window.document.body.appendChild(a);
    a.click();
    window.document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify(
      'success',
      'Halaman Cetak HTML Diunduh',
      'Buka file HTML hasil unduhan di browser lalu klik "Cetak Dokumen Ini" untuk mencetak berwarna.',
    );
  }

  function handleDirectPrint() {
    if (!docModel) return;
    setPrintHint(null);
    const html = buildStandalonePrintHtml(docModel);

    // Try isolated hidden iframe print first (cleanest multi-page print outside strict sandboxes)
    const iframe = window.document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    window.document.body.appendChild(iframe);

    const cleanup = () => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      window.document.body.classList.remove('printing-modal');
    };

    try {
      const frameDoc = iframe.contentWindow?.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(html);
        frameDoc.close();
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } else {
        window.document.body.classList.add('printing-modal');
        window.print();
      }
      setPrintHint(
        'Dialog printer telah dipanggil. Jika browser pratinjau memblokir dialog cetak otomatis, klik tombol biru "Unduh PDF Siap Cetak (.pdf)" di atas untuk mengunduh & mencetak langsung.',
      );
      onNotify(
        'info',
        'Perintah Cetak Dikirim',
        'Jika dialog printer tidak muncul di jendela pratinjau, gunakan tombol "Unduh PDF Siap Cetak (.pdf)".',
      );
    } catch {
      window.document.body.classList.add('printing-modal');
      try {
        window.print();
      } catch {
        // Handled cleanly by inline hint + direct PDF download
      }
      setPrintHint(
        'Browser membatasi dialog cetak langsung pada jendela pratinjau. Klik "Unduh PDF Siap Cetak (.pdf)" untuk mendapatkan file PDF siap cetak.',
      );
    } finally {
      window.setTimeout(cleanup, 1500);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-slate-100 rounded-3xl shadow-2xl border border-slate-200 w-full ${
          docModel.atpData || docModel.prosemData ? 'max-w-6xl' : 'max-w-4xl'
        } max-h-[92vh] flex flex-col overflow-hidden`}
      >
        {/* Modal Action Header */}
        <div className="bg-white border-b border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F52BA]/10 text-[#0F52BA] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="print-modal-title" className="text-sm font-bold text-slate-900 truncate">
                {docModel.atpData || docModel.prosemData
                  ? 'Pratinjau Cetak & Unduh PDF (A4 Lanskap)'
                  : 'Pratinjau Cetak & Unduh PDF (A4)'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">{docModel.documentTitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBuildingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-bold hover:bg-[#0A3C8A] disabled:opacity-60 cursor-pointer"
            >
              {isBuildingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {isBuildingPdf ? 'Membuat PDF...' : 'Unduh PDF Siap Cetak (.pdf)'}
            </button>

            <button
              type="button"
              onClick={handleDirectPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:border-[#0F52BA] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#0F52BA]" />
              Cetak ke Printer
            </button>

            <button
              type="button"
              onClick={handleDownloadPrintHtml}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              HTML Cetak
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Helpful Hint if Direct Print was clicked */}
        {printHint && (
          <div className="bg-blue-50 border-b border-blue-200 px-5 py-2.5 text-xs text-slate-800 no-print">
            {printHint}
          </div>
        )}

        {/* Scrollable A4 Paper Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {docModel.tujuanPembelajaranData ? (
            <TujuanPembelajaranOfficialSheet
              id="active-print-sheet"
              tp={docModel.tujuanPembelajaranData.tp}
              sourceReferences={docModel.tujuanPembelajaranData.sourceReferences}
              className="max-w-[794px] mx-auto rounded-2xl border-slate-300 shadow-xs"
            />
          ) : docModel.analisisCpData ? (
            <AnalisisCpOfficialSheet
              id="active-print-sheet"
              analisis={docModel.analisisCpData.analisis}
              sourceReferences={docModel.analisisCpData.sourceReferences}
              className="max-w-[794px] mx-auto rounded-2xl border-slate-300 shadow-xs"
            />
          ) : docModel.prosemData ? (
            <ProsemOfficialSheet
              id="active-print-sheet"
              prosem={docModel.prosemData.prosem}
              sourceReferences={docModel.prosemData.sourceReferences}
              className="max-w-[1080px] mx-auto rounded-2xl border-slate-300 shadow-xs"
            />
          ) : docModel.protaData ? (
            <ProtaOfficialSheet
              id="active-print-sheet"
              prota={docModel.protaData.prota}
              sourceReferences={docModel.protaData.sourceReferences}
              className="max-w-[794px] mx-auto rounded-2xl border-slate-300 shadow-xs"
            />
          ) : docModel.atpData ? (
            <AtpOfficialSheet
              id="active-print-sheet"
              atp={docModel.atpData.atp}
              sourceReferences={docModel.atpData.sourceReferences}
              className="max-w-[1060px] mx-auto rounded-2xl border-slate-300 shadow-xs"
            />
          ) : docModel.rppData ? (
            <RppOfficialSheet
              id="active-print-sheet"
              plan={docModel.rppData.plan}
              sourceReferences={docModel.rppData.sourceReferences}
              className="max-w-[794px] mx-auto rounded-2xl border-slate-300 shadow-xs"
            />
          ) : (
            <article
              id="active-print-sheet"
              className="bg-white rounded-2xl border border-slate-300 shadow-xs max-w-[794px] mx-auto p-6 sm:p-10 space-y-5 text-slate-900"
            >
              <header
                className={`${isSage ? 'text-center' : 'text-left'} border-b-2 pb-3 ${
                  isSage ? 'border-emerald-700/60' : 'border-[#0F52BA]'
                }`}
              >
                <h3
                  className={`text-lg sm:text-xl font-extrabold tracking-wide ${
                    isSage ? 'text-slate-900' : 'text-[#0F52BA]'
                  }`}
                >
                  {docModel.documentTitle}
                </h3>
                {docModel.subtitle && (
                  <p className="text-sm font-semibold text-slate-700 mt-1">{docModel.subtitle}</p>
                )}
                {docModel.metaLine && (
                  <p className="text-xs text-slate-500 mt-1">{docModel.metaLine}</p>
                )}
              </header>

              {docModel.sections.map((sec, sIdx) => (
                <section key={sIdx} className="border border-slate-300 rounded-lg overflow-hidden">
                  <div
                    className={`px-4 py-2 border-b border-slate-300 text-xs sm:text-sm font-extrabold ${
                      isSage ? 'bg-[#D9EAD3] text-slate-900' : 'bg-[#E8F0FE] text-[#0F52BA]'
                    }`}
                  >
                    {sec.title}
                  </div>

                  <div className="p-4 space-y-3 text-xs sm:text-sm">
                    {sec.blocks.map((block, bIdx) => (
                      <div key={bIdx} className="space-y-1.5">
                        {block.heading && (
                          <h4 className="font-bold text-slate-900">{block.heading}</h4>
                        )}
                        {block.sublabel && (
                          <p className="text-xs italic text-slate-600">{block.sublabel}</p>
                        )}

                        {block.kind === 'kv_table' && block.rows && (
                          <dl className="space-y-1.5">
                            {block.rows.map((r, rIdx) => (
                              <div
                                key={rIdx}
                                className="grid grid-cols-1 sm:grid-cols-12 gap-1 border-b border-slate-100 pb-1 last:border-0"
                              >
                                <dt className="sm:col-span-4 font-semibold text-slate-700">
                                  {r.label}
                                </dt>
                                <dd className="sm:col-span-8 text-slate-900 flex gap-2">
                                  <span className="hidden sm:inline text-slate-400">:</span>
                                  <span>{r.value}</span>
                                </dd>
                              </div>
                            ))}
                          </dl>
                        )}

                        {block.kind === 'checklist' && block.checklist && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {block.checklist.map((item, cIdx) => (
                              <div
                                key={cIdx}
                                className={`flex items-start gap-2 text-xs ${
                                  item.checked ? 'font-bold text-emerald-900' : 'text-slate-600'
                                }`}
                              >
                                {item.checked ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                )}
                                <span>{item.label}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {block.kind === 'callout' && block.text && (
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-800 whitespace-pre-line">
                            {block.text}
                          </div>
                        )}

                        {block.kind === 'answer_box' && (
                          <>
                            {block.text && (
                              <p className="text-slate-800 leading-relaxed">{block.text}</p>
                            )}
                            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 min-h-[52px] text-xs italic text-slate-700 whitespace-pre-line">
                              {(block.items ?? []).join('\n')}
                            </div>
                          </>
                        )}

                        {(block.kind === 'paragraph' ||
                          block.kind === 'bullets' ||
                          block.kind === 'numbered') && (
                          <>
                            {block.text && (
                              <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                                {block.text}
                              </p>
                            )}
                            {block.items && block.items.length > 0 && block.kind === 'numbered' && (
                              <ol className="list-decimal pl-5 space-y-1 text-slate-800 leading-relaxed">
                                {block.items.map((it, i) => (
                                  <li key={i}>{it}</li>
                                ))}
                              </ol>
                            )}
                            {block.items && block.items.length > 0 && block.kind !== 'numbered' && (
                              <ul className="list-disc pl-5 space-y-1 text-slate-800 leading-relaxed">
                                {block.items.map((it, i) => (
                                  <li key={i}>{it}</li>
                                ))}
                              </ul>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {docModel.footerNote && (
                <footer className="border-t border-slate-200 pt-3 text-[11px] text-slate-500 text-right">
                  {docModel.footerNote}
                </footer>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
