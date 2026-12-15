import { useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  Gamepad2,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Loader2,
  PieChart,
  Presentation,
  Printer,
  Save,
  Share2,
  Sparkles,
  SquareStack,
} from 'lucide-react';
import type {
  BookRecord,
  ChapterRecord,
  ConceptMapContent,
  EducationalGameContent,
  FlashcardContent,
  InfographicContent,
  InteractiveLessonContent,
  LearningMediaRecord,
  LkpdContent,
  MediaType,
  PresentationContent,
  QuizContent,
  VisualIllustrationContent,
} from '../types';
import { buildWhatsAppShareUrl } from '../utils/eduLogic';
import { buildMediaPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';
import {
  FlashcardRenderer,
  InfographicRenderer,
  InteractiveLessonRenderer,
  PresentationRenderer,
  QuizRenderer,
} from './MediaRenderersCore';
import {
  ConceptMapRenderer,
  EducationalGameRenderer,
  LkpdRenderer,
  VisualGeneratorRenderer,
} from './MediaRenderersInteractive';

const MEDIA_CATALOG: Array<{
  type: MediaType;
  label: string;
  desc: string;
  icon: typeof BookOpen;
}> = [
  { type: 'materi', label: 'Materi Interaktif', desc: 'Penjelasan, poin, contoh & refleksi', icon: BookOpen },
  { type: 'presentasi', label: 'Presentasi Digital', desc: 'Slide kelas + mode fullscreen', icon: Presentation },
  { type: 'infografis', label: 'Infografis', desc: 'Ringkasan visual & fakta kunci', icon: PieChart },
  { type: 'kuis', label: 'Kuis Interaktif', desc: 'PG, BS, Isian, Jodohkan, HOTS', icon: Sparkles },
  { type: 'flashcard', label: 'Flashcard', desc: 'Kartu istilah bolak-balik 3D', icon: SquareStack },
  { type: 'peta_konsep', label: 'Peta Konsep', desc: 'Diagram hierarki antarkonsep', icon: GitBranch },
  { type: 'lkpd', label: 'LKPD Digital', desc: 'Lembar kerja eksplorasi cetak', icon: ClipboardList },
  { type: 'permainan', label: 'Permainan Edukasi', desc: '5 mini-game tantangan level', icon: Gamepad2 },
  { type: 'visual', label: 'AI Visual 3D', desc: 'Ilustrasi konsep ramah anak', icon: ImageIcon },
];

interface MediaStudioViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  mediaList: LearningMediaRecord[];
  selectedBookId: string | null;
  selectedChapterIds: string[];
  activeMediaId: string | null;
  onSelectBook: (bookId: string) => void;
  onChangeChapters: (chapterIds: string[]) => void;
  onSelectMedia: (mediaId: string | null) => void;
  onGenerateMedia: (
    book: BookRecord,
    targetChapters: ChapterRecord[],
    mediaType: MediaType,
    options?: { styleVariant?: string; customFocus?: string },
  ) => Promise<void>;
  onUpdateMedia: (
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) => Promise<void>;
  onRecordQuizResult: (payload: {
    quizId: string;
    bookId: string;
    chapterId: string;
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    studentName: string;
  }) => Promise<void>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onGoUpload: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export function MediaStudioView({
  books,
  chapters,
  mediaList,
  selectedBookId,
  selectedChapterIds,
  activeMediaId,
  onSelectBook,
  onChangeChapters,
  onSelectMedia,
  onGenerateMedia,
  onUpdateMedia,
  onRecordQuizResult,
  onOpenPrintPreview,
  onGoUpload,
  onNotify,
}: MediaStudioViewProps) {
  const [generatingType, setGeneratingType] = useState<MediaType | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const activeBook = books.find((b) => b.bookId === selectedBookId) ?? books[0] ?? null;
  const bookChapters = activeBook
    ? chapters
        .filter((c) => c.bookId === activeBook.bookId)
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
    : [];

  const validSelectedChapterIds = selectedChapterIds.filter((id) =>
    bookChapters.some((c) => c.chapterId === id),
  );
  const effectiveChapterIds =
    validSelectedChapterIds.length > 0
      ? validSelectedChapterIds
      : bookChapters.length > 0
        ? [bookChapters[0].chapterId]
        : [];

  const targetChapters = bookChapters.filter((c) => effectiveChapterIds.includes(c.chapterId));
  const bookMedia = activeBook
    ? mediaList.filter((m) => m.bookId === activeBook.bookId && m.mediaType !== 'rpp')
    : [];

  const activeMedia =
    bookMedia.find((m) => m.mediaId === activeMediaId) ?? bookMedia[0] ?? null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <Layers className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Studio Media Pembelajaran</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah dan analisis buku pelajaran PDF terlebih dahulu untuk menghasilkan 8+ media
          pembelajaran otomatis.
        </p>
        <button
          type="button"
          onClick={onGoUpload}
          className="px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-sm font-semibold hover:bg-[#0A3C8A] cursor-pointer"
        >
          Upload Buku PDF
        </button>
      </div>
    );
  }

  async function triggerGenerate(
    type: MediaType,
    options?: { styleVariant?: string; customFocus?: string },
  ) {
    if (!activeBook || targetChapters.length === 0) return;
    setGeneratingType(type);
    try {
      await onGenerateMedia(activeBook, targetChapters, type, options);
    } finally {
      setGeneratingType(null);
    }
  }

  function handleStartEdit() {
    if (!activeMedia) return;
    setEditTitle(activeMedia.title);
    setIsEditing(true);
  }

  async function handleSaveEdit() {
    if (!activeMedia) return;
    const cleanTitle = editTitle.trim() || activeMedia.title;
    await onUpdateMedia(activeMedia.mediaId, {
      title: cleanTitle,
      content: activeMedia.content,
      isShared: activeMedia.isShared,
    });
    setIsEditing(false);
    onNotify('success', 'Perubahan Disimpan', `Judul media diperbarui menjadi "${cleanTitle}".`);
  }

  async function handleCopyShareLink() {
    if (!activeMedia) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?media=${encodeURIComponent(activeMedia.mediaId)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      await onUpdateMedia(activeMedia.mediaId, {
        title: activeMedia.title,
        content: activeMedia.content,
        isShared: true,
      });
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
      onNotify('success', 'Link Pembelajaran Disalin', shareUrl);
    } catch {
      onNotify('info', 'Link Siap Dibagikan', shareUrl);
    }
  }

  function handleExportJsonText() {
    if (!activeMedia) return;
    const payload = {
      platform: 'BUKUCERDAS AI',
      bookTitle: activeBook?.title,
      mediaTitle: activeMedia.title,
      mediaType: activeMedia.mediaType,
      sourceReferences: activeMedia.sourceReferences,
      content: activeMedia.content,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMedia.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'File Media Diunduh', 'Paket media berhasil diekspor sebagai JSON.');
  }

  const shareUrl = activeMedia
    ? `${window.location.origin}${window.location.pathname}?media=${encodeURIComponent(activeMedia.mediaId)}`
    : window.location.href;

  return (
    <div className="space-y-6">
      {/* Studio Top Bar: Book & Chapter Scope */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">AI Media Generator · Berbasis Sumber PDF</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Studio Media Pembelajaran
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Buku aktif: <span className="font-semibold text-slate-900">{activeBook.title}</span> ·{' '}
            {activeBook.grade}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Pilih Buku Sumber"
            value={activeBook.bookId}
            onChange={(e) => onSelectBook(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {books.map((b) => (
              <option key={b.bookId} value={b.bookId}>
                {b.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Pilih Bab Sumber"
            value={
              effectiveChapterIds.length === bookChapters.length && bookChapters.length > 1
                ? '__ALL__'
                : effectiveChapterIds[0] ?? ''
            }
            onChange={(e) => {
              if (e.target.value === '__ALL__') {
                onChangeChapters(bookChapters.map((c) => c.chapterId));
              } else {
                onChangeChapters([e.target.value]);
              }
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {bookChapters.length > 1 && (
              <option value="__ALL__">Seluruh Bab ({bookChapters.length} Bab)</option>
            )}
            {bookChapters.map((ch) => (
              <option key={ch.chapterId} value={ch.chapterId}>
                Bab {ch.chapterNumber}: {ch.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Media Type Generator Grid */}
      <section className="glass-panel rounded-2xl p-5 space-y-3 no-print">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Pilih Jenis Media yang Ingin Dibuat AI
          </h2>
          <span className="text-xs text-slate-500">
            Cakupan: {targetChapters.length === 1 ? `Bab ${targetChapters[0].chapterNumber}` : `${targetChapters.length} Bab`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {MEDIA_CATALOG.map((item) => {
            const Icon = item.icon;
            const isBusy = generatingType === item.type;
            const existingForType = bookMedia.find((m) => m.mediaType === item.type);
            return (
              <button
                key={item.type}
                type="button"
                disabled={Boolean(generatingType)}
                onClick={() => void triggerGenerate(item.type)}
                className={`text-left rounded-xl border p-3.5 flex items-start gap-3 transition-all cursor-pointer disabled:opacity-60 ${
                  activeMedia?.mediaType === item.type
                    ? 'bg-blue-50/90 border-[#0F52BA] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-[#0F52BA]/60'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-[#0F52BA]/10 text-[#0F52BA] flex items-center justify-center shrink-0">
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{item.label}</span>
                    <span className="text-[11px] font-semibold text-[#0F52BA] shrink-0">
                      {isBusy ? 'Membuat...' : existingForType ? 'Buat Baru' : 'Generate'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Media Tabs for Active Book */}
      {bookMedia.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {bookMedia.map((m) => (
            <button
              key={m.mediaId}
              type="button"
              onClick={() => {
                onSelectMedia(m.mediaId);
                setIsEditing(false);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeMedia?.mediaId === m.mediaId
                  ? 'bg-[#0F52BA] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F52BA]'
              }`}
            >
              {m.title}
            </button>
          ))}
        </div>
      )}

      {/* Active Media Viewport + Export/Share Toolbar */}
      {generatingType ? (
        <div className="glass-panel-strong rounded-3xl p-12 text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#0F52BA] animate-spin mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Gemini AI Sedang Menghasilkan{' '}
              {MEDIA_CATALOG.find((c) => c.type === generatingType)?.label}...
            </h2>
            <p className="text-xs text-slate-600">
              Menyusun materi yang selaras dengan jenjang {activeBook.grade} dan referensi halaman buku sumber.
            </p>
          </div>
        </div>
      ) : activeMedia ? (
        <section className="glass-panel-strong rounded-3xl p-6 sm:p-8 space-y-6">
          {/* Edit, Export & Share Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
            <div className="flex items-center gap-2 min-w-0">
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    aria-label="Edit judul media pembelajaran"
                    className="rounded-lg border border-[#0F52BA] bg-white px-3 py-1.5 text-xs font-bold text-slate-900 w-64"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveEdit()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan
                  </button>
                </div>
              ) : (
                <div className="text-xs text-slate-500">
                  Sumber Referensi:{' '}
                  <span className="font-mono-num font-semibold text-[#0F52BA]">
                    {activeMedia.sourceReferences.join(', ') || 'Buku Sumber'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Judul
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenPrintPreview(buildMediaPrintableDoc(activeMedia, activeBook.title))
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Unduh PDF / Cetak
              </button>
              <button
                type="button"
                onClick={handleExportJsonText}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Ekspor File
              </button>
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Tersalin' : 'Salin Link'}
              </button>
              <a
                href={buildWhatsAppShareUrl(
                  activeMedia.title,
                  `Media pembelajaran dari buku "${activeBook.title}" (${activeBook.grade}).`,
                  shareUrl,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <Share2 className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            </div>
          </div>

          {/* Dynamic Media Renderer */}
          {activeMedia.mediaType === 'materi' && (
            <InteractiveLessonRenderer
              content={activeMedia.content as unknown as InteractiveLessonContent}
            />
          )}
          {activeMedia.mediaType === 'presentasi' && (
            <PresentationRenderer
              content={activeMedia.content as unknown as PresentationContent}
              bookTitle={activeBook.title}
            />
          )}
          {activeMedia.mediaType === 'infografis' && (
            <InfographicRenderer content={activeMedia.content as unknown as InfographicContent} />
          )}
          {activeMedia.mediaType === 'kuis' && (
            <QuizRenderer
              content={activeMedia.content as unknown as QuizContent}
              onQuizSubmitted={(res) => {
                void onRecordQuizResult({
                  quizId: activeMedia.mediaId,
                  bookId: activeMedia.bookId,
                  chapterId: activeMedia.chapterId,
                  ...res,
                });
              }}
            />
          )}
          {activeMedia.mediaType === 'flashcard' && (
            <FlashcardRenderer content={activeMedia.content as unknown as FlashcardContent} />
          )}
          {activeMedia.mediaType === 'peta_konsep' && (
            <ConceptMapRenderer content={activeMedia.content as unknown as ConceptMapContent} />
          )}
          {activeMedia.mediaType === 'lkpd' && (
            <LkpdRenderer
              content={activeMedia.content as unknown as LkpdContent}
              onOpenPrintPreview={onOpenPrintPreview}
            />
          )}
          {activeMedia.mediaType === 'permainan' && (
            <EducationalGameRenderer
              content={activeMedia.content as unknown as EducationalGameContent}
            />
          )}
          {activeMedia.mediaType === 'visual' && (
            <VisualGeneratorRenderer
              content={activeMedia.content as unknown as VisualIllustrationContent}
              isRegenerating={generatingType === 'visual'}
              onRegenerateVisual={(styleVariant, customFocus) => {
                void triggerGenerate('visual', { styleVariant, customFocus });
              }}
            />
          )}
        </section>
      ) : (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <Sparkles className="w-9 h-9 text-[#0F52BA] mx-auto" />
          <h2 className="text-base font-bold text-slate-900">
            Pilih Salah Satu Jenis Media di Atas untuk Mulai Generate
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Setiap media pembelajaran dibuat secara otomatis oleh Gemini AI berdasarkan isi buku{' '}
            <span className="font-semibold text-slate-800">{activeBook.title}</span> lengkap dengan
            referensi halaman sumber.
          </p>
        </div>
      )}
    </div>
  );
}
