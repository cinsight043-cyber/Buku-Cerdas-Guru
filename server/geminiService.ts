import { GoogleGenAI, Type } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import type {
  AnalisisCpMetaOptions,
  AtpMetaOptions,
  BookRecord,
  ChapterRecord,
  LessonPlanMetaOptions,
  MediaType,
  ProsemMetaOptions,
  ProtaMetaOptions,
  TujuanPembelajaranMetaOptions,
} from '../src/types.ts';

const MODEL_NAME = 'gemini-3.5-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY belum terkonfigurasi di server. Pastikan API key Gemini sudah diatur di panel Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('INVALID_ARGUMENT') ||
        attempt === maxRetries
      ) {
        throw error;
      }
      const baseDelay = 1200 * Math.pow(2, attempt);
      const jitter = Math.floor(Math.random() * 400);
      await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter));
    }
  }
  throw lastError;
}

export interface RawAnalyzedBook {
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
}

const BOOK_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Judul buku persis dari PDF atau Tidak ditemukan dalam dokumen.' },
    subject: { type: Type.STRING, description: 'Mata pelajaran atau Tidak ditemukan dalam dokumen.' },
    grade: { type: Type.STRING, description: 'Jenjang dan kelas (misal: Kelas V SD/MI) atau Tidak ditemukan dalam dokumen.' },
    phase: { type: Type.STRING, description: 'Fase Kurikulum Merdeka jika tercantum, atau Tidak ditemukan dalam dokumen.' },
    tableOfContents: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Daftar isi buku yang terdeteksi.',
    },
    chapters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          chapterNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          subchapters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                sourcePages: { type: Type.STRING },
              },
              required: ['title', 'summary', 'sourcePages'],
            },
          },
          keyConcepts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                definition: { type: Type.STRING },
                sourcePage: { type: Type.STRING },
              },
              required: ['term', 'definition', 'sourcePage'],
            },
          },
          exampleProblems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                solution: { type: Type.STRING },
                sourcePage: { type: Type.STRING },
              },
              required: ['question', 'solution', 'sourcePage'],
            },
          },
          practiceExercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                sourcePage: { type: Type.STRING },
              },
              required: ['prompt', 'sourcePage'],
            },
          },
          tablesAndIllustrations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                type: { type: Type.STRING },
                description: { type: Type.STRING },
                sourcePage: { type: Type.STRING },
              },
              required: ['title', 'type', 'description', 'sourcePage'],
            },
          },
          sourcePages: { type: Type.STRING },
        },
        required: [
          'chapterNumber',
          'title',
          'summary',
          'learningObjectives',
          'subchapters',
          'keyConcepts',
          'exampleProblems',
          'practiceExercises',
          'tablesAndIllustrations',
          'sourcePages',
        ],
      },
    },
  },
  required: ['title', 'subject', 'grade', 'phase', 'tableOfContents', 'chapters'],
};

async function slicePdfBuffer(pdfBuffer: Buffer, startIdx: number, endIdx: number): Promise<Buffer> {
  const srcDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const chunkDoc = await PDFDocument.create();
  const indices: number[] = [];
  for (let i = startIdx; i < endIdx && i < srcDoc.getPageCount(); i++) {
    indices.push(i);
  }
  const copied = await chunkDoc.copyPages(srcDoc, indices);
  for (const page of copied) {
    chunkDoc.addPage(page);
  }
  const bytes = await chunkDoc.save();
  return Buffer.from(bytes);
}

export async function analyzePdfWithGemini(
  pdfBuffer: Buffer,
  fileName: string,
  totalPages: number,
): Promise<RawAnalyzedBook> {
  const ai = getAiClient();

  // For very large PDFs (> 35 pages or > 10MB), analyze in progressive chunks to stay fast & reliable
  const needsChunking = totalPages > 35 || pdfBuffer.length > 10 * 1024 * 1024;
  const maxPagesPerChunk = 25;
  const maxChunks = 3; // Process up to first 75 pages progressively if massive

  if (!needsChunking) {
    return analyzeSinglePdfChunk(ai, pdfBuffer, fileName, 1, totalPages, totalPages);
  }

  const chunkResults: RawAnalyzedBook[] = [];
  const pagesToProcess = Math.min(totalPages, maxPagesPerChunk * maxChunks);
  for (let start = 0; start < pagesToProcess; start += maxPagesPerChunk) {
    const end = Math.min(start + maxPagesPerChunk, pagesToProcess);
    const chunkBuf = await slicePdfBuffer(pdfBuffer, start, end);
    const partial = await analyzeSinglePdfChunk(ai, chunkBuf, fileName, start + 1, end, totalPages);
    chunkResults.push(partial);
  }

  const first = chunkResults[0];
  const mergedChapters = chunkResults.flatMap((r) => r.chapters);
  const mergedToc = Array.from(new Set(chunkResults.flatMap((r) => r.tableOfContents)));

  return {
    title: first.title,
    subject: first.subject,
    grade: first.grade,
    phase: first.phase,
    tableOfContents: mergedToc.length > 0 ? mergedToc : ['Tidak ditemukan dalam dokumen'],
    chapters: mergedChapters.map((ch, idx) => ({ ...ch, chapterNumber: idx + 1 })),
  };
}

