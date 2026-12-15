import { useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileQuestion,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import type { BookRecord, ChapterRecord, QuizRecord } from '../types';
import { buildQuestionsPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';

const QUESTION_TYPE_OPTIONS = [
  { id: 'pilihan_ganda', label: 'Pilihan Ganda' },
  { id: 'benar_salah', label: 'Benar / Salah' },
  { id: 'isian_singkat', label: 'Isian Singkat' },
  { id: 'menjodohkan', label: 'Menjodohkan' },
  { id: 'hots', label: 'Soal HOTS' },
];

const COGNITIVE_LEVELS = [
  'C1 Mengingat',
  'C2 Memahami',
  'C3 Menerapkan',
  'C4 Menganalisis',
  'C5 Mengevaluasi',
  'C6 Mencipta',
];

interface QuestionGeneratorViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  quizzes: QuizRecord[];
  selectedBookId: string | null;
  selectedChapterId: string | null;
  onGenerateQuiz: (
    book: BookRecord,
    targetChapters: ChapterRecord[],
    config: {
      count: number;
      difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
      questionTypes: string[];
      cognitiveLevel: string;
      subchapterFocus?: string;
    },
  ) => Promise<QuizRecord | null>;
  onOpenPrintPreview: (doc: PrintableDocument) => void;
  onGoUpload: () => void;
}

export function QuestionGeneratorView({
  books,
  chapters,
  quizzes,
  selectedBookId,
  selectedChapterId,
  onGenerateQuiz,
  onOpenPrintPreview,
  onGoUpload,
}: QuestionGeneratorViewProps) {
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

  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<'mudah' | 'sedang' | 'sulit' | 'hots'>('sedang');
  const [selectedTypes, setSelectedTypes] = useState<string[]>(['pilihan_ganda', 'hots']);
  const [cognitiveLevel, setCognitiveLevel] = useState('C4 Menganalisis');
  const [subchapterFocus, setSubchapterFocus] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showKeys, setShowKeys] = useState(true);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(quizzes[0]?.quizId ?? null);

  const activeQuiz = quizzes.find((q) => q.quizId === activeQuizId) ?? quizzes[0] ?? null;

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <FileQuestion className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">AI Question Generator</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah buku pelajaran PDF terlebih dahulu agar AI dapat menyusun paket soal lengkap dengan
          kunci jawaban, pembahasan, dan referensi halaman sumber.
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

  function toggleType(id: string) {
    setSelectedTypes((prev) => {
      if (prev.includes(id)) {
        return prev.length === 1 ? prev : prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  }

  async function handleGenerate() {
    if (!activeBook) return;
    const targets = activeChapter ? [activeChapter] : bookChapters;
    if (targets.length === 0) return;

    setIsGenerating(true);
    try {
      const created = await onGenerateQuiz(activeBook, targets, {
        count,
        difficulty,
        questionTypes: selectedTypes,
        cognitiveLevel,
        subchapterFocus: subchapterFocus.trim() || undefined,
      });
      if (created) {
        setActiveQuizId(created.quizId);
      }
    } finally {
      setIsGenerating(false);
    }
  }

  function handleExportQuestionsTxt() {
    if (!activeQuiz) return;
    const lines: string[] = [
      `BUKUCERDAS AI — ${activeQuiz.title}`,
      `Kesulitan: ${activeQuiz.difficulty.toUpperCase()} | Level Kognitif: ${activeQuiz.cognitiveLevel}`,
      '============================================================',
      '',
    ];

    activeQuiz.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. [${q.type.toUpperCase()} · ${q.cognitiveLevel}] ${q.question}`);
      if (q.options && q.options.length > 0) {
        q.options.forEach((opt, oi) => {
          lines.push(`   ${String.fromCharCode(65 + oi)}. ${opt}`);
        });
      }
      lines.push(`   Referensi Buku: ${q.sourceMaterial} (${q.sourcePage})`);
      if (showKeys) {
        lines.push(`   Kunci Jawaban: ${q.correctAnswer}`);
        lines.push(`   Pembahasan: ${q.explanation}`);
      }
      lines.push('');
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeQuiz.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="no-print">
        <p className="text-xs font-semibold text-[#0F52BA]">AI Question Generator · Referensi Halaman Wajib</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
          Generator Bank Soal & Kunci Jawaban
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Atur jumlah soal, tingkat kesulitan, jenis soal, bab/subbab, dan level kognitif Bloom.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Configuration Panel */}
        <section className="lg:col-span-4 glass-panel rounded-2xl p-5 space-y-4 no-print">
          <h2 className="text-sm font-bold text-slate-900">Konfigurasi Pembuatan Soal</h2>

          <div className="space-y-1">
            <label htmlFor="qg-book" className="text-xs font-semibold text-slate-700">
              Buku Pelajaran
            </label>
            <select
              id="qg-book"
              value={activeBook.bookId}
              onChange={(e) => {
                setBookId(e.target.value);
                setChapterId('');
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
            >
              {books.map((b) => (
                <option key={b.bookId} value={b.bookId}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="qg-chapter" className="text-xs font-semibold text-slate-700">
              Bab Sumber
            </label>
            <select
              id="qg-chapter"
              value={activeChapter?.chapterId ?? ''}
              onChange={(e) => setChapterId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
            >
              {bookChapters.map((c) => (
                <option key={c.chapterId} value={c.chapterId}>
                  Bab {c.chapterNumber}: {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="qg-sub" className="text-xs font-semibold text-slate-700">
              Fokus Subbab (Opsional)
            </label>
            <input
              id="qg-sub"
              type="text"
              value={subchapterFocus}
              onChange={(e) => setSubchapterFocus(e.target.value)}
              placeholder="Contoh: Sifat cahaya atau rantai makanan"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="qg-count" className="text-xs font-semibold text-slate-700">
                Jumlah Soal ({count})
              </label>
              <input
                id="qg-count"
                type="number"
                min={1}
                max={20}
                value={count}
                onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 5)))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono-num text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="qg-diff" className="text-xs font-semibold text-slate-700">
                Kesulitan
              </label>
              <select
                id="qg-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
                <option value="hots">HOTS</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="qg-cog" className="text-xs font-semibold text-slate-700">
              Level Kognitif Bloom
            </label>
            <select
              id="qg-cog"
              value={cognitiveLevel}
              onChange={(e) => setCognitiveLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
            >
              {COGNITIVE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Jenis Soal</p>
            <div className="flex flex-wrap gap-1.5">
              {QUESTION_TYPE_OPTIONS.map((opt) => {
                const active = selectedTypes.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleType(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#0F52BA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleGenerate()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0F52BA] text-white text-sm font-bold hover:bg-[#0A3C8A] disabled:opacity-60 cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#FFC107]" />
            )}
            {isGenerating ? 'Menyusun Paket Soal...' : 'Generate Soal Sekarang'}
          </button>
        </section>

        {/* Generated Questions Viewport */}
        <section className="lg:col-span-8 space-y-4">
          {quizzes.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
              {quizzes.map((q) => (
                <button
                  key={q.quizId}
                  type="button"
                  onClick={() => setActiveQuizId(q.quizId)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    activeQuiz?.quizId === q.quizId
                      ? 'bg-[#0F52BA] text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {q.title}
                </button>
              ))}
            </div>
          )}

          {activeQuiz ? (
            <div className="glass-panel-strong rounded-3xl p-6 space-y-5 print-sheet">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">{activeQuiz.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeQuiz.questions.length} Soal · Kesulitan: {activeQuiz.difficulty} ·{' '}
                    {activeQuiz.cognitiveLevel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => setShowKeys((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {showKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showKeys ? 'Sembunyikan Kunci' : 'Tampilkan Kunci'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportQuestionsTxt}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Soal (.TXT)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPrintPreview(buildQuestionsPrintableDoc(activeQuiz, showKeys))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak / PDF
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {activeQuiz.questions.map((q, idx) => (
                  <article
                    key={q.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-bold text-slate-800">
                        {idx + 1}. {q.type.replace('_', ' ').toUpperCase()} · {q.cognitiveLevel}
                      </span>
                      <span className="font-mono-num text-[#0F52BA]">
                        {q.sourceMaterial} · {q.sourcePage}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                      {q.question}
                    </p>

                    {q.options && q.options.length > 0 && (
                      <ol className="list-[upper-alpha] pl-5 text-xs text-slate-700 space-y-1">
                        {q.options.map((opt, i) => (
                          <li key={i}>{opt}</li>
                        ))}
                      </ol>
                    )}

                    {showKeys && (
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3 text-xs space-y-1">
                        <p className="font-bold text-emerald-900">
                          Kunci Jawaban: {q.correctAnswer}
                        </p>
                        <p className="text-emerald-950 leading-relaxed">
                          Pembahasan: {q.explanation}
                        </p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
              <FileQuestion className="w-9 h-9 text-[#0F52BA] mx-auto" />
              <h3 className="text-base font-bold text-slate-900">Belum Ada Paket Soal Dibuat</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Pilih konfigurasi di panel kiri lalu klik <strong>Generate Soal Sekarang</strong>{' '}
                untuk menghasilkan bank soal otomatis berbasis buku PDF.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
