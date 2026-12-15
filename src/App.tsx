import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FileQuestion,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Route,
  Shield,
  Sparkles,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  auth,
  signInWithGooglePopup,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  DEFAULT_APP_CONFIG,
  clearAllUploadedDataFromFirestore,
  clearLocalWorkspace,
  deleteBookFromFirestore,
  ensureUserProfileInFirestore,
  loadFirestoreWorkspace,
  loadLocalWorkspace,
  persistActivityLog,
  persistAppConfig,
  persistBookAndChapters,
  persistLearningMedia,
  persistQuizRecord,
  persistStudentResult,
  saveLocalWorkspace,
  updateLearningMediaInFirestore,
  type WorkspaceSnapshot,
} from './lib/dataStore';
import type {
  AnalisisCpMetaOptions,
  AppConfigRecord,
  AppView,
  AtpMetaOptions,
  BookRecord,
  ChapterRecord,
  LearningMediaRecord,
  LessonPlanMetaOptions,
  MediaType,
  ProsemMetaOptions,
  ProtaMetaOptions,
  QuizRecord,
  StudentResultRecord,
  TujuanPembelajaranMetaOptions,
  UserProfile,
} from './types';
import { generateSafeId } from './utils/eduLogic';
import type { PrintableDocument } from './utils/pdfPrintEngine';
import { ToastBar, type ToastNotice } from './components/ToastBar';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { DashboardView } from './components/DashboardView';
import { UploadBookView, type AnalyzedUploadResult } from './components/UploadBookView';
import { BookAnalysisView } from './components/BookAnalysisView';
import { MediaStudioView } from './components/MediaStudioView';
import { QuestionGeneratorView } from './components/QuestionGeneratorView';
import { LessonPlannerView } from './components/LessonPlannerView';
import { AtpView } from './components/AtpView';
import { ProtaView } from './components/ProtaView';
import { ProsemView } from './components/ProsemView';
import { AnalisisCpView } from './components/AnalisisCpView';
import { TujuanPembelajaranView } from './components/TujuanPembelajaranView';
import { AdminPanelView } from './components/AdminPanelView';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Buku', icon: Upload },
  { id: 'analysis', label: 'Hasil Analisis AI', icon: BookOpen },
  { id: 'studio', label: 'Studio Media', icon: Layers },
  { id: 'analisis_cp', label: 'Analisis CP', icon: ClipboardCheck },
  { id: 'tujuan_pembelajaran', label: 'Tujuan Pembelajaran', icon: Target },
  { id: 'atp', label: 'Alur TP', icon: Route },
  { id: 'prota', label: 'Program Tahunan', icon: CalendarCheck2 },
  { id: 'prosem', label: 'Program Semester', icon: CalendarDays },
  { id: 'lesson_planner', label: 'RPP / Modul Ajar', icon: CalendarRange },
  { id: 'questions', label: 'Generate Soal', icon: FileQuestion },
  { id: 'admin', label: 'Admin & Pengaturan', icon: Shield },
];

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Dashboard',
  upload: 'Upload Buku',
  analysis: 'Hasil Analisis AI',
  studio: 'Studio Media',
  analisis_cp: 'Analisis CP',
  tujuan_pembelajaran: 'Tujuan Pembelajaran',
  atp: 'Alur TP',
  prota: 'Program Tahunan',
  prosem: 'Program Semester',
  lesson_planner: 'RPP / Modul Ajar',
  questions: 'Generate Soal',
  admin: 'Admin & Pengaturan',
};