async function analyzeSinglePdfChunk(
  ai: GoogleGenAI,
  pdfBuffer: Buffer,
  fileName: string,
  startPage: number,
  endPage: number,
  totalPages: number,
): Promise<RawAnalyzedBook> {
  const base64Pdf = pdfBuffer.toString('base64');

  const prompt = `Anda adalah AI Book Analyzer profesional untuk platform pendidikan Indonesia BUKUCERDAS AI.
Bacalah dokumen PDF buku pelajaran terlampir ("${fileName}", halaman ${startPage} sampai ${endPage} dari total ${totalPages} halaman) secara cermat dan akurat.

ATURAN KETAT (GROUNDED GENERATION):
1. Semua informasi WAJIB bersumber langsung dari isi PDF terlampir. DILARANG mengarang materi, tujuan pembelajaran, contoh soal, atau nomor halaman palsu.
2. Jika suatu informasi (misalnya fase, kelas, tujuan pembelajaran, contoh soal) tidak tercantum dalam dokumen, isi teksnya persis dengan: "Tidak ditemukan dalam dokumen" (atau array ["Tidak ditemukan dalam dokumen"] jika daftar kosong).
3. Cantumkan referensi nomor halaman sumber yang nyata (sesuai halaman ${startPage}-${endPage} pada PDF ini, misal: "Hal. ${startPage}" atau "Hal. ${startPage}-${Math.min(startPage + 2, endPage)}").
4. Ekstrak struktur secara lengkap dalam Bahasa Indonesia yang jelas:
   - Judul buku, Mata pelajaran, Jenjang/Kelas, Fase (jika tersedia), Daftar Isi.
   - Daftar Bab dan Subbab beserta ringkasan materi inti, tujuan pembelajaran (jika tercantum), konsep penting + definisi, contoh soal + penyelesaian (jika ada), latihan soal (jika ada), serta tabel/ilustrasi/diagram relevan yang terdapat pada PDF.
5. Jika dokumen hanya terdiri dari 1-2 halaman atau tidak memiliki pembagian bab eksplisit, tetap susun minimal 1 bab terstruktur berdasarkan topik nyata yang terbaca dari PDF tersebut.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Pdf,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: BOOK_ANALYSIS_SCHEMA,
      },
    }),
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini tidak mengembalikan hasil analisis untuk dokumen PDF ini.');
  }

  const parsed = JSON.parse(rawText) as RawAnalyzedBook;
  if (!parsed.chapters || parsed.chapters.length === 0) {
    throw new Error('Tidak dapat mengekstrak struktur materi dari dokumen PDF. Pastikan PDF berisi teks atau halaman buku yang dapat dibaca.');
  }

  return parsed;
}

function buildGroundedContext(book: BookRecord, chapters: ChapterRecord[]): string {
  const chapterSummaries = chapters
    .map((ch) => {
      const subs = ch.subchapters
        .map((s) => `  - ${s.title} (${s.sourcePages}): ${s.summary}`)
        .join('\n');
      const concepts = ch.keyConcepts
        .map((c) => `  - ${c.term} (${c.sourcePage}): ${c.definition}`)
        .join('\n');
      const examples = ch.exampleProblems
        .map((e) => `  - Soal (${e.sourcePage}): ${e.question} | Solusi: ${e.solution}`)
        .join('\n');
      const exercises = ch.practiceExercises
        .map((e) => `  - Latihan (${e.sourcePage}): ${e.prompt}`)
        .join('\n');
      const visuals = ch.tablesAndIllustrations
        .map((v) => `  - [${v.type}] ${v.title} (${v.sourcePage}): ${v.description}`)
        .join('\n');

      return `BAB ${ch.chapterNumber}: ${ch.title} (Sumber: ${ch.sourcePages})
Tujuan Pembelajaran (dari buku): ${ch.learningObjectives.join('; ') || 'Tidak ditemukan dalam dokumen'}
Ringkasan Materi Buku: ${ch.summary}
Subbab:
${subs || '  - Tidak ditemukan dalam dokumen'}
Konsep Penting:
${concepts || '  - Tidak ditemukan dalam dokumen'}
Contoh Soal:
${examples || '  - Tidak ditemukan dalam dokumen'}
Latihan Soal:
${exercises || '  - Tidak ditemukan dalam dokumen'}
Tabel & Ilustrasi:
${visuals || '  - Tidak ditemukan dalam dokumen'}`;
    })
    .join('\n\n---\n\n');

  return `IDENTITAS BUKU SUMBER:
- Judul Buku: ${book.title}
- Mata Pelajaran: ${book.subject}
- Jenjang/Kelas: ${book.grade}
- Fase: ${book.phase || 'Tidak ditemukan dalam dokumen'}
- Total Halaman: ${book.totalPages}

KONTEN BAB YANG DIPILIH:
${chapterSummaries}`;
}

export async function generateLearningMediaWithGemini(
  book: BookRecord,
  chapters: ChapterRecord[],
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
): Promise<{ title: string; content: Record<string, unknown>; sourceReferences: string[] }> {
  const ai = getAiClient();
  const context = buildGroundedContext(book, chapters);
  const scopeLabel =
    chapters.length === 1 ? `Bab ${chapters[0].chapterNumber}: ${chapters[0].title}` : `Seluruh Bab (${chapters.length} Bab)`;

  const systemInstruction = `Anda adalah Instructional Designer dan AI Media Generator untuk BUKUCERDAS AI.
Sesuaikan gaya bahasa dengan jenjang peserta didik (${book.grade}).
ATURAN GROUNDED GENERATION:
- Gunakan isi buku sumber sebagai landasan utama. Jangan mengarang fakta atau nomor halaman palsu.
- Bedakan dengan jelas antara materi asli dari buku dan penjelasan/contoh tambahan dari AI.
- Setiap bagian penting wajib menyertakan referensi nomor halaman sumber berdasarkan data bab yang tersedia.
- Output WAJIB JSON valid sesuai struktur yang diminta dalam Bahasa Indonesia.`;

  const promptByType: Record<MediaType, string> = {
    materi: `Buat **Materi Pembelajaran Interaktif** untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Judul Materi Pembelajaran",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "judul": "string",
    "tujuanPembelajaran": ["string"],
    "penjelasanMateri": [
      { "subjudul": "string", "isiDariBuku": "string (materi asli dari buku)", "penjelasanTambahanAi": "string (penjelasan pedagogis tambahan bertanda AI)", "referensiHalaman": "Hal. ..." }
    ],
    "poinPenting": ["string"],
    "contohKehidupanSehariHari": [
      { "judul": "string", "deskripsi": "string", "sumber": "buku" atau "tambahan_ai" }
    ],
    "ilustrasiPendukung": { "judul": "string", "deskripsiVisual": "string", "labelKonsep": ["string"] },
    "rangkuman": "string",
    "refleksiPembelajaran": ["string"]
  }
}`,
    presentasi: `Buat **Presentasi Digital** (minimal 7 slide: pembuka, tujuan, materi, ilustrasi, contoh, rangkuman, evaluasi) untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Presentasi: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "deckTitle": "string",
    "targetAudience": "${book.grade}",
    "slides": [
      {
        "slideNumber": 1,
        "category": "pembuka" | "tujuan" | "materi" | "ilustrasi" | "contoh" | "rangkuman" | "evaluasi",
        "title": "string",
        "subtitle": "string",
        "bullets": ["string"],
        "visualHint": "string",
        "teacherNotes": "string",
        "sourcePage": "Hal. ...",
        "isAiAddition": false
      }
    ]
  }
}`,
    infografis: `Buat **Infografis Edukatif** terstruktur untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Infografis: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "title": "string",
    "subtitle": "string",
    "summary": "string",
    "keyFacts": [
      { "label": "string", "value": "string (singkat & padat)", "detail": "string", "sourcePage": "Hal. ..." }
    ],
    "processSteps": [
      { "stepNumber": 1, "title": "string", "description": "string" }
    ],
    "visualConcept": { "centralTheme": "string", "callouts": ["string"] }
  }
}`,
    kuis: `Buat **Kuis Interaktif** lengkap berisi 6 soal yang mencakup SEMUA jenis: 2 pilihan_ganda, 1 benar_salah, 1 isian_singkat, 1 menjodohkan, dan 1 hots untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Kuis Interaktif: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "title": "string",
    "instructions": "string",
    "questions": [
      {
        "id": "q1",
        "type": "pilihan_ganda" | "benar_salah" | "isian_singkat" | "menjodohkan" | "hots",
        "cognitiveLevel": "C1 Mengingat" | "C2 Memahami" | "C3 Menerapkan" | "C4 Menganalisis" | "C5 Mengevaluasi",
        "difficulty": "mudah" | "sedang" | "sulit" | "hots",
        "question": "string",
        "options": ["opsi A", "opsi B", "opsi C", "opsi D"],
        "matchingPairs": [{ "left": "istilah", "right": "pasangan" }],
        "correctAnswer": "string (harus persis sama dengan salah satu options untuk PG/BS, atau 'A=1, B=2' untuk menjodohkan, atau kata kunci untuk isian/HOTS)",
        "explanation": "string",
        "sourceMaterial": "string",
        "sourcePage": "Hal. ..."
      }
    ]
  }
}`,
    flashcard: `Buat **Flashcard Pembelajaran** (8 kartu konsep penting) untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Flashcard: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "deckTitle": "string",
    "cards": [
      { "id": "fc1", "front": "pertanyaan singkat di depan", "back": "jawaban jelas di belakang", "term": "istilah kunci", "conceptCategory": "kategori", "sourcePage": "Hal. ..." }
    ]
  }
}`,
    peta_konsep: `Buat **Peta Konsep** hierarkis (1 topik utama dengan 4 cabang submateri, masing-masing memiliki 2-3 sub-simpul) untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Peta Konsep: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "centralTopic": "string",
    "centralSummary": "string",
    "branches": [
      {
        "id": "br1",
        "title": "string",
        "relationLabel": "kata hubung (misal: terdiri atas / menghasilkan / dipengaruhi oleh)",
        "color": "#0F52BA" | "#D97706" | "#059669" | "#7C3AED",
        "sourcePage": "Hal. ...",
        "subNodes": [
          { "label": "string", "relation": "kata hubung", "detail": "penjelasan singkat" }
        ]
      }
    ]
  }
}`,
    lkpd: `Buat **LKPD Digital (Lembar Kerja Peserta Didik)** siap cetak dan interaktif untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "LKPD Digital: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "title": "string",
    "subject": "${book.subject}",
    "grade": "${book.grade}",
    "petunjukPengerjaan": ["string"],
    "tujuanAktivitas": ["string"],
    "pertanyaanPemantik": ["string"],
    "kegiatanEksplorasi": [
      { "langkah": 1, "judul": "string", "instruksi": "string", "ruangJawaban": "Pertanyaan refleksi atau tabel isian untuk siswa", "referensiHalaman": "Hal. ..." }
    ],
    "aktivitasKelompok": { "judul": "string", "mode": "Kelompok", "tugas": "string", "produkDiharapkan": "string" },
    "refleksiSiswa": ["string"],
    "rubrikPenilaian": [
      { "kriteria": "string", "sangatBaik": "string", "baik": "string", "perluBimbingan": "string" }
    ]
  }
}`,
    permainan: `Buat **Permainan Edukasi** berbasis materi buku (mencakup 5 mini-game: Kuis Cepat, Susun Kata, Cocokkan Pasangan, Benar/Salah, Tebak Konsep) untuk ${scopeLabel}.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Permainan Edukasi: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "title": "string",
    "levelCount": 3,
    "quickQuiz": [
      { "id": "qq1", "level": 1, "question": "string", "options": ["A", "B", "C", "D"], "correctIndex": 0, "sourcePage": "Hal. ..." }
    ],
    "wordScramble": [
      { "id": "ws1", "level": 1, "word": "SATUKATA", "clue": "petunjuk dari buku", "sourcePage": "Hal. ..." }
    ],
    "matchingGame": [
      { "id": "mg1", "term": "Istilah", "definition": "Definisi singkat", "sourcePage": "Hal. ..." }
    ],
    "trueFalseSprint": [
      { "id": "tf1", "statement": "Pernyataan singkat", "isTrue": true, "explanation": "penjelasan singkat", "sourcePage": "Hal. ..." }
    ],
    "guessConcept": [
      { "id": "gc1", "visualClues": ["Petunjuk visual 1", "Petunjuk visual 2", "Petunjuk visual 3"], "emojiIcon": "🔍", "options": ["Konsep A", "Konsep B", "Konsep C"], "correctIndex": 0, "explanation": "string", "sourcePage": "Hal. ..." }
    ]
  }
}`,
    rpp: `Buat **PERENCANAAN PEMBELAJARAN MENDALAM (DEEP LEARNING)** sesuai format resmi terbaru Indonesia (Bagian A s.d. E) berdasarkan buku sumber untuk ${scopeLabel}.
