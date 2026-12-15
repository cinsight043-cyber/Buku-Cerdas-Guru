import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  analyzePdfWithGemini,
  generateLearningMediaWithGemini,
  generateQuestionsWithGemini,
} from './server/geminiService.ts';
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
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HARD_MAX_UPLOAD_MB = 35;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: HARD_MAX_UPLOAD_MB * 1024 * 1024,
    files: 1,
  },
});

const VALID_MEDIA_TYPES = new Set<MediaType>([
  'materi',
  'presentasi',
  'infografis',
  'kuis',
  'flashcard',
  'peta_konsep',
  'lkpd',
  'permainan',
  'rpp',
  'atp',
  'prota',
  'prosem',
  'analisis_cp',
  'tujuan_pembelajaran',
  'visual',
]);

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'API Key Gemini tidak valid atau ditolak. Silakan periksa konfigurasi GEMINI_API_KEY pada panel Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Batas penggunaan API Gemini (kuota) sedang penuh. Tunggu beberapa saat lalu coba kembali.',
    };
  }
  if (
    raw.includes('UNAVAILABLE') ||
    raw.includes('"code":503') ||
    raw.includes('high demand') ||
    raw.includes('overloaded')
  ) {
    return {
      status: 503,
      message:
        'Server layanan AI sedang mengalami lonjakan permintaan sementara (sibuk). Tunggu beberapa detik lalu coba klik ulang.',
    };
  }
  if (raw.includes('GEMINI_API_KEY belum terkonfigurasi')) {
    return { status: 503, message: raw };
  }
  return { status: 500, message: raw || 'Terjadi kesalahan saat memproses permintaan AI.' };
}

