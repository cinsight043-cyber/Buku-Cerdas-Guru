import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import type {
  ActivityLogRecord,
  AppConfigRecord,
  BookRecord,
  ChapterRecord,
  LearningMediaRecord,
  QuizRecord,
  StudentResultRecord,
  UserProfile,
} from '../types';
import { generateSafeId, sanitizeTextForBlueprint } from '../utils/eduLogic';

const LOCAL_KEY = 'bukucerdas_ai_workspace_v1';
const ADMIN_EMAIL = 'cinsight043@gmail.com';

export interface WorkspaceSnapshot {
  books: BookRecord[];
  chapters: ChapterRecord[];
  mediaList: LearningMediaRecord[];
  quizzes: QuizRecord[];
  studentResults: StudentResultRecord[];
  activityLogs: ActivityLogRecord[];
  users: UserProfile[];
  appConfig: AppConfigRecord;
}

export const DEFAULT_APP_CONFIG: AppConfigRecord = {
  configId: 'global',
  maxPdfSizeMb: 25,
  subjectCategories: [
    'IPAS',
    'Matematika',
    'Bahasa Indonesia',
    'Pendidikan Pancasila',
    'Bahasa Inggris',
    'IPA',
    'IPS',
    'Informatika',
    'Sejarah',
    'Biologi',
    'Fisika',
    'Kimia',
  ],
  updatedAt: new Date().toISOString(),
};

function toIsoDate(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function loadLocalWorkspace(): WorkspaceSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) {
      return {
        books: [],
        chapters: [],
        mediaList: [],
        quizzes: [],
        studentResults: [],
        activityLogs: [],
        users: [],
        appConfig: DEFAULT_APP_CONFIG,
      };
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    return {
      books: Array.isArray(parsed.books) ? parsed.books : [],
      chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
      mediaList: Array.isArray(parsed.mediaList) ? parsed.mediaList : [],
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : [],
      studentResults: Array.isArray(parsed.studentResults) ? parsed.studentResults : [],
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      appConfig: parsed.appConfig ?? DEFAULT_APP_CONFIG,
    };
  } catch {
    return {
      books: [],
      chapters: [],
      mediaList: [],
      quizzes: [],
      studentResults: [],
      activityLogs: [],
      users: [],
      appConfig: DEFAULT_APP_CONFIG,
    };
  }
}

export function saveLocalWorkspace(snapshot: WorkspaceSnapshot): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors in local preview
  }
}