PENTING:
- Jangan mengarang Capaian Pembelajaran (CP) resmi atau fakta di luar buku sumber; jika tujuan pembelajaran tidak tercantum eksplisit dalam buku, rumuskan secara akurat dari isi buku dan jelaskan secara jujur pada "catatanSumberTujuan".
- Pilih 3 hingga 5 dimensi paling relevan dari daftar persis 8 Dimensi Profil Lulusan berikut:
  ["Keimanan dan Ketakwaan terhadap Tuhan Yang Maha Esa", "Penalaran Kritis", "Kolaborasi", "Kesehatan", "Kewargaan", "Kreativitas", "Kemandirian", "Komunikasi"].
- Pada tahap D (Pengalaman Belajar), setiap fase (Memahami, Mengaplikasi, Merefleksi) WAJIB menuliskan prinsip pembelajaran yang digunakan dari ["Berkesadaran", "Bermakna", "Menggembirakan"] beserta kegiatan operasional berbasis materi buku dan referensi halaman nyata.
- Pada fase Merefleksi, WAJIB memisahkan poin (a) evaluasi & pemaknaan proses/hasil + tindak lanjut dan poin (b) pengelolaan proses belajar mandiri.
- Pada tahap E (Asesmen Pembelajaran), WAJIB mencakup asesmen awal, proses, dan akhir melalui Assessment as Learning (penilaian diri & sejawat), Assessment for Learning (umpan balik), dan Assessment of Learning (pencapaian & tindak lanjut) beserta teknik & instrumen konkret.

Gunakan metadata identitas berikut jika tersedia:
- Nama Sekolah: ${options?.rppMeta?.namaSekolah?.trim() || `Sesuai satuan pendidikan (${book.grade})`}
- Nama Penyusun: ${options?.rppMeta?.namaPenyusun?.trim() || 'Guru Mata Pelajaran'}
- Semester: ${options?.rppMeta?.semester?.trim() || 'Ganjil / Genap'}
- Alokasi Waktu: ${options?.rppMeta?.alokasiWaktu?.trim() || '2 x 35 menit (1 Pertemuan)'}
- Tahun Pelajaran: ${options?.rppMeta?.tahunPelajaran?.trim() || '2025/2026'}

Kembalikan JSON dengan format PERSIS:
{
  "title": "Perencanaan Pembelajaran: ${scopeLabel}",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "tema": "Tema/Topik Utama dari ${scopeLabel}",
    "identitas": {
      "namaSekolah": "${options?.rppMeta?.namaSekolah?.trim() || `Sesuai satuan pendidikan (${book.grade})`}",
      "namaPenyusun": "${options?.rppMeta?.namaPenyusun?.trim() || 'Guru Mata Pelajaran'}",
      "mataPelajaran": "${book.subject}",
      "kelasFaseSemester": "${book.grade} / ${book.phase || 'Tidak ditemukan dalam dokumen'} / ${options?.rppMeta?.semester?.trim() || 'Semester 1'}",
      "alokasiWaktu": "${options?.rppMeta?.alokasiWaktu?.trim() || '2 x 35 menit (1 Pertemuan)'}",
      "tahunPelajaran": "${options?.rppMeta?.tahunPelajaran?.trim() || '2025/2026'}",
      "kerangka": "Perencanaan Pembelajaran Mendalam (Deep Learning)"
    },
    "identifikasi": {
      "dimensiProfilLulusan": ["Penalaran Kritis", "Kolaborasi", "Komunikasi"],
      "alasanPemilihan": "Penjelasan singkat keterkaitan dimensi profil lulusan dengan materi buku"
    },
    "desainPembelajaran": {
      "tujuanPembelajaran": ["Tujuan pembelajaran operasional mencakup kompetensi dan konten materi buku"],
      "catatanSumberTujuan": "Jelaskan apakah tujuan diambil langsung dari buku sumber atau dirumuskan dari materi bab",
      "praktikPedagogis": "Model/Strategi/Metode pembelajaran yang dipilih (misal: Pembelajaran Berbasis Masalah / Inkuiri / Kontekstual) beserta alasannya",
      "kemitraanPembelajaran": "Kegiatan kemitraan/kolaborasi yang relevan dalam/luar sekolah (antar murid, orang tua, komunitas, guru lintas mapel)",
      "lingkunganPembelajaran": "Pengembangan budaya belajar, ruang fisik, dan/atau ruang virtual yang aman, nyaman, dan saling memuliakan",
      "pemanfaatanDigital": "Pemanfaatan teknologi digital interaktif, kolaboratif, dan kontekstual (video, media interaktif BUKUCERDAS AI, kuis daring, dll.)"
    },
    "pengalamanBelajar": {
      "gambaranUmum": "Peserta didik aktif terlibat dalam pengalaman belajar memahami, mengaplikasi, dan merefleksi dalam suasana yang saling memuliakan dengan prinsip berkesadaran, bermakna, dan menggembirakan.",
      "jumlahPertemuan": "1 Pertemuan (${options?.rppMeta?.alokasiWaktu?.trim() || '2 x 35 menit'})",
      "memahami": {
        "prinsipPembelajaran": ["Berkesadaran", "Bermakna"],
        "deskripsiKegiatan": "Gambaran kegiatan peserta didik aktif mengonstruksi pengetahuan esensial, aplikatif, serta nilai dan karakter dari buku sumber.",
        "langkahKegiatan": ["Langkah operasional 1...", "Langkah operasional 2...", "Langkah operasional 3..."],
        "pengetahuanTerkait": "Pengetahuan esensial, aplikatif, serta nilai dan karakter yang dibangun",
        "referensiHalaman": "Hal. ..."
      },
      "mengaplikasi": {
        "prinsipPembelajaran": ["Bermakna", "Menggembirakan"],
        "deskripsiKegiatan": "Gambaran kegiatan peserta didik mengaplikasikan pemahaman secara kontekstual dalam kehidupan nyata (hidup, kehidupan, dan/atau penghidupan).",
        "langkahKegiatan": ["Langkah aplikasi kontekstual 1...", "Langkah aplikasi kontekstual 2...", "Langkah aplikasi kontekstual 3..."],
        "referensiHalaman": "Hal. ..."
      },
      "merefleksi": {
        "prinsipPembelajaran": ["Berkesadaran", "Bermakna"],
        "evaluasiDanTindakLanjut": [
          "Kegiatan memfasilitasi peserta didik mengevaluasi dan memaknai proses serta hasil praktik nyata yang telah dilakukan",
          "Kegiatan menentukan langkah perbaikan atau tindak lanjut konkret ke depan"
        ],
        "pengelolaanBelajarMandiri": [
          "Kegiatan membantu peserta didik mengenali strategi belajar yang berhasil untuk diteruskan dan dikembangkan",
          "Kegiatan memperbaiki strategi yang belum berhasil dengan tetap meningkatkan motivasi belajar dan kepercayaan diri"
        ],
        "referensiHalaman": "Hal. ..."
      }
    },
    "asesmenPembelajaran": {
      "ringkasan": "Rancangan penilaian menyeluruh pada awal, proses, dan akhir pembelajaran sesuai karakteristik peserta didik.",
      "asesmenAwal": "Teknik dan instrumen asesmen diagnostik/awal pembelajaran untuk memetakan kesiapan peserta didik.",
      "assessmentAsLearning": "Asesmen sebagai pembelajaran (penilaian diri dan penilaian sejawat) beserta instrumennya.",
      "assessmentForLearning": "Asesmen untuk pembelajaran (umpan balik formatif selama proses) beserta instrumennya.",
      "assessmentOfLearning": "Asesmen hasil pembelajaran (pencapaian tujuan belajar dan tindak lanjut) beserta instrumennya.",
      "teknikDanInstrumen": ["Observasi (Lembar Observasi)", "Penilaian Diri (Rubrik Refleksi)", "Penilaian Sejawat", "Penilaian Kinerja/Produk", "Tes Tertulis/Lisan"]
    },
    "pengesahan": {
      "tempatTanggal": "${options?.rppMeta?.tempatTanggal?.trim() || '..........................., ......................... 2026'}",
      "namaKepalaSekolah": "${options?.rppMeta?.namaKepalaSekolah?.trim() || '......................................................'}",
      "nipKepalaSekolah": "${options?.rppMeta?.nipKepalaSekolah?.trim() || '............................................'}",
      "namaGuru": "${options?.rppMeta?.namaPenyusun?.trim() || 'Guru Mata Pelajaran'}",
      "nipGuru": "${options?.rppMeta?.nipGuru?.trim() || '............................................'}"
    }
  }
}`,
    atp: `Susun **ALUR TUJUAN PEMBELAJARAN (ATP)** resmi Kurikulum Merdeka untuk ${scopeLabel} yang 100% berlandaskan materi, bab, subbab, dan tujuan pembelajaran pada buku sumber.

