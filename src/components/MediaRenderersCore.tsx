import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCw,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  FlashcardContent,
  InfographicContent,
  InteractiveLessonContent,
  PresentationContent,
  QuizContent,
} from '../types';
import { buildPresentationHtml, gradeQuizAttempt } from '../utils/eduLogic';

export function InteractiveLessonRenderer({ content }: { content: InteractiveLessonContent }) {
  return (
    <div className="space-y-6 print-sheet">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-semibold text-[#0F52BA]">Materi Pembelajaran Interaktif</p>
        <h2 className="text-2xl font-extrabold text-slate-900 mt-1">{content.judul}</h2>
      </div>

      {/* Tujuan Pembelajaran */}
      <section className="rounded-2xl bg-blue-50/70 border border-blue-200/70 p-5 space-y-2.5">
        <h3 className="text-sm font-bold text-[#0F52BA]">Tujuan Pembelajaran</h3>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-800 leading-relaxed">
          {(content.tujuanPembelajaran ?? []).map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </section>

      {/* Penjelasan Materi (Grounded vs AI Addition) */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">Penjelasan Materi Terstruktur</h3>
        {(content.penjelasanMateri ?? []).map((sec, idx) => (
          <div key={idx} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-base font-bold text-slate-900">
                {idx + 1}. {sec.subjudul}
              </h4>
              <span className="text-xs font-mono-num text-[#0F52BA] font-semibold">
                Sumber Buku · {sec.referensiHalaman}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{sec.isiDariBuku}</p>
            {sec.penjelasanTambahanAi && (
              <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3.5 text-xs text-slate-800 leading-relaxed">
                <p className="font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Penjelasan Pengayaan AI (Di Luar Teks Eksplisit Buku)
                </p>
                <p>{sec.penjelasanTambahanAi}</p>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Poin Penting & Contoh Kehidupan Sehari-hari */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Poin-Poin Penting</h3>
          <ul className="space-y-2 text-sm text-slate-700">
            {(content.poinPenting ?? []).map((p, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-mono-num text-xs font-bold text-[#0F52BA] mt-0.5">
                  0{idx + 1}.
                </span>
                <span className="leading-relaxed">{p}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Contoh dalam Kehidupan Sehari-hari</h3>
          <div className="space-y-3">
            {(content.contohKehidupanSehariHari ?? []).map((ex, idx) => (
              <div key={idx} className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{ex.judul}</p>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {ex.sumber === 'buku' ? 'Dari Buku' : 'Tambahan AI'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ex.deskripsi}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Ilustrasi Pendukung */}
      {content.ilustrasiPendukung && (
        <section className="rounded-2xl bg-sky-50/70 border border-sky-200/80 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#0F52BA]">
            <Lightbulb className="w-4 h-4" />
            <h3 className="text-sm font-bold">
              Konsep Ilustrasi Pendukung: {content.ilustrasiPendukung.judul}
            </h3>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {content.ilustrasiPendukung.deskripsiVisual}
          </p>
          {Array.isArray(content.ilustrasiPendukung.labelKonsep) && (
            <p className="text-xs text-slate-600">
              Label konsep utama:{' '}
              <span className="font-semibold text-slate-900">
                {content.ilustrasiPendukung.labelKonsep.join(' · ')}
              </span>
            </p>
          )}
        </section>
      )}

      {/* Rangkuman & Refleksi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-[#0F52BA] text-white p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#FFC107]">Rangkuman Materi</h3>
          <p className="text-sm leading-relaxed text-blue-50">{content.rangkuman}</p>
        </section>
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">Refleksi Pembelajaran</h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
            {(content.refleksiPembelajaran ?? []).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export function PresentationRenderer({
  content,
  bookTitle,
}: {
  content: PresentationContent;
  bookTitle: string;
}) {
  const slides = content.slides ?? [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const safeIdx = Math.min(currentIdx, Math.max(0, slides.length - 1));
  const slide = slides[safeIdx];

  useEffect(() => {
    if (!isFullscreen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setCurrentIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, slides.length]);

  function handleDownloadPresentationHtml() {
    const html = buildPresentationHtml(content, bookTitle);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(content.deckTitle || 'presentasi').replace(/[^a-zA-Z0-9_-]+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!slide) {
    return <p className="text-sm text-slate-500">Slide presentasi belum tersedia.</p>;
  }

  const stage = (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 p-6 sm:p-10 flex flex-col justify-between'
          : 'space-y-4'
      }`}
    >
      {/* Slide Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={isFullscreen ? 'text-white' : 'text-slate-900'}>
          <p className="text-xs font-mono-num opacity-75">
            Slide {safeIdx + 1} / {slides.length} · {slide.category.toUpperCase()} · Sumber:{' '}
            {slide.sourcePage}
          </p>
          <h3 className="text-sm font-bold">{content.deckTitle}</h3>
        </div>

        <div className="flex items-center gap-2">
          {!isFullscreen && (
            <button
              type="button"
              onClick={handleDownloadPresentationHtml}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] hover:text-[#0F52BA] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Presentasi (HTML)
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Keluar Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Mode Fullscreen
              </>
            )}
          </button>
        </div>
      </div>

      {/* Slide Canvas */}
      <div
        className={`rounded-3xl border overflow-hidden shadow-md flex flex-col justify-between ${
          isFullscreen ? 'flex-1 my-4 max-w-5xl w-full mx-auto' : 'min-h-[380px]'
        } ${
          slide.category === 'pembuka'
            ? 'bg-gradient-to-br from-[#0F52BA] via-[#13469E] to-[#0A2E6E] text-white border-[#0F52BA]'
            : 'bg-white text-slate-900 border-slate-200'
        }`}
      >
        <div className="p-8 sm:p-10 space-y-5">
          <div className="flex items-center justify-between text-xs font-mono-num opacity-75">
            <span>BUKUCERDAS AI · {content.targetAudience}</span>
            <span>{slide.sourcePage}</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">{slide.title}</h2>
            {slide.subtitle && (
              <p
                className={`text-base ${
                  slide.category === 'pembuka' ? 'text-blue-100' : 'text-slate-600'
                }`}
              >
                {slide.subtitle}
              </p>
            )}
          </div>

          <ul className="space-y-3 pt-2">
            {(slide.bullets ?? []).map((bullet, i) => (
              <li key={i} className="flex items-start gap-3 text-base leading-relaxed">
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                    slide.category === 'pembuka' ? 'bg-[#FFC107]' : 'bg-[#0F52BA]'
                  }`}
                />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className={`px-8 py-4 text-xs flex flex-wrap items-center justify-between gap-2 border-t ${
            slide.category === 'pembuka'
              ? 'border-white/15 bg-black/15 text-blue-100'
              : 'border-slate-100 bg-slate-50 text-slate-600'
          }`}
        >
          <span>Saran Visual: {slide.visualHint}</span>
          {slide.isAiAddition && <span className="font-semibold">Pengayaan AI</span>}
        </div>
      </div>

      {/* Navigation & Teacher Notes */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold disabled:opacity-40 hover:border-[#0F52BA] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Slide Sebelumnya
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {slides.map((s, idx) => (
              <button
                key={s.slideNumber}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                aria-label={`Buka slide ${idx + 1}: ${s.title}`}
                className={`w-8 h-8 rounded-lg font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                  idx === safeIdx
                    ? 'bg-[#FFC107] text-slate-900'
                    : isFullscreen
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safeIdx === slides.length - 1}
            onClick={() => setCurrentIdx((i) => Math.min(slides.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold disabled:opacity-40 hover:bg-[#0A3C8A] cursor-pointer"
          >
            Slide Berikutnya
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {!isFullscreen && slide.teacherNotes && (
          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-4 text-xs text-slate-800">
            <span className="font-bold text-amber-900">Catatan Penyampaian Guru: </span>
            {slide.teacherNotes}
          </div>
        )}
      </div>
    </div>
  );

  return stage;
}

export function InfographicRenderer({ content }: { content: InfographicContent }) {
  return (
    <div className="space-y-6 print-sheet">
      <div className="rounded-3xl bg-gradient-to-br from-[#0F52BA] to-[#0A3C8A] text-white p-7 sm:p-8 space-y-2">
        <p className="text-xs font-semibold text-[#FFC107]">INFOGRAFIS PEMBELAJARAN</p>
        <h2 className="text-2xl sm:text-3xl font-extrabold">{content.title}</h2>
        <p className="text-sm text-blue-100">{content.subtitle}</p>
        <p className="text-sm text-white/95 pt-2 leading-relaxed max-w-3xl">{content.summary}</p>
      </div>

      {/* Key Facts Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(content.keyFacts ?? []).map((fact, idx) => (
          <div key={idx} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>{fact.label}</span>
              <span className="font-mono-num text-[#0F52BA]">{fact.sourcePage}</span>
            </div>
            <p className="text-xl font-extrabold text-[#0F52BA]">{fact.value}</p>
            <p className="text-xs text-slate-600 leading-relaxed">{fact.detail}</p>
          </div>
        ))}
      </section>

      {/* Process / Flow Steps */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Alur Konsep & Tahapan Utama</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {(content.processSteps ?? []).map((step) => (
            <div
              key={step.stepNumber}
              className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#FFC107] text-slate-900 font-mono-num text-xs font-extrabold">
                0{step.stepNumber}
              </span>
              <h4 className="text-sm font-bold text-slate-900">{step.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Concept Callouts */}
      {content.visualConcept && (
        <section className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Ringkasan Visual: {content.visualConcept.centralTheme}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(content.visualConcept.callouts ?? []).map((c, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white border border-amber-200/60 px-4 py-3 text-xs text-slate-800 leading-relaxed"
              >
                {c}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function QuizRenderer({
  content,
  onQuizSubmitted,
}: {
  content: QuizContent;
  onQuizSubmitted?: (result: {
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    studentName: string;
  }) => void;
}) {
  const questions = content.questions ?? [];
  const [studentName, setStudentName] = useState('Siswa');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<ReturnType<typeof gradeQuizAttempt> | null>(null);

  function handleSubmit() {
    const res = gradeQuizAttempt(questions, answers);
    setGraded(res);
    onQuizSubmitted?.({
      score: res.score,
      correctAnswers: res.correctAnswers,
      totalQuestions: res.totalQuestions,
      studentName: studentName.trim() || 'Siswa',
    });
  }

  function handleReset() {
    setAnswers({});
    setGraded(null);
  }

  const typeLabel: Record<string, string> = {
    pilihan_ganda: 'Pilihan Ganda',
    benar_salah: 'Benar / Salah',
    isian_singkat: 'Isian Singkat',
    menjodohkan: 'Menjodohkan',
    hots: 'Soal HOTS',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">Kuis Interaktif · Skor Otomatis</p>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{content.title}</h2>
          <p className="text-xs text-slate-600 mt-1">{content.instructions}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="quiz-student-name" className="text-xs font-medium text-slate-600">
            Nama Peserta:
          </label>
          <input
            id="quiz-student-name"
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 w-40 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
          />
        </div>
      </div>

      {graded && (
        <div className="rounded-2xl bg-gradient-to-r from-[#0F52BA] to-[#0A3C8A] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#FFC107]">Hasil Penilaian Otomatis</p>
            <h3 className="text-2xl font-extrabold font-mono-num">
              Skor {graded.score} / 100 · {graded.predikat}
            </h3>
            <p className="text-xs text-blue-100">
              Benar {graded.correctAnswers} dari {graded.totalQuestions} soal untuk {studentName}.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-[#FFC107] text-slate-900 text-xs font-bold hover:bg-[#F2B500] cursor-pointer self-start sm:self-center"
          >
            Kerjakan Ulang
          </button>
        </div>
      )}

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const gradeItem = graded?.breakdown.find((b) => b.questionId === q.id);
          return (
            <div key={q.id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-800">
                  Soal {idx + 1} · {typeLabel[q.type] ?? q.type} · {q.cognitiveLevel}
                </span>
                <span className="font-mono-num text-[#0F52BA]">
                  {q.sourceMaterial} · {q.sourcePage}
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-900 leading-relaxed">{q.question}</p>

              {/* Pilihan Ganda / Benar Salah */}
              {(q.type === 'pilihan_ganda' || q.type === 'benar_salah') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(q.options && q.options.length > 0
                    ? q.options
                    : ['Benar', 'Salah']
                  ).map((opt) => {
                    const selected = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(graded)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`text-left px-4 py-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-[#0F52BA]/60'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Menjodohkan */}
              {q.type === 'menjodohkan' && (
                <div className="space-y-2.5">
                  {Array.isArray(q.matchingPairs) && q.matchingPairs.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                      {q.matchingPairs.map((pair, pIdx) => (
                        <div key={pIdx} className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
                          <span className="font-semibold text-[#0F52BA]">{pair.left}</span>
                          <span className="text-slate-400">↔</span>
                          <span className="text-slate-700 text-right">{pair.right}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <input
                    type="text"
                    disabled={Boolean(graded)}
                    placeholder="Tuliskan pasangan jawaban (misal: A=1, B=2 atau sesuai petunjuk)"
                    value={answers[q.id] ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
                  />
                </div>
              )}

              {/* Isian Singkat / HOTS */}
              {(q.type === 'isian_singkat' || q.type === 'hots') && (
                <>
                  {q.options && q.options.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt) => {
                        const selected = answers[q.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={Boolean(graded)}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`text-left px-4 py-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-[#0F52BA]/60'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <textarea
                      rows={q.type === 'hots' ? 3 : 1}
                      disabled={Boolean(graded)}
                      placeholder={
                        q.type === 'hots'
                          ? 'Tuliskan analisis dan alasan lengkap berdasarkan materi buku...'
                          : 'Ketik jawaban singkat Anda...'
                      }
                      value={answers[q.id] ?? ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
                    />
                  )}
                </>
              )}

              {/* Grading Explanation */}
              {gradeItem && (
                <div
                  className={`rounded-xl p-3.5 text-xs space-y-1 border ${
                    gradeItem.isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  <p className="font-bold flex items-center gap-1.5">
                    {gradeItem.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Jawaban Benar
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-red-600" />
                        Perlu Koreksi · Kunci: {gradeItem.expectedAnswer}
                      </>
                    )}
                  </p>
                  <p className="leading-relaxed">Pembahasan: {gradeItem.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!graded && questions.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 py-3 rounded-xl bg-[#0F52BA] text-white font-bold text-sm hover:bg-[#0A3C8A] transition-colors cursor-pointer"
          >
            Kumpulkan & Hitung Skor Otomatis
          </button>
        </div>
      )}
    </div>
  );
}

export function FlashcardRenderer({ content }: { content: FlashcardContent }) {
  const initialCards = content.cards ?? [];
  const [cards, setCards] = useState(initialCards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  useEffect(() => {
    setCards(content.cards ?? []);
    setIndex(0);
    setFlipped(false);
  }, [content]);

  const card = cards[index];
  if (!card) {
    return <p className="text-sm text-slate-500">Belum ada kartu flashcard tersedia.</p>;
  }

  function handleShuffle() {
    const copy = [...cards];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 3 + 1) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setCards(copy);
    setIndex(0);
    setFlipped(false);
  }

  function toggleMastered(id: string) {
    setMasteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  const isMastered = masteredIds.includes(card.id);

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">Flashcard Interaktif</p>
          <h3 className="text-lg font-bold text-slate-900">{content.deckTitle}</h3>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono-num text-slate-600">
            Dikuasai: {masteredIds.length}/{cards.length}
          </span>
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:border-[#0F52BA] cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Acak Kartu
          </button>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div className="flashcard-scene">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label="Balik kartu flashcard untuk melihat pertanyaan atau jawaban"
          className="w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F52BA] rounded-3xl"
        >
          <div className={`flashcard-inner relative min-h-[270px] ${flipped ? 'is-flipped' : ''}`}>
            {/* Front */}
            <div className="flashcard-face absolute inset-0 rounded-3xl bg-gradient-to-br from-[#0F52BA] to-[#0A3C8A] text-white p-8 flex flex-col justify-between shadow-md">
              <div className="flex items-center justify-between text-xs text-blue-100">
                <span>
                  Kartu {index + 1}/{cards.length} · {card.conceptCategory}
                </span>
                <span className="font-mono-num">{card.sourcePage}</span>
              </div>
              <div className="space-y-2 text-center py-4">
                <p className="text-xs font-semibold text-[#FFC107]">ISTILAH & PERTANYAAN</p>
                <p className="text-xl sm:text-2xl font-extrabold leading-snug">{card.front}</p>
              </div>
              <p className="text-xs text-blue-100 text-center flex items-center justify-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" />
                Klik kartu untuk melihat jawaban
              </p>
            </div>

            {/* Back */}
            <div className="flashcard-face flashcard-back absolute inset-0 rounded-3xl bg-white border-2 border-[#FFC107] text-slate-900 p-8 flex flex-col justify-between shadow-md">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold text-[#0F52BA] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  {card.term}
                </span>
                <span className="font-mono-num">{card.sourcePage}</span>
              </div>
              <div className="space-y-2 text-center py-4">
                <p className="text-xs font-semibold text-amber-700">JAWABAN & DEFINISI</p>
                <p className="text-base sm:text-lg font-semibold text-slate-800 leading-relaxed">
                  {card.back}
                </p>
              </div>
              <p className="text-xs text-slate-400 text-center">Klik lagi untuk kembali ke depan</p>
            </div>
          </div>
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => {
            setIndex((i) => Math.max(0, i - 1));
            setFlipped(false);
          }}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:border-[#0F52BA] cursor-pointer"
        >
          Kartu Sebelumnya
        </button>

        <button
          type="button"
          onClick={() => toggleMastered(card.id)}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            isMastered
              ? 'bg-emerald-600 text-white'
              : 'bg-[#FFC107] text-slate-900 hover:bg-[#F2B500]'
          }`}
        >
          {isMastered ? 'Sudah Dikuasai ✓' : 'Tandai Dikuasai'}
        </button>

        <button
          type="button"
          disabled={index === cards.length - 1}
          onClick={() => {
            setIndex((i) => Math.min(cards.length - 1, i + 1));
            setFlipped(false);
          }}
          className="px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold disabled:opacity-40 hover:bg-[#0A3C8A] cursor-pointer"
        >
          Kartu Berikutnya
        </button>
      </div>
    </div>
  );
}