export async function ensureUserProfileInFirestore(
  uid: string,
  displayName: string,
  email: string,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        userId: String(data.userId ?? uid),
        nama: String(data.nama ?? displayName),
        email: String(data.email ?? email),
        role: (data.role as UserProfile['role']) ?? 'guru',
        createdAt: toIsoDate(data.createdAt),
      };
    }

    const isDefaultAdmin = email.toLowerCase() === ADMIN_EMAIL;
    const role: UserProfile['role'] = isDefaultAdmin ? 'admin' : 'guru';
    const nama = sanitizeTextForBlueprint(displayName || email.split('@')[0] || 'Guru', 120);
    const cleanEmail = sanitizeTextForBlueprint(email, 160);

    await setDoc(ref, {
      userId: uid,
      nama,
      email: cleanEmail,
      role,
      createdAt: serverTimestamp(),
    });

    return {
      userId: uid,
      nama,
      email: cleanEmail,
      role,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadFirestoreWorkspace(
  uid: string,
  isAdminUser: boolean,
): Promise<WorkspaceSnapshot> {
  try {
    const booksQ = isAdminUser
      ? query(collection(db, 'books'), limit(50))
      : query(collection(db, 'books'), where('userId', '==', uid), limit(50));
    const chaptersQ = isAdminUser
      ? query(collection(db, 'chapters'), limit(100))
      : query(collection(db, 'chapters'), where('userId', '==', uid), limit(100));
    const mediaQ = isAdminUser
      ? query(collection(db, 'learning_media'), limit(100))
      : query(collection(db, 'learning_media'), where('userId', '==', uid), limit(100));
    const quizzesQ = isAdminUser
      ? query(collection(db, 'quizzes'), limit(50))
      : query(collection(db, 'quizzes'), where('userId', '==', uid), limit(50));
    const resultsQ = isAdminUser
      ? query(collection(db, 'student_results'), limit(50))
      : query(collection(db, 'student_results'), where('userId', '==', uid), limit(50));
    const logsQ = isAdminUser
      ? query(collection(db, 'activity_logs'), limit(40))
      : query(collection(db, 'activity_logs'), where('userId', '==', uid), limit(40));

    const [booksSnap, chaptersSnap, mediaSnap, quizzesSnap, resultsSnap, logsSnap] =
      await Promise.all([
        getDocs(booksQ),
        getDocs(chaptersQ),
        getDocs(mediaQ),
        getDocs(quizzesQ),
        getDocs(resultsQ),
        getDocs(logsQ),
      ]);

    let users: UserProfile[] = [];
    if (isAdminUser) {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(50)));
      users = usersSnap.docs.map((d) => {
        const data = d.data();
        return {
          userId: String(data.userId ?? d.id),
          nama: String(data.nama ?? ''),
          email: String(data.email ?? ''),
          role: (data.role as UserProfile['role']) ?? 'guru',
          createdAt: toIsoDate(data.createdAt),
        };
      });
    }

    let appConfig = DEFAULT_APP_CONFIG;
    try {
      const cfgSnap = await getDoc(doc(db, 'app_config', 'global'));
      if (cfgSnap.exists()) {
        const d = cfgSnap.data();
        appConfig = {
          configId: 'global',
          maxPdfSizeMb: Number(d.maxPdfSizeMb ?? 25),
          subjectCategories: Array.isArray(d.subjectCategories)
            ? d.subjectCategories.map(String)
            : DEFAULT_APP_CONFIG.subjectCategories,
          updatedAt: toIsoDate(d.updatedAt),
        };
      }
    } catch {
      // Fall back to default app config if not yet initialized
    }

    const books: BookRecord[] = booksSnap.docs.map((d) => {
      const data = d.data();
      return {
        bookId: String(data.bookId ?? d.id),
        userId: String(data.userId ?? uid),
        title: String(data.title ?? ''),
        subject: String(data.subject ?? ''),
        grade: String(data.grade ?? ''),
        phase: String(data.phase ?? ''),
        fileName: String(data.fileName ?? ''),
        fileSize: Number(data.fileSize ?? 0),
        fileUrl: String(data.fileUrl ?? ''),
        totalPages: Number(data.totalPages ?? 1),
        analysisStatus: (data.analysisStatus as BookRecord['analysisStatus']) ?? 'completed',
        tableOfContents: Array.isArray(data.tableOfContents)
          ? data.tableOfContents.map(String)
          : [],
        createdAt: toIsoDate(data.createdAt),
        updatedAt: data.updatedAt ? toIsoDate(data.updatedAt) : undefined,
      };
    });

    const chapters: ChapterRecord[] = chaptersSnap.docs.map((d) => {
      const data = d.data();
      return {
        chapterId: String(data.chapterId ?? d.id),
        bookId: String(data.bookId ?? ''),
        userId: String(data.userId ?? uid),
        chapterNumber: Number(data.chapterNumber ?? 1),
        title: String(data.title ?? ''),
        summary: String(data.summary ?? ''),
        learningObjectives: Array.isArray(data.learningObjectives)
          ? data.learningObjectives.map(String)
          : [],
        subchapters: Array.isArray(data.subchapters) ? data.subchapters : [],
        keyConcepts: Array.isArray(data.keyConcepts) ? data.keyConcepts : [],
        exampleProblems: Array.isArray(data.exampleProblems) ? data.exampleProblems : [],
        practiceExercises: Array.isArray(data.practiceExercises) ? data.practiceExercises : [],
        tablesAndIllustrations: Array.isArray(data.tablesAndIllustrations)
          ? data.tablesAndIllustrations
          : [],
        sourcePages: String(data.sourcePages ?? ''),
        createdAt: toIsoDate(data.createdAt),
      };
    });

    const mediaList: LearningMediaRecord[] = mediaSnap.docs.map((d) => {
      const data = d.data();
      return {
        mediaId: String(data.mediaId ?? d.id),
        bookId: String(data.bookId ?? ''),
        chapterId: String(data.chapterId ?? ''),
        userId: String(data.userId ?? uid),
        mediaType: data.mediaType as LearningMediaRecord['mediaType'],
        title: String(data.title ?? ''),
        content: (data.content as Record<string, unknown>) ?? {},
        sourceReferences: Array.isArray(data.sourceReferences)
          ? data.sourceReferences.map(String)
          : [],
        isShared: Boolean(data.isShared),
        createdAt: toIsoDate(data.createdAt),
        updatedAt: data.updatedAt ? toIsoDate(data.updatedAt) : undefined,
      };
    });

    const quizzes: QuizRecord[] = quizzesSnap.docs.map((d) => {
      const data = d.data();
      return {
        quizId: String(data.quizId ?? d.id),
        bookId: String(data.bookId ?? ''),
        chapterId: String(data.chapterId ?? ''),
        userId: String(data.userId ?? uid),
        title: String(data.title ?? ''),
        difficulty: (data.difficulty as QuizRecord['difficulty']) ?? 'sedang',
        cognitiveLevel: String(data.cognitiveLevel ?? 'C2'),
        questions: Array.isArray(data.questions) ? data.questions : [],
        answerKeys: Array.isArray(data.answerKeys) ? data.answerKeys.map(String) : [],
        explanations: Array.isArray(data.explanations) ? data.explanations.map(String) : [],
        sourceReferences: Array.isArray(data.sourceReferences)
          ? data.sourceReferences.map(String)
          : [],
        createdAt: toIsoDate(data.createdAt),
      };
    });

    const studentResults: StudentResultRecord[] = resultsSnap.docs.map((d) => {
      const data = d.data();
      return {
        resultId: String(data.resultId ?? d.id),
        userId: String(data.userId ?? uid),
        studentName: String(data.studentName ?? 'Siswa'),
        quizId: String(data.quizId ?? ''),
        bookId: String(data.bookId ?? ''),
        chapterId: String(data.chapterId ?? ''),
        score: Number(data.score ?? 0),
        totalQuestions: Number(data.totalQuestions ?? 1),
        correctAnswers: Number(data.correctAnswers ?? 0),
        completedAt: toIsoDate(data.completedAt),
      };
    });

    const activityLogs: ActivityLogRecord[] = logsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          logId: String(data.logId ?? d.id),
          userId: String(data.userId ?? uid),
          action: String(data.action ?? ''),
          targetTitle: String(data.targetTitle ?? ''),
          createdAt: toIsoDate(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      books: books.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      chapters: chapters.sort((a, b) => a.chapterNumber - b.chapterNumber),
      mediaList: mediaList.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      quizzes: quizzes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      studentResults: studentResults.sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
      activityLogs,
      users,
      appConfig,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'workspace');
  }
}