KETENTUAN PENYUSUNAN ATP:
1. Susun minimal 4 sampai 8 Tujuan Pembelajaran (TP) yang runtut dari konsep dasar ke penerapan/evaluasi, dengan kode TP sistematis seperti "TP 1.1", "TP 1.2", "TP 2.1", "TP 2.2", dst. sesuai urutan bab buku.
2. Kelompokkan setiap TP ke dalam **Elemen CP** yang sesuai dengan mata pelajaran "${book.subject}" (contoh untuk IPAS: Pemahaman IPAS, Keterampilan Proses; untuk Bahasa Indonesia: Menyimak, Membaca & Memirsa, Berbicara & Presentasi, Menulis; untuk Matematika: Bilangan, Aljabar, Pengukuran, Geometri, Analisis Data; atau elemen CP resmi yang relevan dengan isi buku).
3. Setiap baris pada Tabel ATP WAJIB memuat:
   - kodeTp (misal "TP 1.1")
   - elemenCp (nama Elemen CP yang konsisten agar dapat direkap di Bagian D)
   - tujuanPembelajaran (rumusan kalimat operasional lengkap mencakup kompetensi + konten materi nyata dari buku)
   - materiPokok (materi/subbab nyata dari buku)
   - kompetensi (2-3 kata kunci kompetensi, misal "Identifikasi, Analisis" atau "Evaluasi, Penerapan")
   - profilPelajarPancasila (2-3 dimensi Profil Pelajar Pancasila yang relevan, misal "Bernalar Kritis, Kreatif" atau "Mandiri, Gotong Royong")
   - jp (angka bilangan bulat Jam Pelajaran realistis per TP, misal 4, 6, atau 8)
   - semester (angka 1 atau 2 untuk distribusi alokasi waktu Semester 1 dan Semester 2)
   - referensiHalaman (nomor halaman sumber dari buku, misal "Hal. 2")
4. Isi identitas, KOP, dan pengesahan sesuai data guru jika disediakan, atau gunakan nilai default yang rapi.

Kembalikan JSON PERSIS dengan struktur berikut:
{
  "title": "Alur Tujuan Pembelajaran (ATP): ${book.subject} ${book.grade}",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "kop": "${options?.atpMeta?.kop?.trim() || 'KOP'}",
    "identitas": {
      "satuanPendidikan": "${options?.atpMeta?.satuanPendidikan?.trim() || '............................................................'}",
      "mataPelajaran": "${book.subject}",
      "faseKelas": "${book.phase && book.phase !== 'Tidak ditemukan dalam dokumen' ? `${book.phase} / ${book.grade}` : book.grade}",
      "tahunPelajaran": "${options?.atpMeta?.tahunPelajaran?.trim() || '2025/2026'}",
      "namaGuru": "${options?.atpMeta?.namaGuru?.trim() || 'Guru Mata Pelajaran'}",
      "alokasiWaktu": "${options?.atpMeta?.alokasiWaktu?.trim() || ''}"
    },
    "alurUrutan": [
      { "kodeTp": "TP 1.1", "ringkasan": "Ringkasan sangat singkat materi pokok TP 1.1" }
    ],
    "tabelAtp": [
      {
        "no": 1,
        "kodeTp": "TP 1.1",
        "elemenCp": "Nama Elemen CP",
        "tujuanPembelajaran": "Peserta didik mampu ...",
        "materiPokok": "Materi pokok dari buku",
        "kompetensi": "Identifikasi, Analisis",
        "profilPelajarPancasila": "Bernalar Kritis, Kreatif",
        "jp": 6,
        "semester": 1,
        "referensiHalaman": "Hal. ..."
      }
    ],
    "pengesahan": {
      "tempatTanggal": "${options?.atpMeta?.tempatTanggal?.trim() || '..........................., ......................... 2026'}",
      "namaKepalaSekolah": "${options?.atpMeta?.namaKepalaSekolah?.trim() || '......................................................'}",
      "nipKepalaSekolah": "${options?.atpMeta?.nipKepalaSekolah?.trim() || '............................................'}",
      "namaGuru": "${options?.atpMeta?.namaGuru?.trim() || 'Guru Mata Pelajaran'}",
      "nipGuru": "${options?.atpMeta?.nipGuru?.trim() || '............................................'}"
    }
  }
}`,
    prota: `Susun **PROGRAM TAHUNAN (PROTA)** resmi Kurikulum Merdeka untuk ${scopeLabel} yang 100% berlandaskan materi, bab, subbab, dan tujuan pembelajaran pada buku sumber.

KETENTUAN PENYUSUNAN PROTA:
1. Bagian A (Identitas): Satuan Pendidikan, Mata Pelajaran, Fase / Kelas, Tahun Pelajaran, Alokasi Waktu.
2. Bagian B (Distribusi Minggu Efektif): Susun kalender minggu efektif selama 1 tahun ajaran (12 bulan):
   - Semester 1: Juli, Agustus, September, Oktober, November, Desember (6 bulan).
   - Semester 2: Januari, Februari, Maret, April, Mei, Juni (6 bulan).
   - Gunakan JP per minggu = ${options?.protaMeta?.jpPerMinggu && options.protaMeta.jpPerMinggu > 0 ? options.protaMeta.jpPerMinggu : 3} JP/minggu.
   - Setiap bulan memiliki mingguKalender (4 atau 5), tidakEfektif (misal 1-2 pada bulan MPLS, ATS/PAS, libur semester, atau 0 saat KBM penuh), dan keterangan singkat yang realistis.
3. Bagian C (Rencana Program Tahunan): Susun 6 sampai 10 Tujuan Pembelajaran & Materi Pokok yang runtut dari buku sumber, terbagi proporsional antara Semester 1 (minimal 3 TP) dan Semester 2 (minimal 3 TP).
   - Setiap baris WAJIB memiliki: kodeTp ("TP 1.1", "TP 1.2", dst.), tujuanPembelajaran (kalimat lengkap operasional sesuai buku), materiPokok (materi nyata dari buku), elemenCp (Elemen CP yang sesuai dengan mata pelajaran "${book.subject}"), alokasiJp (bilangan bulat realistis), semester (1 atau 2), dan referensiHalaman ("Hal. ...").
   - Usahakan total alokasiJp pada Bagian C selaras dan realistis terhadap total JP minggu efektif Bagian B.
4. Isi KOP, identitas, dan pengesahan (Kepala Sekolah & Guru) sesuai metadata yang disediakan.

