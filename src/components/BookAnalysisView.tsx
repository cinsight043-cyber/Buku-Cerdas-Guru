import { useState } from 'react';
import {
  BookOpen,
  CalendarRange,
  CheckSquare,
  FileQuestion,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Sparkles,
  Square,
} from 'lucide-react';
import type { BookRecord, ChapterRecord } from '../types';

interface BookAnalysisViewProps {
  books: BookRecord[];
  selectedBookId: string | null;
  chapters: ChapterRecord[];
  onSelectBook: (bookId: string) => void;
  onGenerateMedia: (bookId: string, chapterIds: string[]) => void;
  onOpenLessonPlanner: (bookId: string, chapterId: string) => void;
  onOpenQuestionGenerator: (bookId: string, chapterId: string) => void;
  onGoUpload: () => void;
}

export function BookAnalysisView({
  books,
  selectedBookId,
  chapters,
  onSelectBook,
  onGenerateMedia,
  onOpenLessonPlanner,
  onOpenQuestionGenerator,
  onGoUpload,
}: BookAnalysisViewProps) {
  const activeBook = books.find((b) => b.bookId === selectedBookId) ?? books[0] ?? null;
  const bookChapters = activeBook
    ? chapters
        .filter((c) => c.bookId === activeBook.bookId)
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
    : [];

  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);

  if (!activeBook) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
        <BookOpen className="w-10 h-10 text-[#0F52BA] mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Belum Ada Hasil Analisis Buku</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Unggah dokumen buku pelajaran PDF terlebih dahulu agar AI Book Analyzer dapat mengekstrak
          struktur bab, subbab, konsep penting, dan referensi halamannya.
        </p>
        <button
          type="button"
          onClick={onGoUpload}
          className="px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-sm font-semibold hover:bg-[#0A3C8A] transition-colors cursor-pointer"
        >
          Upload Buku PDF
        </button>
      </div>
    );
  }

  const effectiveSelected =
    selectedChapterIds.filter((id) => bookChapters.some((c) => c.chapterId === id));
  const currentSelectedIds =
    effectiveSelected.length > 0
      ? effectiveSelected
      : bookChapters.length > 0
        ? [bookChapters[0].chapterId]
        : [];

  const allSelected =
    bookChapters.length > 0 && currentSelectedIds.length === bookChapters.length;

  function toggleChapterSelection(chapterId: string) {
    setSelectedChapterIds((prev) => {
      const base =
        prev.filter((id) => bookChapters.some((c) => c.chapterId === id)).length > 0
          ? prev.filter((id) => bookChapters.some((c) => c.chapterId === id))
          : bookChapters.length > 0
            ? [bookChapters[0].chapterId]
            : [];
      if (base.includes(chapterId)) {
        if (base.length === 1) return base;
        return base.filter((id) => id !== chapterId);
      }
      return [...base, chapterId];
    });
  }

  function handleToggleSelectAll() {
    if (allSelected && bookChapters.length > 0) {
      setSelectedChapterIds([bookChapters[0].chapterId]);
    } else {
      setSelectedChapterIds(bookChapters.map((c) => c.chapterId));
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Book Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0F52BA]">
            Hasil AI Book Analyzer · Terverifikasi Sumber PDF
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{activeBook.title}</h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">{activeBook.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{activeBook.grade}</span>
            <span aria-hidden="true">·</span>
            <span>Fase: {activeBook.phase || 'Tidak ditemukan dalam dokumen'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{activeBook.totalPages} Halaman</span>
          </div>
        </div>

        {books.length > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="book-analysis-select" className="text-xs font-medium text-slate-600">
              Pilih Buku:
            </label>
            <select
              id="book-analysis-select"
              value={activeBook.bookId}
              onChange={(e) => {
                onSelectBook(e.target.value);
                setSelectedChapterIds([]);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
            >
              {books.map((b) => (
                <option key={b.bookId} value={b.bookId}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Primary Action Strip: GENERATE MEDIA PEMBELAJARAN */}
      <section className="glass-panel-strong rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900">
            {currentSelectedIds.length === bookChapters.length
              ? `Seluruh Bab Dipilih (${bookChapters.length} Bab)`
              : `${currentSelectedIds.length} Bab Dipilih untuk Pembuatan Media`}
          </p>
          <p className="text-xs text-slate-600">
            Pilih satu bab atau seluruh bab di bawah ini, lalu ubah menjadi 8 jenis media digital otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSelectAll}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#0F52BA] transition-colors whitespace-nowrap cursor-pointer"
          >
            {allSelected ? 'Pilih 1 Bab Saja' : 'Pilih Seluruh Bab'}
          </button>
          <button
            type="button"
            onClick={() => onGenerateMedia(activeBook.bookId, currentSelectedIds)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-xs sm:text-sm font-bold hover:bg-[#0A3C8A] transition-colors shadow-sm whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#FFC107]" />
            GENERATE MEDIA PEMBELAJARAN
          </button>
        </div>
      </section>

      {/* Book Metadata & Table of Contents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 space-y-5">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Identitas Dokumen Buku</h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Mata Pelajaran</dt>
                <dd className="font-semibold text-slate-900 text-right">{activeBook.subject}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Jenjang / Kelas</dt>
                <dd className="font-semibold text-slate-900 text-right">{activeBook.grade}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Fase</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {activeBook.phase || 'Tidak ditemukan dalam dokumen'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">File Sumber</dt>
                <dd className="font-mono-num text-slate-700 text-right truncate max-w-[180px]">
                  {activeBook.fileName}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Total Halaman</dt>
                <dd className="font-mono-num font-bold text-slate-900">{activeBook.totalPages} Hal.</dd>
              </div>
            </dl>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Daftar Isi Terdeteksi</h2>
            {activeBook.tableOfContents.length > 0 ? (
              <ul className="space-y-2 text-xs text-slate-700">
                {activeBook.tableOfContents.map((item, i) => (
                  <li key={`${item}-${i}`} className="leading-relaxed border-b border-slate-100 pb-1.5 last:border-0">
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">Tidak ditemukan dalam dokumen</p>
            )}
          </div>
        </aside>

        {/* Extracted Chapters List */}
        <section className="lg:col-span-8 space-y-4">
          {bookChapters.map((chapter) => {
            const isSelected = currentSelectedIds.includes(chapter.chapterId);
            const isExpanded =
              expandedChapterId === chapter.chapterId ||
              (expandedChapterId === null && chapter.chapterNumber === bookChapters[0]?.chapterNumber);

            return (
              <article
                key={chapter.chapterId}
                className={`glass-panel rounded-2xl p-6 transition-all ${
                  isSelected ? 'ring-2 ring-[#0F52BA]/40' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleChapterSelection(chapter.chapterId)}
                      aria-label={`Pilih Bab ${chapter.chapterNumber} ${chapter.title}`}
                      className="mt-0.5 text-[#0F52BA] shrink-0 cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </button>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-mono-num text-slate-500">
                        Bab {chapter.chapterNumber} · Sumber: {chapter.sourcePages}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900">{chapter.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{chapter.summary}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedChapterId(isExpanded ? '__none__' : chapter.chapterId)
                    }
                    className="text-xs font-semibold text-[#0F52BA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isExpanded ? 'Ringkas' : 'Lihat Detail Bab'}
                  </button>
                </div>

                {/* Quick Chapter Actions */}
                <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => onGenerateMedia(activeBook.bookId, [chapter.chapterId])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Buat Media Bab Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLessonPlanner(activeBook.bookId, chapter.chapterId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] hover:text-[#0F52BA] transition-colors cursor-pointer"
                  >
                    <CalendarRange className="w-3.5 h-3.5" />
                    Susun RPP / Modul Ajar
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenQuestionGenerator(activeBook.bookId, chapter.chapterId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:border-[#0F52BA] hover:text-[#0F52BA] transition-colors cursor-pointer"
                  >
                    <FileQuestion className="w-3.5 h-3.5" />
                    Buat Paket Soal
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-5 pt-5 border-t border-slate-200/70 space-y-5 text-sm">
                    {/* Learning Objectives */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                        <ListChecks className="w-4 h-4 text-[#0F52BA]" />
                        Tujuan Pembelajaran (Tercantum dalam Buku)
                      </h4>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 leading-relaxed">
                        {chapter.learningObjectives.length > 0 ? (
                          chapter.learningObjectives.map((obj, idx) => <li key={idx}>{obj}</li>)
                        ) : (
                          <li>Tidak ditemukan dalam dokumen</li>
                        )}
                      </ul>
                    </div>

                    {/* Subchapters */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 mb-2">Subbab & Materi Inti</h4>
                      <div className="space-y-2.5">
                        {chapter.subchapters.map((sub, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-slate-900 text-xs">{sub.title}</p>
                              <span className="font-mono-num text-[11px] text-[#0F52BA]">
                                {sub.sourcePages}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {sub.summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Key Concepts */}
                    {chapter.keyConcepts.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 mb-2">Konsep Penting</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {chapter.keyConcepts.map((kc, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl bg-white border border-slate-200/80 p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-xs text-[#0F52BA]">{kc.term}</span>
                                <span className="font-mono-num text-[11px] text-slate-400">
                                  {kc.sourcePage}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                                {kc.definition}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Example Problems & Exercises */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 mb-2">Contoh Soal</h4>
                        {chapter.exampleProblems.length > 0 ? (
                          <div className="space-y-2">
                            {chapter.exampleProblems.map((ex, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl bg-amber-50/60 border border-amber-200/70 p-3 text-xs space-y-1"
                              >
                                <p className="font-semibold text-slate-900">{ex.question}</p>
                                <p className="text-slate-700">Penyelesaian: {ex.solution}</p>
                                <p className="font-mono-num text-[11px] text-amber-800">
                                  Sumber: {ex.sourcePage}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500">Tidak ditemukan dalam dokumen</p>
                        )}
                      </div>

                      <div>
                        <h4 className="text-xs font-bold text-slate-900 mb-2">
                          Latihan Soal & Tabel/Ilustrasi
                        </h4>
                        <div className="space-y-2 text-xs">
                          {chapter.practiceExercises.map((pe, idx) => (
                            <div
                              key={`pe-${idx}`}
                              className="rounded-xl bg-white border border-slate-200/80 p-3"
                            >
                              <p className="text-slate-800">{pe.prompt}</p>
                              <p className="font-mono-num text-[11px] text-slate-400 mt-1">
                                {pe.sourcePage}
                              </p>
                            </div>
                          ))}
                          {chapter.tablesAndIllustrations.map((vis, idx) => (
                            <div
                              key={`vis-${idx}`}
                              className="rounded-xl bg-sky-50/70 border border-sky-200/70 p-3 flex items-start gap-2"
                            >
                              <ImageIcon className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {vis.title} ({vis.sourcePage})
                                </p>
                                <p className="text-slate-600 mt-0.5">{vis.description}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
