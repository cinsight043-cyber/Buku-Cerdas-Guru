export type UserRole = 'guru' | 'siswa' | 'admin';

export interface UserProfile {
  userId: string;
  nama: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type AnalysisStatus = 'analyzing' | 'completed' | 'failed';

export interface BookRecord {
  bookId: string;
  userId: string;
  title: string;
  subject: string;
  grade: string;
  phase: string;
  fileName: string;
  fileSize: number;
  fileUrl: string;
  totalPages: number;
  analysisStatus: AnalysisStatus;
  tableOfContents: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface SubchapterItem {
  title: string;
  summary: string;
  sourcePages: string;
}

export interface KeyConceptItem {
  term: string;
  definition: string;
  sourcePage: string;
}

export interface ExampleProblemItem {
  question: string;
  solution: string;
  sourcePage: string;
}

export interface PracticeExerciseItem {
  prompt: string;
  sourcePage: string;
}

export interface VisualReferenceItem {
  title: string;
  type: 'tabel' | 'ilustrasi' | 'diagram';
  description: string;
  sourcePage: string;
}

export interface ChapterRecord {
  chapterId: string;
  bookId: string;
  userId: string;
  chapterNumber: number;
  title: string;
  summary: string;
  learningObjectives: string[];
  subchapters: SubchapterItem[];
  keyConcepts: KeyConceptItem[];
  exampleProblems: ExampleProblemItem[];
  practiceExercises: PracticeExerciseItem[];
  tablesAndIllustrations: VisualReferenceItem[];
  sourcePages: string;
  createdAt: string;
}

export type MediaType =
  | 'materi'
  | 'presentasi'
  | 'infografis'
  | 'kuis'
  | 'flashcard'
  | 'peta_konsep'
  | 'lkpd'
  | 'permainan'
  | 'rpp'
  | 'atp'
  | 'prota'
  | 'prosem'
  | 'analisis_cp'
  | 'tujuan_pembelajaran'
  | 'visual';

export interface InteractiveLessonContent {
  judul: string;
  tujuanPembelajaran: string[];
  penjelasanMateri: Array<{
    subjudul: string;
    isiDariBuku: string;
    penjelasanTambahanAi?: string;
    referensiHalaman: string;
  }>;
  poinPenting: string[];
  contohKehidupanSehariHari: Array<{
    judul: string;
    deskripsi: string;
    sumber: 'buku' | 'tambahan_ai';
  }>;
  ilustrasiPendukung: {
    judul: string;
    deskripsiVisual: string;
    labelKonsep: string[];
  };
  rangkuman: string;
  refleksiPembelajaran: string[];
}

export interface PresentationSlide {
  slideNumber: number;
  category:
    | 'pembuka'
    | 'tujuan'
    | 'materi'
    | 'ilustrasi'
    | 'contoh'
    | 'rangkuman'
    | 'evaluasi';
  title: string;
  subtitle?: string;
  bullets: string[];
  visualHint: string;
  teacherNotes: string;
  sourcePage: string;
  isAiAddition?: boolean;
}

export interface PresentationContent {
  deckTitle: string;
  targetAudience: string;
  slides: PresentationSlide[];
}

export interface InfographicContent {
  title: string;
  subtitle: string;
  summary: string;
  keyFacts: Array<{
    label: string;
    value: string;
    detail: string;
    sourcePage: string;
  }>;
  processSteps: Array<{
    stepNumber: number;
    title: string;
    description: string;
  }>;
  visualConcept: {
    centralTheme: string;
    callouts: string[];
  };
}

export type QuizQuestionType =
  | 'pilihan_ganda'
  | 'benar_salah'
  | 'isian_singkat'
  | 'menjodohkan'
  | 'hots';

export interface QuizQuestionItem {
  id: string;
  type: QuizQuestionType;
  cognitiveLevel: string;
  difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
  question: string;
  options?: string[];
  matchingPairs?: Array<{ left: string; right: string }>;
  correctAnswer: string;
  explanation: string;
  sourceMaterial: string;
  sourcePage: string;
}

export interface QuizContent {
  title: string;
  instructions: string;
  questions: QuizQuestionItem[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  term: string;
  conceptCategory: string;
  sourcePage: string;
}

export interface FlashcardContent {
  deckTitle: string;
  cards: FlashcardItem[];
}

export interface ConceptMapBranch {
  id: string;
  title: string;
  relationLabel: string;
  color: string;
  sourcePage: string;
  subNodes: Array<{
    label: string;
    relation: string;
    detail: string;
  }>;
}

export interface ConceptMapContent {
  centralTopic: string;
  centralSummary: string;
  branches: ConceptMapBranch[];
}

export interface LkpdContent {
  title: string;
  subject: string;
  grade: string;
  petunjukPengerjaan: string[];
  tujuanAktivitas: string[];
  pertanyaanPemantik: string[];
  kegiatanEksplorasi: Array<{
    langkah: number;
    judul: string;
    instruksi: string;
    ruangJawaban: string;
    referensiHalaman: string;
  }>;
  aktivitasKelompok: {
    judul: string;
    mode: 'Individu' | 'Kelompok';
    tugas: string;
    produkDiharapkan: string;
  };
  refleksiSiswa: string[];
  rubrikPenilaian: Array<{
    kriteria: string;
    sangatBaik: string;
    baik: string;
    perluBimbingan: string;
  }>;
}

export interface EducationalGameContent {
  title: string;
  levelCount: number;
  quickQuiz: Array<{
    id: string;
    level: number;
    question: string;
    options: string[];
    correctIndex: number;
    sourcePage: string;
  }>;
  wordScramble: Array<{
    id: string;
    level: number;
    word: string;
    clue: string;
    sourcePage: string;
  }>;
  matchingGame: Array<{
    id: string;
    term: string;
    definition: string;
    sourcePage: string;
  }>;
  trueFalseSprint: Array<{
    id: string;
    statement: string;
    isTrue: boolean;
    explanation: string;
    sourcePage: string;
  }>;
  guessConcept: Array<{
    id: string;
    visualClues: string[];
    emojiIcon: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    sourcePage: string;
  }>;
}

export const DIMENSI_PROFIL_LULUSAN = [
  'Keimanan dan Ketakwaan terhadap Tuhan Yang Maha Esa',
  'Penalaran Kritis',
  'Kolaborasi',
  'Kesehatan',
  'Kewargaan',
  'Kreativitas',
  'Kemandirian',
  'Komunikasi',
] as const;

export type DimensiProfilLulusan = (typeof DIMENSI_PROFIL_LULUSAN)[number];

export const PRINSIP_PEMBELAJARAN_MENDALAM = [
  'Berkesadaran',
  'Bermakna',
  'Menggembirakan',
] as const;

export interface LessonPlanMetaOptions {
  namaSekolah?: string;
  namaPenyusun?: string;
  nipGuru?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  tempatTanggal?: string;
  semester?: string;
  alokasiWaktu?: string;
  tahunPelajaran?: string;
}

export interface DeepLearningPhase {
  prinsipPembelajaran: string[];
  deskripsiKegiatan: string;
  langkahKegiatan: string[];
  pengetahuanTerkait?: string;
  referensiHalaman?: string;
}

export interface LessonPlanPengesahan {
  tempatTanggal?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  namaGuru?: string;
  nipGuru?: string;
}

export interface LessonPlanContent {
  tema?: string;
  identitas: {
    namaSekolah?: string;
    namaPenyusun?: string;
    satuanPendidikan?: string;
    mataPelajaran: string;
    kelasFaseSemester?: string;
    kelasFase?: string;
    materiPokok?: string;
    alokasiWaktu: string;
    tahunPelajaran?: string;
    kerangka?: string;
  };
  identifikasi?: {
    dimensiProfilLulusan: string[];
    alasanPemilihan?: string;
  };
  desainPembelajaran?: {
    tujuanPembelajaran: string[];
    catatanSumberTujuan?: string;
    praktikPedagogis: string;
    kemitraanPembelajaran?: string;
    lingkunganPembelajaran: string;
    pemanfaatanDigital?: string;
  };
  pengalamanBelajar?: {
    gambaranUmum: string;
    jumlahPertemuan?: string;
    memahami: DeepLearningPhase;
    mengaplikasi: DeepLearningPhase;
    merefleksi: {
      prinsipPembelajaran: string[];
      evaluasiDanTindakLanjut: string[];
      pengelolaanBelajarMandiri: string[];
      referensiHalaman?: string;
    };
  };
  asesmenPembelajaran?: {
    ringkasan?: string;
    asesmenAwal?: string;
    assessmentAsLearning: string;
    assessmentForLearning: string;
    assessmentOfLearning: string;
    teknikDanInstrumen: string[];
  };
  pengesahan?: LessonPlanPengesahan;
  // Legacy fields retained as optional for backward compatibility with previously saved RPPs
  tujuanPembelajaran?: string[];
  catatanSumberTujuan?: string;
  kegiatanPendahuluan?: Array<{ langkah: string; durasi: string }>;
  kegiatanInti?: Array<{ fase: string; aktivitas: string; durasi: string; referensiHalaman: string }>;
  kegiatanPenutup?: Array<{ langkah: string; durasi: string }>;
  asesmen?: {
    formatif: string;
    sumatif: string;
    instrumen: string;
  };
  refleksiGuru?: string[];
}

export interface AtpMetaOptions {
  kop?: string;
  satuanPendidikan?: string;
  namaGuru?: string;
  nipGuru?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  tempatTanggal?: string;
  tahunPelajaran?: string;
  alokasiWaktu?: string;
}

export interface AtpRowItem {
  no?: number;
  kodeTp: string;
  elemenCp: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  kompetensi: string;
  profilPelajarPancasila: string;
  jp: number;
  semester?: 1 | 2;
  referensiHalaman?: string;
}

export interface AtpRekapRow {
  no: number;
  elemenCp: string;
  jumlahTp: number;
  jpSem1: number;
  jpSem2: number;
  totalJp: number;
}

export interface AtpContent {
  kop?: string;
  identitas: {
    satuanPendidikan?: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran?: string;
    namaGuru?: string;
    alokasiWaktu?: string;
  };
  alurUrutan?: Array<{
    kodeTp: string;
    ringkasan?: string;
  }>;
  tabelAtp: AtpRowItem[];
  rekapitulasi?: AtpRekapRow[];
  pengesahan?: LessonPlanPengesahan;
}

export interface ProtaMetaOptions {
  kop?: string;
  satuanPendidikan?: string;
  namaGuru?: string;
  nipGuru?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  tempatTanggal?: string;
  tahunPelajaran?: string;
  alokasiWaktu?: string;
  jpPerMinggu?: number;
}

export interface ProtaWeekRowItem {
  semester: 1 | 2;
  bulan: string;
  mingguKalender: number;
  tidakEfektif: number;
  efektif?: number;
  jp?: number;
  keterangan?: string;
}

export interface ProtaPlanRowItem {
  no?: number;
  kodeTp: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  elemenCp: string;
  alokasiJp: number;
  semester: 1 | 2;
  referensiHalaman?: string;
}

export interface ProtaContent {
  kop?: string;
  identitas: {
    satuanPendidikan?: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran?: string;
    alokasiWaktu?: string;
    jpPerMinggu?: number;
  };
  distribusiMinggu?: ProtaWeekRowItem[];
  rencanaProgram: ProtaPlanRowItem[];
  pengesahan?: LessonPlanPengesahan;
}

export type ProsemWeekCellStatus = '' | 'jp' | 'libur' | 'pts' | 'pas';

export interface ProsemWeekCell {
  status: ProsemWeekCellStatus;
  jp?: number;
  label?: string;
}

export interface ProsemMetaOptions {
  kop?: string;
  satuanPendidikan?: string;
  guruPengampu?: string;
  nipGuru?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  tempatTanggal?: string;
  tahunPelajaran?: string;
  semester?: 1 | 2;
  jpPerMinggu?: number;
}

export interface ProsemRowItem {
  no?: number;
  tujuanPembelajaran: string;
  jp: number;
  /** Map of month name (e.g. 'Juli') to 4 weekly entries (Minggu 1..4) */
  distribusiBulan?: Record<string, Array<ProsemWeekCell | string | number>>;
  keterangan?: string;
  referensiHalaman?: string;
}

export interface ProsemContent {
  kop?: string;
  identitas: {
    satuanPendidikan?: string;
    mataPelajaran: string;
    faseKelas: string;
    guruPengampu?: string;
    semester: 1 | 2;
    tahunPelajaran?: string;
  };
  daftarMateri: ProsemRowItem[];
  catatan?: string[];
  pengesahan?: LessonPlanPengesahan;
}

export interface AnalisisCpMetaOptions {
  kop?: string;
  satuanPendidikan?: string;
  namaGuru?: string;
  nipNuptk?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  tempatTanggal?: string;
  tahunPelajaran?: string;
}

export interface AnalisisCpRasionalItem {
  no?: number;
  uraian: string;
  deskripsi: string;
}

export interface AnalisisCpTujuanItem {
  no?: number;
  tujuan: string;
  indikatorUmum: string;
}

export interface AnalisisCpElemenItem {
  no?: number;
  elemen: string;
  deskripsiElemen: string;
  cakupanKontenUtama: string;
}

export interface AnalisisCpFaseItem {
  fase: string;
  capaianPembelajaran: string;
  kompetensiKunci: string;
  kontenMateriPokok: string;
}

export interface AnalisisCpKkoItem {
  no?: number;
  elemen: string;
  kkoArahTp: string;
}

export interface AnalisisCpProfilItem {
  no?: number;
  dimensiProfilLulusan: string;
  elemenTerkait: string;
  relevansi?: boolean | string;
}

export interface AnalisisCpContent {
  kop?: string;
  identitas: {
    satuanPendidikan?: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran?: string;
    namaGuru?: string;
    nipNuptk?: string;
  };
  rasionalMapel: AnalisisCpRasionalItem[];
  tujuanMapel: AnalisisCpTujuanItem[];
  karakteristikElemen: AnalisisCpElemenItem[];
  capaianFase: AnalisisCpFaseItem[];
  penjabaranKko: AnalisisCpKkoItem[];
  keterkaitanProfil: AnalisisCpProfilItem[];
  pengesahan?: LessonPlanPengesahan;
}

export interface TujuanPembelajaranMetaOptions {
  kop?: string;
  noDokumen?: string;
  revisi?: string;
  tglTerbit?: string;
  satuanPendidikan?: string;
  tahunPelajaran?: string;
  penyusun?: string;
  nipGuru?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  tempatTanggal?: string;
}

export interface TujuanPembelajaranElemenItem {
  kode: string;
  namaElemen: string;
  deskripsiCp: string;
}

export interface TujuanPembelajaranRowItem {
  no?: number;
  kodeTp: string;
  elemenCp: string;
  tujuanPembelajaran: string;
  aspekKompetensi: string;
  alokasiJp: number;
  referensiHalaman?: string;
}

export interface TujuanPembelajaranContent {
  kop?: string;
  dokumen?: {
    noDokumen?: string;
    revisi?: string;
    tglTerbit?: string;
  };
  identitas: {
    satuanPendidikan?: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran?: string;
    penyusun?: string;
    totalAlokasiWaktu?: string;
  };
  panduanKode?: {
    formatKode?: string;
    contohKode?: string;
    kodeMapel?: string;
  };
  elemenCp: TujuanPembelajaranElemenItem[];
  daftarTp: TujuanPembelajaranRowItem[];
  pengesahan?: LessonPlanPengesahan;
}

export interface VisualIllustrationContent {
  title: string;
  topic: string;
  styleVariant: 'diorama_3d' | 'diagram_alur' | 'kartu_konsep' | 'skema_sains';
  caption: string;
  educationalGoal: string;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
  };
  sceneElements: Array<{
    id: string;
    label: string;
    description: string;
    iconType: 'sun' | 'book' | 'atom' | 'leaf' | 'globe' | 'lightbulb' | 'gear' | 'wave' | 'star' | 'flask';
    x: number;
    y: number;
  }>;
  connections: Array<{
    fromId: string;
    toId: string;
    label: string;
  }>;
  sourcePage: string;
  isAiVisualIllustration: boolean;
}

export interface LearningMediaRecord {
  mediaId: string;
  bookId: string;
  chapterId: string;
  userId: string;
  mediaType: MediaType;
  title: string;
  content: Record<string, unknown>;
  sourceReferences: string[];
  isShared: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface QuizRecord {
  quizId: string;
  bookId: string;
  chapterId: string;
  userId: string;
  title: string;
  difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
  cognitiveLevel: string;
  questions: QuizQuestionItem[];
  answerKeys: string[];
  explanations: string[];
  sourceReferences: string[];
  createdAt: string;
}

export interface StudentResultRecord {
  resultId: string;
  userId: string;
  studentName: string;
  quizId: string;
  bookId: string;
  chapterId: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: string;
}

export interface AppConfigRecord {
  configId: string;
  maxPdfSizeMb: number;
  subjectCategories: string[];
  updatedAt: string;
}

export interface ActivityLogRecord {
  logId: string;
  userId: string;
  action: string;
  targetTitle: string;
  createdAt: string;
}

export type AppView =
  | 'dashboard'
  | 'upload'
  | 'analysis'
  | 'studio'
  | 'questions'
  | 'lesson_planner'
  | 'atp'
  | 'prota'
  | 'prosem'
  | 'analisis_cp'
  | 'tujuan_pembelajaran'
  | 'admin';