Kembalikan JSON PERSIS dengan struktur berikut:
{
  "title": "Program Tahunan (PROTA): ${book.subject} ${book.grade}",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "kop": "${options?.protaMeta?.kop?.trim() || 'KOP'}",
    "identitas": {
      "satuanPendidikan": "${options?.protaMeta?.satuanPendidikan?.trim() || '............................................................'}",
      "mataPelajaran": "${book.subject}",
      "faseKelas": "${book.phase && book.phase !== 'Tidak ditemukan dalam dokumen' ? `${book.phase} / ${book.grade}` : book.grade}",
      "tahunPelajaran": "${options?.protaMeta?.tahunPelajaran?.trim() || '2025/2026'}",
      "alokasiWaktu": "${options?.protaMeta?.alokasiWaktu?.trim() || ''}",
      "jpPerMinggu": ${options?.protaMeta?.jpPerMinggu && options.protaMeta.jpPerMinggu > 0 ? options.protaMeta.jpPerMinggu : 3}
    },
    "distribusiMinggu": [
      { "semester": 1, "bulan": "Juli", "mingguKalender": 4, "tidakEfektif": 2, "keterangan": "Libur & MPLS" },
      { "semester": 1, "bulan": "Agustus", "mingguKalender": 4, "tidakEfektif": 0, "keterangan": "KBM Efektif" },
      { "semester": 1, "bulan": "September", "mingguKalender": 4, "tidakEfektif": 1, "keterangan": "Asesmen Tengah Semester" },
      { "semester": 1, "bulan": "Oktober", "mingguKalender": 5, "tidakEfektif": 0, "keterangan": "KBM Efektif" },
      { "semester": 1, "bulan": "November", "mingguKalender": 4, "tidakEfektif": 0, "keterangan": "KBM Efektif" },
      { "semester": 1, "bulan": "Desember", "mingguKalender": 5, "tidakEfektif": 3, "keterangan": "Asesmen Akhir Semester & Rapor" },
      { "semester": 2, "bulan": "Januari", "mingguKalender": 4, "tidakEfektif": 1, "keterangan": "Awal Semester Genap" },
      { "semester": 2, "bulan": "Februari", "mingguKalender": 4, "tidakEfektif": 0, "keterangan": "KBM Efektif" },
      { "semester": 2, "bulan": "Maret", "mingguKalender": 4, "tidakEfektif": 1, "keterangan": "ATS / Kegiatan Tengah Semester" },
      { "semester": 2, "bulan": "April", "mingguKalender": 4, "tidakEfektif": 1, "keterangan": "Libur Hari Besar" },
      { "semester": 2, "bulan": "Mei", "mingguKalender": 5, "tidakEfektif": 1, "keterangan": "KBM Efektif & Persiapan ASAT" },
      { "semester": 2, "bulan": "Juni", "mingguKalender": 4, "tidakEfektif": 3, "keterangan": "ASAT, Rapor & Libur Kenaikan" }
    ],
    "rencanaProgram": [
      {
        "no": 1,
        "kodeTp": "TP 1.1",
        "tujuanPembelajaran": "Peserta didik mampu ...",
        "materiPokok": "Materi pokok dari buku",
        "elemenCp": "Nama Elemen CP",
        "alokasiJp": 12,
        "semester": 1,
        "referensiHalaman": "Hal. ..."
      }
    ],
    "pengesahan": {
      "tempatTanggal": "${options?.protaMeta?.tempatTanggal?.trim() || '..........................., ......................... 2026'}",
      "namaKepalaSekolah": "${options?.protaMeta?.namaKepalaSekolah?.trim() || '......................................................'}",
      "nipKepalaSekolah": "${options?.protaMeta?.nipKepalaSekolah?.trim() || '............................................'}",
      "namaGuru": "${options?.protaMeta?.namaGuru?.trim() || 'Guru Mata Pelajaran'}",
      "nipGuru": "${options?.protaMeta?.nipGuru?.trim() || '............................................'}"
    }
  }
}`,
    prosem: (() => {
      const sem: 1 | 2 = options?.prosemMeta?.semester === 2 ? 2 : 1;
      const tahun = options?.prosemMeta?.tahunPelajaran?.trim() || '2026/2027';
      const months =
        sem === 1
          ? ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
          : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];
      const jpPerMinggu =
        options?.prosemMeta?.jpPerMinggu && options.prosemMeta.jpPerMinggu > 0
          ? options.prosemMeta.jpPerMinggu
          : 3;
      const sampleDist =
        sem === 1
          ? `{
          "Juli": ["L", "L", "${jpPerMinggu}", "${jpPerMinggu}"],
          "Agustus": ["${jpPerMinggu}", "", "", ""],
          "September": ["", "", "", "STS"],
          "Oktober": ["", "", "", ""],
          "November": ["", "", "", ""],
          "Desember": ["", "SAS", "L", "L"]
        }`
          : `{
          "Januari": ["L", "${jpPerMinggu}", "${jpPerMinggu}", "${jpPerMinggu}"],
          "Februari": ["", "", "", ""],
          "Maret": ["", "", "", "STS"],
          "April": ["L", "", "", ""],
          "Mei": ["", "", "", ""],
          "Juni": ["", "PAT", "L", "L"]
        }`;
      const catatanContoh =
        sem === 1
          ? [
              `Bulan efektif dihitung berdasarkan kalender pendidikan tahun ${tahun}.`,
              'Asesmen Sumatif Tengah Semester (STS) dijadwalkan pada minggu ke-4 September.',
              'Asesmen Sumatif Akhir Semester (SAS) dijadwalkan pada minggu ke-2 Desember.',
            ]
          : [
              `Bulan efektif dihitung berdasarkan kalender pendidikan tahun ${tahun}.`,
              'Asesmen Sumatif Tengah Semester (STS) dijadwalkan pada minggu ke-4 Maret.',
              'Penilaian Akhir Tahun (PAT) / ASAT dijadwalkan pada minggu ke-2 Juni.',
            ];

      return `Susun **PROGRAM SEMESTER (PROSEM)** resmi Kurikulum Merdeka untuk **Semester ${sem} (${sem === 1 ? 'Ganjil' : 'Genap'})** Tahun Pelajaran ${tahun} untuk ${scopeLabel} yang 100% berlandaskan materi, bab, subbab, dan tujuan pembelajaran pada buku sumber.

KETENTUAN PENYUSUNAN PROSEM:
1. Susun 4 sampai 8 Tujuan Pembelajaran (TP) yang runtut dari buku sumber untuk Semester ${sem}.
2. Bulan pada Semester ${sem} WAJIB menggunakan 6 bulan persis ini: ${months.join(', ')}.
3. Setiap bulan memiliki TEPAT 4 minggu (array berisi 4 string untuk Minggu ke-1 s.d. ke-4).
4. Isi setiap sel minggu mengikuti legenda resmi:
   - Angka JP aktif per minggu (misal "${jpPerMinggu}") saat TP tersebut diajarkan pada minggu tersebut.
   - "L" untuk minggu Libur / MPLS / Libur Semester.
   - "STS" untuk minggu PTS / Asesmen Sumatif Tengah Semester (misal minggu ke-4 ${sem === 1 ? 'September' : 'Maret'}).
   - "${sem === 1 ? 'SAS' : 'PAT'}" untuk minggu PAS / Asesmen Sumatif Akhir Semester atau PAT (misal minggu ke-2 ${sem === 1 ? 'Desember' : 'Juni'}).
   - "" (string kosong) jika TP tersebut tidak terjadwal pada minggu itu.
5. Pastikan setiap TP memiliki jadwal JP aktif yang berurutan secara kronologis dari awal sampai akhir semester (tidak saling bertumpuk secara tidak realistis) dan nilai "jp" pada setiap baris sama dengan jumlah angka JP aktifnya.
6. Kolom "keterangan" diisi singkat memuat referensi halaman nyata dari buku (misal "Bab 1 · Hal. 2-3") dan/atau catatan singkat.
7. Sertakan 3 poin "catatan" resmi di bawah tabel mengenai kalender pendidikan, jadwal STS, dan jadwal ${sem === 1 ? 'SAS' : 'PAT'}.