async function createSampleTextbookPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const pagesData = [
    {
      title: 'ILMU PENGETAHUAN ALAM DAN SOSIAL (IPAS)',
      subtitle: 'Buku Pelajaran Sekolah Dasar — Kelas V / Fase C (Kurikulum Merdeka)',
      lines: [
        'DAFTAR ISI',
        'Bab 1: Melihat karena Cahaya, Mendengar karena Bunyi ............ Hal. 2',
        '   1.1 Sifat-Sifat Cahaya ....................................... Hal. 2',
        '   1.2 Sifat-Sifat Bunyi dan Perambatannya ...................... Hal. 3',
        'Bab 2: Harmoni dalam Ekosistem ................................. Hal. 4',
        '   2.1 Rantai Makanan dan Peran Makhluk Hidup ................... Hal. 4',
        '   2.2 Menjaga Keseimbangan Ekosistem ........................... Hal. 5',
      ],
    },
    {
      title: 'BAB 1: MELIHAT KARENA CAHAYA, MENDENGAR KARENA BUNYI (Hal. 2)',
      subtitle: 'Tujuan Pembelajaran: Mengidentifikasi sifat-sifat cahaya dan penerapannya dalam kehidupan sehari-hari.',
      lines: [
        '1.1 Sifat-Sifat Cahaya',
        'Cahaya adalah energi berbentuk gelombang elektromagnetik yang memungkinkan mata melihat benda.',
        'Sifat utama cahaya yang dipelajari pada buku ini:',
        '1. Cahaya merambat lurus: Contohnya sinar matahari yang masuk melalui celah jendela dan terbentuknya bayangan.',
        '2. Cahaya dapat dipantulkan: Cermin datar memantulkan bayangan sama besar dan tegak; cermin cembung digunakan pada spion.',
        '3. Cahaya dapat menembus benda bening: Kaca bening dan air jernih meneruskan cahaya, sedangkan kayu menghalangi cahaya.',
        '4. Cahaya dapat dibiaskan: Pensil di dalam gelas berisi air terlihat seperti patah akibat perbedaan kerapatan medium.',
        '5. Cahaya dapat diuraikan: Pelangi terbentuk saat cahaya putih matahari diuraikan oleh titik-titik air hujan menjadi 7 warna.',
        'Tabel 1.1 Perbandingan Benda Bening dan Benda Gelap: Kaca (menembus), Kertas HVS (buram), Kayu (gelap).',
        'Contoh Soal: Mengapa pensil yang dicelupkan ke gelas berisi air tampak bengkok? Jawab: Karena peristiwa pembiasan cahaya.',
      ],
    },
    {
      title: '1.2 Sifat-Sifat Bunyi dan Perambatannya (Hal. 3)',
      subtitle: 'Tujuan Pembelajaran: Menjelaskan cara bunyi dihasilkan, merambat melalui medium, dan memantul.',
      lines: [
        'Bunyi dihasilkan oleh benda yang bergetar, seperti senar gitar yang dipetik atau pita suara manusia.',
        'Syarat terdengarnya bunyi: (1) Ada sumber bunyi, (2) Ada medium perambatan, (3) Ada pendengar.',
        'Bunyi memerlukan medium untuk merambat: benda padat (paling cepat), benda cair, dan gas/udara.',
        'Bunyi TIDAK dapat merambat di ruang hampa udara (seperti luar angkasa).',
        'Pemantulan bunyi menghasilkan gaung (bunyi pantul terdengar hampir bersamaan) dan gema (terdengar setelah bunyi asli selesai).',
        'Latihan Soal Bab 1:',
        '1. Sebutkan tiga sifat cahaya beserta contohnya di lingkungan sekolah!',
        '2. Mengapa astronot di luar angkasa menggunakan alat komunikasi radio untuk berbicara?',
      ],
    },
    {
      title: 'BAB 2: HARMONI DALAM EKOSISTEM (Hal. 4)',
      subtitle: 'Tujuan Pembelajaran: Menganalisis hubungan makan dan dimakan antar makhluk hidup dalam rantai makanan.',
      lines: [
        '2.1 Rantai Makanan dan Peran Makhluk Hidup',
        'Ekosistem adalah interaksi timbal balik antara makhluk hidup (biotik) dan lingkungan tak hidup (abiotik).',
        'Rantai makanan adalah proses perpindahan energi dari satu makhluk hidup ke makhluk hidup lain melalui makan dan dimakan.',
        'Peran makhluk hidup dalam rantai makanan sawah:',
        '- Produsen: Tumbuhan hijau (padi) yang membuat makanan sendiri melalui fotosintesis dengan bantuan sinar matahari.',
        '- Konsumen Tingkat I (Herbivora): Tikus atau belalang yang memakan tumbuhan padi.',
        '- Konsumen Tingkat II (Karnivora): Ular sawah atau katak yang memakan konsumen tingkat I.',
        '- Konsumen Tingkat III (Puncak): Burung elang yang memangsa ular.',
        '- Dekomposer (Pengurai): Jamur dan bakteri yang menguraikan sisa makhluk hidup mati menjadi unsur hara tanah.',
        'Diagram 2.1 Alur Energi Sawah: Matahari -> Padi -> Tikus -> Ular -> Elang -> Bakteri Pengurai.',
      ],
    },
    {
      title: '2.2 Menjaga Keseimbangan Ekosistem (Hal. 5)',
      subtitle: 'Tujuan Pembelajaran: Mengevaluasi dampak perubahan populasi terhadap keseimbangan jaring-jaring makanan.',
      lines: [
        'Kumpulan beberapa rantai makanan yang saling berhubungan disebut jaring-jaring makanan.',
        'Jika salah satu populasi punah atau berkurang drastis, keseimbangan ekosistem akan terganggu.',
        'Contoh Soal: Apa yang terjadi pada ekosistem sawah jika populasi ular diburu secara berlebihan?',
        'Penyelesaian: Populasi tikus akan meningkat pesat karena kehilangan predator alaminya, sehingga merusak hasil panen padi petani.',
        'Upaya menjaga keseimbangan ekosistem: reboisasi, mengurangi sampah plastik, dan melindungi satwa liar.',
        'Latihan Soal Bab 2:',
        '1. Jelaskan perbedaan antara produsen, konsumen, dan dekomposer!',
        '2. Susunlah satu contoh rantai makanan pada ekosistem hutan dan identifikasi peran masing-masing makhluk hidup!',
      ],
    },
  ];

  for (let i = 0; i < pagesData.length; i++) {
    const p = pagesData[i];
    const page = doc.addPage([595, 842]);
    let y = 780;

    page.drawText(p.title, {
      x: 48,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0.06, 0.32, 0.73),
    });
    y -= 26;

    page.drawText(p.subtitle, {
      x: 48,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.25, 0.3, 0.38),
      maxWidth: 500,
    });
    y -= 32;

    for (const line of p.lines) {
      const wrapped = line.match(/.{1,82}(\s|$)/g) ?? [line];
      for (const chunk of wrapped) {
        page.drawText(chunk.trim(), {
          x: 48,
          y,
          size: 10.5,
          font: fontRegular,
          color: rgb(0.1, 0.14, 0.2),
        });
        y -= 18;
      }
      y -= 6;
    }

    page.drawText(`BUKUCERDAS AI — Contoh Buku Pelajaran IPAS Kelas V · Halaman ${i + 1}`, {
      x: 48,
      y: 36,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    });
  }

  return doc.save();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Health & runtime config endpoint (no secrets exposed)
  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY;
    res.json({
      ok: true,
      geminiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
      maxUploadMb: HARD_MAX_UPLOAD_MB,
      model: 'gemini-3.5-flash-lite',
    });
  });

  // Downloadable genuine multi-page PDF textbook for testing the real Upload -> Gemini pipeline
  app.get('/api/sample-pdf', async (_req, res) => {
    try {
      const bytes = await createSampleTextbookPdf();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Contoh_Buku_IPAS_Kelas5_Bukucerdas.pdf"',
      );
      res.send(Buffer.from(bytes));
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Analyze uploaded PDF using real pdf-lib validation + Gemini PDF understanding
  app.post('/api/books/analyze', upload.single('pdf'), async (req, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'File PDF wajib diunggah.' });
        return;
      }

      const maxMbFromBody = Number(req.body?.maxPdfSizeMb);
      const effectiveMaxMb =
        Number.isFinite(maxMbFromBody) && maxMbFromBody >= 1 && maxMbFromBody <= HARD_MAX_UPLOAD_MB
          ? maxMbFromBody
          : 25;

      if (file.size > effectiveMaxMb * 1024 * 1024) {
        res.status(400).json({
          error: `Ukuran file melebihi batas maksimal konfigurasi (${effectiveMaxMb} MB).`,
        });
        return;
      }

      const isPdfMagic = file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';
      if (!isPdfMagic || !file.originalname.toLowerCase().endsWith('.pdf')) {
        res.status(400).json({
          error: 'File yang diunggah bukan dokumen PDF yang valid. Pastikan file berekstensi .pdf dan tidak rusak.',
        });
        return;
      }

      let totalPages = 1;
      try {
        const pdfDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
        totalPages = pdfDoc.getPageCount();
        if (totalPages < 1) {
          throw new Error('PDF tidak memiliki halaman.');
        }
      } catch {
        res.status(400).json({
          error: 'Dokumen PDF tidak dapat dibaca atau terenkripsi/rusak. Gunakan file PDF yang dapat dibuka secara normal.',
        });
        return;
      }

      const analysis = await analyzePdfWithGemini(file.buffer, file.originalname, totalPages);
      res.json({
        fileName: file.originalname,
        fileSize: file.size,
        totalPages,
        analysis,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Generate grounded learning media (all 10 types)
  app.post('/api/media/generate', async (req, res) => {
    try {
      const { book, chapters, mediaType, options } = req.body as {
        book?: BookRecord;
        chapters?: ChapterRecord[];
        mediaType?: MediaType;
        options?: {
          styleVariant?: string;
          customFocus?: string;
          rppMeta?: LessonPlanMetaOptions;
          atpMeta?: AtpMetaOptions;
          protaMeta?: ProtaMetaOptions;
          prosemMeta?: ProsemMetaOptions;
          analisisCpMeta?: AnalisisCpMetaOptions;
          tujuanPembelajaranMeta?: TujuanPembelajaranMetaOptions;
        };
      };

      if (!book || !Array.isArray(chapters) || chapters.length === 0) {
        res.status(400).json({ error: 'Data buku dan minimal satu bab wajib dipilih.' });
        return;
      }
      if (!mediaType || !VALID_MEDIA_TYPES.has(mediaType)) {
        res.status(400).json({ error: 'Jenis media pembelajaran tidak valid.' });
        return;
      }

      const generated = await generateLearningMediaWithGemini(book, chapters, mediaType, options);
      res.json(generated);
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Custom AI Question Generator
  app.post('/api/questions/generate', async (req, res) => {
    try {
      const { book, chapters, config } = req.body as {
        book?: BookRecord;
        chapters?: ChapterRecord[];
        config?: {
          count: number;
          difficulty: 'mudah' | 'sedang' | 'sulit' | 'hots';
          questionTypes: string[];
          cognitiveLevel: string;
          subchapterFocus?: string;
        };
      };

      if (!book || !Array.isArray(chapters) || chapters.length === 0 || !config) {
        res.status(400).json({ error: 'Data buku, bab, dan konfigurasi soal wajib diisi.' });
        return;
      }

      const count = Math.min(Math.max(Number(config.count) || 5, 1), 20);
      const questionTypes =
        Array.isArray(config.questionTypes) && config.questionTypes.length > 0
          ? config.questionTypes
          : ['pilihan_ganda'];

      const generated = await generateQuestionsWithGemini(book, chapters, {
        count,
        difficulty: config.difficulty || 'sedang',
        questionTypes,
        cognitiveLevel: config.cognitiveLevel || 'C2 Memahami',
        subchapterFocus: config.subchapterFocus,
      });

      res.json(generated);
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Multer error handler
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err && typeof err === 'object' && 'code' in err && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({
          error: `Ukuran file terlalu besar (batas server maksimal ${HARD_MAX_UPLOAD_MB} MB).`,
        });
        return;
      }
      next(err);
    },
  );

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BUKUCERDAS AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
