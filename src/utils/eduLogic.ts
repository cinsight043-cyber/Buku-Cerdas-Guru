import {
  DIMENSI_PROFIL_LULUSAN,
  type AnalisisCpContent,
  type AtpContent,
  type AtpRekapRow,
  type BookRecord,
  type ChapterRecord,
  type LearningMediaRecord,
  type LessonPlanContent,
  type PresentationContent,
  type ProsemContent,
  type ProsemWeekCellStatus,
  type ProtaContent,
  type QuizQuestionItem,
  type QuizRecord,
  type StudentResultRecord,
  type TujuanPembelajaranContent,
} from '../types';

export interface PdfValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePdfUpload(
  fileName: string,
  mimeType: string,
  sizeBytes: number,
  maxSizeMb: number,
): PdfValidationResult {
  const trimmedName = fileName.trim();
  if (!trimmedName) {
    return { valid: false, error: 'Nama file tidak valid.' };
  }
  const hasPdfExt = trimmedName.toLowerCase().endsWith('.pdf');
  const hasPdfMime = !mimeType || mimeType === 'application/pdf' || mimeType === 'application/x-pdf';
  if (!hasPdfExt || !hasPdfMime) {
    return {
      valid: false,
      error: 'Format file harus berupa dokumen PDF (.pdf).',
    };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: 'File PDF kosong dan tidak dapat dibaca.' };
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (sizeBytes > maxBytes) {
    return {
      valid: false,
      error: `Ukuran file melebihi batas maksimal ${maxSizeMb} MB sesuai konfigurasi aplikasi.`,
    };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function sanitizeTextForBlueprint(value: string, maxLength: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, Math.max(0, maxLength - 1)) + '…';
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

export interface QuizGradeBreakdown {
  questionId: string;
  isCorrect: boolean;
  userAnswer: string;
  expectedAnswer: string;
  explanation: string;
  sourcePage: string;
}

export interface QuizGradeResult {
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  predikat: string;
  breakdown: QuizGradeBreakdown[];
}

function normalizeAnswer(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function gradeQuizAttempt(
  questions: QuizQuestionItem[],
  answers: Record<string, string>,
): QuizGradeResult {
  if (questions.length === 0) {
    return {
      score: 0,
      correctAnswers: 0,
      totalQuestions: 0,
      predikat: 'Belum Ada Soal',
      breakdown: [],
    };
  }

  let correctAnswers = 0;
  const breakdown: QuizGradeBreakdown[] = questions.map((q) => {
    const rawUser = (answers[q.id] ?? '').trim();
    const normUser = normalizeAnswer(rawUser);
    const normExpected = normalizeAnswer(q.correctAnswer);

    let isCorrect = false;
    if (q.type === 'pilihan_ganda' || q.type === 'benar_salah') {
      isCorrect = normUser === normExpected && normUser.length > 0;
    } else if (q.type === 'isian_singkat') {
      isCorrect =
        normUser.length > 0 &&
        (normUser === normExpected ||
          normExpected.includes(normUser) ||
          normUser.includes(normExpected));
    } else if (q.type === 'menjodohkan') {
      isCorrect = normUser === normExpected && normUser.length > 0;
    } else {
      // HOTS: keyword match against key terms in expected answer or exact option match
      if (q.options && q.options.length > 0) {
        isCorrect = normUser === normExpected && normUser.length > 0;
      } else {
        const keywords = normExpected.split(' ').filter((w) => w.length >= 4);
        const hits = keywords.filter((kw) => normUser.includes(kw)).length;
        isCorrect = normUser.length >= 10 && (keywords.length === 0 || hits >= Math.ceil(keywords.length * 0.35));
      }
    }

    if (isCorrect) correctAnswers += 1;
    return {
      questionId: q.id,
      isCorrect,
      userAnswer: rawUser || '(Belum dijawab)',
      expectedAnswer: q.correctAnswer,
      explanation: q.explanation,
      sourcePage: q.sourcePage,
    };
  });

  const score = Math.round((correctAnswers / questions.length) * 100);
  let predikat = 'Perlu Pendampingan';
  if (score >= 90) predikat = 'Sangat Baik';
  else if (score >= 75) predikat = 'Baik';
  else if (score >= 60) predikat = 'Cukup';

  return {
    score,
    correctAnswers,
    totalQuestions: questions.length,
    predikat,
    breakdown,
  };
}

export interface DashboardMetrics {
  totalBooks: number;
  totalMaterials: number;
  totalMedia: number;
  totalQuizzes: number;
  averageStudentScore: number;
  mediaByType: Record<string, number>;
  subjectCounts: Array<{ subject: string; count: number }>;
}

export function computeDashboardMetrics(
  books: BookRecord[],
  chapters: ChapterRecord[],
  mediaList: LearningMediaRecord[],
  quizzes: QuizRecord[],
  results: StudentResultRecord[],
): DashboardMetrics {
  const mediaByType: Record<string, number> = {};
  for (const m of mediaList) {
    mediaByType[m.mediaType] = (mediaByType[m.mediaType] ?? 0) + 1;
  }

  const subjectMap = new Map<string, number>();
  for (const b of books) {
    const subj = b.subject || 'Umum';
    subjectMap.set(subj, (subjectMap.get(subj) ?? 0) + 1);
  }
  const subjectCounts = Array.from(subjectMap.entries())
    .map(([subject, count]) => ({ subject, count }))
    .sort((a, b) => b.count - a.count);

  const quizMediaCount = mediaList.filter((m) => m.mediaType === 'kuis').length;
  const materiMediaCount = mediaList.filter((m) => m.mediaType === 'materi').length;

  const averageStudentScore =
    results.length > 0
      ? Math.round(results.reduce((acc, r) => acc + r.score, 0) / results.length)
      : 0;

  return {
    totalBooks: books.length,
    totalMaterials: chapters.length + materiMediaCount,
    totalMedia: mediaList.length,
    totalQuizzes: quizzes.length + quizMediaCount,
    averageStudentScore,
    mediaByType,
    subjectCounts,
  };
}

export function scrambleWordDeterministic(word: string): string {
  const letters = word.toUpperCase().replace(/\s+/g, '').split('');
  if (letters.length <= 2) return letters.join('');
  // Deterministic rotate + swap so it's reliably scrambled without random test flakiness
  const shifted = [...letters.slice(2), ...letters.slice(0, 2)];
  for (let i = 0; i < shifted.length - 1; i += 2) {
    const tmp = shifted[i];
    shifted[i] = shifted[i + 1];
    shifted[i + 1] = tmp;
  }
  if (shifted.join('') === letters.join('')) {
    return letters.reverse().join('');
  }
  return shifted.join('');
}

export function checkWordScrambleAnswer(guess: string, target: string): boolean {
  return normalizeAnswer(guess) === normalizeAnswer(target) && target.trim().length > 0;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildWhatsAppShareUrl(title: string, summary: string, linkUrl: string): string {
  const safeUrl = /^https?:\/\//i.test(linkUrl) ? linkUrl : '';
  const text = `📚 *BUKUCERDAS AI* — ${title}\n\n${summary}${safeUrl ? `\n\nBuka media pembelajaran: ${safeUrl}` : ''}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildPresentationHtml(deck: PresentationContent, bookTitle: string): string {
  const slidesMarkup = deck.slides
    .map(
      (s) => `
    <section class="slide">
      <div class="meta">Slide ${s.slideNumber} · ${escapeHtml(s.category.toUpperCase())} · Sumber: ${escapeHtml(s.sourcePage)}</div>
      <h2>${escapeHtml(s.title)}</h2>
      ${s.subtitle ? `<p class="subtitle">${escapeHtml(s.subtitle)}</p>` : ''}
      <ul>
        ${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
      </ul>
      <div class="hint"><strong>Saran Visual:</strong> ${escapeHtml(s.visualHint)}</div>
      <div class="notes"><strong>Catatan Guru:</strong> ${escapeHtml(s.teacherNotes)}</div>
    </section>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(deck.deckTitle)} — BUKUCERDAS AI</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #F4F7FC; color: #0F172A; margin: 0; padding: 32px; }
    header { max-width: 960px; margin: 0 auto 24px; border-bottom: 2px solid #0F52BA; padding-bottom: 12px; }
    h1 { color: #0F52BA; margin: 0 0 6px; }
    .slide { max-width: 960px; margin: 0 auto 24px; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; padding: 32px; page-break-after: always; }
    .meta { font-size: 12px; color: #64748B; margin-bottom: 8px; font-family: monospace; }
    .subtitle { color: #334155; font-size: 16px; margin-top: 0; }
    ul { line-height: 1.7; padding-left: 20px; }
    .hint, .notes { margin-top: 16px; padding: 12px 16px; border-radius: 10px; font-size: 13px; background: #F8FAFC; border: 1px solid #E2E8F0; }
    .notes { background: #FFFBEB; border-color: #FDE68A; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(deck.deckTitle)}</h1>
    <div>Buku Sumber: ${escapeHtml(bookTitle)} · Sasaran: ${escapeHtml(deck.targetAudience)}</div>
  </header>
  ${slidesMarkup}
</body>
</html>`;
}

export interface NormalizedDeepLearningRpp {
  tema: string;
  identitas: {
    namaSekolah: string;
    namaPenyusun: string;
    mataPelajaran: string;
    kelasFaseSemester: string;
    alokasiWaktu: string;
    tahunPelajaran: string;
  };
  dimensiProfilLulusan: string[];
  alasanPemilihanDimensi: string;
  desainPembelajaran: {
    tujuanPembelajaran: string[];
    catatanSumberTujuan: string;
    praktikPedagogis: string;
    kemitraanPembelajaran: string;
    lingkunganPembelajaran: string;
    pemanfaatanDigital: string;
  };
  pengalamanBelajar: {
    gambaranUmum: string;
    jumlahPertemuan: string;
    memahami: {
      prinsipPembelajaran: string[];
      deskripsiKegiatan: string;
      langkahKegiatan: string[];
      pengetahuanTerkait: string;
      referensiHalaman: string;
    };
    mengaplikasi: {
      prinsipPembelajaran: string[];
      deskripsiKegiatan: string;
      langkahKegiatan: string[];
      referensiHalaman: string;
    };
    merefleksi: {
      prinsipPembelajaran: string[];
      evaluasiDanTindakLanjut: string[];
      pengelolaanBelajarMandiri: string[];
      referensiHalaman: string;
    };
  };
  asesmenPembelajaran: {
    ringkasan: string;
    asesmenAwal: string;
    assessmentAsLearning: string;
    assessmentForLearning: string;
    assessmentOfLearning: string;
    teknikDanInstrumen: string[];
  };
  pengesahan: {
    tempatTanggal: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    namaGuru: string;
    nipGuru: string;
  };
}

export function normalizeLessonPlanContent(
  raw: LessonPlanContent | undefined,
  fallbackTitle = 'Perencanaan Pembelajaran',
): NormalizedDeepLearningRpp {
  const id = raw?.identitas;
  const legacyInti = raw?.kegiatanInti ?? [];
  const legacyPendahuluan = raw?.kegiatanPendahuluan ?? [];
  const legacyPenutup = raw?.kegiatanPenutup ?? [];

  const matchedDimensions = Array.isArray(raw?.identifikasi?.dimensiProfilLulusan)
    ? raw.identifikasi.dimensiProfilLulusan.filter((d) =>
        DIMENSI_PROFIL_LULUSAN.some((official) => official.toLowerCase() === String(d).toLowerCase()),
      )
    : [];

  const canonicalDimensions = matchedDimensions.map(
    (d) =>
      DIMENSI_PROFIL_LULUSAN.find((official) => official.toLowerCase() === String(d).toLowerCase()) ??
      d,
  );

  const tujuan =
    raw?.desainPembelajaran?.tujuanPembelajaran && raw.desainPembelajaran.tujuanPembelajaran.length > 0
      ? raw.desainPembelajaran.tujuanPembelajaran
      : raw?.tujuanPembelajaran && raw.tujuanPembelajaran.length > 0
        ? raw.tujuanPembelajaran
        : ['Tidak ditemukan dalam dokumen'];

  const memahamiSteps =
    raw?.pengalamanBelajar?.memahami?.langkahKegiatan &&
    raw.pengalamanBelajar.memahami.langkahKegiatan.length > 0
      ? raw.pengalamanBelajar.memahami.langkahKegiatan
      : [
          ...legacyPendahuluan.map((p) => p.langkah),
          ...legacyInti.slice(0, 1).map((i) => i.aktivitas),
        ].filter(Boolean);

  const mengaplikasiSteps =
    raw?.pengalamanBelajar?.mengaplikasi?.langkahKegiatan &&
    raw.pengalamanBelajar.mengaplikasi.langkahKegiatan.length > 0
      ? raw.pengalamanBelajar.mengaplikasi.langkahKegiatan
      : legacyInti.slice(1).map((i) => i.aktivitas).filter(Boolean);

  const refleksiA =
    raw?.pengalamanBelajar?.merefleksi?.evaluasiDanTindakLanjut &&
    raw.pengalamanBelajar.merefleksi.evaluasiDanTindakLanjut.length > 0
      ? raw.pengalamanBelajar.merefleksi.evaluasiDanTindakLanjut
      : legacyPenutup.map((p) => p.langkah).filter(Boolean);

  const refleksiB =
    raw?.pengalamanBelajar?.merefleksi?.pengelolaanBelajarMandiri &&
    raw.pengalamanBelajar.merefleksi.pengelolaanBelajarMandiri.length > 0
      ? raw.pengalamanBelajar.merefleksi.pengelolaanBelajarMandiri
      : (raw?.refleksiGuru ?? []).filter(Boolean);

  const namaPenyusun = id?.namaPenyusun || 'Guru Mata Pelajaran';

  return {
    tema: raw?.tema || id?.materiPokok || fallbackTitle,
    identitas: {
      namaSekolah: id?.namaSekolah || id?.satuanPendidikan || '............................................................................',
      namaPenyusun,
      mataPelajaran: id?.mataPelajaran || 'Tidak ditemukan dalam dokumen',
      kelasFaseSemester: id?.kelasFaseSemester || id?.kelasFase || 'Tidak ditemukan dalam dokumen',
      alokasiWaktu: id?.alokasiWaktu || '2 x 35 menit',
      tahunPelajaran: id?.tahunPelajaran || '2025/2026',
    },
    dimensiProfilLulusan: canonicalDimensions,
    alasanPemilihanDimensi: raw?.identifikasi?.alasanPemilihan || '',
    desainPembelajaran: {
      tujuanPembelajaran: tujuan,
      catatanSumberTujuan: raw?.desainPembelajaran?.catatanSumberTujuan || raw?.catatanSumberTujuan || '',
      praktikPedagogis:
        raw?.desainPembelajaran?.praktikPedagogis ||
        'Pembelajaran kontekstual, diskusi kolaboratif, dan inkuiri terbimbing berbasis buku sumber.',
      kemitraanPembelajaran:
        raw?.desainPembelajaran?.kemitraanPembelajaran ||
        'Kolaborasi antar peserta didik dalam kelompok belajar serta komunikasi dengan orang tua untuk pendampingan praktik di rumah.',
      lingkunganPembelajaran:
        raw?.desainPembelajaran?.lingkunganPembelajaran ||
        'Ruang kelas yang aman, nyaman, inklusif, dan saling memuliakan sehingga peserta didik berani menyampaikan pendapat dan bertanya.',
      pemanfaatanDigital:
        raw?.desainPembelajaran?.pemanfaatanDigital ||
        'Pemanfaatan media pembelajaran digital interaktif, presentasi visual, dan kuis daring berbasis buku sumber.',
    },
    pengalamanBelajar: {
      gambaranUmum:
        raw?.pengalamanBelajar?.gambaranUmum ||
        'Peserta didik aktif terlibat dalam pengalaman belajar memahami, mengaplikasi, dan merefleksi dalam suasana yang saling memuliakan dengan menerapkan prinsip pembelajaran berkesadaran, bermakna, dan menggembirakan.',
      jumlahPertemuan: raw?.pengalamanBelajar?.jumlahPertemuan || id?.alokasiWaktu || '1 Pertemuan',
      memahami: {
        prinsipPembelajaran:
          raw?.pengalamanBelajar?.memahami?.prinsipPembelajaran?.length
            ? raw.pengalamanBelajar.memahami.prinsipPembelajaran
            : ['Berkesadaran', 'Bermakna'],
        deskripsiKegiatan: raw?.pengalamanBelajar?.memahami?.deskripsiKegiatan || '',
        langkahKegiatan: memahamiSteps,
        pengetahuanTerkait: raw?.pengalamanBelajar?.memahami?.pengetahuanTerkait || '',
        referensiHalaman: raw?.pengalamanBelajar?.memahami?.referensiHalaman || legacyInti[0]?.referensiHalaman || '',
      },
      mengaplikasi: {
        prinsipPembelajaran:
          raw?.pengalamanBelajar?.mengaplikasi?.prinsipPembelajaran?.length
            ? raw.pengalamanBelajar.mengaplikasi.prinsipPembelajaran
            : ['Bermakna', 'Menggembirakan'],
        deskripsiKegiatan: raw?.pengalamanBelajar?.mengaplikasi?.deskripsiKegiatan || '',
        langkahKegiatan: mengaplikasiSteps,
        referensiHalaman: raw?.pengalamanBelajar?.mengaplikasi?.referensiHalaman || legacyInti[1]?.referensiHalaman || '',
      },
      merefleksi: {
        prinsipPembelajaran:
          raw?.pengalamanBelajar?.merefleksi?.prinsipPembelajaran?.length
            ? raw.pengalamanBelajar.merefleksi.prinsipPembelajaran
            : ['Berkesadaran', 'Bermakna'],
        evaluasiDanTindakLanjut: refleksiA,
        pengelolaanBelajarMandiri: refleksiB,
        referensiHalaman: raw?.pengalamanBelajar?.merefleksi?.referensiHalaman || '',
      },
    },
    asesmenPembelajaran: {
      ringkasan:
        raw?.asesmenPembelajaran?.ringkasan ||
        'Asesmen pembelajaran mendalam dilaksanakan pada awal, proses, dan akhir pembelajaran melalui asesmen sebagai pembelajaran, untuk pembelajaran, dan hasil pembelajaran.',
      asesmenAwal: raw?.asesmenPembelajaran?.asesmenAwal || '',
      assessmentAsLearning:
        raw?.asesmenPembelajaran?.assessmentAsLearning ||
        'Penilaian diri dan penilaian sejawat untuk membantu peserta didik memantau pemahamannya secara mandiri.',
      assessmentForLearning:
        raw?.asesmenPembelajaran?.assessmentForLearning ||
        raw?.asesmen?.formatif ||
        'Observasi proses belajar dan pemberian umpan balik konstruktif selama diskusi dan eksplorasi.',
      assessmentOfLearning:
        raw?.asesmenPembelajaran?.assessmentOfLearning ||
        raw?.asesmen?.sumatif ||
        'Evaluasi pencapaian tujuan pembelajaran pada akhir pertemuan beserta tindak lanjut pengayaan atau pendampingan.',
      teknikDanInstrumen:
        raw?.asesmenPembelajaran?.teknikDanInstrumen?.length
          ? raw.asesmenPembelajaran.teknikDanInstrumen
          : raw?.asesmen?.instrumen
            ? [raw.asesmen.instrumen]
            : ['Observasi', 'Penilaian Diri', 'Penilaian Sejawat', 'Penilaian Kinerja', 'Tes Tertulis'],
    },
    pengesahan: {
      tempatTanggal:
        raw?.pengesahan?.tempatTanggal?.trim() || '..........................., ......................... 2026',
      namaKepalaSekolah:
        raw?.pengesahan?.namaKepalaSekolah?.trim() || '......................................................',
      nipKepalaSekolah:
        raw?.pengesahan?.nipKepalaSekolah?.trim() || '............................................',
      namaGuru: raw?.pengesahan?.namaGuru?.trim() || namaPenyusun,
      nipGuru: raw?.pengesahan?.nipGuru?.trim() || '............................................',
    },
  };
}

export function buildLessonPlanDocHtml(
  plan: NormalizedDeepLearningRpp,
  sourceReferences: string[],
): string {
  const selectedSet = new Set(plan.dimensiProfilLulusan.map((d) => d.toLowerCase()));
  const row1 = DIMENSI_PROFIL_LULUSAN.slice(0, 4);
  const row2 = DIMENSI_PROFIL_LULUSAN.slice(4, 8);

  const renderDimensiRow = (items: readonly string[]) =>
    `<tr>${items
      .map((dim) => {
        const checked = selectedSet.has(dim.toLowerCase());
        return `<td style="width:25%;vertical-align:top;padding:4px;">
          <div style="border:1px solid ${checked ? '#34D399' : '#CBD5E1'};background:${checked ? '#ECFDF5' : '#FFFFFF'};padding:7px 9px;font-size:10pt;font-weight:${checked ? '700' : '400'};color:${checked ? '#0F172A' : '#475569'};">
            ${checked ? '&#9745;' : '&#9744;'} ${escapeHtml(dim)}
          </div>
        </td>`;
      })
      .join('')}</tr>`;

  const renderBullets = (items: string[]) =>
    items.length > 0
      ? `<ul style="margin:6px 0 4px 20px;padding:0;">${items
          .map((item) => `<li style="margin-bottom:4px;text-align:justify;">${escapeHtml(item)}</li>`)
          .join('')}</ul>`
      : '';

  const renderNumbered = (items: string[]) =>
    items.length > 0
      ? `<ol style="margin:6px 0 4px 20px;padding:0;">${items
          .map((item) => `<li style="margin-bottom:4px;text-align:justify;">${escapeHtml(item)}</li>`)
          .join('')}</ol>`
      : '';

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>Perencanaan Pembelajaran - ${escapeHtml(plan.tema)}</title>
  <style>
    @page { size: A4; margin: 18mm 18mm 18mm 18mm; }
    body { font-family: 'Segoe UI', 'Calibri', 'Plus Jakarta Sans', Arial, sans-serif; color: #0F172A; font-size: 10.5pt; line-height: 1.55; margin: 20px; }
    .doc-title { text-align: center; font-weight: 800; font-size: 13.5pt; letter-spacing: 0.5px; margin: 0; color: #0F172A; }
    .doc-theme { text-align: center; font-size: 11.5pt; font-weight: 600; color: #334155; margin: 4px 0 18px; }
    .sec-bar { background: #D9EAD3; font-weight: 800; padding: 7px 14px; font-size: 10.5pt; letter-spacing: 0.3px; margin-top: 14px; border: 1px solid #CBD5E1; border-bottom: none; color: #0F172A; }
    table.sheet { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    table.sheet > tbody > tr > td { border: 1px solid #CBD5E1; padding: 11px 14px; vertical-align: top; }
    .ident-table td { border: none; border-bottom: 1px solid #F1F5F9; padding: 4px 6px; font-size: 10.5pt; }
    .box-border { border: 1px solid #CBD5E1; padding: 12px 14px; margin-bottom: 14px; }
    .sub-heading { font-weight: 700; font-size: 10.5pt; color: #0F172A; margin: 0 0 4px; }
    .prinsip { font-style: italic; color: #475569; margin: 0 0 6px; font-size: 9.8pt; }
    .prinsip strong { font-style: normal; color: #065F46; }
    .source-ref { font-size: 9.5pt; font-weight: 700; color: #0F52BA; text-align: right; }
    .callout-sage { background: #ECFDF5; border: 1px solid #A7F3D0; padding: 8px 12px; margin-top: 8px; font-size: 9.8pt; color: #1E293B; }
    .callout-gray { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 8px 12px; margin-top: 8px; font-size: 9.8pt; color: #334155; }
    table.assess-grid { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 8px -8px; }
    table.assess-grid td { width: 33.33%; vertical-align: top; padding: 10px 12px; font-size: 9.8pt; }
    table.sig-table { width: 100%; border-collapse: collapse; margin-top: 26px; page-break-inside: avoid; }
    table.sig-table td { width: 50%; vertical-align: top; padding: 4px 16px; border: none; font-size: 10.5pt; }
  </style>
</head>
<body>
  <h1 class="doc-title">PERENCANAAN PEMBELAJARAN</h1>
  <p class="doc-theme">&ldquo;${escapeHtml(plan.tema)}&rdquo;</p>

  <div class="sec-bar">A. &nbsp;IDENTITAS MODUL</div>
  <div class="box-border">
    <table class="ident-table" style="width:100%;border-collapse:collapse;">
      <tr><td style="width:32%;color:#334155;">Nama Sekolah</td><td style="width:3%;color:#64748B;">:</td><td style="font-weight:700;">${escapeHtml(plan.identitas.namaSekolah)}</td></tr>
      <tr><td style="color:#334155;">Nama Penyusun</td><td style="color:#64748B;">:</td><td style="font-weight:700;">${escapeHtml(plan.identitas.namaPenyusun)}</td></tr>
      <tr><td style="color:#334155;">Mata Pelajaran</td><td style="color:#64748B;">:</td><td style="font-weight:700;">${escapeHtml(plan.identitas.mataPelajaran)}</td></tr>
      <tr><td style="color:#334155;">Kelas / Fase / Semester</td><td style="color:#64748B;">:</td><td style="font-weight:700;">${escapeHtml(plan.identitas.kelasFaseSemester)}</td></tr>
      <tr><td style="color:#334155;">Alokasi Waktu</td><td style="color:#64748B;">:</td><td style="font-weight:700;">${escapeHtml(plan.identitas.alokasiWaktu)}</td></tr>
      <tr><td style="color:#334155;border-bottom:none;">Tahun Pelajaran</td><td style="color:#64748B;border-bottom:none;">:</td><td style="font-weight:700;border-bottom:none;">${escapeHtml(plan.identitas.tahunPelajaran)}</td></tr>
    </table>
  </div>

  <div class="sec-bar">B. &nbsp;IDENTIFIKASI</div>
  <div class="box-border">
    <div class="sub-heading">Dimensi Profil Lulusan</div>
    <p style="font-style:italic;margin:0 0 8px;color:#475569;font-size:9.8pt;">Pilihlah dimensi profil lulusan yang akan dicapai dalam pembelajaran:</p>
    <table style="width:100%;border-collapse:collapse;">
      ${renderDimensiRow(row1)}
      ${renderDimensiRow(row2)}
    </table>
    ${plan.alasanPemilihanDimensi ? `<div class="callout-gray">${escapeHtml(plan.alasanPemilihanDimensi)}</div>` : ''}
  </div>

  <div class="sec-bar">C. &nbsp;DESAIN PEMBELAJARAN</div>
  <table class="sheet">
    <tr><td>
      <div class="sub-heading">Tujuan Pembelajaran</div>
      ${renderBullets(plan.desainPembelajaran.tujuanPembelajaran)}
      ${plan.desainPembelajaran.catatanSumberTujuan ? `<p style="font-style:italic;font-size:9.5pt;color:#475569;margin:6px 0 0;">Catatan sumber: ${escapeHtml(plan.desainPembelajaran.catatanSumberTujuan)}</p>` : ''}
    </td></tr>
    <tr><td>
      <div class="sub-heading">Praktik Pedagogis</div>
      <p style="margin:0;text-align:justify;">${escapeHtml(plan.desainPembelajaran.praktikPedagogis)}</p>
    </td></tr>
    <tr><td>
      <div class="sub-heading">Kemitraan Pembelajaran (opsional)</div>
      <p style="margin:0;text-align:justify;">${escapeHtml(plan.desainPembelajaran.kemitraanPembelajaran)}</p>
    </td></tr>
    <tr><td>
      <div class="sub-heading">Lingkungan Pembelajaran</div>
      <p style="margin:0;text-align:justify;">${escapeHtml(plan.desainPembelajaran.lingkunganPembelajaran)}</p>
    </td></tr>
    <tr><td>
      <div class="sub-heading">Pemanfaatan Digital (opsional)</div>
      <p style="margin:0;text-align:justify;">${escapeHtml(plan.desainPembelajaran.pemanfaatanDigital)}</p>
    </td></tr>
  </table>

  <div class="sec-bar">D. &nbsp;PENGALAMAN BELAJAR</div>
  <table class="sheet">
    <tr><td style="background:#F8FAFC;">
      <table style="width:100%;border-collapse:collapse;"><tr>
        <td style="border:none;padding:0;font-weight:700;">Langkah-Langkah Pembelajaran</td>
        <td style="border:none;padding:0;text-align:right;font-size:9.5pt;color:#475569;">${escapeHtml(plan.pengalamanBelajar.jumlahPertemuan)}</td>
      </tr></table>
      <p style="font-style:italic;margin:4px 0 0;color:#334155;font-size:9.8pt;">${escapeHtml(plan.pengalamanBelajar.gambaranUmum)}</p>
    </td></tr>
    <tr><td>
      <table style="width:100%;border-collapse:collapse;"><tr>
        <td style="border:none;padding:0;">
          <div class="sub-heading">Memahami</div>
          <div class="prinsip">Prinsip pembelajaran: <strong>${escapeHtml(plan.pengalamanBelajar.memahami.prinsipPembelajaran.join(', '))}</strong></div>
        </td>
        <td style="border:none;padding:0;vertical-align:top;" class="source-ref">${plan.pengalamanBelajar.memahami.referensiHalaman ? `Sumber: ${escapeHtml(plan.pengalamanBelajar.memahami.referensiHalaman)}` : ''}</td>
      </tr></table>
      ${plan.pengalamanBelajar.memahami.deskripsiKegiatan ? `<p style="margin:0 0 6px;text-align:justify;">${escapeHtml(plan.pengalamanBelajar.memahami.deskripsiKegiatan)}</p>` : ''}
      ${renderNumbered(plan.pengalamanBelajar.memahami.langkahKegiatan)}
      ${plan.pengalamanBelajar.memahami.pengetahuanTerkait ? `<div class="callout-sage"><strong>Pengetahuan Esensial, Aplikatif &amp; Nilai Karakter:</strong> ${escapeHtml(plan.pengalamanBelajar.memahami.pengetahuanTerkait)}</div>` : ''}
    </td></tr>
    <tr><td>
      <table style="width:100%;border-collapse:collapse;"><tr>
        <td style="border:none;padding:0;">
          <div class="sub-heading">Mengaplikasi</div>
          <div class="prinsip">Prinsip pembelajaran: <strong>${escapeHtml(plan.pengalamanBelajar.mengaplikasi.prinsipPembelajaran.join(', '))}</strong></div>
        </td>
        <td style="border:none;padding:0;vertical-align:top;" class="source-ref">${plan.pengalamanBelajar.mengaplikasi.referensiHalaman ? `Sumber: ${escapeHtml(plan.pengalamanBelajar.mengaplikasi.referensiHalaman)}` : ''}</td>
      </tr></table>
      ${plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan ? `<p style="margin:0 0 6px;text-align:justify;">${escapeHtml(plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan)}</p>` : ''}
      ${renderNumbered(plan.pengalamanBelajar.mengaplikasi.langkahKegiatan)}
    </td></tr>
    <tr><td>
      <table style="width:100%;border-collapse:collapse;"><tr>
        <td style="border:none;padding:0;">
          <div class="sub-heading">Merefleksi</div>
          <div class="prinsip">Prinsip pembelajaran: <strong>${escapeHtml(plan.pengalamanBelajar.merefleksi.prinsipPembelajaran.join(', '))}</strong></div>
        </td>
        <td style="border:none;padding:0;vertical-align:top;" class="source-ref">${plan.pengalamanBelajar.merefleksi.referensiHalaman ? `Sumber: ${escapeHtml(plan.pengalamanBelajar.merefleksi.referensiHalaman)}` : ''}</td>
      </tr></table>
      <p style="margin:6px 0 2px;font-weight:700;">a. Evaluasi dan pemaknaan proses, hasil tindakan/praktik nyata, serta tindak lanjut:</p>
      ${renderBullets(plan.pengalamanBelajar.merefleksi.evaluasiDanTindakLanjut)}
      <p style="margin:8px 0 2px;font-weight:700;">b. Pengelolaan proses belajar secara mandiri (strategi berhasil &amp; perbaikan motivasi/kepercayaan diri):</p>
      ${renderBullets(plan.pengalamanBelajar.merefleksi.pengelolaanBelajarMandiri)}
    </td></tr>
  </table>

  <div class="sec-bar">E. &nbsp;Asesmen Pembelajaran</div>
  <div class="box-border">
    <p style="margin:0 0 8px;font-style:italic;color:#334155;">${escapeHtml(plan.asesmenPembelajaran.ringkasan)}</p>
    ${plan.asesmenPembelajaran.asesmenAwal ? `<div class="callout-gray" style="margin-bottom:10px;"><strong style="color:#0F172A;">Asesmen Awal Pembelajaran</strong><br/>${escapeHtml(plan.asesmenPembelajaran.asesmenAwal)}</div>` : ''}
    <table class="assess-grid">
      <tr>
        <td style="background:#EFF6FF;border:1px solid #BFDBFE;">
          <div style="font-weight:700;color:#0F52BA;margin-bottom:2px;">Assessment as Learning</div>
          <div style="font-size:8.8pt;color:#64748B;margin-bottom:6px;">Asesmen sebagai pembelajaran (penilaian diri &amp; sejawat)</div>
          <div>${escapeHtml(plan.asesmenPembelajaran.assessmentAsLearning)}</div>
        </td>
        <td style="background:#ECFDF5;border:1px solid #A7F3D0;">
          <div style="font-weight:700;color:#065F46;margin-bottom:2px;">Assessment for Learning</div>
          <div style="font-size:8.8pt;color:#64748B;margin-bottom:6px;">Asesmen untuk pembelajaran (umpan balik proses)</div>
          <div>${escapeHtml(plan.asesmenPembelajaran.assessmentForLearning)}</div>
        </td>
        <td style="background:#FFFBEB;border:1px solid #FDE68A;">
          <div style="font-weight:700;color:#78350F;margin-bottom:2px;">Assessment of Learning</div>
          <div style="font-size:8.8pt;color:#64748B;margin-bottom:6px;">Asesmen hasil pembelajaran (pencapaian &amp; tindak lanjut)</div>
          <div>${escapeHtml(plan.asesmenPembelajaran.assessmentOfLearning)}</div>
        </td>
      </tr>
    </table>
    <p style="margin:10px 0 0;font-size:9.8pt;"><strong>Teknik &amp; Instrumen Penilaian:</strong> ${escapeHtml(plan.asesmenPembelajaran.teknikDanInstrumen.join(' · '))}</p>
    ${sourceReferences.length > 0 ? `<p style="margin:6px 0 0;font-size:9pt;color:#475569;">Referensi Buku Sumber: ${escapeHtml(sourceReferences.join(', '))}</p>` : ''}
  </div>

  <!-- Lembar Tanda Tangan Pengesahan (1. Kepala Sekolah, 2. Guru) -->
  <table class="sig-table">
    <tr>
      <td>
        <div>Mengetahui,</div>
        <div>Kepala Sekolah</div>
        <div style="height:64px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(plan.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(plan.pengesahan.nipKepalaSekolah)}</div>
      </td>
      <td>
        <div>${escapeHtml(plan.pengesahan.tempatTanggal)}</div>
        <div>Guru Mata Pelajaran</div>
        <div style="height:64px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(plan.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(plan.pengesahan.nipGuru)}</div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface NormalizedAtpRow {
  no: number;
  kodeTp: string;
  elemenCp: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  kompetensi: string;
  profilPelajarPancasila: string;
  jp: number;
  semester: 1 | 2;
  referensiHalaman: string;
}

export interface NormalizedAtp {
  kop: string;
  identitas: {
    satuanPendidikan: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran: string;
    namaGuru: string;
    alokasiWaktu: string;
  };
  alurUrutan: Array<{
    kodeTp: string;
    ringkasan: string;
  }>;
  tabelAtp: NormalizedAtpRow[];
  rekapitulasi: AtpRekapRow[];
  totalRekap: {
    jumlahTp: number;
    jpSem1: number;
    jpSem2: number;
    totalJp: number;
  };
  pengesahan: {
    tempatTanggal: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    namaGuru: string;
    nipGuru: string;
  };
}

export function normalizeAtpContent(
  raw: AtpContent | undefined,
  fallbackSubject = 'Mata Pelajaran',
): NormalizedAtp {
  const id = raw?.identitas;
  const rawRows = Array.isArray(raw?.tabelAtp) ? raw.tabelAtp : [];

  const tabelAtp: NormalizedAtpRow[] = rawRows.map((row, idx) => {
    const parsedJp = Number(row.jp);
    const safeJp = Number.isFinite(parsedJp) && parsedJp > 0 ? Math.round(parsedJp) : 4;
    const semVal = Number(row.semester) === 2 ? 2 : 1;
    return {
      no: idx + 1,
      kodeTp: String(row.kodeTp || `TP ${idx + 1}.1`).trim(),
      elemenCp: String(row.elemenCp || 'Pemahaman Materi').trim(),
      tujuanPembelajaran: String(row.tujuanPembelajaran || 'Tidak ditemukan dalam dokumen').trim(),
      materiPokok: String(row.materiPokok || 'Tidak ditemukan dalam dokumen').trim(),
      kompetensi: String(row.kompetensi || 'Identifikasi, Analisis').trim(),
      profilPelajarPancasila: String(row.profilPelajarPancasila || 'Bernalar Kritis, Mandiri').trim(),
      jp: safeJp,
      semester: semVal,
      referensiHalaman: String(row.referensiHalaman || '').trim(),
    };
  });

  // Build Bagian B flow from tabelAtp (respecting optional custom ringkasan from raw.alurUrutan)
  const rawAlurMap = new Map<string, string>();
  if (Array.isArray(raw?.alurUrutan)) {
    for (const item of raw.alurUrutan) {
      if (item?.kodeTp) {
        rawAlurMap.set(item.kodeTp.trim().toLowerCase(), (item.ringkasan || '').trim());
      }
    }
  }
  const alurUrutan = tabelAtp.map((row) => ({
    kodeTp: row.kodeTp,
    ringkasan: rawAlurMap.get(row.kodeTp.toLowerCase()) || row.materiPokok,
  }));

  // Deterministic Bagian D rekapitulasi grouped by Elemen CP preserving first-seen order
  const elemenOrder: string[] = [];
  const elemenStats = new Map<
    string,
    { elemenCp: string; jumlahTp: number; jpSem1: number; jpSem2: number; totalJp: number }
  >();

  for (const row of tabelAtp) {
    const key = row.elemenCp.toLowerCase();
    if (!elemenStats.has(key)) {
      elemenOrder.push(key);
      elemenStats.set(key, {
        elemenCp: row.elemenCp,
        jumlahTp: 0,
        jpSem1: 0,
        jpSem2: 0,
        totalJp: 0,
      });
    }
    const bucket = elemenStats.get(key)!;
    bucket.jumlahTp += 1;
    if (row.semester === 2) {
      bucket.jpSem2 += row.jp;
    } else {
      bucket.jpSem1 += row.jp;
    }
    bucket.totalJp += row.jp;
  }

  const rekapitulasi: AtpRekapRow[] = elemenOrder.map((key, idx) => {
    const b = elemenStats.get(key)!;
    return {
      no: idx + 1,
      elemenCp: b.elemenCp,
      jumlahTp: b.jumlahTp,
      jpSem1: b.jpSem1,
      jpSem2: b.jpSem2,
      totalJp: b.totalJp,
    };
  });

  const totalRekap = rekapitulasi.reduce(
    (acc, r) => ({
      jumlahTp: acc.jumlahTp + r.jumlahTp,
      jpSem1: acc.jpSem1 + r.jpSem1,
      jpSem2: acc.jpSem2 + r.jpSem2,
      totalJp: acc.totalJp + r.totalJp,
    }),
    { jumlahTp: 0, jpSem1: 0, jpSem2: 0, totalJp: 0 },
  );

  const namaGuru = id?.namaGuru?.trim() || 'Guru Mata Pelajaran';
  const defaultAlokasi = totalRekap.totalJp > 0 ? `${totalRekap.totalJp} JP` : '36 JP';

  return {
    kop: raw?.kop?.trim() || 'KOP',
    identitas: {
      satuanPendidikan: id?.satuanPendidikan?.trim() || '............................................................',
      mataPelajaran: id?.mataPelajaran?.trim() || fallbackSubject,
      faseKelas: id?.faseKelas?.trim() || 'Tidak ditemukan dalam dokumen',
      tahunPelajaran: id?.tahunPelajaran?.trim() || '2025/2026',
      namaGuru,
      alokasiWaktu: id?.alokasiWaktu?.trim() || defaultAlokasi,
    },
    alurUrutan,
    tabelAtp,
    rekapitulasi,
    totalRekap,
    pengesahan: {
      tempatTanggal:
        raw?.pengesahan?.tempatTanggal?.trim() || '..........................., ......................... 2026',
      namaKepalaSekolah:
        raw?.pengesahan?.namaKepalaSekolah?.trim() || '......................................................',
      nipKepalaSekolah:
        raw?.pengesahan?.nipKepalaSekolah?.trim() || '............................................',
      namaGuru: raw?.pengesahan?.namaGuru?.trim() || namaGuru,
      nipGuru: raw?.pengesahan?.nipGuru?.trim() || '............................................',
    },
  };
}

/**
 * Generates a Landscape A4 Word-compatible (.doc) document mirroring Format_ATP.pdf 1:1
 * (KOP, Bagian A Identitas, Bagian B Alur Urutan TP, Bagian C Tabel ATP 8 kolom,
 * Bagian D Rekapitulasi Alokasi Waktu 6 kolom + TOTAL, and Pengesahan Kepala Sekolah & Guru).
 */
export function buildAtpDocHtml(atp: NormalizedAtp, sourceReferences: string[]): string {
  const alurHtml = atp.alurUrutan
    .map(
      (step, idx) => `
      <div class="tp-bar">${escapeHtml(step.kodeTp)}${step.ringkasan ? ` &mdash; <span style="font-weight:400;">${escapeHtml(step.ringkasan)}</span>` : ''}</div>
      ${idx < atp.alurUrutan.length - 1 ? '<div class="tp-arrow">&rarr;</div>' : ''}`,
    )
    .join('');

  const tabelRowsHtml = atp.tabelAtp
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:700;text-align:center;">${escapeHtml(r.kodeTp)}</td>
        <td>${escapeHtml(r.elemenCp)}</td>
        <td style="text-align:justify;">${escapeHtml(r.tujuanPembelajaran)}</td>
        <td>${escapeHtml(r.materiPokok)}</td>
        <td>${escapeHtml(r.kompetensi)}</td>
        <td>${escapeHtml(r.profilPelajarPancasila)}</td>
        <td style="text-align:center;font-weight:700;">${r.jp}</td>
      </tr>`,
    )
    .join('');

  const rekapRowsHtml = atp.rekapitulasi
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td>${escapeHtml(r.elemenCp)}</td>
        <td style="text-align:center;">${r.jumlahTp}</td>
        <td style="text-align:center;">${r.jpSem1}</td>
        <td style="text-align:center;">${r.jpSem2}</td>
        <td style="text-align:center;font-weight:700;">${r.totalJp}</td>
      </tr>`,
    )
    .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>Alur Tujuan Pembelajaran (ATP) - ${escapeHtml(atp.identitas.mataPelajaran)}</title>
  <style>
    @page WordSection1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.5cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: 'Calibri', 'Arial', sans-serif; color: #111827; font-size: 10pt; line-height: 1.45; margin: 0; }
    .kop { text-align: center; font-size: 12pt; font-weight: 700; padding-bottom: 8px; border-bottom: 3px solid #111827; margin-bottom: 16px; white-space: pre-line; }
    h2 { font-size: 11.5pt; font-weight: 700; color: #111827; margin: 14px 0 8px; text-transform: uppercase; letter-spacing: 0.3px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    table.ident td { border: 1px solid #111827; padding: 6px 8px; vertical-align: top; }
    table.ident td.lbl { width: 20%; font-weight: 700; background: #F8FAFC; }
    table.ident td.val { width: 30%; }
    .alur-box { border: 1px solid #94A3B8; padding: 10px 12px; margin-bottom: 14px; }
    .tp-bar { background: #1B365D; color: #FFFFFF; font-weight: 700; padding: 4px 10px; font-size: 9.5pt; }
    .tp-arrow { color: #111827; font-weight: 700; font-size: 11pt; padding: 2px 4px; }
    table.grid th { background: #1B365D; color: #FFFFFF; border: 1px solid #111827; padding: 7px 6px; font-size: 9.5pt; font-weight: 700; text-align: center; }
    table.grid td { border: 1px solid #111827; padding: 6px; vertical-align: top; font-size: 9.5pt; }
    table.grid tr.total-row td { font-weight: 700; background: #F8FAFC; }
    table.sig { width: 100%; border-collapse: collapse; margin-top: 28px; page-break-inside: avoid; }
    table.sig td { width: 50%; text-align: center; vertical-align: top; border: none; padding: 4px 16px; font-size: 10pt; }
    .foot { margin-top: 12px; font-size: 8.5pt; color: #475569; text-align: right; }
  </style>
</head>
<body>
<div class="WordSection1">
  <div class="kop">${escapeHtml(atp.kop)}</div>

  <h2>BAGIAN A &mdash; IDENTITAS</h2>
  <table class="ident">
    <tr>
      <td class="lbl">Satuan Pendidikan</td>
      <td class="val">${escapeHtml(atp.identitas.satuanPendidikan)}</td>
      <td class="lbl">Mata Pelajaran</td>
      <td class="val">${escapeHtml(atp.identitas.mataPelajaran)}</td>
    </tr>
    <tr>
      <td class="lbl">Fase / Kelas</td>
      <td class="val">${escapeHtml(atp.identitas.faseKelas)}</td>
      <td class="lbl">Tahun Pelajaran</td>
      <td class="val">${escapeHtml(atp.identitas.tahunPelajaran)}</td>
    </tr>
    <tr>
      <td class="lbl">Nama Guru</td>
      <td class="val">${escapeHtml(atp.identitas.namaGuru)}</td>
      <td class="lbl">Alokasi Waktu</td>
      <td class="val">${escapeHtml(atp.identitas.alokasiWaktu)}</td>
    </tr>
  </table>

  <h2>BAGIAN B &mdash; ALUR URUTAN TUJUAN PEMBELAJARAN</h2>
  <div class="alur-box">${alurHtml}</div>

  <h2>BAGIAN C &mdash; TABEL ALUR TUJUAN PEMBELAJARAN</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:4%;">No</th>
        <th style="width:8%;">Kode TP</th>
        <th style="width:12%;">Elemen CP</th>
        <th style="width:26%;">Tujuan Pembelajaran</th>
        <th style="width:15%;">Materi Pokok</th>
        <th style="width:14%;">Kompetensi</th>
        <th style="width:15%;">Profil Pelajar Pancasila</th>
        <th style="width:6%;">JP</th>
      </tr>
    </thead>
    <tbody>${tabelRowsHtml}</tbody>
  </table>

  <h2>BAGIAN D &mdash; REKAPITULASI ALOKASI WAKTU</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:7%;">No</th>
        <th style="width:37%;">Elemen CP</th>
        <th style="width:14%;">Jumlah TP</th>
        <th style="width:14%;">JP Sem 1</th>
        <th style="width:14%;">JP Sem 2</th>
        <th style="width:14%;">Total JP</th>
      </tr>
    </thead>
    <tbody>
      ${rekapRowsHtml}
      <tr class="total-row">
        <td colspan="2" style="text-align:right;padding-right:10px;">TOTAL</td>
        <td style="text-align:center;">${atp.totalRekap.jumlahTp}</td>
        <td style="text-align:center;">${atp.totalRekap.jpSem1}</td>
        <td style="text-align:center;">${atp.totalRekap.jpSem2}</td>
        <td style="text-align:center;">${atp.totalRekap.totalJp}</td>
      </tr>
    </tbody>
  </table>

  <table class="sig">
    <tr>
      <td>
        <div>Mengetahui,</div>
        <div>Kepala Sekolah</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(atp.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(atp.pengesahan.nipKepalaSekolah)}</div>
      </td>
      <td>
        <div>${escapeHtml(atp.pengesahan.tempatTanggal)}</div>
        <div>Guru</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(atp.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(atp.pengesahan.nipGuru)}</div>
      </td>
    </tr>
  </table>

  <div class="foot">BUKUCERDAS AI &middot; Alur Tujuan Pembelajaran (ATP)${sourceReferences.length > 0 ? ` &middot; Referensi Buku Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</div>
</div>
</body>
</html>`;
}

export interface NormalizedProtaWeekRow {
  semester: 1 | 2;
  bulan: string;
  mingguKalender: number;
  tidakEfektif: number;
  efektif: number;
  jp: number;
  keterangan: string;
}

export interface NormalizedProtaWeekTotals {
  mingguKalender: number;
  tidakEfektif: number;
  efektif: number;
  jp: number;
}

export interface NormalizedProtaPlanRow {
  no: number;
  kodeTp: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  elemenCp: string;
  alokasiJp: number;
  semester: 1 | 2;
  referensiHalaman: string;
}

export interface NormalizedProta {
  kop: string;
  identitas: {
    satuanPendidikan: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran: string;
    alokasiWaktu: string;
    jpPerMinggu: number;
  };
  sem1Weeks: NormalizedProtaWeekRow[];
  subtotal1: NormalizedProtaWeekTotals;
  sem2Weeks: NormalizedProtaWeekRow[];
  subtotal2: NormalizedProtaWeekTotals;
  totalWeeks: NormalizedProtaWeekTotals;
  sem1Plans: NormalizedProtaPlanRow[];
  sem2Plans: NormalizedProtaPlanRow[];
  totalAlokasiJp: number;
  pengesahan: {
    tempatTanggal: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    namaGuru: string;
    nipGuru: string;
  };
}

const DEFAULT_SEM1_MONTHS: Array<{ bulan: string; mingguKalender: number; tidakEfektif: number; keterangan: string }> = [
  { bulan: 'Juli', mingguKalender: 4, tidakEfektif: 2, keterangan: 'Libur & MPLS' },
  { bulan: 'Agustus', mingguKalender: 4, tidakEfektif: 0, keterangan: 'KBM Efektif' },
  { bulan: 'September', mingguKalender: 4, tidakEfektif: 1, keterangan: 'Asesmen Tengah Semester' },
  { bulan: 'Oktober', mingguKalender: 5, tidakEfektif: 0, keterangan: 'KBM Efektif' },
  { bulan: 'November', mingguKalender: 4, tidakEfektif: 0, keterangan: 'KBM Efektif' },
  { bulan: 'Desember', mingguKalender: 5, tidakEfektif: 3, keterangan: 'AAS, Pengolahan Nilai & Rapor' },
];

const DEFAULT_SEM2_MONTHS: Array<{ bulan: string; mingguKalender: number; tidakEfektif: number; keterangan: string }> = [
  { bulan: 'Januari', mingguKalender: 4, tidakEfektif: 1, keterangan: 'Awal Semester Genap' },
  { bulan: 'Februari', mingguKalender: 4, tidakEfektif: 0, keterangan: 'KBM Efektif' },
  { bulan: 'Maret', mingguKalender: 4, tidakEfektif: 1, keterangan: 'ATS / Kegiatan Tengah Semester' },
  { bulan: 'April', mingguKalender: 4, tidakEfektif: 1, keterangan: 'Libur Hari Besar' },
  { bulan: 'Mei', mingguKalender: 5, tidakEfektif: 1, keterangan: 'KBM Efektif & Persiapan ASAT' },
  { bulan: 'Juni', mingguKalender: 4, tidakEfektif: 3, keterangan: 'ASAT, Rapor & Libur Kenaikan' },
];

function sumProtaWeeks(rows: NormalizedProtaWeekRow[]): NormalizedProtaWeekTotals {
  return rows.reduce(
    (acc, r) => ({
      mingguKalender: acc.mingguKalender + r.mingguKalender,
      tidakEfektif: acc.tidakEfektif + r.tidakEfektif,
      efektif: acc.efektif + r.efektif,
      jp: acc.jp + r.jp,
    }),
    { mingguKalender: 0, tidakEfektif: 0, efektif: 0, jp: 0 },
  );
}

export function normalizeProtaContent(
  raw: ProtaContent | undefined,
  fallbackSubject = 'Mata Pelajaran',
): NormalizedProta {
  const id = raw?.identitas;
  const rawJpPerMinggu = Number(id?.jpPerMinggu);
  const jpPerMinggu =
    Number.isFinite(rawJpPerMinggu) && rawJpPerMinggu >= 1 && rawJpPerMinggu <= 12
      ? Math.round(rawJpPerMinggu)
      : 3;

  const rawWeeks = Array.isArray(raw?.distribusiMinggu) ? raw.distribusiMinggu : [];
  const rawByMonth = new Map<string, (typeof rawWeeks)[number]>();
  for (const w of rawWeeks) {
    if (w?.bulan) {
      rawByMonth.set(String(w.bulan).trim().toLowerCase(), w);
    }
  }

  const buildSemesterWeeks = (
    semester: 1 | 2,
    defaults: typeof DEFAULT_SEM1_MONTHS,
  ): NormalizedProtaWeekRow[] =>
    defaults.map((def) => {
      const matched = rawByMonth.get(def.bulan.toLowerCase());
      const mkRaw = Number(matched?.mingguKalender);
      const teRaw = Number(matched?.tidakEfektif);
      const mingguKalender =
        Number.isFinite(mkRaw) && mkRaw >= 1 && mkRaw <= 6 ? Math.round(mkRaw) : def.mingguKalender;
      const tidakEfektif =
        Number.isFinite(teRaw) && teRaw >= 0 && teRaw <= mingguKalender
          ? Math.round(teRaw)
          : Math.min(def.tidakEfektif, mingguKalender);
      const efektif = Math.max(0, mingguKalender - tidakEfektif);
      const jp = efektif * jpPerMinggu;
      return {
        semester,
        bulan: def.bulan,
        mingguKalender,
        tidakEfektif,
        efektif,
        jp,
        keterangan: String(matched?.keterangan ?? def.keterangan).trim(),
      };
    });

  const sem1Weeks = buildSemesterWeeks(1, DEFAULT_SEM1_MONTHS);
  const sem2Weeks = buildSemesterWeeks(2, DEFAULT_SEM2_MONTHS);
  const subtotal1 = sumProtaWeeks(sem1Weeks);
  const subtotal2 = sumProtaWeeks(sem2Weeks);
  const totalWeeks: NormalizedProtaWeekTotals = {
    mingguKalender: subtotal1.mingguKalender + subtotal2.mingguKalender,
    tidakEfektif: subtotal1.tidakEfektif + subtotal2.tidakEfektif,
    efektif: subtotal1.efektif + subtotal2.efektif,
    jp: subtotal1.jp + subtotal2.jp,
  };

  const rawPlans = Array.isArray(raw?.rencanaProgram) ? raw.rencanaProgram : [];
  const normalizedAllPlans = rawPlans.map((row, idx) => {
    const parsedJp = Number(row.alokasiJp);
    const safeJp = Number.isFinite(parsedJp) && parsedJp > 0 ? Math.round(parsedJp) : jpPerMinggu * 3;
    const semVal: 1 | 2 = Number(row.semester) === 2 ? 2 : 1;
    return {
      kodeTp: String(row.kodeTp || `TP ${semVal}.${idx + 1}`).trim(),
      tujuanPembelajaran: String(row.tujuanPembelajaran || 'Tidak ditemukan dalam dokumen').trim(),
      materiPokok: String(row.materiPokok || 'Tidak ditemukan dalam dokumen').trim(),
      elemenCp: String(row.elemenCp || 'Pemahaman Materi').trim(),
      alokasiJp: safeJp,
      semester: semVal,
      referensiHalaman: String(row.referensiHalaman || '').trim(),
    };
  });

  // Ensure sequential numbering across Semester 1 first, then Semester 2
  const sem1Raw = normalizedAllPlans.filter((p) => p.semester === 1);
  const sem2Raw = normalizedAllPlans.filter((p) => p.semester === 2);

  let seqNo = 1;
  const sem1Plans: NormalizedProtaPlanRow[] = sem1Raw.map((p) => ({ ...p, no: seqNo++ }));
  const sem2Plans: NormalizedProtaPlanRow[] = sem2Raw.map((p) => ({ ...p, no: seqNo++ }));
  const totalAlokasiJp = [...sem1Plans, ...sem2Plans].reduce((sum, r) => sum + r.alokasiJp, 0);

  const defaultAlokasi =
    totalAlokasiJp > 0
      ? `${totalAlokasiJp} JP (${jpPerMinggu} JP / Minggu)`
      : `${totalWeeks.jp} JP (${jpPerMinggu} JP / Minggu)`;

  return {
    kop: raw?.kop?.trim() || 'KOP',
    identitas: {
      satuanPendidikan:
        id?.satuanPendidikan?.trim() || '............................................................',
      mataPelajaran: id?.mataPelajaran?.trim() || fallbackSubject,
      faseKelas: id?.faseKelas?.trim() || 'Tidak ditemukan dalam dokumen',
      tahunPelajaran: id?.tahunPelajaran?.trim() || '2025/2026',
      alokasiWaktu: id?.alokasiWaktu?.trim() || defaultAlokasi,
      jpPerMinggu,
    },
    sem1Weeks,
    subtotal1,
    sem2Weeks,
    subtotal2,
    totalWeeks,
    sem1Plans,
    sem2Plans,
    totalAlokasiJp,
    pengesahan: {
      tempatTanggal:
        raw?.pengesahan?.tempatTanggal?.trim() || '..........................., ......................... 2026',
      namaKepalaSekolah:
        raw?.pengesahan?.namaKepalaSekolah?.trim() || '......................................................',
      nipKepalaSekolah:
        raw?.pengesahan?.nipKepalaSekolah?.trim() || '............................................',
      namaGuru: raw?.pengesahan?.namaGuru?.trim() || 'Guru Mata Pelajaran',
      nipGuru: raw?.pengesahan?.nipGuru?.trim() || '............................................',
    },
  };
}

/**
 * Generates a Portrait A4 Word-compatible (.doc) document mirroring Fotmat_Program_Tahunan.pdf 1:1
 * (KOP, PROGRAM TAHUNAN (PROTA), Bagian A Identitas, Bagian B Distribusi Minggu Efektif
 * with Semester 1 & 2 merged Sem cells + Subtotals + TOTAL KESELURUHAN,
 * Bagian C Rencana Program Tahunan with SEMESTER 1 & SEMESTER 2 shaded banners + TOTAL ALOKASI WAKTU,
 * and centered 2-column Kepala Sekolah & Guru pengesahan).
 */
export function buildProtaDocHtml(prota: NormalizedProta, sourceReferences: string[]): string {
  const renderWeekRows = (
    semesterLabel: string,
    rows: NormalizedProtaWeekRow[],
    subtotalLabel: string,
    subtotal: NormalizedProtaWeekTotals,
  ) => {
    const body = rows
      .map(
        (r, idx) => `<tr>
          ${idx === 0 ? `<td rowspan="${rows.length}" style="text-align:center;vertical-align:middle;font-weight:700;">${semesterLabel}</td>` : ''}
          <td>${escapeHtml(r.bulan)}</td>
          <td style="text-align:center;">${r.mingguKalender}</td>
          <td style="text-align:center;">${r.tidakEfektif}</td>
          <td style="text-align:center;font-weight:700;">${r.efektif}</td>
          <td style="text-align:center;font-weight:700;">${r.jp}</td>
          <td>${escapeHtml(r.keterangan)}</td>
        </tr>`,
      )
      .join('');
    return `${body}
      <tr class="subtotal-row">
        <td style="font-weight:700;">${subtotalLabel}</td>
        <td colspan="4" style="text-align:right;padding-right:8px;">${subtotal.mingguKalender} Minggu Kalender &middot; ${subtotal.tidakEfektif} Tdk Efektif &middot; <strong>${subtotal.efektif} Minggu Efektif</strong></td>
        <td style="text-align:center;font-weight:700;">${subtotal.jp}</td>
        <td>Semester ${semesterLabel}</td>
      </tr>`;
  };

  const renderPlanRows = (rows: NormalizedProtaPlanRow[]) =>
    rows
      .map(
        (r) => `<tr>
          <td style="text-align:center;">${r.no}</td>
          <td style="text-align:center;font-weight:700;">${escapeHtml(r.kodeTp)}</td>
          <td style="text-align:justify;">
            <div>${escapeHtml(r.tujuanPembelajaran)}</div>
            <div style="margin-top:3px;font-size:9pt;color:#334155;"><strong>Materi Pokok:</strong> ${escapeHtml(r.materiPokok)}${r.referensiHalaman ? ` <span style="color:#0F52BA;">(${escapeHtml(r.referensiHalaman)})</span>` : ''}</div>
          </td>
          <td>${escapeHtml(r.elemenCp)}</td>
          <td style="text-align:center;font-weight:700;">${r.alokasiJp} JP</td>
          <td style="text-align:center;">${r.semester}</td>
        </tr>`,
      )
      .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>Program Tahunan (PROTA) - ${escapeHtml(prota.identitas.mataPelajaran)}</title>
  <style>
    @page WordSection1 { size: 21.0cm 29.7cm; mso-page-orientation: portrait; margin: 1.8cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: 'Calibri', 'Arial', sans-serif; color: #111827; font-size: 10pt; line-height: 1.4; margin: 0; }
    .kop { text-align: center; font-size: 11.5pt; font-weight: 700; padding-bottom: 8px; border-bottom: 3px solid #111827; margin-bottom: 16px; white-space: pre-line; }
    h1 { text-align: center; font-size: 13pt; font-weight: 700; margin: 0 0 14px; letter-spacing: 0.4px; }
    .sec-bar { background: #F1F5F9; border-left: 5px solid #1B365D; padding: 5px 10px; font-size: 10.5pt; font-weight: 700; color: #111827; margin: 14px 0 8px; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    table.ident td { border: 1px solid #111827; padding: 6px 8px; vertical-align: top; }
    table.ident td.lbl { width: 32%; font-weight: 600; background: #F8FAFC; }
    table.grid th { background: #1B365D; color: #FFFFFF; border: 1px solid #111827; padding: 6px 5px; font-size: 9.2pt; font-weight: 700; text-align: center; }
    table.grid td { border: 1px solid #111827; padding: 5px 6px; vertical-align: top; font-size: 9.2pt; }
    tr.subtotal-row td { background: #F8FAFC; }
    tr.total-row td { font-weight: 700; background: #F1F5F9; }
    tr.sem-banner td { background: #E5E7EB; font-weight: 700; color: #111827; padding: 6px 8px; }
    table.sig { width: 100%; border-collapse: collapse; margin-top: 26px; page-break-inside: avoid; }
    table.sig td { width: 50%; text-align: center; vertical-align: top; border: none; padding: 4px 12px; font-size: 10pt; }
    .foot { margin-top: 12px; font-size: 8.5pt; color: #475569; text-align: right; }
  </style>
</head>
<body>
<div class="WordSection1">
  <div class="kop">${escapeHtml(prota.kop)}</div>
  <h1>PROGRAM TAHUNAN (PROTA)</h1>

  <div class="sec-bar">BAGIAN A &mdash; IDENTITAS</div>
  <table class="ident">
    <tr><td class="lbl">Satuan Pendidikan</td><td>${escapeHtml(prota.identitas.satuanPendidikan)}</td></tr>
    <tr><td class="lbl">Mata Pelajaran</td><td>${escapeHtml(prota.identitas.mataPelajaran)}</td></tr>
    <tr><td class="lbl">Fase / Kelas</td><td>${escapeHtml(prota.identitas.faseKelas)}</td></tr>
    <tr><td class="lbl">Tahun Pelajaran</td><td>${escapeHtml(prota.identitas.tahunPelajaran)}</td></tr>
    <tr><td class="lbl">Alokasi Waktu</td><td>${escapeHtml(prota.identitas.alokasiWaktu)}</td></tr>
  </table>

  <div class="sec-bar">BAGIAN B &mdash; DISTRIBUSI MINGGU EFEKTIF</div>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:9%;">Sem</th>
        <th style="width:14%;">Bulan</th>
        <th style="width:14%;">Minggu Kalender</th>
        <th style="width:12%;">Tdk Efektif</th>
        <th style="width:10%;">Efektif</th>
        <th style="width:9%;">JP</th>
        <th style="width:32%;">Keterangan</th>
      </tr>
    </thead>
    <tbody>
      ${renderWeekRows('1', prota.sem1Weeks, 'Subtotal 1', prota.subtotal1)}
      ${renderWeekRows('2', prota.sem2Weeks, 'Subtotal 2', prota.subtotal2)}
      <tr class="total-row">
        <td colspan="5" style="text-align:right;padding-right:8px;">TOTAL KESELURUHAN</td>
        <td style="text-align:center;">${prota.totalWeeks.jp}</td>
        <td>${prota.totalWeeks.efektif} Minggu Efektif (${prota.identitas.jpPerMinggu} JP/mgg)</td>
      </tr>
    </tbody>
  </table>

  <div class="sec-bar">BAGIAN C &mdash; RENCANA PROGRAM TAHUNAN</div>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:6%;">No</th>
        <th style="width:11%;">Kode TP</th>
        <th style="width:43%;">Tujuan Pembelajaran &amp; Materi Pokok</th>
        <th style="width:18%;">Elemen CP</th>
        <th style="width:12%;">Alokasi JP</th>
        <th style="width:10%;">Semester</th>
      </tr>
    </thead>
    <tbody>
      <tr class="sem-banner"><td colspan="6">SEMESTER 1</td></tr>
      ${renderPlanRows(prota.sem1Plans)}
      <tr class="sem-banner"><td colspan="6">SEMESTER 2</td></tr>
      ${renderPlanRows(prota.sem2Plans)}
      <tr class="total-row">
        <td colspan="4">TOTAL ALOKASI WAKTU</td>
        <td style="text-align:center;">${prota.totalAlokasiJp} JP</td>
        <td style="text-align:center;">1 &amp; 2</td>
      </tr>
    </tbody>
  </table>

  <table class="sig">
    <tr>
      <td>
        <div>Mengetahui,</div>
        <div>Kepala Sekolah</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(prota.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(prota.pengesahan.nipKepalaSekolah)}</div>
      </td>
      <td>
        <div>${escapeHtml(prota.pengesahan.tempatTanggal)}</div>
        <div>Guru</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(prota.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(prota.pengesahan.nipGuru)}</div>
      </td>
    </tr>
  </table>

  <div class="foot">BUKUCERDAS AI &middot; Program Tahunan (PROTA)${sourceReferences.length > 0 ? ` &middot; Referensi Buku Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</div>
</div>
</body>
</html>`;
}

export const PROSEM_MONTHS_SEM1 = [
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const PROSEM_MONTHS_SEM2 = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
] as const;

export interface NormalizedProsemCell {
  status: ProsemWeekCellStatus;
  jp: number;
  label: string;
}

export interface NormalizedProsemRow {
  no: number;
  tujuanPembelajaran: string;
  jp: number;
  weeksByMonth: Record<string, NormalizedProsemCell[]>;
  keterangan: string;
  referensiHalaman: string;
}

export interface NormalizedProsem {
  kop: string;
  identitas: {
    satuanPendidikan: string;
    mataPelajaran: string;
    faseKelas: string;
    guruPengampu: string;
    semester: 1 | 2;
    semesterLabel: string;
    tahunPelajaran: string;
  };
  months: string[];
  rows: NormalizedProsemRow[];
  totalJp: number;
  catatan: string[];
  pengesahan: {
    tempatTanggal: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    namaGuru: string;
    nipGuru: string;
  };
}

function parseProsemWeekCell(rawCell: unknown, semester: 1 | 2): NormalizedProsemCell {
  if (rawCell === null || rawCell === undefined || rawCell === '') {
    return { status: '', jp: 0, label: '' };
  }

  if (typeof rawCell === 'number') {
    if (Number.isFinite(rawCell) && rawCell > 0) {
      const n = Math.round(rawCell);
      return { status: 'jp', jp: n, label: String(n) };
    }
    return { status: '', jp: 0, label: '' };
  }

  if (typeof rawCell === 'object') {
    const obj = rawCell as { status?: unknown; jp?: unknown; label?: unknown };
    const statusStr = String(obj.status ?? '').trim().toLowerCase();
    const numJp = Number(obj.jp);
    if (statusStr === 'jp' || (Number.isFinite(numJp) && numJp > 0)) {
      const n = Number.isFinite(numJp) && numJp > 0 ? Math.round(numJp) : 2;
      return { status: 'jp', jp: n, label: String(obj.label || n).trim() };
    }
    if (statusStr === 'libur' || statusStr === 'l') {
      return { status: 'libur', jp: 0, label: 'L' };
    }
    if (statusStr === 'pts' || statusStr === 'sts') {
      return { status: 'pts', jp: 0, label: 'STS' };
    }
    if (statusStr === 'pas' || statusStr === 'pat' || statusStr === 'sas') {
      return { status: 'pas', jp: 0, label: semester === 2 ? 'PAT' : 'SAS' };
    }
    if (obj.label) {
      return parseProsemWeekCell(String(obj.label), semester);
    }
    return { status: '', jp: 0, label: '' };
  }

  const str = String(rawCell).trim();
  if (!str || str === '-' || str === '0') {
    return { status: '', jp: 0, label: '' };
  }

  const upper = str.toUpperCase();
  if (upper === 'L' || upper.includes('LIBUR') || upper.includes('MPLS')) {
    return { status: 'libur', jp: 0, label: 'L' };
  }
  if (upper.includes('STS') || upper.includes('PTS') || upper.includes('ATS') || upper.includes('TENGAH')) {
    return { status: 'pts', jp: 0, label: 'STS' };
  }
  if (upper.includes('SAS') || upper.includes('PAS') || upper.includes('PAT') || upper.includes('ASAT') || upper.includes('AKHIR')) {
    return { status: 'pas', jp: 0, label: semester === 2 ? 'PAT' : 'SAS' };
  }

  const numMatch = str.match(/\d+/);
  if (numMatch) {
    const n = Number(numMatch[0]);
    if (Number.isFinite(n) && n > 0) {
      return { status: 'jp', jp: n, label: String(n) };
    }
  }

  return { status: '', jp: 0, label: '' };
}

export function normalizeProsemContent(
  raw: ProsemContent | undefined,
  fallbackSubject = 'Mata Pelajaran',
): NormalizedProsem {
  const id = raw?.identitas;
  const semester: 1 | 2 = Number(id?.semester) === 2 ? 2 : 1;
  const months =
    semester === 2 ? [...PROSEM_MONTHS_SEM2] : [...PROSEM_MONTHS_SEM1];
  const tahunPelajaran = id?.tahunPelajaran?.trim() || '2026/2027';
  const guruPengampu = id?.guruPengampu?.trim() || 'Guru Mata Pelajaran';

  const rawRows = Array.isArray(raw?.daftarMateri) ? raw.daftarMateri : [];
  const rows: NormalizedProsemRow[] = rawRows.map((row, idx) => {
    const rawDist = row?.distribusiBulan ?? {};
    const distLookup = new Map<string, unknown[]>();
    for (const [k, v] of Object.entries(rawDist)) {
      if (Array.isArray(v)) {
        distLookup.set(k.trim().toLowerCase(), v);
      }
    }

    const weeksByMonth: Record<string, NormalizedProsemCell[]> = {};
    let summedJp = 0;

    for (const m of months) {
      const rawArr = distLookup.get(m.toLowerCase()) ?? [];
      const cells: NormalizedProsemCell[] = [];
      for (let w = 0; w < 4; w++) {
        const parsed = parseProsemWeekCell(rawArr[w], semester);
        if (parsed.status === 'jp') {
          summedJp += parsed.jp;
        }
        cells.push(parsed);
      }
      weeksByMonth[m] = cells;
    }

    const declaredJp = Number(row?.jp);
    const safeJp =
      summedJp > 0
        ? summedJp
        : Number.isFinite(declaredJp) && declaredJp > 0
          ? Math.round(declaredJp)
          : 6;

    const ref = String(row?.referensiHalaman || '').trim();
    const ket = String(row?.keterangan || ref || '').trim();

    return {
      no: idx + 1,
      tujuanPembelajaran: String(row?.tujuanPembelajaran || 'Tidak ditemukan dalam dokumen').trim(),
      jp: safeJp,
      weeksByMonth,
      keterangan: ket,
      referensiHalaman: ref,
    };
  });

  const totalJp = rows.reduce((acc, r) => acc + r.jp, 0);

  const defaultCatatan =
    semester === 2
      ? [
          `Bulan efektif dihitung berdasarkan kalender pendidikan tahun ${tahunPelajaran}.`,
          'Asesmen Sumatif Tengah Semester (STS) dijadwalkan pada minggu ke-4 Maret.',
          'Penilaian Akhir Tahun (PAT) / ASAT dijadwalkan pada minggu ke-2 Juni.',
        ]
      : [
          `Bulan efektif dihitung berdasarkan kalender pendidikan tahun ${tahunPelajaran}.`,
          'Asesmen Sumatif Tengah Semester (STS) dijadwalkan pada minggu ke-4 September.',
          'Asesmen Sumatif Akhir Semester (SAS) dijadwalkan pada minggu ke-2 Desember.',
        ];

  const catatan =
    Array.isArray(raw?.catatan) && raw.catatan.filter((c) => String(c || '').trim()).length > 0
      ? raw.catatan.map((c) => String(c).trim()).filter(Boolean)
      : defaultCatatan;

  return {
    kop: raw?.kop?.trim() || 'KOP',
    identitas: {
      satuanPendidikan: id?.satuanPendidikan?.trim() || '',
      mataPelajaran: id?.mataPelajaran?.trim() || fallbackSubject,
      faseKelas: id?.faseKelas?.trim() || 'Tidak ditemukan dalam dokumen',
      guruPengampu,
      semester,
      semesterLabel: semester === 2 ? 'Genap (2)' : 'Ganjil (1)',
      tahunPelajaran,
    },
    months,
    rows,
    totalJp,
    catatan,
    pengesahan: {
      tempatTanggal:
        raw?.pengesahan?.tempatTanggal?.trim() || '..........................., ......................... 2026',
      namaKepalaSekolah:
        raw?.pengesahan?.namaKepalaSekolah?.trim() || '......................................................',
      nipKepalaSekolah:
        raw?.pengesahan?.nipKepalaSekolah?.trim() || '............................................',
      namaGuru: raw?.pengesahan?.namaGuru?.trim() || guruPengampu,
      nipGuru: raw?.pengesahan?.nipGuru?.trim() || '............................................',
    },
  };
}

function getProsemCellStyle(status: ProsemWeekCellStatus): string {
  switch (status) {
    case 'jp':
      return 'background:#DBEAFE;color:#1B365D;font-weight:700;';
    case 'libur':
      return 'background:#FEE2E2;color:#991B1B;font-weight:700;';
    case 'pts':
      return 'background:#FEF3C7;color:#92400E;font-weight:700;';
    case 'pas':
      return 'background:#EDE9FE;color:#5B21B6;font-weight:700;';
    default:
      return 'background:#FFFFFF;color:#0F172A;';
  }
}

/**
 * Generates a Landscape A4 Word-compatible (.doc) document mirroring Format_Program_Semester.pdf 1:1
 * (KOP + horizontal rule, PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN ..., 2-col metadata,
 * Legenda, Navy-header matrix table with 6 months x 4 weekly cells, Catatan bullets, and Pengesahan).
 */
export function buildProsemDocHtml(prosem: NormalizedProsem, sourceReferences: string[]): string {
  const monthHeadersHtml = prosem.months
    .map((m) => `<th colspan="4" style="width:9%;">${escapeHtml(m)}</th>`)
    .join('');

  const weekSubHeadersHtml = prosem.months
    .map(
      () =>
        `<th class="wk-sub">1</th><th class="wk-sub">2</th><th class="wk-sub">3</th><th class="wk-sub">4</th>`,
    )
    .join('');

  const rowsHtml = prosem.rows
    .map((row) => {
      const weekCellsHtml = prosem.months
        .flatMap((m) =>
          (row.weeksByMonth[m] ?? []).map(
            (cell) =>
              `<td class="wk-cell" style="${getProsemCellStyle(cell.status)}">${escapeHtml(cell.label)}</td>`,
          ),
        )
        .join('');
      return `<tr>
        <td style="text-align:center;font-weight:600;">${row.no}</td>
        <td style="text-align:left;">${escapeHtml(row.tujuanPembelajaran)}</td>
        <td style="text-align:center;font-weight:700;">${row.jp}</td>
        ${weekCellsHtml}
        <td style="font-size:8.5pt;">${escapeHtml(row.keterangan)}</td>
      </tr>`;
    })
    .join('');

  const catatanHtml = prosem.catatan
    .map((c) => `<li style="margin-bottom:3px;">${escapeHtml(c)}</li>`)
    .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>Program Semester (PROSEM) - ${escapeHtml(prosem.identitas.mataPelajaran)}</title>
  <style>
    @page WordSection1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.4cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: 'Calibri', 'Arial', sans-serif; color: #111827; font-size: 9.5pt; line-height: 1.38; margin: 0; }
    .kop { text-align: center; font-size: 11.5pt; font-weight: 700; padding-bottom: 8px; border-bottom: 3px solid #111827; margin-bottom: 16px; white-space: pre-line; }
    h1 { text-align: center; font-size: 13pt; font-weight: 700; margin: 0 0 14px; letter-spacing: 0.3px; }
    table.meta { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    table.meta td { border: none; padding: 3px 4px; font-size: 9.5pt; vertical-align: top; }
    .legend { font-size: 8.8pt; color: #1E293B; margin: 4px 0 8px; }
    .swatch { display: inline-block; padding: 1px 5px; border: 1px solid #94A3B8; font-weight: 700; font-size: 8pt; margin-right: 3px; }
    table.grid { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    table.grid th { background: #1B365D; color: #FFFFFF; border: 1px solid #111827; padding: 5px 3px; font-size: 8.5pt; font-weight: 700; text-align: center; }
    table.grid th.wk-sub { background: #264978; font-size: 7.5pt; padding: 2px 1px; width: 2.25%; }
    table.grid td { border: 1px solid #111827; padding: 5px 4px; vertical-align: top; font-size: 8.8pt; }
    table.grid td.wk-cell { text-align: center; vertical-align: middle; font-size: 7.8pt; padding: 3px 1px; }
    table.grid tr.total-row td { background: #F1F5F9; font-weight: 700; }
    .catatan-title { font-weight: 700; font-size: 9.5pt; margin: 10px 0 4px; }
    ul.catatan { margin: 0 0 14px 20px; padding: 0; font-size: 9pt; }
    table.sig { width: 100%; border-collapse: collapse; margin-top: 24px; page-break-inside: avoid; }
    table.sig td { width: 50%; text-align: center; vertical-align: top; border: none; padding: 4px 16px; font-size: 9.5pt; }
    .foot { margin-top: 10px; font-size: 8pt; color: #475569; text-align: right; }
  </style>
</head>
<body>
<div class="WordSection1">
  <div class="kop">${escapeHtml(prosem.kop)}</div>
  <h1>PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN ${escapeHtml(prosem.identitas.tahunPelajaran)}</h1>

  <table class="meta">
    <tr>
      <td style="width:16%;font-weight:600;">Mata Pelajaran</td>
      <td style="width:34%;">: ${escapeHtml(prosem.identitas.mataPelajaran)}</td>
      <td style="width:14%;font-weight:600;">Fase / Kelas</td>
      <td style="width:36%;">: ${escapeHtml(prosem.identitas.faseKelas)}</td>
    </tr>
    <tr>
      <td style="font-weight:600;">Guru Pengampu</td>
      <td>: ${escapeHtml(prosem.identitas.guruPengampu)}</td>
      <td style="font-weight:600;">Semester</td>
      <td>: ${escapeHtml(prosem.identitas.semesterLabel)}</td>
    </tr>
  </table>

  <div class="legend">
    <strong>Legenda:</strong>
    <span class="swatch" style="background:#DBEAFE;color:#1B365D;">JP</span> JP Aktif &nbsp;|&nbsp;
    <span class="swatch" style="background:#FEE2E2;color:#991B1B;">L</span> Libur &nbsp;|&nbsp;
    <span class="swatch" style="background:#FEF3C7;color:#92400E;">STS</span> PTS/Sumatif Tengah &nbsp;|&nbsp;
    <span class="swatch" style="background:#EDE9FE;color:#5B21B6;">${prosem.identitas.semester === 2 ? 'PAT' : 'SAS'}</span> PAS/PAT
  </div>

  <table class="grid">
    <thead>
      <tr>
        <th rowspan="2" style="width:3.5%;">No</th>
        <th rowspan="2" style="width:27%;">Tujuan Pembelajaran</th>
        <th rowspan="2" style="width:4.5%;">JP</th>
        ${monthHeadersHtml}
        <th rowspan="2" style="width:11%;">Ket</th>
      </tr>
      <tr>
        ${weekSubHeadersHtml}
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr class="total-row">
        <td colspan="2" style="text-align:right;padding-right:8px;">TOTAL ALOKASI JP SEMESTER ${prosem.identitas.semester}</td>
        <td style="text-align:center;">${prosem.totalJp}</td>
        <td colspan="25" style="font-weight:500;color:#334155;">${prosem.rows.length} Tujuan Pembelajaran Terjadwal</td>
      </tr>
    </tbody>
  </table>

  <div class="catatan-title">Catatan:</div>
  <ul class="catatan">${catatanHtml}</ul>

  <table class="sig">
    <tr>
      <td>
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div style="height:58px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(prosem.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(prosem.pengesahan.nipKepalaSekolah)}</div>
      </td>
      <td>
        <div>${escapeHtml(prosem.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div style="height:58px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(prosem.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(prosem.pengesahan.nipGuru)}</div>
      </td>
    </tr>
  </table>

  <div class="foot">BUKUCERDAS AI &middot; Program Semester (PROSEM)${sourceReferences.length > 0 ? ` &middot; Referensi Buku Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</div>
</div>
</body>
</html>`;
}

export interface NormalizedAnalisisCpRasional {
  no: number;
  uraian: string;
  deskripsi: string;
}

export interface NormalizedAnalisisCpTujuan {
  no: number;
  tujuan: string;
  indikatorUmum: string;
}

export interface NormalizedAnalisisCpElemen {
  no: number;
  elemen: string;
  deskripsiElemen: string;
  cakupanKontenUtama: string;
}

export interface NormalizedAnalisisCpFase {
  fase: string;
  capaianPembelajaran: string;
  kompetensiKunci: string;
  kontenMateriPokok: string;
}

export interface NormalizedAnalisisCpKko {
  no: number;
  elemen: string;
  kkoArahTp: string;
}

export interface NormalizedAnalisisCpProfil {
  no: number;
  dimensiProfilLulusan: string;
  elemenTerkait: string;
  relevansi: boolean;
}

export interface NormalizedAnalisisCp {
  kop: string;
  identitas: {
    satuanPendidikan: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran: string;
    namaGuru: string;
    nipNuptk: string;
  };
  rasionalMapel: NormalizedAnalisisCpRasional[];
  tujuanMapel: NormalizedAnalisisCpTujuan[];
  karakteristikElemen: NormalizedAnalisisCpElemen[];
  capaianFase: NormalizedAnalisisCpFase[];
  penjabaranKko: NormalizedAnalisisCpKko[];
  keterkaitanProfil: NormalizedAnalisisCpProfil[];
  pengesahan: {
    tempatTanggal: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    namaGuru: string;
    nipGuru: string;
  };
}

const DEFAULT_RASIONAL_LABELS = [
  'Pentingnya Mapel',
  'Kaitan Profil Lulusan',
  'Orientasi Pembelajaran',
] as const;

function parseRelevansiFlag(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  if (raw === null || raw === undefined) return true;
  const s = String(raw).trim().toLowerCase();
  if (!s) return true;
  if (s === 'false' || s === '0' || s === 'tidak' || s === '-' || s === 'no') return false;
  return true;
}

export function normalizeAnalisisCpContent(
  raw: AnalisisCpContent | undefined,
  fallbackSubject = 'Mata Pelajaran',
): NormalizedAnalisisCp {
  const id = raw?.identitas;
  const namaGuru = id?.namaGuru?.trim() || 'Guru Mata Pelajaran';
  const nipNuptk = id?.nipNuptk?.trim() || '............................................';
  const faseKelas = id?.faseKelas?.trim() || 'Tidak ditemukan dalam dokumen';
  const extractedFase = faseKelas.split('/')[0]?.trim() || 'Fase Sesuai Jenjang';

  // Bagian B: Always guarantee the 3 canonical rows matching Format_Analisis_CP.pdf
  const rawRasional = Array.isArray(raw?.rasionalMapel) ? raw.rasionalMapel : [];
  const rasionalMapel: NormalizedAnalisisCpRasional[] = DEFAULT_RASIONAL_LABELS.map((label, idx) => {
    const matched =
      rawRasional.find((r) => String(r?.uraian || '').trim().toLowerCase() === label.toLowerCase()) ??
      rawRasional[idx];
    return {
      no: idx + 1,
      uraian: String(matched?.uraian || label).trim(),
      deskripsi: String(matched?.deskripsi || 'Sesuai ruang lingkup materi pada buku sumber.').trim(),
    };
  });

  // Bagian C: Tujuan Mata Pelajaran
  const rawTujuan = Array.isArray(raw?.tujuanMapel) ? raw.tujuanMapel : [];
  const tujuanMapel: NormalizedAnalisisCpTujuan[] =
    rawTujuan.length > 0
      ? rawTujuan.map((t, idx) => ({
          no: idx + 1,
          tujuan: String(t?.tujuan || `Tujuan ${idx + 1}`).trim(),
          indikatorUmum: String(t?.indikatorUmum || 'Mampu memahami dan menerapkan materi pada buku sumber.').trim(),
        }))
      : [
          {
            no: 1,
            tujuan: 'Pemahaman Konsep',
            indikatorUmum: 'Mampu memahami konsep utama yang dipelajari pada buku sumber secara akurat.',
          },
          {
            no: 2,
            tujuan: 'Analisis Kontekstual',
            indikatorUmum: 'Mampu menganalisis penerapan konsep dalam kehidupan sehari-hari sesuai isi buku.',
          },
          {
            no: 3,
            tujuan: 'Penerapan & Penyajian',
            indikatorUmum: 'Mampu menyajikan hasil pengamatan, gagasan, atau pemecahan masalah secara runtut.',
          },
        ];

  // Bagian D: Karakteristik Mata Pelajaran & Elemen CP
  const rawElemen = Array.isArray(raw?.karakteristikElemen) ? raw.karakteristikElemen : [];
  const karakteristikElemen: NormalizedAnalisisCpElemen[] =
    rawElemen.length > 0
      ? rawElemen.map((el, idx) => ({
          no: idx + 1,
          elemen: String(el?.elemen || `Elemen ${idx + 1}`).trim(),
          deskripsiElemen: String(el?.deskripsiElemen || 'Penguasaan kompetensi inti sesuai elemen CP.').trim(),
          cakupanKontenUtama: String(el?.cakupanKontenUtama || 'Materi pokok pada buku sumber.').trim(),
        }))
      : [
          {
            no: 1,
            elemen: `Pemahaman ${id?.mataPelajaran?.trim() || fallbackSubject}`,
            deskripsiElemen: 'Pemahaman konsep esensial dan fakta ilmiah/materi inti.',
            cakupanKontenUtama: 'Seluruh bab dan subbab pada buku sumber.',
          },
          {
            no: 2,
            elemen: 'Keterampilan Proses',
            deskripsiElemen: 'Pengamatan, investigasi, pengolahan informasi, dan komunikasi hasil belajar.',
            cakupanKontenUtama: 'Aktivitas eksplorasi, contoh soal, dan latihan pada buku sumber.',
          },
        ];

  // Bagian E: Capaian Pembelajaran Fase
  const rawFase = Array.isArray(raw?.capaianFase) ? raw.capaianFase : [];
  const capaianFase: NormalizedAnalisisCpFase[] =
    rawFase.length > 0
      ? rawFase.map((cf) => ({
          fase: String(cf?.fase || extractedFase).trim(),
          capaianPembelajaran: String(
            cf?.capaianPembelajaran || 'Peserta didik mampu menguasai kompetensi esensial sesuai materi buku sumber.',
          ).trim(),
          kompetensiKunci: String(cf?.kompetensiKunci || 'Mengidentifikasi, Menganalisis, Menyajikan').trim(),
          kontenMateriPokok: String(cf?.kontenMateriPokok || 'Materi pokok sesuai daftar bab buku sumber.').trim(),
        }))
      : [
          {
            fase: extractedFase,
            capaianPembelajaran:
              'Peserta didik mampu memahami konsep kunci, menganalisis keterkaitan materi, serta menerapkannya dalam konteks kehidupan sehari-hari berdasarkan buku sumber.',
            kompetensiKunci: 'Mengidentifikasi, Menjelaskan, Menganalisis, Mengevaluasi',
            kontenMateriPokok: karakteristikElemen.map((e) => e.cakupanKontenUtama).join('; '),
          },
        ];

  // Bagian F: Penjabaran Kata Kerja Operasional (KKO)
  const rawKko = Array.isArray(raw?.penjabaranKko) ? raw.penjabaranKko : [];
  const penjabaranKko: NormalizedAnalisisCpKko[] =
    rawKko.length > 0
      ? rawKko.map((k, idx) => ({
          no: idx + 1,
          elemen: String(k?.elemen || karakteristikElemen[idx]?.elemen || `Elemen ${idx + 1}`).trim(),
          kkoArahTp: String(k?.kkoArahTp || 'Mengidentifikasi, Menjelaskan, Menganalisis').trim(),
        }))
      : karakteristikElemen.map((el, idx) => ({
          no: idx + 1,
          elemen: el.elemen,
          kkoArahTp: 'Mengidentifikasi, Menjelaskan, Menganalisis, Menyimpulkan',
        }));

  // Bagian G: Keterkaitan dengan Profil Pelajar Pancasila
  const rawProfil = Array.isArray(raw?.keterkaitanProfil) ? raw.keterkaitanProfil : [];
  const keterkaitanProfil: NormalizedAnalisisCpProfil[] =
    rawProfil.length > 0
      ? rawProfil.map((p, idx) => ({
          no: idx + 1,
          dimensiProfilLulusan: String(p?.dimensiProfilLulusan || 'Bernalar Kritis').trim(),
          elemenTerkait: String(p?.elemenTerkait || 'Semua Elemen').trim(),
          relevansi: parseRelevansiFlag(p?.relevansi),
        }))
      : [
          { no: 1, dimensiProfilLulusan: 'Bernalar Kritis', elemenTerkait: 'Semua Elemen', relevansi: true },
          { no: 2, dimensiProfilLulusan: 'Kreatif', elemenTerkait: 'Semua Elemen', relevansi: true },
          { no: 3, dimensiProfilLulusan: 'Mandiri', elemenTerkait: 'Semua Elemen', relevansi: true },
          { no: 4, dimensiProfilLulusan: 'Gotong Royong', elemenTerkait: 'Semua Elemen', relevansi: true },
        ];

  return {
    kop: raw?.kop?.trim() || 'KOP',
    identitas: {
      satuanPendidikan:
        id?.satuanPendidikan?.trim() || '............................................................',
      mataPelajaran: id?.mataPelajaran?.trim() || fallbackSubject,
      faseKelas,
      tahunPelajaran: id?.tahunPelajaran?.trim() || '2026/2027',
      namaGuru,
      nipNuptk,
    },
    rasionalMapel,
    tujuanMapel,
    karakteristikElemen,
    capaianFase,
    penjabaranKko,
    keterkaitanProfil,
    pengesahan: {
      tempatTanggal:
        raw?.pengesahan?.tempatTanggal?.trim() || '..........................., ......................... 2026',
      namaKepalaSekolah:
        raw?.pengesahan?.namaKepalaSekolah?.trim() || '......................................................',
      nipKepalaSekolah:
        raw?.pengesahan?.nipKepalaSekolah?.trim() || '............................................',
      namaGuru: raw?.pengesahan?.namaGuru?.trim() || namaGuru,
      nipGuru: raw?.pengesahan?.nipGuru?.trim() || nipNuptk,
    },
  };
}

/**
 * Generates a Portrait A4 Word-compatible (.doc) document mirroring Format_Analisis_CP.pdf 1:1
 * (KOP + thick black rule, underlined section headings BAGIAN A–G, navy-header bordered tables,
 * checkmarks in Bagian G, and centered 2-column Kepala Sekolah & Guru pengesahan).
 */
export function buildAnalisisCpDocHtml(
  analisis: NormalizedAnalisisCp,
  sourceReferences: string[],
): string {
  const rasionalRows = analisis.rasionalMapel
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:600;">${escapeHtml(r.uraian)}</td>
        <td style="text-align:justify;">${escapeHtml(r.deskripsi)}</td>
      </tr>`,
    )
    .join('');

  const tujuanRows = analisis.tujuanMapel
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:600;">${escapeHtml(r.tujuan)}</td>
        <td style="text-align:justify;">${escapeHtml(r.indikatorUmum)}</td>
      </tr>`,
    )
    .join('');

  const elemenRows = analisis.karakteristikElemen
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:600;">${escapeHtml(r.elemen)}</td>
        <td>${escapeHtml(r.deskripsiElemen)}</td>
        <td>${escapeHtml(r.cakupanKontenUtama)}</td>
      </tr>`,
    )
    .join('');

  const faseRows = analisis.capaianFase
    .map(
      (r) => `<tr>
        <td style="text-align:center;font-weight:700;">${escapeHtml(r.fase)}</td>
        <td style="text-align:justify;">${escapeHtml(r.capaianPembelajaran)}</td>
        <td>${escapeHtml(r.kompetensiKunci)}</td>
        <td>${escapeHtml(r.kontenMateriPokok)}</td>
      </tr>`,
    )
    .join('');

  const kkoRows = analisis.penjabaranKko
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:600;">${escapeHtml(r.elemen)}</td>
        <td>${escapeHtml(r.kkoArahTp)}</td>
      </tr>`,
    )
    .join('');

  const profilRows = analisis.keterkaitanProfil
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:600;">${escapeHtml(r.dimensiProfilLulusan)}</td>
        <td>${escapeHtml(r.elemenTerkait)}</td>
        <td style="text-align:center;font-weight:700;font-size:11pt;">${r.relevansi ? '&#10003;' : '-'}</td>
      </tr>`,
    )
    .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>Analisis Capaian Pembelajaran (CP) - ${escapeHtml(analisis.identitas.mataPelajaran)}</title>
  <style>
    @page WordSection1 { size: 21.0cm 29.7cm; mso-page-orientation: portrait; margin: 1.8cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: 'Calibri', 'Arial', sans-serif; color: #111827; font-size: 10pt; line-height: 1.42; margin: 0; }
    .kop { text-align: center; font-size: 11.5pt; font-weight: 700; padding-bottom: 8px; border-bottom: 3px solid #111827; margin-bottom: 16px; white-space: pre-line; }
    h2 { font-size: 11pt; font-weight: 700; color: #111827; text-transform: uppercase; text-decoration: underline; margin: 16px 0 8px; letter-spacing: 0.2px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    table.ident td { border: 1px solid #111827; padding: 6px 8px; vertical-align: top; }
    table.ident td.lbl { width: 32%; font-weight: 600; background: #F8FAFC; }
    table.grid th { background: #1B365D; color: #FFFFFF; border: 1px solid #111827; padding: 6px 6px; font-size: 9.5pt; font-weight: 700; text-align: center; }
    table.grid td { border: 1px solid #111827; padding: 6px 7px; vertical-align: top; font-size: 9.5pt; }
    table.sig { width: 100%; border-collapse: collapse; margin-top: 28px; page-break-inside: avoid; }
    table.sig td { width: 50%; text-align: center; vertical-align: top; border: none; padding: 4px 12px; font-size: 10pt; }
    .foot { margin-top: 12px; font-size: 8.5pt; color: #475569; text-align: right; }
  </style>
</head>
<body>
<div class="WordSection1">
  <div class="kop">${escapeHtml(analisis.kop)}</div>

  <h2>BAGIAN A &mdash; IDENTITAS</h2>
  <table class="ident">
    <tr><td class="lbl">Satuan Pendidikan</td><td>${escapeHtml(analisis.identitas.satuanPendidikan)}</td></tr>
    <tr><td class="lbl">Mata Pelajaran</td><td>${escapeHtml(analisis.identitas.mataPelajaran)}</td></tr>
    <tr><td class="lbl">Fase / Kelas</td><td>${escapeHtml(analisis.identitas.faseKelas)}</td></tr>
    <tr><td class="lbl">Tahun Pelajaran</td><td>${escapeHtml(analisis.identitas.tahunPelajaran)}</td></tr>
    <tr><td class="lbl">Nama Guru</td><td>${escapeHtml(analisis.identitas.namaGuru)}</td></tr>
    <tr><td class="lbl">NIP / NUPTK</td><td>${escapeHtml(analisis.identitas.nipNuptk)}</td></tr>
  </table>

  <h2>BAGIAN B &mdash; RASIONAL MATA PELAJARAN</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:9%;">No</th>
        <th style="width:24%;">Uraian</th>
        <th style="width:67%;">Deskripsi</th>
      </tr>
    </thead>
    <tbody>${rasionalRows}</tbody>
  </table>

  <h2>BAGIAN C &mdash; TUJUAN MATA PELAJARAN</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:8%;">No</th>
        <th style="width:22%;">Tujuan</th>
        <th style="width:70%;">Indikator Umum</th>
      </tr>
    </thead>
    <tbody>${tujuanRows}</tbody>
  </table>

  <h2>BAGIAN D &mdash; KARAKTERISTIK MATA PELAJARAN &amp; ELEMEN CP</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:7%;">No</th>
        <th style="width:20%;">Elemen</th>
        <th style="width:25%;">Deskripsi Elemen</th>
        <th style="width:48%;">Cakupan Konten Utama</th>
      </tr>
    </thead>
    <tbody>${elemenRows}</tbody>
  </table>

  <h2>BAGIAN E &mdash; CAPAIAN PEMBELAJARAN FASE</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:12%;">Fase</th>
        <th style="width:34%;">Capaian Pembelajaran</th>
        <th style="width:26%;">Kompetensi Kunci</th>
        <th style="width:28%;">Konten / Materi Pokok</th>
      </tr>
    </thead>
    <tbody>${faseRows}</tbody>
  </table>

  <h2>BAGIAN F &mdash; PENJABARAN KATA KERJA OPERASIONAL (KKO)</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:8%;">No</th>
        <th style="width:32%;">Elemen</th>
        <th style="width:60%;">KKO &amp; Arah Tujuan Pembelajaran</th>
      </tr>
    </thead>
    <tbody>${kkoRows}</tbody>
  </table>

  <h2>BAGIAN G &mdash; KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:8%;">No</th>
        <th style="width:38%;">Dimensi Profil Lulusan</th>
        <th style="width:36%;">Elemen Terkait</th>
        <th style="width:18%;">Relevansi</th>
      </tr>
    </thead>
    <tbody>${profilRows}</tbody>
  </table>

  <table class="sig">
    <tr>
      <td>
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(analisis.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(analisis.pengesahan.nipKepalaSekolah)}</div>
      </td>
      <td>
        <div>${escapeHtml(analisis.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(analisis.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(analisis.pengesahan.nipGuru)}</div>
      </td>
    </tr>
  </table>

  <div class="foot">BUKUCERDAS AI &middot; Analisis Capaian Pembelajaran (CP)${sourceReferences.length > 0 ? ` &middot; Referensi Buku Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</div>
</div>
</body>
</html>`;
}

export interface NormalizedTujuanPembelajaranElemen {
  kode: string;
  namaElemen: string;
  deskripsiCp: string;
}

export interface NormalizedTujuanPembelajaranRow {
  no: number;
  kodeTp: string;
  elemenCp: string;
  tujuanPembelajaran: string;
  aspekKompetensi: string;
  alokasiJp: number;
  referensiHalaman: string;
}

export interface NormalizedTujuanPembelajaranRekap {
  no: number;
  elemenCp: string;
  jumlahTp: number;
  totalJp: number;
  persentase: number;
  persentaseLabel: string;
}

export interface NormalizedTujuanPembelajaran {
  kop: string;
  dokumen: {
    noDokumen: string;
    revisi: string;
    tglTerbit: string;
  };
  identitas: {
    satuanPendidikan: string;
    mataPelajaran: string;
    faseKelas: string;
    tahunPelajaran: string;
    penyusun: string;
    totalAlokasiWaktu: string;
  };
  panduanKode: {
    formatKode: string;
    kodeMapel: string;
    contohKode: string;
  };
  elemenCp: NormalizedTujuanPembelajaranElemen[];
  daftarTp: NormalizedTujuanPembelajaranRow[];
  totalTp: number;
  totalJp: number;
  rekapitulasi: NormalizedTujuanPembelajaranRekap[];
  pengesahan: {
    tempatTanggal: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    namaGuru: string;
    nipGuru: string;
  };
}

function deriveSubjectCode(subject: string): string {
  const words = subject
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
  return (words[0] || 'MP').slice(0, 4).toUpperCase();
}

function formatPercentLabel(pct: number): string {
  const rounded = Math.round(pct * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export function normalizeTujuanPembelajaranContent(
  raw: TujuanPembelajaranContent | undefined,
  fallbackSubject = 'Mata Pelajaran',
): NormalizedTujuanPembelajaran {
  const id = raw?.identitas;
  const mataPelajaran = id?.mataPelajaran?.trim() || fallbackSubject;
  const faseKelas = id?.faseKelas?.trim() || 'Tidak ditemukan dalam dokumen';
  const penyusun = id?.penyusun?.trim() || 'Guru Mata Pelajaran';
  const kodeMapel = raw?.panduanKode?.kodeMapel?.trim() || deriveSubjectCode(mataPelajaran);
  const compactFase = faseKelas.replace(/\s+/g, '');

  const noDokumen = raw?.dokumen?.noDokumen?.trim() || `ADM-TP-${kodeMapel}-${compactFase}`;
  const revisi = raw?.dokumen?.revisi?.trim() || '00';
  const tglTerbit = raw?.dokumen?.tglTerbit?.trim() || '14 Juli 2026';

  // Bagian B: Elemen CP
  const rawElemen = Array.isArray(raw?.elemenCp) ? raw.elemenCp : [];
  const elemenCp: NormalizedTujuanPembelajaranElemen[] =
    rawElemen.length > 0
      ? rawElemen.map((el, idx) => ({
          kode: String(el?.kode || `E${idx + 1}`).trim(),
          namaElemen: String(el?.namaElemen || `Elemen ${idx + 1}`).trim(),
          deskripsiCp: String(
            el?.deskripsiCp || 'Capaian pembelajaran berdasarkan ruang lingkup materi pada buku sumber.',
          ).trim(),
        }))
      : [
          {
            kode: 'E1',
            namaElemen: `Pemahaman ${mataPelajaran}`,
            deskripsiCp: 'Peserta didik memahami konsep esensial sesuai materi pada buku sumber.',
          },
          {
            kode: 'E2',
            namaElemen: 'Keterampilan Proses',
            deskripsiCp: 'Peserta didik mengamati, menyelidiki, dan menyajikan hasil belajar secara runtut.',
          },
        ];

  // Bagian C: Daftar Tujuan Pembelajaran (TP)
  const rawDaftar = Array.isArray(raw?.daftarTp) ? raw.daftarTp : [];
  const daftarTp: NormalizedTujuanPembelajaranRow[] =
    rawDaftar.length > 0
      ? rawDaftar.map((row, idx) => {
          const parsedJp = Number(row?.alokasiJp);
          const safeJp = Number.isFinite(parsedJp) && parsedJp > 0 ? Math.round(parsedJp) : 4;
          const fallbackEl = elemenCp[idx % elemenCp.length]?.namaElemen || elemenCp[0].namaElemen;
          const rawElName = String(row?.elemenCp || fallbackEl).trim();
          // Canonicalize elemenCp casing against Bagian B when matched
          const canonicalEl =
            elemenCp.find((e) => e.namaElemen.toLowerCase() === rawElName.toLowerCase())?.namaElemen ??
            rawElName;
          return {
            no: idx + 1,
            kodeTp:
              String(row?.kodeTp || '').trim() ||
              `TP.${kodeMapel}.E1.${String(idx + 1).padStart(2, '0')}`,
            elemenCp: canonicalEl,
            tujuanPembelajaran: String(
              row?.tujuanPembelajaran || 'Peserta didik mampu memahami konsep pokok pada buku sumber.',
            ).trim(),
            aspekKompetensi: String(row?.aspekKompetensi || 'Pemahaman').trim(),
            alokasiJp: safeJp,
            referensiHalaman: String(row?.referensiHalaman || '').trim(),
          };
        })
      : elemenCp.map((el, idx) => ({
          no: idx + 1,
          kodeTp: `TP.${kodeMapel}.${el.kode}.01`,
          elemenCp: el.namaElemen,
          tujuanPembelajaran: `Peserta didik mampu menguasai kompetensi inti pada elemen ${el.namaElemen} sesuai buku sumber.`,
          aspekKompetensi: 'Pemahaman',
          alokasiJp: 6,
          referensiHalaman: '',
        }));

  const totalTp = daftarTp.length;
  const totalJp = daftarTp.reduce((acc, r) => acc + r.alokasiJp, 0);

  // Bagian D: Rekapitulasi Alokasi Waktu per Elemen (deterministic & sums to 100%)
  const groupOrder: string[] = [];
  const groupMap = new Map<string, { elemenCp: string; jumlahTp: number; totalJp: number }>();

  for (const el of elemenCp) {
    const key = el.namaElemen.toLowerCase();
    if (!groupMap.has(key)) {
      groupOrder.push(key);
      groupMap.set(key, { elemenCp: el.namaElemen, jumlahTp: 0, totalJp: 0 });
    }
  }
  for (const row of daftarTp) {
    const key = row.elemenCp.toLowerCase();
    const existing = groupMap.get(key);
    if (existing) {
      existing.jumlahTp += 1;
      existing.totalJp += row.alokasiJp;
    } else {
      groupOrder.push(key);
      groupMap.set(key, { elemenCp: row.elemenCp, jumlahTp: 1, totalJp: row.alokasiJp });
    }
  }

  const rawGroups = groupOrder.map((k) => groupMap.get(k)!);
  // Compute percentages rounded to 1 decimal place, adjusting the largest contributor so sum == 100.0%
  const rawPcts = rawGroups.map((g) =>
    totalJp > 0 ? Math.round(((g.totalJp / totalJp) * 100) * 10) / 10 : 0,
  );
  if (totalJp > 0 && rawPcts.length > 0) {
    const sumPct = Math.round(rawPcts.reduce((a, b) => a + b, 0) * 10) / 10;
    const diff = Math.round((100 - sumPct) * 10) / 10;
    if (diff !== 0) {
      let maxIdx = 0;
      for (let i = 1; i < rawGroups.length; i++) {
        if (rawGroups[i].totalJp > rawGroups[maxIdx].totalJp) maxIdx = i;
      }
      rawPcts[maxIdx] = Math.max(0, Math.round((rawPcts[maxIdx] + diff) * 10) / 10);
    }
  }

  const rekapitulasi: NormalizedTujuanPembelajaranRekap[] = rawGroups.map((g, idx) => ({
    no: idx + 1,
    elemenCp: g.elemenCp,
    jumlahTp: g.jumlahTp,
    totalJp: g.totalJp,
    persentase: rawPcts[idx] ?? 0,
    persentaseLabel: formatPercentLabel(rawPcts[idx] ?? 0),
  }));

  const firstEl = elemenCp[0];
  const firstTpCode = daftarTp[0]?.kodeTp || `TP.${kodeMapel}.${firstEl.kode}.01`;
  const defaultContohKode = `${firstTpCode} = Tujuan Pembelajaran Mata Pelajaran ${mataPelajaran}, Elemen 1 (${firstEl.namaElemen}), Urutan 01.`;

  return {
    kop: raw?.kop?.trim() || 'KOP',
    dokumen: {
      noDokumen,
      revisi,
      tglTerbit,
    },
    identitas: {
      satuanPendidikan:
        id?.satuanPendidikan?.trim() || '............................................................',
      mataPelajaran,
      faseKelas,
      tahunPelajaran: id?.tahunPelajaran?.trim() || '2026/2027',
      penyusun,
      totalAlokasiWaktu: id?.totalAlokasiWaktu?.trim() || `${totalJp} JP`,
    },
    panduanKode: {
      formatKode:
        raw?.panduanKode?.formatKode?.trim() || 'TP.[KODE_MAPEL].[KODE_ELEMEN].[NOMOR_URUT]',
      kodeMapel,
      contohKode: raw?.panduanKode?.contohKode?.trim() || defaultContohKode,
    },
    elemenCp,
    daftarTp,
    totalTp,
    totalJp,
    rekapitulasi,
    pengesahan: {
      tempatTanggal:
        raw?.pengesahan?.tempatTanggal?.trim() || '..........................., ......................... 2026',
      namaKepalaSekolah:
        raw?.pengesahan?.namaKepalaSekolah?.trim() || '......................................................',
      nipKepalaSekolah:
        raw?.pengesahan?.nipKepalaSekolah?.trim() || '............................................',
      namaGuru: raw?.pengesahan?.namaGuru?.trim() || penyusun,
      nipGuru: raw?.pengesahan?.nipGuru?.trim() || '............................................',
    },
  };
}

/**
 * Generates a Portrait A4 Word-compatible (.doc) document mirroring Format_Tujuan_Pembelajaran.pdf 1:1
 * (Centered KOP, 3-col No. Dokumen / Revisi / Tgl. Terbit strip, centered underlined TUJUAN PEMBELAJARAN (TP),
 * navy full-width rule headings BAGIAN A–D, 4-col Identitas, Panduan Kode callout box, Elemen CP table,
 * Daftar TP table with TOTAL ALOKASI WAKTU KESELURUHAN, Rekapitulasi table with TOTAL KESELURUHAN, and Pengesahan).
 */
export function buildTujuanPembelajaranDocHtml(
  tp: NormalizedTujuanPembelajaran,
  sourceReferences: string[],
): string {
  const elemenRows = tp.elemenCp
    .map(
      (el) => `<tr>
        <td style="text-align:center;font-weight:700;">${escapeHtml(el.kode)}</td>
        <td style="font-weight:600;">${escapeHtml(el.namaElemen)}</td>
        <td style="text-align:justify;">${escapeHtml(el.deskripsiCp)}</td>
      </tr>`,
    )
    .join('');

  const tpRows = tp.daftarTp
    .map(
      (row) => `<tr>
        <td style="text-align:center;">${row.no}</td>
        <td style="text-align:center;font-family:'Consolas','Courier New',monospace;font-weight:700;font-size:8.5pt;">${escapeHtml(row.kodeTp)}</td>
        <td style="font-weight:600;">${escapeHtml(row.elemenCp)}</td>
        <td>${escapeHtml(row.tujuanPembelajaran)}${row.referensiHalaman ? ` <span style="color:#0F52BA;font-size:8pt;">(${escapeHtml(row.referensiHalaman)})</span>` : ''}</td>
        <td style="text-align:center;">${escapeHtml(row.aspekKompetensi)}</td>
        <td style="text-align:center;font-weight:700;">${row.alokasiJp} JP</td>
      </tr>`,
    )
    .join('');

  const rekapRows = tp.rekapitulasi
    .map(
      (r) => `<tr>
        <td style="text-align:center;">${r.no}</td>
        <td style="font-weight:600;">${escapeHtml(r.elemenCp)}</td>
        <td style="text-align:center;">${r.jumlahTp}</td>
        <td style="text-align:center;font-weight:600;">${r.totalJp} JP</td>
        <td style="text-align:center;">${escapeHtml(r.persentaseLabel)}</td>
      </tr>`,
    )
    .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>Tujuan Pembelajaran (TP) - ${escapeHtml(tp.identitas.mataPelajaran)}</title>
  <style>
    @page WordSection1 { size: 21.0cm 29.7cm; mso-page-orientation: portrait; margin: 1.6cm; }
    div.WordSection1 { page: WordSection1; }
    body { font-family: 'Calibri', 'Arial', sans-serif; color: #111827; font-size: 9.5pt; line-height: 1.4; margin: 0; }
    .kop { text-align: center; font-size: 12pt; font-weight: 700; color: #1B365D; margin-bottom: 6px; white-space: pre-line; }
    table.docmeta { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    table.docmeta td { border: 1px solid #94A3B8; background: #F8FAFC; padding: 5px 8px; font-size: 8.8pt; }
    h1 { text-align: center; font-size: 13.5pt; font-weight: 700; color: #1B365D; text-decoration: underline; margin: 4px 0 14px; letter-spacing: 0.3px; }
    h2 { font-size: 10.2pt; font-weight: 700; color: #1B365D; text-transform: uppercase; border-bottom: 2px solid #1B365D; padding-bottom: 3px; margin: 16px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    table.ident td { border: 1px solid #94A3B8; padding: 6px 8px; vertical-align: top; font-size: 9.2pt; }
    table.ident td.lbl { width: 20%; font-weight: 700; background: #F1F5F9; color: #1E293B; }
    table.ident td.val { width: 30%; background: #FFFFFF; }
    .callout { background: #F1F5F9; border: 1px solid #CBD5E1; border-left: 4px solid #1B365D; padding: 8px 10px; margin-bottom: 10px; font-size: 9pt; }
    .code { font-family: 'Consolas', 'Courier New', monospace; font-size: 8.8pt; color: #0F172A; }
    table.grid th { background: #1B365D; color: #FFFFFF; border: 1px solid #64748B; padding: 6px 5px; font-size: 9pt; font-weight: 700; text-align: center; }
    table.grid td { border: 1px solid #94A3B8; padding: 5.5px 6px; vertical-align: top; font-size: 9pt; }
    table.grid tr.tot td { background: #F1F5F9; font-weight: 700; color: #0F172A; }
    table.sig { width: 100%; border-collapse: collapse; margin-top: 28px; page-break-inside: avoid; }
    table.sig td { width: 50%; text-align: center; vertical-align: top; border: none; padding: 4px 12px; font-size: 9.5pt; }
    .foot { margin-top: 12px; font-size: 8pt; color: #475569; text-align: right; }
  </style>
</head>
<body>
<div class="WordSection1">
  <div class="kop">${escapeHtml(tp.kop)}</div>
  <table class="docmeta">
    <tr>
      <td style="width:40%;"><strong>No. Dokumen:</strong> ${escapeHtml(tp.dokumen.noDokumen)}</td>
      <td style="width:24%;text-align:center;"><strong>Revisi:</strong> ${escapeHtml(tp.dokumen.revisi)}</td>
      <td style="width:36%;text-align:right;"><strong>Tgl. Terbit:</strong> ${escapeHtml(tp.dokumen.tglTerbit)}</td>
    </tr>
  </table>

  <h1>TUJUAN PEMBELAJARAN (TP)</h1>

  <h2>BAGIAN A &mdash; IDENTITAS PERANGKAT</h2>
  <table class="ident">
    <tr>
      <td class="lbl">Satuan Pendidikan</td>
      <td class="val">${escapeHtml(tp.identitas.satuanPendidikan)}</td>
      <td class="lbl">Fase / Kelas</td>
      <td class="val">${escapeHtml(tp.identitas.faseKelas)}</td>
    </tr>
    <tr>
      <td class="lbl">Mata Pelajaran</td>
      <td class="val">${escapeHtml(tp.identitas.mataPelajaran)}</td>
      <td class="lbl">Tahun Pelajaran</td>
      <td class="val">${escapeHtml(tp.identitas.tahunPelajaran)}</td>
    </tr>
    <tr>
      <td class="lbl">Penyusun</td>
      <td class="val">${escapeHtml(tp.identitas.penyusun)}</td>
      <td class="lbl">Total Alokasi Waktu</td>
      <td class="val" style="font-weight:700;">${escapeHtml(tp.identitas.totalAlokasiWaktu)}</td>
    </tr>
  </table>

  <h2>BAGIAN B &mdash; PANDUAN KODE TUJUAN PEMBELAJARAN</h2>
  <div class="callout">
    <div><strong>Format Pengodean TP:</strong> <span class="code">${escapeHtml(tp.panduanKode.formatKode)}</span></div>
    <div style="margin-top:3px;"><em>Contoh:</em> <span class="code">${escapeHtml(tp.panduanKode.contohKode)}</span></div>
  </div>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:10%;">Kode</th>
        <th style="width:28%;">Nama Elemen</th>
        <th style="width:62%;">Deskripsi Capaian Pembelajaran (CP)</th>
      </tr>
    </thead>
    <tbody>${elemenRows}</tbody>
  </table>

  <h2>BAGIAN C &mdash; DAFTAR TUJUAN PEMBELAJARAN (TP)</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:6%;">No</th>
        <th style="width:15%;">Kode TP</th>
        <th style="width:18%;">Elemen CP</th>
        <th style="width:37%;">Tujuan Pembelajaran (TP)</th>
        <th style="width:14%;">Aspek Kompetensi</th>
        <th style="width:10%;">Alokasi JP</th>
      </tr>
    </thead>
    <tbody>
      ${tpRows}
      <tr class="tot">
        <td colspan="5" style="text-align:center;">TOTAL ALOKASI WAKTU KESELURUHAN</td>
        <td style="text-align:center;">${tp.totalJp} JP</td>
      </tr>
    </tbody>
  </table>

  <h2>BAGIAN D &mdash; REKAPITULASI ALOKASI WAKTU PER ELEMEN</h2>
  <table class="grid">
    <thead>
      <tr>
        <th style="width:8%;">No</th>
        <th style="width:44%;">Elemen CP</th>
        <th style="width:16%;">Jumlah TP</th>
        <th style="width:16%;">Total JP</th>
        <th style="width:16%;">Persentase (%)</th>
      </tr>
    </thead>
    <tbody>
      ${rekapRows}
      <tr class="tot">
        <td colspan="2" style="text-align:center;">TOTAL KESELURUHAN</td>
        <td style="text-align:center;">${tp.totalTp}</td>
        <td style="text-align:center;">${tp.totalJp} JP</td>
        <td style="text-align:center;">${tp.totalJp > 0 ? '100%' : '0%'}</td>
      </tr>
    </tbody>
  </table>

  <table class="sig">
    <tr>
      <td>
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(tp.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(tp.pengesahan.nipKepalaSekolah)}</div>
      </td>
      <td>
        <div>${escapeHtml(tp.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div style="height:60px;">&nbsp;</div>
        <div style="font-weight:700;text-decoration:underline;">${escapeHtml(tp.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(tp.pengesahan.nipGuru)}</div>
      </td>
    </tr>
  </table>

  <div class="foot">BUKUCERDAS AI &middot; Tujuan Pembelajaran (TP)${sourceReferences.length > 0 ? ` &middot; Referensi Buku Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</div>
</div>
</body>
</html>`;
}