Kembalikan JSON PERSIS dengan struktur berikut:
{
  "title": "Program Semester (PROSEM) Sem ${sem}: ${book.subject} ${book.grade}",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "kop": "${options?.prosemMeta?.kop?.trim() || 'KOP'}",
    "identitas": {
      "satuanPendidikan": "${options?.prosemMeta?.satuanPendidikan?.trim() || ''}",
      "mataPelajaran": "${book.subject}",
      "faseKelas": "${book.phase && book.phase !== 'Tidak ditemukan dalam dokumen' ? `${book.phase} / ${book.grade}` : book.grade}",
      "guruPengampu": "${options?.prosemMeta?.guruPengampu?.trim() || 'Guru Mata Pelajaran'}",
      "semester": ${sem},
      "tahunPelajaran": "${tahun}"
    },
    "daftarMateri": [
      {
        "no": 1,
        "tujuanPembelajaran": "Rumusan Tujuan Pembelajaran operasional sesuai isi buku sumber",
        "jp": ${jpPerMinggu * 3},
        "distribusiBulan": ${sampleDist},
        "keterangan": "Bab 1 · Hal. 2",
        "referensiHalaman": "Hal. 2"
      }
    ],
    "catatan": ${JSON.stringify(catatanContoh)},
    "pengesahan": {
      "tempatTanggal": "${options?.prosemMeta?.tempatTanggal?.trim() || '..........................., ......................... 2026'}",
      "namaKepalaSekolah": "${options?.prosemMeta?.namaKepalaSekolah?.trim() || '......................................................'}",
      "nipKepalaSekolah": "${options?.prosemMeta?.nipKepalaSekolah?.trim() || '............................................'}",
      "namaGuru": "${options?.prosemMeta?.guruPengampu?.trim() || 'Guru Mata Pelajaran'}",
      "nipGuru": "${options?.prosemMeta?.nipGuru?.trim() || '............................................'}"
    }
  }
}`;
    })(),
    analisis_cp: (() => {
      const meta = options?.analisisCpMeta;
      const tahun = meta?.tahunPelajaran?.trim() || '2026/2027';
      const faseLabel =
        book.phase && book.phase !== 'Tidak ditemukan dalam dokumen'
          ? book.phase
          : 'Fase Sesuai Jenjang';
      const faseKelas =
        book.phase && book.phase !== 'Tidak ditemukan dalam dokumen'
          ? `${book.phase} / ${book.grade}`
          : book.grade;
      const namaGuru = meta?.namaGuru?.trim() || 'Guru Mata Pelajaran';
      const nipNuptk = meta?.nipNuptk?.trim() || '............................................';

      return `Susun **ANALISIS CAPAIAN PEMBELAJARAN (ANALISIS CP)** resmi Kurikulum Merdeka untuk ${scopeLabel} yang 100% berlandaskan isi, konsep kunci, bab, subbab, dan tujuan pembelajaran dari buku sumber.

KETENTUAN PENYUSUNAN ANALISIS CP (BAGIAN A s.d. G):
1. **BAGIAN A — IDENTITAS**: Satuan Pendidikan, Mata Pelajaran, Fase / Kelas, Tahun Pelajaran, Nama Guru, NIP / NUPTK.
2. **BAGIAN B — RASIONAL MATA PELAJARAN**: WAJIB terdiri dari TEPAT 3 baris dengan uraian:
   - No 1: "Pentingnya Mapel" (deskripsi peran strategis mata pelajaran berdasarkan ruang lingkup materi buku)
   - No 2: "Kaitan Profil Lulusan" (deskripsi kontribusi mata pelajaran terhadap penguatan Profil Pelajar Pancasila / Dimensi Profil Lulusan)
   - No 3: "Orientasi Pembelajaran" (deskripsi pendekatan pembelajaran bermakna, kontekstual, dan berbasis materi buku)
3. **BAGIAN C — TUJUAN MATA PELAJARAN**: Susun 3 sampai 5 tujuan utama mata pelajaran yang diturunkan dari buku sumber, masing-masing memuat:
   - "tujuan" (frasa ringkas, misal "Pemahaman Konsep", "Analisis Kontekstual", "Penerapan & Keterampilan Proses")
   - "indikatorUmum" (kalimat operasional "Mampu ..." yang nyata berbasis materi buku)
4. **BAGIAN D — KARAKTERISTIK MATA PELAJARAN & ELEMEN CP**: Susun 2 sampai 4 Elemen CP yang sesuai dengan mata pelajaran "${book.subject}" dan isi buku (contoh untuk IPAS: "Pemahaman IPAS", "Keterampilan Proses"; untuk Bahasa Indonesia: "Menyimak", "Membaca & Memirsa", "Berbicara & Presentasi", "Menulis"; dst.), masing-masing memuat "elemen", "deskripsiElemen", dan "cakupanKontenUtama" (materi/bab nyata dari buku).
5. **BAGIAN E — CAPAIAN PEMBELAJARAN FASE**: Susun 1 sampai 3 baris ringkasan CP pada fase "${faseLabel}" berdasarkan materi buku sumber (JANGAN mengarang nomor surat keputusan resmi yang tidak ada di buku; rumuskan CP fase secara jujur dan akurat berdasarkan kompetensi dan konten buku), masing-masing memuat "fase", "capaianPembelajaran", "kompetensiKunci", dan "kontenMateriPokok".
6. **BAGIAN F — PENJABARAN KATA KERJA OPERASIONAL (KKO)**: Susun baris yang selaras dengan setiap "elemen" pada Bagian D, memuat daftar KKO Taksonomi Bloom/Solo yang operasional dan arah tujuan pembelajarannya berbasis materi buku.
7. **BAGIAN G — KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA**: Susun 4 sampai 6 dimensi Profil Pelajar Pancasila / Dimensi Profil Lulusan yang paling relevan dengan materi buku (misal: Bernalar Kritis, Kreatif, Mandiri, Gotong Royong / Kolaborasi, Beriman & Bertakwa, Berkebinekaan Global), beserta "elemenTerkait" dan "relevansi": true.
8. Sertakan pengesahan Kepala Sekolah & Guru serta referensi halaman buku nyata pada "sourceReferences".

Kembalikan JSON PERSIS dengan struktur berikut:
{
  "title": "Analisis CP: ${book.subject} ${book.grade}",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "kop": "${meta?.kop?.trim() || 'KOP'}",
    "identitas": {
      "satuanPendidikan": "${meta?.satuanPendidikan?.trim() || '............................................................'}",
      "mataPelajaran": "${book.subject}",
      "faseKelas": "${faseKelas}",
      "tahunPelajaran": "${tahun}",
      "namaGuru": "${namaGuru}",
      "nipNuptk": "${nipNuptk}"
    },
    "rasionalMapel": [
      { "no": 1, "uraian": "Pentingnya Mapel", "deskripsi": "..." },
      { "no": 2, "uraian": "Kaitan Profil Lulusan", "deskripsi": "..." },
      { "no": 3, "uraian": "Orientasi Pembelajaran", "deskripsi": "..." }
    ],
    "tujuanMapel": [
      { "no": 1, "tujuan": "Judul Tujuan 1", "indikatorUmum": "Mampu ..." }
    ],
    "karakteristikElemen": [
      { "no": 1, "elemen": "Nama Elemen CP", "deskripsiElemen": "Deskripsi singkat elemen", "cakupanKontenUtama": "Daftar konten/materi nyata dari buku" }
    ],
    "capaianFase": [
      { "fase": "${faseLabel}", "capaianPembelajaran": "Rumusan capaian pembelajaran fase berbasis buku...", "kompetensiKunci": "Daftar kompetensi kunci", "kontenMateriPokok": "Daftar konten/materi pokok dari buku" }
    ],
    "penjabaranKko": [
      { "no": 1, "elemen": "Nama Elemen CP", "kkoArahTp": "Mengidentifikasi, Menganalisis, Mengevaluasi — ..." }
    ],
    "keterkaitanProfil": [
      { "no": 1, "dimensiProfilLulusan": "Bernalar Kritis", "elemenTerkait": "Semua Elemen", "relevansi": true }
    ],
    "pengesahan": {
      "tempatTanggal": "${meta?.tempatTanggal?.trim() || '..........................., ......................... 2026'}",
      "namaKepalaSekolah": "${meta?.namaKepalaSekolah?.trim() || '......................................................'}",
      "nipKepalaSekolah": "${meta?.nipKepalaSekolah?.trim() || '............................................'}",
      "namaGuru": "${namaGuru}",
      "nipGuru": "${nipNuptk}"
    }
  }
}`;
    })(),
    tujuan_pembelajaran: (() => {
      const meta = options?.tujuanPembelajaranMeta;
      const tahun = meta?.tahunPelajaran?.trim() || '2026/2027';
      const faseKelas =
        book.phase && book.phase !== 'Tidak ditemukan dalam dokumen'
          ? `${book.phase} / ${book.grade}`
          : book.grade;
      const penyusun = meta?.penyusun?.trim() || 'Guru Mata Pelajaran';
      const nipGuru = meta?.nipGuru?.trim() || '............................................';
      const subjectWords = book.subject
        .replace(/[^a-zA-Z0-9\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const mapelCode =
        subjectWords.length >= 2
          ? subjectWords
              .slice(0, 4)
              .map((w) => w[0].toUpperCase())
              .join('')
          : (subjectWords[0] || 'MP').slice(0, 4).toUpperCase();
      const compactFase = faseKelas.replace(/\s+/g, '');
      const defaultNoDok = `ADM-TP-${mapelCode}-${compactFase}`;
      const noDokumen = meta?.noDokumen?.trim() || defaultNoDok;
      const revisi = meta?.revisi?.trim() || '00';
      const tglTerbit = meta?.tglTerbit?.trim() || '14 Juli 2026';

      return `Susun dokumen **TUJUAN PEMBELAJARAN (TP)** resmi Kurikulum Merdeka untuk ${scopeLabel} yang 100% berlandaskan materi, konsep kunci, bab, subbab, dan tujuan pembelajaran pada buku sumber.

