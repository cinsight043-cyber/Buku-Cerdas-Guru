import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  GraduationCap,
  Presentation,
  Sparkles,
  SquareStack,
} from 'lucide-react';
import type {
  BookRecord,
  ChapterRecord,
  EducationalGameContent,
  FlashcardContent,
  InteractiveLessonContent,
  LearningMediaRecord,
  PresentationContent,
  QuizContent,
  StudentResultRecord,
} from '../types';
import {
  FlashcardRenderer,
  InteractiveLessonRenderer,
  PresentationRenderer,
  QuizRenderer,
} from './MediaRenderersCore';
import { EducationalGameRenderer } from './MediaRenderersInteractive';

const STUDENT_HERO_IMG = '/src/assets/images/student_mode_3d_1797244248078.jpg';

interface StudentModeViewProps {
  books: BookRecord[];
  chapters: ChapterRecord[];
  mediaList: LearningMediaRecord[];
  studentResults: StudentResultRecord[];
  onRecordQuizResult: (payload: {
    quizId: string;
    bookId: string;
    chapterId: string;
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    studentName: string;
  }) => Promise<void>;
  onGoStudio: () => void;
}

export function StudentModeView({
  books,
  chapters,
  mediaList,
  studentResults,
  onRecordQuizResult,
  onGoStudio,
}: StudentModeViewProps) {
  const subjects = Array.from(new Set(books.map((b) => b.subject).filter(Boolean)));
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedBookId, setSelectedBookId] = useState<string>(books[0]?.bookId ?? '');
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);

  const filteredBooks =
    selectedSubject === 'ALL' ? books : books.filter((b) => b.subject === selectedSubject);
  const currentBook =
    filteredBooks.find((b) => b.bookId === selectedBookId) ?? filteredBooks[0] ?? null;

  const bookChapters = currentBook
    ? chapters
        .filter((c) => c.bookId === currentBook.bookId)
        .sort((a, b) => a.chapterNumber - b.chapterNumber)
    : [];

  const studentFriendlyMedia = currentBook
    ? mediaList.filter(
        (m) =>
          m.bookId === currentBook.bookId &&
          ['materi', 'presentasi', 'kuis', 'flashcard', 'permainan'].includes(m.mediaType),
      )
    : [];

  const activeMedia =
    studentFriendlyMedia.find((m) => m.mediaId === activeMediaId) ??
    studentFriendlyMedia[0] ??
    null;

  const completedCount = studentResults.length;
  const avgScore =
    completedCount > 0
      ? Math.round(studentResults.reduce((acc, r) => acc + r.score, 0) / completedCount)
      : 0;
  const progressPercent = Math.min(
    100,
    studentFriendlyMedia.length > 0
      ? Math.round(
          ((completedCount + (activeMedia ? 1 : 0)) /
            Math.max(1, studentFriendlyMedia.length + 1)) *
            100,
        )
      : 0,
  );

  const mediaIconMap = {
    materi: { label: 'Materi Seru', icon: BookOpen },
    presentasi: { label: 'Slide Belajar', icon: Presentation },
    kuis: { label: 'Kuis Bintang', icon: Sparkles },
    flashcard: { label: 'Kartu Pintar', icon: SquareStack },
    permainan: { label: 'Main Game', icon: Gamepad2 },
  } as const;

  return (
    <div className="space-y-6">
      {/* Cheerful Student Banner */}
      <section className="rounded-3xl overflow-hidden bg-gradient-to-r from-[#0F52BA] via-[#1B64D2] to-[#2574E8] text-white shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#FFC107] flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" />
                MODE BELAJAR SISWA · BUKUCERDAS AI
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Ayo Belajar Lebih Seru dari Bukumu!
              </h1>
              <p className="text-sm text-blue-100 leading-relaxed max-w-xl">
                Pilih mata pelajaran, baca materi ringkas, buka slide presentasi, balik kartu
                flashcard, kerjakan kuis otomatis, dan kumpulkan poin di permainan edukasi.
              </p>
            </div>

            {/* Progress Pembelajaran */}
            <div className="rounded-2xl bg-white/15 backdrop-blur-md p-4 space-y-2 max-w-md">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Progress Belajar Kamu</span>
                <span className="font-mono-num text-[#FFC107]">{progressPercent}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FFC107] transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-blue-100">
                Kuis selesai: <span className="font-mono-num font-bold">{completedCount}</span> ·
                Rata-rata nilai: <span className="font-mono-num font-bold">{avgScore}</span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[210px] bg-blue-900/20">
            <img
              src={STUDENT_HERO_IMG}
              alt="Ilustrasi 3D siswa belajar interaktif bersama BUKUCERDAS AI"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {books.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-[#0F52BA] mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Belum Ada Materi untuk Siswa</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Guru perlu mengunggah buku PDF dan membuat media pembelajaran di Studio Media agar
            tampil pada Mode Siswa.
          </p>
          <button
            type="button"
            onClick={onGoStudio}
            className="px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-sm font-bold cursor-pointer"
          >
            Buka Studio Guru
          </button>
        </div>
      ) : (
        <>
          {/* Daftar Mata Pelajaran Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubject('ALL')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                selectedSubject === 'ALL'
                  ? 'bg-[#FFC107] text-slate-900'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F52BA]'
              }`}
            >
              Semua Mata Pelajaran ({books.length})
            </button>
            {subjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  selectedSubject === subj
                    ? 'bg-[#FFC107] text-slate-900'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F52BA]'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Daftar Buku, Bab & Hasil Belajar */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Daftar Buku & Bab</h2>
                <div className="space-y-2">
                  {filteredBooks.map((b) => (
                    <button
                      key={b.bookId}
                      type="button"
                      onClick={() => {
                        setSelectedBookId(b.bookId);
                        setActiveMediaId(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        currentBook?.bookId === b.bookId
                          ? 'bg-blue-50 border-[#0F52BA]'
                          : 'bg-white border-slate-200 hover:border-[#0F52BA]/50'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">{b.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {b.subject} · {b.grade}
                      </p>
                    </button>
                  ))}
                </div>

                {bookChapters.length > 0 && (
                  <div className="pt-3 border-t border-slate-200/70 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">Daftar Bab Buku Ini:</p>
                    {bookChapters.map((ch) => (
                      <div key={ch.chapterId} className="text-xs text-slate-700 py-1">
                        <span className="font-bold text-[#0F52BA]">Bab {ch.chapterNumber}.</span>{' '}
                        {ch.title}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Hasil Belajar */}
              <div className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">Hasil Belajar Siswa</h2>
                  <Award className="w-4 h-4 text-amber-500" />
                </div>
                {studentResults.length === 0 ? (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Belum ada nilai kuis tercatat. Kerjakan Kuis Bintang untuk mendapatkan skor
                    pertamamu!
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {studentResults.slice(0, 6).map((res) => (
                      <li
                        key={res.resultId}
                        className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{res.studentName}</p>
                          <p className="text-[11px] text-slate-500">
                            Benar {res.correctAnswers}/{res.totalQuestions} soal
                          </p>
                        </div>
                        <span className="font-mono-num text-sm font-extrabold text-[#0F52BA] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {res.score}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>

            {/* Main Student Interactive Learning Stage */}
            <section className="lg:col-span-8 space-y-4">
              {studentFriendlyMedia.length === 0 ? (
                <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
                  <Sparkles className="w-9 h-9 text-[#0F52BA] mx-auto" />
                  <h3 className="text-base font-bold text-slate-900">
                    Media Interaktif Belum Dibuat untuk Buku Ini
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Buka Studio Media Guru lalu buat Materi Interaktif, Presentasi, Kuis, Flashcard,
                    atau Permainan Edukasi agar siswa bisa langsung memainkannya di sini.
                  </p>
                  <button
                    type="button"
                    onClick={onGoStudio}
                    className="px-4 py-2.5 rounded-xl bg-[#0F52BA] text-white text-xs font-bold cursor-pointer"
                  >
                    Generate Media di Studio
                  </button>
                </div>
              ) : (
                <>
                  {/* Friendly Media Picker */}
                  <div className="flex flex-wrap items-center gap-2">
                    {studentFriendlyMedia.map((m) => {
                      const meta =
                        mediaIconMap[m.mediaType as keyof typeof mediaIconMap] ?? {
                          label: m.mediaType,
                          icon: BookOpen,
                        };
                      const Icon = meta.icon;
                      return (
                        <button
                          key={m.mediaId}
                          type="button"
                          onClick={() => setActiveMediaId(m.mediaId)}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                            activeMedia?.mediaId === m.mediaId
                              ? 'bg-[#0F52BA] text-white shadow-sm'
                              : 'bg-white border border-slate-200 text-slate-800 hover:border-[#0F52BA]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {meta.label}: {m.title.slice(0, 28)}
                        </button>
                      );
                    })}
                  </div>

                  {activeMedia && currentBook && (
                    <div className="glass-panel-strong rounded-3xl p-6 sm:p-7">
                      {activeMedia.mediaType === 'materi' && (
                        <InteractiveLessonRenderer
                          content={activeMedia.content as unknown as InteractiveLessonContent}
                        />
                      )}
                      {activeMedia.mediaType === 'presentasi' && (
                        <PresentationRenderer
                          content={activeMedia.content as unknown as PresentationContent}
                          bookTitle={currentBook.title}
                        />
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
                        <FlashcardRenderer
                          content={activeMedia.content as unknown as FlashcardContent}
                        />
                      )}
                      {activeMedia.mediaType === 'permainan' && (
                        <EducationalGameRenderer
                          content={activeMedia.content as unknown as EducationalGameContent}
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