export async function persistBookAndChapters(
  book: BookRecord,
  chapters: ChapterRecord[],
): Promise<void> {
  if (!auth.currentUser) return;
  const uid = auth.currentUser.uid;
  try {
    await setDoc(doc(db, 'books', book.bookId), {
      bookId: book.bookId,
      userId: uid,
      title: sanitizeTextForBlueprint(book.title, 240),
      subject: sanitizeTextForBlueprint(book.subject, 120),
      grade: sanitizeTextForBlueprint(book.grade, 80),
      phase: sanitizeTextForBlueprint(book.phase || 'Tidak ditemukan dalam dokumen', 80),
      fileName: sanitizeTextForBlueprint(book.fileName, 240),
      fileSize: book.fileSize,
      fileUrl: sanitizeTextForBlueprint(book.fileUrl || '', 500),
      totalPages: Math.max(1, Math.min(2000, book.totalPages)),
      analysisStatus: book.analysisStatus,
      tableOfContents: book.tableOfContents.slice(0, 100).map((t) => sanitizeTextForBlueprint(t, 200)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `books/${book.bookId}`);
  }

  for (const ch of chapters) {
    try {
      await setDoc(doc(db, 'chapters', ch.chapterId), {
        chapterId: ch.chapterId,
        bookId: book.bookId,
        userId: uid,
        chapterNumber: ch.chapterNumber,
        title: sanitizeTextForBlueprint(ch.title, 240),
        summary: sanitizeTextForBlueprint(ch.summary, 6000),
        learningObjectives: ch.learningObjectives.slice(0, 30).map((o) => sanitizeTextForBlueprint(o, 400)),
        subchapters: ch.subchapters.slice(0, 40),
        keyConcepts: ch.keyConcepts.slice(0, 40),
        exampleProblems: ch.exampleProblems.slice(0, 30),
        practiceExercises: ch.practiceExercises.slice(0, 40),
        tablesAndIllustrations: ch.tablesAndIllustrations.slice(0, 30),
        sourcePages: sanitizeTextForBlueprint(ch.sourcePages || 'Hal. 1', 120),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chapters/${ch.chapterId}`);
    }
  }
}

export async function persistLearningMedia(media: LearningMediaRecord): Promise<void> {
  if (!auth.currentUser) return;
  const uid = auth.currentUser.uid;
  try {
    await setDoc(doc(db, 'learning_media', media.mediaId), {
      mediaId: media.mediaId,
      bookId: media.bookId,
      chapterId: media.chapterId,
      userId: uid,
      mediaType: media.mediaType,
      title: sanitizeTextForBlueprint(media.title, 240),
      content: media.content,
      sourceReferences: media.sourceReferences.slice(0, 50).map((r) => sanitizeTextForBlueprint(r, 120)),
      isShared: Boolean(media.isShared),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `learning_media/${media.mediaId}`);
  }
}

export async function updateLearningMediaInFirestore(
  mediaId: string,
  updates: { title: string; content: Record<string, unknown>; isShared: boolean },
): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await updateDoc(doc(db, 'learning_media', mediaId), {
      title: sanitizeTextForBlueprint(updates.title, 240),
      content: updates.content,
      isShared: updates.isShared,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `learning_media/${mediaId}`);
  }
}

export async function persistQuizRecord(quiz: QuizRecord): Promise<void> {
  if (!auth.currentUser) return;
  const uid = auth.currentUser.uid;
  try {
    await setDoc(doc(db, 'quizzes', quiz.quizId), {
      quizId: quiz.quizId,
      bookId: quiz.bookId,
      chapterId: quiz.chapterId,
      userId: uid,
      title: sanitizeTextForBlueprint(quiz.title, 240),
      difficulty: quiz.difficulty,
      cognitiveLevel: sanitizeTextForBlueprint(quiz.cognitiveLevel, 80),
      questions: quiz.questions.slice(0, 50),
      answerKeys: quiz.answerKeys.slice(0, 50),
      explanations: quiz.explanations.slice(0, 50),
      sourceReferences: quiz.sourceReferences.slice(0, 50),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `quizzes/${quiz.quizId}`);
  }
}

export async function persistStudentResult(result: StudentResultRecord): Promise<void> {
  if (!auth.currentUser) return;
  const uid = auth.currentUser.uid;
  try {
    await setDoc(doc(db, 'student_results', result.resultId), {
      resultId: result.resultId,
      userId: uid,
      studentName: sanitizeTextForBlueprint(result.studentName, 120),
      quizId: result.quizId,
      bookId: result.bookId,
      chapterId: result.chapterId,
      score: Math.max(0, Math.min(100, result.score)),
      totalQuestions: Math.max(1, Math.min(100, result.totalQuestions)),
      correctAnswers: Math.max(0, Math.min(100, result.correctAnswers)),
      completedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `student_results/${result.resultId}`);
  }
}

export async function persistActivityLog(action: string, targetTitle: string): Promise<ActivityLogRecord> {
  const uid = auth.currentUser?.uid ?? 'local_user';
  const log: ActivityLogRecord = {
    logId: generateSafeId('log'),
    userId: uid,
    action: sanitizeTextForBlueprint(action, 120),
    targetTitle: sanitizeTextForBlueprint(targetTitle, 240),
    createdAt: new Date().toISOString(),
  };

  if (auth.currentUser) {
    try {
      await setDoc(doc(db, 'activity_logs', log.logId), {
        logId: log.logId,
        userId: uid,
        action: log.action,
        targetTitle: log.targetTitle,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `activity_logs/${log.logId}`);
    }
  }
  return log;
}

export async function persistAppConfig(config: AppConfigRecord): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await setDoc(doc(db, 'app_config', 'global'), {
      configId: 'global',
      maxPdfSizeMb: Math.max(1, Math.min(50, config.maxPdfSizeMb)),
      subjectCategories: config.subjectCategories.slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'app_config/global');
  }
}

export async function deleteBookFromFirestore(bookId: string): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `books/${bookId}`);
  }
}

export function clearLocalWorkspace(
  preservedConfig: AppConfigRecord = DEFAULT_APP_CONFIG,
  preservedUsers: UserProfile[] = [],
): WorkspaceSnapshot {
  const emptySnapshot: WorkspaceSnapshot = {
    books: [],
    chapters: [],
    mediaList: [],
    quizzes: [],
    studentResults: [],
    activityLogs: [],
    users: preservedUsers,
    appConfig: preservedConfig,
  };
  try {
    localStorage.removeItem(LOCAL_KEY);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(emptySnapshot));
  } catch {
    // Ignore storage errors in restricted environments
  }
  return emptySnapshot;
}

export async function clearAllUploadedDataFromFirestore(
  snapshot: WorkspaceSnapshot,
): Promise<void> {
  if (!auth.currentUser) return;
  const deletions: Array<Promise<void>> = [];

  const queueDelete = (collectionName: string, docId: string) => {
    if (!docId) return;
    deletions.push(
      deleteDoc(doc(db, collectionName, docId)).catch((err) => {
        console.warn(`Skip delete ${collectionName}/${docId}:`, err);
      }),
    );
  };

  for (const ch of snapshot.chapters) queueDelete('chapters', ch.chapterId);
  for (const m of snapshot.mediaList) queueDelete('learning_media', m.mediaId);
  for (const q of snapshot.quizzes) queueDelete('quizzes', q.quizId);
  for (const r of snapshot.studentResults) queueDelete('student_results', r.resultId);
  for (const l of snapshot.activityLogs) queueDelete('activity_logs', l.logId);
  for (const b of snapshot.books) queueDelete('books', b.bookId);

  await Promise.all(deletions);
}