KETENTUAN PENYUSUNAN TUJUAN PEMBELAJARAN (BAGIAN A s.d. D):
1. **Header & Identitas Dokumen**:
   - No. Dokumen: "${noDokumen}", Revisi: "${revisi}", Tgl. Terbit: "${tglTerbit}".
   - **BAGIAN A — IDENTITAS PERANGKAT**: Satuan Pendidikan, Fase / Kelas, Mata Pelajaran, Tahun Pelajaran, Penyusun, Total Alokasi Waktu.
2. **BAGIAN B — PANDUAN KODE TUJUAN PEMBELAJARAN**:
   - Format Pengodean TP: "TP.[KODE_MAPEL].[KODE_ELEMEN].[NOMOR_URUT]" menggunakan KODE_MAPEL "${mapelCode}".
   - Susun 2 sampai 4 **Elemen CP** yang sesuai dengan mata pelajaran "${book.subject}" dan isi buku (contoh untuk IPAS: E1 = "Pemahaman IPAS", E2 = "Keterampilan Proses"; untuk Bahasa Indonesia: E1 = "Menyimak", E2 = "Membaca dan Memirsa", E3 = "Berbicara dan Mempresentasikan", E4 = "Menulis"; dst.).
   - Setiap elemen pada array "elemenCp" WAJIB memiliki: "kode" ("E1", "E2", dst.), "namaElemen", dan "deskripsiCp" (deskripsi Capaian Pembelajaran yang dirumuskan jujur & akurat berdasarkan materi buku sumber).
   - Sertakan "contohKode" yang cocok dengan kode TP pertama (misal: "TP.${mapelCode}.E1.01 = Tujuan Pembelajaran Mata Pelajaran ${book.subject}, Elemen 1 (...), Urutan 01.").
3. **BAGIAN C — DAFTAR TUJUAN PEMBELAJARAN (TP)**:
   - Susun 6 sampai 10 baris Tujuan Pembelajaran (TP) yang runtut, terukur, dan terdistribusi ke seluruh Elemen CP pada Bagian B.
   - Setiap baris WAJIB memuat:
     - "no": nomor urut 1, 2, 3, ...
     - "kodeTp": mengikuti format persis "TP.${mapelCode}.E1.01", "TP.${mapelCode}.E1.02", "TP.${mapelCode}.E2.01", dst.
     - "elemenCp": HARUS SAMA PERSIS dengan salah satu "namaElemen" pada Bagian B agar Bagian D (Rekapitulasi Alokasi Waktu per Elemen) terhitung otomatis dengan akurat.
     - "tujuanPembelajaran": rumusan kalimat operasional lengkap ("Peserta didik mampu ...") yang memuat kompetensi + konten nyata dari buku sumber.
     - "aspekKompetensi": aspek/level kompetensi ringkas (misal "Pemahaman (C2)", "Penerapan (C3)", "Analisis (C4)", "Evaluasi (C5)", atau "Keterampilan Proses").
     - "alokasiJp": angka bilangan bulat realistis (misal 4, 6, 8, atau 10).
     - "referensiHalaman": nomor halaman nyata dari buku sumber (misal "Hal. 2").
4. **BAGIAN D — REKAPITULASI ALOKASI WAKTU PER ELEMEN**: akan dihitung otomatis secara matematis dari daftarTp (jumlah TP, total JP, dan persentase %) sehingga konsisten 100% dengan Bagian A dan Bagian C.
5. Sertakan pengesahan Kepala Sekolah & Guru serta referensi halaman buku nyata pada "sourceReferences".

Kembalikan JSON PERSIS dengan struktur berikut:
{
  "title": "Tujuan Pembelajaran (TP): ${book.subject} ${book.grade}",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "kop": "${meta?.kop?.trim() || 'KOP'}",
    "dokumen": {
      "noDokumen": "${noDokumen}",
      "revisi": "${revisi}",
      "tglTerbit": "${tglTerbit}"
    },
    "identitas": {
      "satuanPendidikan": "${meta?.satuanPendidikan?.trim() || '............................................................'}",
      "mataPelajaran": "${book.subject}",
      "faseKelas": "${faseKelas}",
      "tahunPelajaran": "${tahun}",
      "penyusun": "${penyusun}",
      "totalAlokasiWaktu": ""
    },
    "panduanKode": {
      "formatKode": "TP.[KODE_MAPEL].[KODE_ELEMEN].[NOMOR_URUT]",
      "kodeMapel": "${mapelCode}",
      "contohKode": "TP.${mapelCode}.E1.01 = Tujuan Pembelajaran Mata Pelajaran ${book.subject}, Elemen 1, Urutan 01."
    },
    "elemenCp": [
      {
        "kode": "E1",
        "namaElemen": "Nama Elemen CP 1",
        "deskripsiCp": "Deskripsi capaian pembelajaran berdasarkan buku sumber..."
      }
    ],
    "daftarTp": [
      {
        "no": 1,
        "kodeTp": "TP.${mapelCode}.E1.01",
        "elemenCp": "Nama Elemen CP 1",
        "tujuanPembelajaran": "Peserta didik mampu ...",
        "aspekKompetensi": "Pemahaman (C2)",
        "alokasiJp": 6,
        "referensiHalaman": "Hal. ..."
      }
    ],
    "pengesahan": {
      "tempatTanggal": "${meta?.tempatTanggal?.trim() || '..........................., ......................... 2026'}",
      "namaKepalaSekolah": "${meta?.namaKepalaSekolah?.trim() || '......................................................'}",
      "nipKepalaSekolah": "${meta?.nipKepalaSekolah?.trim() || '............................................'}",
      "namaGuru": "${penyusun}",
      "nipGuru": "${nipGuru}"
    }
  }
}`;
    })(),
    visual: `Buat **Ilustrasi Visual Edukatif 3D** terstruktur untuk mendukung pemahaman konsep pada ${scopeLabel}.