export default function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(true);

  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() => loadLocalWorkspace());
  const [selectedBookId, setSelectedBookId] = useState<string | null>(
    () => loadLocalWorkspace().books[0]?.bookId ?? null,
  );
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>([]);
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [printDoc, setPrintDoc] = useState<PrintableDocument | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  const notify = useCallback(
    (type: ToastNotice['type'], title: string, message?: string) => {
      const id = generateSafeId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  // Sync local workspace cache on state changes
  useEffect(() => {
    saveLocalWorkspace(workspace);
  }, [workspace]);

  // Startup health check + Firestore connection test + shared media link deep link
  useEffect(() => {
    void testConnection();
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { geminiConfigured?: boolean }) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
      })
      .catch(() => {
        setGeminiConfigured(false);
      });

    const params = new URLSearchParams(window.location.search);
    const sharedMediaParam = params.get('media');
    if (sharedMediaParam) {
      const found = loadLocalWorkspace().mediaList.find((m) => m.mediaId === sharedMediaParam);
      if (found) {
        setSelectedBookId(found.bookId);
        setActiveMediaId(found.mediaId);
        setView('studio');
      }
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        return;
      }
      try {
        const profile = await ensureUserProfileInFirestore(
          user.uid,
          user.displayName || 'Guru BUKUCERDAS',
          user.email || '',
        );
        setUserProfile(profile);
        const cloud = await loadFirestoreWorkspace(user.uid, profile.role === 'admin');
        setWorkspace((local) => {
          // Merge cloud records cleanly; prefer cloud if present
          const hasCloudData = cloud.books.length > 0 || cloud.mediaList.length > 0;
          return hasCloudData ? cloud : { ...local, users: cloud.users.length ? cloud.users : local.users, appConfig: cloud.appConfig };
        });
        if (cloud.books.length > 0) {
          setSelectedBookId((prev) => prev ?? cloud.books[0].bookId);
        }
      } catch (err) {
        console.error('Auth sync error:', err);
      }
    });
    return unsub;
  }, []);

  async function handleGoogleSignIn() {
    try {
      await signInWithGooglePopup();
      notify('success', 'Berhasil Masuk', 'Akun Google terhubung ke Cloud Firestore.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login Google dibatalkan.';
      notify('error', 'Gagal Masuk', msg);
    }
  }

  async function handleSignOut() {
    try {
      await signOutUser();
      notify('info', 'Keluar Akun', 'Anda telah keluar dari akun Google.');
    } catch {
      notify('error', 'Gagal Keluar', 'Terjadi kesalahan saat keluar akun.');
    }
  }

  async function appendLog(action: string, targetTitle: string) {
    try {
      const log = await persistActivityLog(action, targetTitle);
      setWorkspace((prev) => ({
        ...prev,
        activityLogs: [log, ...prev.activityLogs].slice(0, 40),
      }));
    } catch {
      // Non-blocking activity log
    }
  }

  async function handleAnalysisComplete(result: AnalyzedUploadResult) {
    const uid = firebaseUser?.uid ?? 'local_user';
    const now = new Date().toISOString();
    const bookId = generateSafeId('book');

    const newBook: BookRecord = {
      bookId,
      userId: uid,
      title: result.analysis.title || result.fileName.replace(/\.pdf$/i, ''),
      subject: result.analysis.subject || 'Tidak ditemukan dalam dokumen',
      grade: result.analysis.grade || 'Tidak ditemukan dalam dokumen',
      phase: result.analysis.phase || 'Tidak ditemukan dalam dokumen',
      fileName: result.fileName,
      fileSize: result.fileSize,
      fileUrl: '',
      totalPages: result.totalPages,
      analysisStatus: 'completed',
      tableOfContents: result.analysis.tableOfContents ?? [],
      createdAt: now,
      updatedAt: now,
    };

    const newChapters: ChapterRecord[] = (result.analysis.chapters ?? []).map((ch, idx) => ({
      chapterId: generateSafeId(`ch${idx + 1}`),
      bookId,
      userId: uid,
      chapterNumber: ch.chapterNumber || idx + 1,
      title: ch.title,
      summary: ch.summary,
      learningObjectives: ch.learningObjectives ?? [],
      subchapters: ch.subchapters ?? [],
      keyConcepts: ch.keyConcepts ?? [],
      exampleProblems: ch.exampleProblems ?? [],
      practiceExercises: ch.practiceExercises ?? [],
      tablesAndIllustrations: ch.tablesAndIllustrations ?? [],
      sourcePages: ch.sourcePages || `Hal. 1-${result.totalPages}`,
      createdAt: now,
    }));

    setWorkspace((prev) => ({
      ...prev,
      books: [newBook, ...prev.books],
      chapters: [...newChapters, ...prev.chapters],
    }));
    setSelectedBookId(bookId);
    setSelectedChapterIds(newChapters.length > 0 ? [newChapters[0].chapterId] : []);
    setView('analysis');

    notify(
      'success',
      'Analisis Buku Selesai',
      `Berhasil mengekstrak ${newChapters.length} bab dari "${newBook.title}".`,
    );

    try {
      await persistBookAndChapters(newBook, newChapters);
      await appendLog('Menganalisis buku PDF', newBook.title);
    } catch (err) {
      console.error('Persist book error:', err);
    }
  }

  async function handleGenerateMedia(
    book: BookRecord,
    targetChapters: ChapterRecord[],
    mediaType: MediaType,
    options?: {
      styleVariant?: string;
      customFocus?: string;
      rppMeta?: LessonPlanMetaOptions;
      atpMeta?: AtpMetaOptions;
      protaMeta?: ProtaMetaOptions;
      prosemMeta?: ProsemMetaOptions;
      analisisCpMeta?: AnalisisCpMetaOptions;
      tujuanPembelajaranMeta?: TujuanPembelajaranMetaOptions;
    },
  ) {
    try {
      const response = await fetch('/api/media/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book,
          chapters: targetChapters,
          mediaType,
          options,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Gagal membuat media pembelajaran.');
      }

      const uid = firebaseUser?.uid ?? 'local_user';
      const now = new Date().toISOString();
      const mediaRecord: LearningMediaRecord = {
        mediaId: generateSafeId(mediaType),
        bookId: book.bookId,
        chapterId: targetChapters[0]?.chapterId ?? 'all',
        userId: uid,
        mediaType,
        title: String(data.title || `${mediaType.toUpperCase()} — ${book.title}`),
        content: (data.content as Record<string, unknown>) ?? {},
        sourceReferences: Array.isArray(data.sourceReferences)
          ? data.sourceReferences.map(String)
          : targetChapters.map((c) => c.sourcePages),
        isShared: false,
        createdAt: now,
        updatedAt: now,
      };

      setWorkspace((prev) => ({
        ...prev,
        mediaList: [mediaRecord, ...prev.mediaList],
      }));
      if (
        mediaType !== 'rpp' &&
        mediaType !== 'atp' &&
        mediaType !== 'prota' &&
        mediaType !== 'prosem' &&
        mediaType !== 'analisis_cp' &&
        mediaType !== 'tujuan_pembelajaran'
      ) {
        setActiveMediaId(mediaRecord.mediaId);
      }

      notify('success', 'Media Berhasil Dibuat', `"${mediaRecord.title}" siap digunakan.`);

      try {
        await persistLearningMedia(mediaRecord);
        await appendLog(`Generate media (${mediaType})`, mediaRecord.title);
      } catch (err) {
        console.error('Persist media error:', err);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat generate media.';
      notify('error', 'Gagal Generate Media', msg);
    }
  }

  async function handleUpdateMedia(
    mediaId: string,
    updates: { title: string; content: Record<string, unknown>; isShared: boolean },
  ) {
    setWorkspace((prev) => ({
      ...prev,
      mediaList: prev.mediaList.map((m) =>
        m.mediaId === mediaId
          ? { ...m, ...updates, updatedAt: new Date().toISOString() }
          : m,
      ),
    }));
    try {
      await updateLearningMediaInFirestore(mediaId, updates);
    } catch (err) {
      console.error('Update media error:', err);
    }
  }

  async function handleGenerateQuiz(
    book: BookRecord,
    targetChapters: ChapterRecord[],
    config: {
      count: number;
      difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
      questionTypes: string[];
      cognitiveLevel: string;
      subchapterFocus?: string;
    },
  ): Promise<QuizRecord | null> {
    try {
      const response = await fetch('/api/questions/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book, chapters: targetChapters, config }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Gagal membuat paket soal.');
      }

      const uid = firebaseUser?.uid ?? 'local_user';
      const questions = Array.isArray(data.questions) ? data.questions : [];
      const newQuiz: QuizRecord = {
        quizId: generateSafeId('quiz'),
        bookId: book.bookId,
        chapterId: targetChapters[0]?.chapterId ?? 'all',
        userId: uid,
        title: String(data.title || `Bank Soal ${book.title}`),
        difficulty: config.difficulty,
        cognitiveLevel: config.cognitiveLevel,
        questions,
        answerKeys: questions.map((q: { correctAnswer?: string }) => String(q.correctAnswer ?? '')),
        explanations: questions.map((q: { explanation?: string }) => String(q.explanation ?? '')),
        sourceReferences: Array.isArray(data.sourceReferences)
          ? data.sourceReferences.map(String)
          : targetChapters.map((c) => c.sourcePages),
        createdAt: new Date().toISOString(),
      };

      setWorkspace((prev) => ({
        ...prev,
        quizzes: [newQuiz, ...prev.quizzes],
      }));
      notify('success', 'Paket Soal Dihasilkan', `${questions.length} soal dengan kunci jawaban & halaman sumber siap diekspor.`);

      try {
        await persistQuizRecord(newQuiz);
        await appendLog('Generate Bank Soal', newQuiz.title);
      } catch (err) {
        console.error('Persist quiz error:', err);
      }

      return newQuiz;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghasilkan soal.';
      notify('error', 'Gagal Generate Soal', msg);
      return null;
    }
  }

  async function handleRecordQuizResult(payload: {
    quizId: string;
    bookId: string;
    chapterId: string;
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    studentName: string;
  }) {
    const uid = firebaseUser?.uid ?? 'local_user';
    const record: StudentResultRecord = {
      resultId: generateSafeId('res'),
      userId: uid,
      studentName: payload.studentName,
      quizId: payload.quizId,
      bookId: payload.bookId,
      chapterId: payload.chapterId,
      score: payload.score,
      totalQuestions: payload.totalQuestions,
      correctAnswers: payload.correctAnswers,
      completedAt: new Date().toISOString(),
    };

    setWorkspace((prev) => ({
      ...prev,
      studentResults: [record, ...prev.studentResults],
    }));

    notify(
      'success',
      'Nilai Kuis Tersimpan',
      `${payload.studentName} meraih skor ${payload.score}/100 (${payload.correctAnswers}/${payload.totalQuestions} benar).`,
    );

    try {
      await persistStudentResult(record);
      await appendLog('Menyelesaikan kuis siswa', `${payload.studentName} · Skor ${payload.score}`);
    } catch (err) {
      console.error('Persist student result error:', err);
    }
  }

  async function handleSaveAppConfig(config: AppConfigRecord) {
    setWorkspace((prev) => ({ ...prev, appConfig: config }));
    try {
      await persistAppConfig(config);
    } catch (err) {
      console.error('Persist config error:', err);
    }
  }

  async function handleDeleteBook(bookId: string) {
    const book = workspace.books.find((b) => b.bookId === bookId);
    setWorkspace((prev) => ({
      ...prev,
      books: prev.books.filter((b) => b.bookId !== bookId),
      chapters: prev.chapters.filter((c) => c.bookId !== bookId),
      mediaList: prev.mediaList.filter((m) => m.bookId !== bookId),
      quizzes: prev.quizzes.filter((q) => q.bookId !== bookId),
    }));
    if (selectedBookId === bookId) {
      setSelectedBookId(null);
      setActiveMediaId(null);
    }
    notify('info', 'Buku Dihapus', book ? `"${book.title}" telah dihapus dari daftar.` : undefined);
    try {
      await deleteBookFromFirestore(bookId);
    } catch (err) {
      console.error('Delete book error:', err);
    }
  }

  async function handleClearAllUploadedData() {
    setIsClearingAll(true);
    const snapshotToClear = workspace;
    try {
      await clearAllUploadedDataFromFirestore(snapshotToClear);
    } catch (err) {
      console.error('Clear cloud workspace error:', err);
    } finally {
      const empty = clearLocalWorkspace(snapshotToClear.appConfig, snapshotToClear.users);
      setWorkspace(empty);
      setSelectedBookId(null);
      setSelectedChapterIds([]);
      setActiveMediaId(null);
      setPrintDoc(null);
      setConfirmClearOpen(false);
      setIsClearingAll(false);
      notify(
        'success',
        'Semua Data Dikosongkan',
        'Seluruh buku yang diunggah beserta hasil analisis, perangkat ajar, dan soal telah dihapus.',
      );
    }
  }

  function navigateTo(nextView: AppView) {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const hasUploadedData =
    workspace.books.length > 0 ||
    workspace.chapters.length > 0 ||
    workspace.mediaList.length > 0 ||
    workspace.quizzes.length > 0 ||
    workspace.studentResults.length > 0 ||
    workspace.activityLogs.length > 0;

  const lessonPlans = workspace.mediaList.filter((m) => m.mediaType === 'rpp');
  const atpList = workspace.mediaList.filter((m) => m.mediaType === 'atp');
  const protaList = workspace.mediaList.filter((m) => m.mediaType === 'prota');
  const prosemList = workspace.mediaList.filter((m) => m.mediaType === 'prosem');
  const analisisCpList = workspace.mediaList.filter((m) => m.mediaType === 'analisis_cp');
  const tpList = workspace.mediaList.filter((m) => m.mediaType === 'tujuan_pembelajaran');

  return (
    <>
    <div id="app-shell-root" className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 glass-panel-strong border-r border-slate-200/80 z-30 no-print">
        <div className="px-6 py-5 border-b border-slate-200/70">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-[#0F52BA] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 text-[#FFC107]" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base tracking-tight text-[#0F52BA] block leading-none">
                BUKUCERDAS AI
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Media Belajar Otomatis
              </span>
            </div>
          </button>
        </div>

        <nav aria-label="Navigasi Utama" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F52BA] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-[#0F52BA]/8 hover:text-[#0F52BA]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FFC107]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Auth Footer */}
        <div className="p-4 border-t border-slate-200/70 space-y-2.5">
          {firebaseUser ? (
            <div className="space-y-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {userProfile?.nama || firebaseUser.displayName || 'Guru'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{firebaseUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-red-300 hover:text-red-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar Akun
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#FFC107]" />
              Masuk dengan Google
            </button>
          )}
          <div className="pt-2.5 border-t border-slate-200/70 text-center">
            <p className="text-[11px] text-slate-500 leading-tight">
              Pembuat Aplikasi{' '}
              <span className="font-bold text-[#0F52BA]">@basir88</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 print-reset-layout flex flex-col min-w-0">
        {/* Compact Top Header (<= 15% mobile height cap) */}
        <header className="sticky top-0 z-20 h-14 px-3 sm:px-8 glass-panel-strong border-b border-slate-200/80 flex items-center justify-between gap-2 sm:gap-4 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden font-display font-extrabold text-sm text-[#0F52BA] truncate">
              BUKUCERDAS AI
            </span>
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
              <span>BUKUCERDAS AI</span>
              <span aria-hidden="true">/</span>
              <span className="font-bold text-slate-900">{VIEW_TITLES[view]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={!hasUploadedData || isClearingAll}
              aria-label="Kosongkan Data"
              title={
                hasUploadedData
                  ? 'Kosongkan semua buku yang diunggah dan hasil generate'
                  : 'Belum ada data unggahan untuk dikosongkan'
              }
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl border border-red-200 bg-red-50/80 text-red-700 text-xs font-bold hover:bg-red-100 hover:border-red-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kosongkan Data</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('upload')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-[#0F52BA] text-white text-xs font-bold hover:bg-[#0A3C8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#FFC107]" />
              <span className="hidden sm:inline">Upload Buku Baru</span>
              <span className="sm:hidden">Upload</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex no-print">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[82vw] bg-white h-full shadow-2xl flex flex-col">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display font-extrabold text-base text-[#0F52BA]">
                  BUKUCERDAS AI
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav aria-label="Menu Mobile" className="flex-1 p-3 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = view === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold cursor-pointer ${
                        active ? 'bg-[#0F52BA] text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-slate-200">
                {firebaseUser ? (
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="w-full py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    Keluar ({firebaseUser.email})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleGoogleSignIn()}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                  >
                    Masuk dengan Google
                  </button>
                )}
                <div className="pt-3 mt-3 border-t border-slate-200/80 text-center">
                  <p className="text-[11px] text-slate-500 leading-tight">
                    Pembuat Aplikasi{' '}
                    <span className="font-bold text-[#0F52BA]">@basir88</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main View Canvas */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              books={workspace.books}
              chapters={workspace.chapters}
              mediaList={workspace.mediaList}
              quizzes={workspace.quizzes}
              studentResults={workspace.studentResults}
              activityLogs={workspace.activityLogs}
              onGoUpload={() => navigateTo('upload')}
              onSelectBook={(bookId) => {
                setSelectedBookId(bookId);
                navigateTo('analysis');
              }}
              onOpenStudioForBook={(bookId) => {
                setSelectedBookId(bookId);
                navigateTo('studio');
              }}
              onDeleteBook={(bookId) => void handleDeleteBook(bookId)}
            />
          )}

          {view === 'upload' && (
            <UploadBookView
              maxPdfSizeMb={workspace.appConfig?.maxPdfSizeMb ?? DEFAULT_APP_CONFIG.maxPdfSizeMb}
              onAnalysisComplete={handleAnalysisComplete}
              onNotify={notify}
            />
          )}

          {view === 'analysis' && (
            <BookAnalysisView
              books={workspace.books}
              selectedBookId={selectedBookId}
              chapters={workspace.chapters}
              onSelectBook={(bookId) => setSelectedBookId(bookId)}
              onGenerateMedia={(bookId, chapterIds) => {
                setSelectedBookId(bookId);
                setSelectedChapterIds(chapterIds);
                navigateTo('studio');
              }}
              onOpenLessonPlanner={(bookId, chapterId) => {
                setSelectedBookId(bookId);
                setSelectedChapterIds([chapterId]);
                navigateTo('lesson_planner');
              }}
              onOpenQuestionGenerator={(bookId, chapterId) => {
                setSelectedBookId(bookId);
                setSelectedChapterIds([chapterId]);
                navigateTo('questions');
              }}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'studio' && (
            <MediaStudioView
              books={workspace.books}
              chapters={workspace.chapters}
              mediaList={workspace.mediaList}
              selectedBookId={selectedBookId}
              selectedChapterIds={selectedChapterIds}
              activeMediaId={activeMediaId}
              onSelectBook={(bookId) => {
                setSelectedBookId(bookId);
                setSelectedChapterIds([]);
                setActiveMediaId(null);
              }}
              onChangeChapters={setSelectedChapterIds}
              onSelectMedia={setActiveMediaId}
              onGenerateMedia={handleGenerateMedia}
              onUpdateMedia={handleUpdateMedia}
              onRecordQuizResult={handleRecordQuizResult}
              onOpenPrintPreview={setPrintDoc}
              onGoUpload={() => navigateTo('upload')}
              onNotify={notify}
            />
          )}

          {view === 'lesson_planner' && (
            <LessonPlannerView
              books={workspace.books}
              chapters={workspace.chapters}
              lessonPlans={lessonPlans}
              selectedBookId={selectedBookId}
              selectedChapterId={selectedChapterIds[0] ?? null}
              currentUserName={userProfile?.nama ?? ''}
              onGenerateLessonPlan={async (book, chapter, rppMeta) => {
                await handleGenerateMedia(book, [chapter], 'rpp', { rppMeta });
              }}
              onUpdateLessonPlan={handleUpdateMedia}
              onOpenPrintPreview={setPrintDoc}
              onNotify={notify}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'atp' && (
            <AtpView
              books={workspace.books}
              chapters={workspace.chapters}
              atpList={atpList}
              selectedBookId={selectedBookId}
              currentUserName={userProfile?.nama ?? ''}
              onGenerateAtp={async (book, targetChapters, atpMeta) => {
                await handleGenerateMedia(book, targetChapters, 'atp', { atpMeta });
              }}
              onUpdateAtp={handleUpdateMedia}
              onOpenPrintPreview={setPrintDoc}
              onNotify={notify}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'prota' && (
            <ProtaView
              books={workspace.books}
              chapters={workspace.chapters}
              protaList={protaList}
              selectedBookId={selectedBookId}
              currentUserName={userProfile?.nama ?? ''}
              onGenerateProta={async (book, targetChapters, protaMeta) => {
                await handleGenerateMedia(book, targetChapters, 'prota', { protaMeta });
              }}
              onUpdateProta={handleUpdateMedia}
              onOpenPrintPreview={setPrintDoc}
              onNotify={notify}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'prosem' && (
            <ProsemView
              books={workspace.books}
              chapters={workspace.chapters}
              prosemList={prosemList}
              selectedBookId={selectedBookId}
              currentUserName={userProfile?.nama ?? ''}
              onGenerateProsem={async (book, targetChapters, prosemMeta) => {
                await handleGenerateMedia(book, targetChapters, 'prosem', { prosemMeta });
              }}
              onUpdateProsem={handleUpdateMedia}
              onOpenPrintPreview={setPrintDoc}
              onNotify={notify}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'analisis_cp' && (
            <AnalisisCpView
              books={workspace.books}
              chapters={workspace.chapters}
              analisisCpList={analisisCpList}
              selectedBookId={selectedBookId}
              currentUserName={userProfile?.nama ?? ''}
              onGenerateAnalisisCp={async (book, targetChapters, analisisCpMeta) => {
                await handleGenerateMedia(book, targetChapters, 'analisis_cp', { analisisCpMeta });
              }}
              onUpdateAnalisisCp={handleUpdateMedia}
              onOpenPrintPreview={setPrintDoc}
              onNotify={notify}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'tujuan_pembelajaran' && (
            <TujuanPembelajaranView
              books={workspace.books}
              chapters={workspace.chapters}
              tpList={tpList}
              selectedBookId={selectedBookId}
              currentUserName={userProfile?.nama ?? ''}
              onGenerateTp={async (book, targetChapters, tujuanPembelajaranMeta) => {
                await handleGenerateMedia(book, targetChapters, 'tujuan_pembelajaran', {
                  tujuanPembelajaranMeta,
                });
              }}
              onUpdateTp={handleUpdateMedia}
              onOpenPrintPreview={setPrintDoc}
              onNotify={notify}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'questions' && (
            <QuestionGeneratorView
              books={workspace.books}
              chapters={workspace.chapters}
              quizzes={workspace.quizzes}
              selectedBookId={selectedBookId}
              selectedChapterId={selectedChapterIds[0] ?? null}
              onGenerateQuiz={handleGenerateQuiz}
              onOpenPrintPreview={setPrintDoc}
              onGoUpload={() => navigateTo('upload')}
            />
          )}

          {view === 'admin' && (
            <AdminPanelView
              currentUser={userProfile}
              users={workspace.users}
              books={workspace.books}
              mediaList={workspace.mediaList}
              quizzes={workspace.quizzes}
              studentResults={workspace.studentResults}
              appConfig={workspace.appConfig ?? DEFAULT_APP_CONFIG}
              geminiConfigured={geminiConfigured}
              onSaveAppConfig={handleSaveAppConfig}
              onNotify={notify}
            />
          )}
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-slate-200/70 text-center text-xs text-slate-500 no-print">
          BUKUCERDAS AI · Pembuat Aplikasi{' '}
          <span className="font-bold text-[#0F52BA]">@basir88</span>
        </footer>
      </div>

      <ToastBar
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
    <PrintPreviewModal
      document={printDoc}
      onClose={() => setPrintDoc(null)}
      onNotify={notify}
    />

    {confirmClearOpen && (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-clear-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs no-print"
      >
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="confirm-clear-title"
                className="font-display font-bold text-base text-slate-900"
              >
                Kosongkan Semua Data Unggahan?
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Tindakan ini akan menghapus seluruh buku PDF yang sudah diunggah beserta hasil
                analisis bab, perangkat ajar (CP, TP, ATP, PROTA, PROSEM, RPP), studio media, dan
                paket soal sehingga aplikasi kembali kosong seperti awal.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 grid grid-cols-2 gap-y-1.5 gap-x-4">
            <span>
              Buku PDF: <strong className="text-slate-900">{workspace.books.length}</strong>
            </span>
            <span>
              Bab Teranalisis:{' '}
              <strong className="text-slate-900">{workspace.chapters.length}</strong>
            </span>
            <span>
              Perangkat & Media:{' '}
              <strong className="text-slate-900">{workspace.mediaList.length}</strong>
            </span>
            <span>
              Paket Soal: <strong className="text-slate-900">{workspace.quizzes.length}</strong>
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              disabled={isClearingAll}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => void handleClearAllUploadedData()}
              disabled={isClearingAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {isClearingAll ? 'Mengosongkan...' : 'Ya, Kosongkan Semua'}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