Gaya yang dipilih: ${options?.styleVariant || 'diorama_3d'}. ${options?.customFocus ? `Fokus topik khusus: ${options.customFocus}` : ''}
Koordinat x (100-700) dan y (80-360) untuk 4-6 elemen visual yang tidak saling tumpang tindih pada kanvas 800x440, dihubungkan dengan panah alur konsep.
Kembalikan JSON dengan format PERSIS:
{
  "title": "Ilustrasi Visual: ...",
  "sourceReferences": ["Hal. ..."],
  "content": {
    "title": "string",
    "topic": "string",
    "styleVariant": "${options?.styleVariant || 'diorama_3d'}",
    "caption": "Penjelasan ramah anak tentang ilustrasi ini",
    "educationalGoal": "Konsep yang dijelaskan",
    "palette": {
      "primary": "#0F52BA",
      "secondary": "#FFC107",
      "accent": "#0EA5E9",
      "background": "#EFF6FF"
    },
    "sceneElements": [
      { "id": "el1", "label": "Nama Komponen", "description": "Fungsi singkat", "iconType": "sun" | "book" | "atom" | "leaf" | "globe" | "lightbulb" | "gear" | "wave" | "star" | "flask", "x": 160, "y": 150 }
    ],
    "connections": [
      { "fromId": "el1", "toId": "el2", "label": "hubungan singkat" }
    ],
    "sourcePage": "Hal. ...",
    "isAiVisualIllustration": true
  }
}`,
  };

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `${context}\n\nTUGAS:\n${promptByType[mediaType]}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      },
    }),
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini tidak mengembalikan konten media pembelajaran.');
  }

  const parsed = JSON.parse(rawText) as {
    title?: string;
    content?: Record<string, unknown>;
    sourceReferences?: string[];
  };

  const finalContent: Record<string, unknown> = parsed.content ?? (parsed as Record<string, unknown>);

  // Deterministically apply explicit user-entered metadata so Gemini never overrides custom KOP / Pengesahan
  if (mediaType === 'prosem' && options?.prosemMeta) {
    const pm = options.prosemMeta;
    const identitas = (finalContent.identitas as Record<string, unknown>) || {};
    const pengesahan = (finalContent.pengesahan as Record<string, unknown>) || {};
    if (pm.kop?.trim()) finalContent.kop = pm.kop.trim();
    if (pm.satuanPendidikan?.trim()) identitas.satuanPendidikan = pm.satuanPendidikan.trim();
    if (pm.guruPengampu?.trim()) {
      identitas.guruPengampu = pm.guruPengampu.trim();
      pengesahan.namaGuru = pm.guruPengampu.trim();
    }
    if (pm.tahunPelajaran?.trim()) identitas.tahunPelajaran = pm.tahunPelajaran.trim();
    if (pm.semester === 1 || pm.semester === 2) identitas.semester = pm.semester;
    if (pm.namaKepalaSekolah?.trim()) pengesahan.namaKepalaSekolah = pm.namaKepalaSekolah.trim();
    if (pm.nipKepalaSekolah?.trim()) pengesahan.nipKepalaSekolah = pm.nipKepalaSekolah.trim();
    if (pm.nipGuru?.trim()) pengesahan.nipGuru = pm.nipGuru.trim();
    if (pm.tempatTanggal?.trim()) pengesahan.tempatTanggal = pm.tempatTanggal.trim();
    finalContent.identitas = identitas;
    finalContent.pengesahan = pengesahan;
  }

  if (mediaType === 'analisis_cp' && options?.analisisCpMeta) {
    const am = options.analisisCpMeta;
    const identitas = (finalContent.identitas as Record<string, unknown>) || {};
    const pengesahan = (finalContent.pengesahan as Record<string, unknown>) || {};
    if (am.kop?.trim()) finalContent.kop = am.kop.trim();
    if (am.satuanPendidikan?.trim()) identitas.satuanPendidikan = am.satuanPendidikan.trim();
    if (am.tahunPelajaran?.trim()) identitas.tahunPelajaran = am.tahunPelajaran.trim();
    if (am.namaGuru?.trim()) {
      identitas.namaGuru = am.namaGuru.trim();
      pengesahan.namaGuru = am.namaGuru.trim();
    }
    if (am.nipNuptk?.trim()) {
      identitas.nipNuptk = am.nipNuptk.trim();
      pengesahan.nipGuru = am.nipNuptk.trim();
    }
    if (am.namaKepalaSekolah?.trim()) pengesahan.namaKepalaSekolah = am.namaKepalaSekolah.trim();
    if (am.nipKepalaSekolah?.trim()) pengesahan.nipKepalaSekolah = am.nipKepalaSekolah.trim();
    if (am.tempatTanggal?.trim()) pengesahan.tempatTanggal = am.tempatTanggal.trim();
    finalContent.identitas = identitas;
    finalContent.pengesahan = pengesahan;
  }

  if (mediaType === 'tujuan_pembelajaran' && options?.tujuanPembelajaranMeta) {
    const tm = options.tujuanPembelajaranMeta;
    const dokumen = (finalContent.dokumen as Record<string, unknown>) || {};
    const identitas = (finalContent.identitas as Record<string, unknown>) || {};
    const pengesahan = (finalContent.pengesahan as Record<string, unknown>) || {};
    if (tm.kop?.trim()) finalContent.kop = tm.kop.trim();
    if (tm.noDokumen?.trim()) dokumen.noDokumen = tm.noDokumen.trim();
    if (tm.revisi?.trim()) dokumen.revisi = tm.revisi.trim();
    if (tm.tglTerbit?.trim()) dokumen.tglTerbit = tm.tglTerbit.trim();
    if (tm.satuanPendidikan?.trim()) identitas.satuanPendidikan = tm.satuanPendidikan.trim();
    if (tm.tahunPelajaran?.trim()) identitas.tahunPelajaran = tm.tahunPelajaran.trim();
    if (tm.penyusun?.trim()) {
      identitas.penyusun = tm.penyusun.trim();
      pengesahan.namaGuru = tm.penyusun.trim();
    }
    if (tm.nipGuru?.trim()) pengesahan.nipGuru = tm.nipGuru.trim();
    if (tm.namaKepalaSekolah?.trim()) pengesahan.namaKepalaSekolah = tm.namaKepalaSekolah.trim();
    if (tm.nipKepalaSekolah?.trim()) pengesahan.nipKepalaSekolah = tm.nipKepalaSekolah.trim();
    if (tm.tempatTanggal?.trim()) pengesahan.tempatTanggal = tm.tempatTanggal.trim();
    finalContent.dokumen = dokumen;
    finalContent.identitas = identitas;
    finalContent.pengesahan = pengesahan;
  }

  return {
    title: parsed.title || `${mediaType.toUpperCase()} — ${scopeLabel}`,
    content: finalContent,
    sourceReferences:
      Array.isArray(parsed.sourceReferences) && parsed.sourceReferences.length > 0
        ? parsed.sourceReferences
        : chapters.map((c) => c.sourcePages),
  };
}

export interface QuestionGeneratorRequest {
  count: number;
  difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
  questionTypes: string[];
  cognitiveLevel: string;
  subchapterFocus?: string;
}

export async function generateQuestionsWithGemini(
  book: BookRecord,
  chapters: ChapterRecord[],
  req: QuestionGeneratorRequest,
): Promise<{
  title: string;
  questions: Array<{
    id: string;
    type: 'pilihan_ganda' | 'benar_salah' | 'isian_singkat' | 'menjodohkan' | 'hots';
    cognitiveLevel: string;
    difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
    question: string;
    options?: string[];
    matchingPairs?: Array<{ left: string; right: string }>;
    correctAnswer: string;
    explanation: string;
    sourceMaterial: string;
    sourcePage: string;
  }>;
  sourceReferences: string[];
}> {
  const ai = getAiClient();
  const context = buildGroundedContext(book, chapters);

  const prompt = `${context}

Buat tepat ${req.count} soal evaluasi berkualitas tinggi berbasis buku sumber di atas dengan konfigurasi:
- Tingkat kesulitan: ${req.difficulty}
- Jenis soal yang diizinkan: ${req.questionTypes.join(', ')}
- Level kognitif Bloom: ${req.cognitiveLevel}
- Fokus subbab: ${req.subchapterFocus || 'Seluruh bagian bab yang dipilih'}

WAJIB: Setiap soal memiliki kunci jawaban, pembahasan jelas, nama materi sumber (sourceMaterial), dan referensi nomor halaman (sourcePage) yang nyata dari buku.

Kembalikan JSON PERSIS:
{
  "title": "Bank Soal ...",
  "sourceReferences": ["Hal. ..."],
  "questions": [
    {
      "id": "s1",
      "type": "pilihan_ganda" | "benar_salah" | "isian_singkat" | "menjodohkan" | "hots",
      "cognitiveLevel": "${req.cognitiveLevel}",
      "difficulty": "${req.difficulty}",
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "matchingPairs": [{ "left": "...", "right": "..." }],
      "correctAnswer": "string",
      "explanation": "string",
      "sourceMaterial": "string",
      "sourcePage": "Hal. ..."
    }
  ]
}`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah AI Question Generator profesional untuk guru Indonesia. Semua soal wajib akurat sesuai buku sumber dan menyertakan referensi halaman.',
        responseMimeType: 'application/json',
      },
    }),
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini gagal menghasilkan paket soal.');
  }
  return JSON.parse(rawText);
}
