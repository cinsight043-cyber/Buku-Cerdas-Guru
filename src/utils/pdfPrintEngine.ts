import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import {
  DIMENSI_PROFIL_LULUSAN,
  type ConceptMapContent,
  type EducationalGameContent,
  type FlashcardContent,
  type InfographicContent,
  type InteractiveLessonContent,
  type LearningMediaRecord,
  type LkpdContent,
  type PresentationContent,
  type QuizContent,
  type QuizRecord,
  type VisualIllustrationContent,
} from '../types';
import {
  escapeHtml,
  type NormalizedAnalisisCp,
  type NormalizedAtp,
  type NormalizedDeepLearningRpp,
  type NormalizedProsem,
  type NormalizedProta,
  type NormalizedProtaWeekRow,
  type NormalizedProtaWeekTotals,
  type NormalizedTujuanPembelajaran,
} from './eduLogic';

export type PrintTheme = 'rpp_sage' | 'brand_blue' | 'atp_navy';

export interface PrintableBlock {
  kind: 'kv_table' | 'checklist' | 'paragraph' | 'bullets' | 'numbered' | 'callout' | 'answer_box';
  heading?: string;
  sublabel?: string;
  text?: string;
  items?: string[];
  rows?: Array<{ label: string; value: string }>;
  checklist?: Array<{ label: string; checked: boolean }>;
}

export interface PrintableSection {
  title: string;
  blocks: PrintableBlock[];
}

export interface PrintableDocument {
  fileNameBase: string;
  documentTitle: string;
  subtitle?: string;
  metaLine?: string;
  theme: PrintTheme;
  sections: PrintableSection[];
  footerNote?: string;
  rppData?: {
    plan: NormalizedDeepLearningRpp;
    sourceReferences: string[];
  };
  atpData?: {
    atp: NormalizedAtp;
    sourceReferences: string[];
  };
  protaData?: {
    prota: NormalizedProta;
    sourceReferences: string[];
  };
  prosemData?: {
    prosem: NormalizedProsem;
    sourceReferences: string[];
  };
  analisisCpData?: {
    analisis: NormalizedAnalisisCp;
    sourceReferences: string[];
  };
  tujuanPembelajaranData?: {
    tp: NormalizedTujuanPembelajaran;
    sourceReferences: string[];
  };
}

/**
 * Normalizes any Indonesian / Unicode string so pdf-lib's StandardFonts (WinAnsi)
 * never throw encoding errors on smart quotes, dashes, bullets, arrows, or emojis.
 */
export function sanitizePdfWinAnsi(input: string): string {
  const replaced = String(input ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u25CF\u25AA]/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2611|\u2705|\u2713/g, '[V]')
    .replace(/\u2610/g, '[ ]')
    .replace(/\u00A0/g, ' ');

  let out = '';
  for (let i = 0; i < replaced.length; i++) {
    const code = replaced.charCodeAt(i);
    if (code === 10 || (code >= 32 && code <= 126) || (code >= 160 && code <= 255)) {
      out += replaced[i];
    }
  }
  return out.replace(/[ \t]+/g, ' ').trim();
}

export function buildRppPrintableDoc(
  plan: NormalizedDeepLearningRpp,
  sourceReferences: string[],
): PrintableDocument {
  const selectedSet = new Set(plan.dimensiProfilLulusan.map((d) => d.toLowerCase()));

  const sections: PrintableSection[] = [
    {
      title: 'A. IDENTITAS MODUL',
      blocks: [
        {
          kind: 'kv_table',
          rows: [
            { label: 'Nama Sekolah', value: plan.identitas.namaSekolah },
            { label: 'Nama Penyusun', value: plan.identitas.namaPenyusun },
            { label: 'Mata Pelajaran', value: plan.identitas.mataPelajaran },
            { label: 'Kelas / Fase / Semester', value: plan.identitas.kelasFaseSemester },
            { label: 'Alokasi Waktu', value: plan.identitas.alokasiWaktu },
            { label: 'Tahun Pelajaran', value: plan.identitas.tahunPelajaran },
          ],
        },
      ],
    },
    {
      title: 'B. IDENTIFIKASI',
      blocks: [
        {
          kind: 'checklist',
          heading: 'Dimensi Profil Lulusan',
          sublabel: 'Dimensi profil lulusan yang dicapai dalam pembelajaran:',
          checklist: DIMENSI_PROFIL_LULUSAN.map((dim) => ({
            label: dim,
            checked: selectedSet.has(dim.toLowerCase()),
          })),
        },
        ...(plan.alasanPemilihanDimensi
          ? [{ kind: 'callout' as const, text: plan.alasanPemilihanDimensi }]
          : []),
      ],
    },
    {
      title: 'C. DESAIN PEMBELAJARAN',
      blocks: [
        {
          kind: 'bullets',
          heading: 'Tujuan Pembelajaran',
          sublabel: plan.desainPembelajaran.catatanSumberTujuan || undefined,
          items: plan.desainPembelajaran.tujuanPembelajaran,
        },
        {
          kind: 'paragraph',
          heading: 'Praktik Pedagogis',
          text: plan.desainPembelajaran.praktikPedagogis,
        },
        {
          kind: 'paragraph',
          heading: 'Kemitraan Pembelajaran (opsional)',
          text: plan.desainPembelajaran.kemitraanPembelajaran,
        },
        {
          kind: 'paragraph',
          heading: 'Lingkungan Pembelajaran',
          text: plan.desainPembelajaran.lingkunganPembelajaran,
        },
        {
          kind: 'paragraph',
          heading: 'Pemanfaatan Digital (opsional)',
          text: plan.desainPembelajaran.pemanfaatanDigital,
        },
      ],
    },
    {
      title: 'D. PENGALAMAN BELAJAR',
      blocks: [
        {
          kind: 'paragraph',
          heading: 'Langkah-Langkah Pembelajaran',
          sublabel: plan.pengalamanBelajar.jumlahPertemuan,
          text: plan.pengalamanBelajar.gambaranUmum,
        },
        {
          kind: 'numbered',
          heading: 'Memahami',
          sublabel: `Prinsip pembelajaran: ${plan.pengalamanBelajar.memahami.prinsipPembelajaran.join(', ')}${plan.pengalamanBelajar.memahami.referensiHalaman ? ` | Sumber: ${plan.pengalamanBelajar.memahami.referensiHalaman}` : ''}`,
          text: [
            plan.pengalamanBelajar.memahami.deskripsiKegiatan,
            plan.pengalamanBelajar.memahami.pengetahuanTerkait
              ? `Pengetahuan Esensial, Aplikatif & Nilai Karakter: ${plan.pengalamanBelajar.memahami.pengetahuanTerkait}`
              : '',
          ]
            .filter(Boolean)
            .join('\n'),
          items: plan.pengalamanBelajar.memahami.langkahKegiatan,
        },
        {
          kind: 'numbered',
          heading: 'Mengaplikasi',
          sublabel: `Prinsip pembelajaran: ${plan.pengalamanBelajar.mengaplikasi.prinsipPembelajaran.join(', ')}${plan.pengalamanBelajar.mengaplikasi.referensiHalaman ? ` | Sumber: ${plan.pengalamanBelajar.mengaplikasi.referensiHalaman}` : ''}`,
          text: plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan || undefined,
          items: plan.pengalamanBelajar.mengaplikasi.langkahKegiatan,
        },
        {
          kind: 'bullets',
          heading: 'Merefleksi — a. Evaluasi, Pemaknaan Proses/Hasil & Tindak Lanjut',
          sublabel: `Prinsip pembelajaran: ${plan.pengalamanBelajar.merefleksi.prinsipPembelajaran.join(', ')}${plan.pengalamanBelajar.merefleksi.referensiHalaman ? ` | Sumber: ${plan.pengalamanBelajar.merefleksi.referensiHalaman}` : ''}`,
          items: plan.pengalamanBelajar.merefleksi.evaluasiDanTindakLanjut,
        },
        {
          kind: 'bullets',
          heading: 'Merefleksi — b. Pengelolaan Proses Belajar secara Mandiri',
          items: plan.pengalamanBelajar.merefleksi.pengelolaanBelajarMandiri,
        },
      ],
    },
    {
      title: 'E. ASESMEN PEMBELAJARAN',
      blocks: [
        ...(plan.asesmenPembelajaran.ringkasan
          ? [{ kind: 'paragraph' as const, text: plan.asesmenPembelajaran.ringkasan }]
          : []),
        ...(plan.asesmenPembelajaran.asesmenAwal
          ? [
              {
                kind: 'paragraph' as const,
                heading: 'Asesmen Awal Pembelajaran',
                text: plan.asesmenPembelajaran.asesmenAwal,
              },
            ]
          : []),
        {
          kind: 'paragraph',
          heading: 'Asesmen sebagai Pembelajaran (Assessment as Learning)',
          text: plan.asesmenPembelajaran.assessmentAsLearning,
        },
        {
          kind: 'paragraph',
          heading: 'Asesmen untuk Pembelajaran (Assessment for Learning)',
          text: plan.asesmenPembelajaran.assessmentForLearning,
        },
        {
          kind: 'paragraph',
          heading: 'Asesmen Hasil Pembelajaran (Assessment of Learning)',
          text: plan.asesmenPembelajaran.assessmentOfLearning,
        },
        {
          kind: 'bullets',
          heading: 'Teknik dan Instrumen Penilaian',
          items: plan.asesmenPembelajaran.teknikDanInstrumen,
        },
      ],
    },
  ];

  return {
    fileNameBase: `Perencanaan_Pembelajaran_${plan.tema}`,
    documentTitle: 'PERENCANAAN PEMBELAJARAN',
    subtitle: `"${plan.tema}"`,
    metaLine:
      sourceReferences.length > 0
        ? `Referensi Buku Sumber: ${sourceReferences.join(', ')}`
        : 'Format Pembelajaran Mendalam (Deep Learning)',
    theme: 'rpp_sage',
    sections,
    footerNote: 'BUKUCERDAS AI - Perencanaan Pembelajaran Mendalam (Deep Learning)',
    rppData: {
      plan,
      sourceReferences,
    },
  };
}

export function buildAtpPrintableDoc(
  atp: NormalizedAtp,
  sourceReferences: string[],
): PrintableDocument {
  return {
    fileNameBase: `ATP_${atp.identitas.mataPelajaran}_${atp.identitas.faseKelas}`,
    documentTitle: 'ALUR TUJUAN PEMBELAJARAN (ATP)',
    subtitle: `${atp.identitas.mataPelajaran} · ${atp.identitas.faseKelas}`,
    metaLine:
      sourceReferences.length > 0
        ? `Referensi Buku Sumber: ${sourceReferences.join(', ')}`
        : 'Format Alur Tujuan Pembelajaran (Kurikulum Merdeka)',
    theme: 'atp_navy',
    sections: [],
    footerNote: 'BUKUCERDAS AI - Alur Tujuan Pembelajaran (ATP)',
    atpData: {
      atp,
      sourceReferences,
    },
  };
}

export function buildProtaPrintableDoc(
  prota: NormalizedProta,
  sourceReferences: string[],
): PrintableDocument {
  return {
    fileNameBase: `PROTA_${prota.identitas.mataPelajaran}_${prota.identitas.faseKelas}`,
    documentTitle: 'PROGRAM TAHUNAN (PROTA)',
    subtitle: `${prota.identitas.mataPelajaran} · ${prota.identitas.faseKelas}`,
    metaLine:
      sourceReferences.length > 0
        ? `Referensi Buku Sumber: ${sourceReferences.join(', ')}`
        : 'Format Program Tahunan (Kurikulum Merdeka)',
    theme: 'atp_navy',
    sections: [],
    footerNote: 'BUKUCERDAS AI - Program Tahunan (PROTA)',
    protaData: {
      prota,
      sourceReferences,
    },
  };
}

export function buildProsemPrintableDoc(
  prosem: NormalizedProsem,
  sourceReferences: string[],
): PrintableDocument {
  return {
    fileNameBase: `PROSEM_Sem${prosem.identitas.semester}_${prosem.identitas.mataPelajaran}_${prosem.identitas.faseKelas}`,
    documentTitle: `PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN ${prosem.identitas.tahunPelajaran}`,
    subtitle: `${prosem.identitas.mataPelajaran} · ${prosem.identitas.faseKelas} · Semester ${prosem.identitas.semesterLabel}`,
    metaLine:
      sourceReferences.length > 0
        ? `Referensi Buku Sumber: ${sourceReferences.join(', ')}`
        : 'Format Program Semester (Kurikulum Merdeka)',
    theme: 'atp_navy',
    sections: [],
    footerNote: 'BUKUCERDAS AI - Program Semester (PROSEM)',
    prosemData: {
      prosem,
      sourceReferences,
    },
  };
}

export function buildAnalisisCpPrintableDoc(
  analisis: NormalizedAnalisisCp,
  sourceReferences: string[],
): PrintableDocument {
  return {
    fileNameBase: `Analisis_CP_${analisis.identitas.mataPelajaran}_${analisis.identitas.faseKelas}`,
    documentTitle: 'ANALISIS CAPAIAN PEMBELAJARAN (CP)',
    subtitle: `${analisis.identitas.mataPelajaran} · ${analisis.identitas.faseKelas}`,
    metaLine:
      sourceReferences.length > 0
        ? `Referensi Buku Sumber: ${sourceReferences.join(', ')}`
        : 'Format Analisis Capaian Pembelajaran (Kurikulum Merdeka)',
    theme: 'atp_navy',
    sections: [],
    footerNote: 'BUKUCERDAS AI - Analisis Capaian Pembelajaran (CP)',
    analisisCpData: {
      analisis,
      sourceReferences,
    },
  };
}

export function buildTujuanPembelajaranPrintableDoc(
  tp: NormalizedTujuanPembelajaran,
  sourceReferences: string[],
): PrintableDocument {
  return {
    fileNameBase: `Tujuan_Pembelajaran_${tp.identitas.mataPelajaran}_${tp.identitas.faseKelas}`,
    documentTitle: 'TUJUAN PEMBELAJARAN (TP)',
    subtitle: `${tp.identitas.mataPelajaran} · ${tp.identitas.faseKelas}`,
    metaLine:
      sourceReferences.length > 0
        ? `Referensi Buku Sumber: ${sourceReferences.join(', ')}`
        : 'Format Tujuan Pembelajaran (Kurikulum Merdeka)',
    theme: 'atp_navy',
    sections: [],
    footerNote: 'BUKUCERDAS AI - Tujuan Pembelajaran (TP)',
    tujuanPembelajaranData: {
      tp,
      sourceReferences,
    },
  };
}

export function buildQuestionsPrintableDoc(
  quiz: QuizRecord,
  includeAnswerKeys: boolean,
): PrintableDocument {
  const questionBlocks: PrintableBlock[] = quiz.questions.map((q, idx) => {
    const optionLines = (q.options ?? []).map(
      (opt, i) => `${String.fromCharCode(65 + i)}. ${opt}`,
    );
    const matchingLines = (q.matchingPairs ?? []).map(
      (pair, i) => `${i + 1}. ${pair.left}  <--->  ${pair.right}`,
    );
    const lines = [...optionLines, ...matchingLines];
    const keyInfo = includeAnswerKeys
      ? `Kunci Jawaban: ${q.correctAnswer}\nPembahasan: ${q.explanation}`
      : '';

    return {
      kind: lines.length > 0 ? 'bullets' : 'paragraph',
      heading: `${idx + 1}. [${q.type.replace('_', ' ').toUpperCase()} - ${q.cognitiveLevel}]`,
      sublabel: `Sumber: ${q.sourceMaterial} (${q.sourcePage})`,
      text: keyInfo ? `${q.question}\n\n${keyInfo}` : q.question,
      items: lines.length > 0 ? lines : undefined,
    };
  });

  return {
    fileNameBase: quiz.title,
    documentTitle: quiz.title,
    subtitle: `${quiz.questions.length} Soal Evaluasi | Tingkat Kesulitan: ${quiz.difficulty.toUpperCase()} | ${quiz.cognitiveLevel}`,
    metaLine: includeAnswerKeys
      ? 'Versi Guru (Termasuk Kunci Jawaban & Pembahasan)'
      : 'Versi Lembar Soal Siswa (Tanpa Kunci Jawaban)',
    theme: 'brand_blue',
    sections: [
      {
        title: 'IDENTITAS PESERTA DIDIK',
        blocks: [
          {
            kind: 'kv_table',
            rows: [
              { label: 'Nama Lengkap', value: '................................................................' },
              { label: 'Kelas / No. Absen', value: '................................................................' },
              { label: 'Tanggal', value: '................................................................' },
            ],
          },
        ],
      },
      {
        title: 'DAFTAR SOAL EVALUASI',
        blocks: questionBlocks,
      },
    ],
    footerNote: `BUKUCERDAS AI - Bank Soal (${quiz.sourceReferences.join(', ')})`,
  };
}

export function buildLkpdPrintableDoc(
  content: LkpdContent,
  studentInput?: {
    studentName?: string;
    studentClass?: string;
    studentNumber?: string;
    answers?: Record<number, string>;
    reflectionAnswers?: Record<number, string>;
  },
): PrintableDocument {
  const explorationBlocks: PrintableBlock[] = (content.kegiatanEksplorasi ?? []).map((step) => {
    const filled = studentInput?.answers?.[step.langkah]?.trim();
    return {
      kind: 'answer_box',
      heading: `Langkah ${step.langkah}: ${step.judul}`,
      sublabel: step.referensiHalaman ? `Sumber: ${step.referensiHalaman}` : undefined,
      text: step.instruksi,
      items: [filled || `Ruang Jawaban: ${step.ruangJawaban}`],
    };
  });

  const reflectionBlocks: PrintableBlock[] = (content.refleksiSiswa ?? []).map((prompt, idx) => {
    const filled = studentInput?.reflectionAnswers?.[idx]?.trim();
    return {
      kind: 'answer_box',
      heading: `Refleksi ${idx + 1}`,
      text: prompt,
      items: [filled || '(Tuliskan refleksi belajarmu di sini)'],
    };
  });

  const rubricRows = (content.rubrikPenilaian ?? []).map((r) => ({
    label: r.kriteria,
    value: `Sangat Baik: ${r.sangatBaik} | Baik: ${r.baik} | Perlu Bimbingan: ${r.perluBimbingan}`,
  }));

  const sections: PrintableSection[] = [
    {
      title: 'IDENTITAS PESERTA DIDIK',
      blocks: [
        {
          kind: 'kv_table',
          rows: [
            {
              label: 'Nama Siswa',
              value: studentInput?.studentName?.trim() || '................................................................',
            },
            {
              label: 'Kelas',
              value: studentInput?.studentClass?.trim() || content.grade || '................................',
            },
            {
              label: 'No. Absen / Kelompok',
              value: studentInput?.studentNumber?.trim() || '................................................................',
            },
          ],
        },
      ],
    },
    {
      title: 'PETUNJUK & TUJUAN AKTIVITAS',
      blocks: [
        {
          kind: 'numbered',
          heading: 'Petunjuk Pengerjaan',
          items: content.petunjukPengerjaan ?? [],
        },
        {
          kind: 'bullets',
          heading: 'Tujuan Aktivitas',
          items: content.tujuanAktivitas ?? [],
        },
        {
          kind: 'bullets',
          heading: 'Pertanyaan Pemantik',
          items: content.pertanyaanPemantik ?? [],
        },
      ],
    },
    {
      title: 'KEGIATAN EKSPLORASI',
      blocks: explorationBlocks,
    },
    ...(content.aktivitasKelompok
      ? [
          {
            title: `AKTIVITAS ${content.aktivitasKelompok.mode.toUpperCase()}`,
            blocks: [
              {
                kind: 'paragraph' as const,
                heading: content.aktivitasKelompok.judul,
                text: `${content.aktivitasKelompok.tugas}\nHasil yang diharapkan: ${content.aktivitasKelompok.produkDiharapkan}`,
              },
            ],
          },
        ]
      : []),
    {
      title: 'REFLEKSI & RUBRIK PENILAIAN',
      blocks: [
        ...reflectionBlocks,
        ...(rubricRows.length > 0
          ? [{ kind: 'kv_table' as const, heading: 'Rubrik Penilaian', rows: rubricRows }]
          : []),
      ],
    },
  ];

  return {
    fileNameBase: `LKPD_${content.title}`,
    documentTitle: 'LEMBAR KERJA PESERTA DIDIK (LKPD)',
    subtitle: content.title,
    metaLine: `${content.subject} | ${content.grade}`,
    theme: 'brand_blue',
    sections,
    footerNote: 'BUKUCERDAS AI - LKPD Digital Siap Cetak',
  };
}

export function buildMediaPrintableDoc(
  media: LearningMediaRecord,
  bookTitle: string,
): PrintableDocument {
  const refs = media.sourceReferences.join(', ') || 'Buku Sumber';
  const baseMeta = `Buku Sumber: ${bookTitle} | Referensi: ${refs}`;

  if (media.mediaType === 'lkpd') {
    return buildLkpdPrintableDoc(media.content as unknown as LkpdContent);
  }

  if (media.mediaType === 'materi') {
    const c = media.content as unknown as InteractiveLessonContent;
    return {
      fileNameBase: media.title,
      documentTitle: c.judul || media.title,
      subtitle: 'Materi Pembelajaran Interaktif',
      metaLine: baseMeta,
      theme: 'brand_blue',
      sections: [
        {
          title: 'TUJUAN PEMBELAJARAN',
          blocks: [{ kind: 'bullets', items: c.tujuanPembelajaran ?? [] }],
        },
        {
          title: 'PENJELASAN MATERI (BUKU SUMBER & PENGAYAAN AI)',
          blocks: (c.penjelasanMateri ?? []).map((sec) => ({
            kind: 'paragraph',
            heading: sec.subjudul,
            sublabel: `Sumber: ${sec.referensiHalaman}`,
            text: `Isi Buku: ${sec.isiDariBuku}${sec.penjelasanTambahanAi ? `\nPenjelasan Tambahan AI: ${sec.penjelasanTambahanAi}` : ''}`,
          })),
        },
        {
          title: 'POIN PENTING & CONTOH KEHIDUPAN SEHARI-HARI',
          blocks: [
            { kind: 'bullets', heading: 'Poin-Poin Penting', items: c.poinPenting ?? [] },
            {
              kind: 'bullets',
              heading: 'Contoh Kehidupan Sehari-hari',
              items: (c.contohKehidupanSehariHari ?? []).map(
                (ex) => `${ex.judul} (${ex.sumber === 'buku' ? 'Buku' : 'Tambahan AI'}): ${ex.deskripsi}`,
              ),
            },
          ],
        },
        {
          title: 'RANGKUMAN & REFLEKSI',
          blocks: [
            { kind: 'callout', heading: 'Rangkuman', text: c.rangkuman || '' },
            { kind: 'bullets', heading: 'Refleksi Pembelajaran', items: c.refleksiPembelajaran ?? [] },
          ],
        },
      ],
      footerNote: 'BUKUCERDAS AI - Materi Pembelajaran Interaktif',
    };
  }

  if (media.mediaType === 'presentasi') {
    const c = media.content as unknown as PresentationContent;
    return {
      fileNameBase: media.title,
      documentTitle: c.deckTitle || media.title,
      subtitle: `Handout Presentasi Digital (${(c.slides ?? []).length} Slide) | Sasaran: ${c.targetAudience || ''}`,
      metaLine: baseMeta,
      theme: 'brand_blue',
      sections: [
        {
          title: 'DAFTAR SLIDE PRESENTASI',
          blocks: (c.slides ?? []).map((s) => ({
            kind: 'bullets',
            heading: `Slide ${s.slideNumber}: ${s.title} (${s.category.toUpperCase()})`,
            sublabel: `Sumber: ${s.sourcePage}${s.visualHint ? ` | Saran Visual: ${s.visualHint}` : ''}`,
            text: s.subtitle || undefined,
            items: [
              ...(s.bullets ?? []),
              ...(s.teacherNotes ? [`Catatan Guru: ${s.teacherNotes}`] : []),
            ],
          })),
        },
      ],
      footerNote: 'BUKUCERDAS AI - Handout Presentasi Digital',
    };
  }

  if (media.mediaType === 'infografis') {
    const c = media.content as unknown as InfographicContent;
    return {
      fileNameBase: media.title,
      documentTitle: c.title || media.title,
      subtitle: c.subtitle || 'Infografis Pembelajaran',
      metaLine: baseMeta,
      theme: 'brand_blue',
      sections: [
        {
          title: 'RINGKASAN INFOGRAFIS',
          blocks: [{ kind: 'callout', text: c.summary || '' }],
        },
        {
          title: 'FAKTA KUNCI & DATA PENTING',
          blocks: [
            {
              kind: 'kv_table',
              rows: (c.keyFacts ?? []).map((f) => ({
                label: `${f.label} (${f.sourcePage})`,
                value: `${f.value} - ${f.detail}`,
              })),
            },
          ],
        },
        {
          title: 'ALUR KONSEP & TAHAPAN UTAMA',
          blocks: [
            {
              kind: 'numbered',
              items: (c.processSteps ?? []).map((s) => `${s.title}: ${s.description}`),
            },
            ...(c.visualConcept
              ? [
                  {
                    kind: 'bullets' as const,
                    heading: `Ringkasan Visual: ${c.visualConcept.centralTheme}`,
                    items: c.visualConcept.callouts ?? [],
                  },
                ]
              : []),
          ],
        },
      ],
      footerNote: 'BUKUCERDAS AI - Infografis Pembelajaran',
    };
  }

  if (media.mediaType === 'kuis') {
    const c = media.content as unknown as QuizContent;
    return buildQuestionsPrintableDoc(
      {
        quizId: media.mediaId,
        bookId: media.bookId,
        chapterId: media.chapterId,
        userId: media.userId,
        title: c.title || media.title,
        difficulty: 'sedang',
        cognitiveLevel: 'Campuran',
        questions: c.questions ?? [],
        answerKeys: (c.questions ?? []).map((q) => q.correctAnswer),
        explanations: (c.questions ?? []).map((q) => q.explanation),
        sourceReferences: media.sourceReferences,
        createdAt: media.createdAt,
      },
      true,
    );
  }

  if (media.mediaType === 'flashcard') {
    const c = media.content as unknown as FlashcardContent;
    return {
      fileNameBase: media.title,
      documentTitle: c.deckTitle || media.title,
      subtitle: `Lembar Flashcard Pembelajaran (${(c.cards ?? []).length} Kartu)`,
      metaLine: baseMeta,
      theme: 'brand_blue',
      sections: [
        {
          title: 'DAFTAR KARTU KONSEP (DEPAN & BELAKANG)',
          blocks: (c.cards ?? []).map((card, i) => ({
            kind: 'kv_table',
            heading: `Kartu ${i + 1}: ${card.term} (${card.conceptCategory})`,
            sublabel: `Sumber: ${card.sourcePage}`,
            rows: [
              { label: 'Pertanyaan (Depan)', value: card.front },
              { label: 'Jawaban (Belakang)', value: card.back },
            ],
          })),
        },
      ],
      footerNote: 'BUKUCERDAS AI - Flashcard Pembelajaran',
    };
  }

  if (media.mediaType === 'peta_konsep') {
    const c = media.content as unknown as ConceptMapContent;
    return {
      fileNameBase: media.title,
      documentTitle: `Peta Konsep: ${c.centralTopic || media.title}`,
      subtitle: c.centralSummary || '',
      metaLine: baseMeta,
      theme: 'brand_blue',
      sections: [
        {
          title: 'HIERARKI CABANG KONSEP',
          blocks: (c.branches ?? []).map((br) => ({
            kind: 'bullets',
            heading: `${br.title} (${br.relationLabel})`,
            sublabel: `Sumber: ${br.sourcePage}`,
            items: (br.subNodes ?? []).map(
              (sub) => `${sub.label} [${sub.relation}]: ${sub.detail}`,
            ),
          })),
        },
      ],
      footerNote: 'BUKUCERDAS AI - Peta Konsep',
    };
  }

  if (media.mediaType === 'permainan') {
    const c = media.content as unknown as EducationalGameContent;
    return {
      fileNameBase: media.title,
      documentTitle: c.title || media.title,
      subtitle: 'Panduan & Soal Permainan Edukasi Kelas',
      metaLine: baseMeta,
      theme: 'brand_blue',
      sections: [
        {
          title: 'KUIS CEPAT & BENAR/SALAH',
          blocks: [
            {
              kind: 'numbered',
              heading: 'Kuis Cepat',
              items: (c.quickQuiz ?? []).map(
                (q) => `${q.question} (Jawaban: ${q.options?.[q.correctIndex] ?? '-'}) [${q.sourcePage}]`,
              ),
            },
            {
              kind: 'bullets',
              heading: 'Tantangan Benar atau Salah',
              items: (c.trueFalseSprint ?? []).map(
                (t) => `${t.statement} -> ${t.isTrue ? 'BENAR' : 'SALAH'} (${t.explanation})`,
              ),
            },
          ],
        },
        {
          title: 'SUSUN KATA & COCOKKAN PASANGAN',
          blocks: [
            {
              kind: 'kv_table',
              heading: 'Susun Kata',
              rows: (c.wordScramble ?? []).map((w) => ({
                label: w.word,
                value: `${w.clue} (${w.sourcePage})`,
              })),
            },
            {
              kind: 'kv_table',
              heading: 'Cocokkan Pasangan',
              rows: (c.matchingGame ?? []).map((m) => ({
                label: m.term,
                value: `${m.definition} (${m.sourcePage})`,
              })),
            },
          ],
        },
      ],
      footerNote: 'BUKUCERDAS AI - Permainan Edukasi',
    };
  }

  // Visual illustration fallback
  const vis = media.content as unknown as VisualIllustrationContent;
  return {
    fileNameBase: media.title,
    documentTitle: vis.title || media.title,
    subtitle: vis.topic || 'Ilustrasi Visual Edukatif',
    metaLine: baseMeta,
    theme: 'brand_blue',
    sections: [
      {
        title: 'DESKRIPSI VISUAL & ELEMEN KONSEP',
        blocks: [
          {
            kind: 'callout',
            heading: 'Tujuan Visual',
            text: `${vis.educationalGoal || ''}\n${vis.caption || ''}`.trim(),
          },
          {
            kind: 'kv_table',
            heading: 'Komponen Visual',
            rows: (vis.sceneElements ?? []).map((el) => ({
              label: el.label,
              value: el.description,
            })),
          },
          ...(vis.connections && vis.connections.length > 0
            ? [
                {
                  kind: 'bullets' as const,
                  heading: 'Hubungan Alur Konsep',
                  items: vis.connections.map((conn) => `${conn.fromId} -> ${conn.toId}: ${conn.label}`),
                },
              ]
            : []),
        ],
      },
    ],
    footerNote: 'BUKUCERDAS AI - Ilustrasi Visual Edukatif',
  };
}

function wrapTextToWidth(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizePdfWinAnsi(text);
  if (!clean) return [];
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(' ').filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle single very long word gracefully
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let slice = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(slice + ch, fontSize) <= maxWidth) {
              slice += ch;
            } else {
              if (slice) lines.push(slice);
              slice = ch;
            }
          }
          current = slice;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

/**
 * Renders the Perencanaan Pembelajaran Mendalam (RPP) with 1:1 fidelity to the web sheet:
 * bordered sections, #D9EAD3 headers, 4-column Dimensi Profil Lulusan cards, bordered subsections,
 * 3-column Assessment as/for/of Learning cards, chip badges, and official 2-column signature block.
 */
async function renderRppOfficialPdf(
  plan: NormalizedDeepLearningRpp,
  sourceReferences: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdf.embedFont(StandardFonts.HelveticaOblique);

  const PAGE_W = 595.28; // A4 width pt
  const PAGE_H = 841.89; // A4 height pt
  const MARGIN_X = 42;
  const TOP_Y = PAGE_H - 44;
  const BOTTOM_Y = 52;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const sageBg = rgb(0.851, 0.918, 0.827); // #D9EAD3
  const emeraldBg = rgb(0.925, 0.992, 0.961); // #ECFDF5
  const emeraldBorder = rgb(0.204, 0.827, 0.6); // #34D399
  const emeraldText = rgb(0.024, 0.373, 0.275); // #065F46
  const blueBg = rgb(0.937, 0.965, 1); // #EFF6FF
  const blueBorder = rgb(0.749, 0.859, 0.996); // #BFDBFE
  const blueText = rgb(0.059, 0.322, 0.729); // #0F52BA
  const amberBg = rgb(1, 0.984, 0.922); // #FFFBEB
  const amberBorder = rgb(0.992, 0.902, 0.541); // #FDE68A
  const amberText = rgb(0.471, 0.208, 0.059); // #78350F
  const grayBg = rgb(0.973, 0.98, 0.988); // #F8FAFC
  const borderCol = rgb(0.796, 0.835, 0.882); // #CBD5E1
  const softDivider = rgb(0.902, 0.925, 0.949); // #E2E8F0
  const darkText = rgb(0.059, 0.09, 0.165); // #0F172A
  const bodyText = rgb(0.118, 0.161, 0.231); // #1E293B
  const mutedText = rgb(0.392, 0.455, 0.545); // #64748B

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function newPage() {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = TOP_Y;
  }

  function ensureSpace(needed: number) {
    if (y - needed < BOTTOM_Y) {
      newPage();
    }
  }

  function drawLines(
    lines: string[],
    x: number,
    startY: number,
    size: number,
    font: PDFFont,
    color: ReturnType<typeof rgb>,
    lineHeight: number,
  ): number {
    let curY = startY;
    for (const line of lines) {
      if (line) {
        page.drawText(line, { x, y: curY, size, font, color });
      }
      curY -= lineHeight;
    }
    return curY;
  }

  function drawSectionBar(label: string) {
    ensureSpace(56);
    const barH = 23;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - barH,
      width: CONTENT_W,
      height: barH,
      color: sageBg,
      borderColor: borderCol,
      borderWidth: 0.8,
    });
    page.drawText(sanitizePdfWinAnsi(label), {
      x: MARGIN_X + 11,
      y: y - 15.5,
      size: 10,
      font: fontBold,
      color: darkText,
    });
    y -= barH;
  }

  function drawBorderedRow(
    renderContent: (innerX: number, innerW: number, startY: number, dryRun: boolean) => number,
    opts?: { fill?: ReturnType<typeof rgb>; padY?: number; padX?: number },
  ) {
    const padX = opts?.padX ?? 12;
    const padY = opts?.padY ?? 10;
    const innerX = MARGIN_X + padX;
    const innerW = CONTENT_W - padX * 2;
    const endYDry = renderContent(innerX, innerW, 0, true);
    const contentH = Math.abs(endYDry);
    const boxH = contentH + padY * 2;

    if (boxH <= TOP_Y - BOTTOM_Y - 10) {
      ensureSpace(boxH);
      page.drawRectangle({
        x: MARGIN_X,
        y: y - boxH,
        width: CONTENT_W,
        height: boxH,
        color: opts?.fill ?? rgb(1, 1, 1),
        borderColor: borderCol,
        borderWidth: 0.75,
      });
      renderContent(innerX, innerW, y - padY - 9, false);
      y -= boxH;
    } else {
      // Very tall row fallback: paginate line-by-line cleanly with left/right rails
      ensureSpace(40);
      y -= padY;
      renderContent(innerX, innerW, y - 9, false);
      y -= contentH + padY;
    }
  }

  // Document Centered Header
  const titleText = 'PERENCANAAN PEMBELAJARAN';
  const titleW = fontBold.widthOfTextAtSize(titleText, 13.5);
  page.drawText(titleText, {
    x: (PAGE_W - titleW) / 2,
    y: y - 4,
    size: 13.5,
    font: fontBold,
    color: darkText,
  });
  y -= 21;

  const themeClean = sanitizePdfWinAnsi(`"${plan.tema}"`);
  const themeLines = wrapTextToWidth(themeClean, fontBold, 10.5, CONTENT_W - 20);
  for (const tl of themeLines) {
    const tw = fontBold.widthOfTextAtSize(tl, 10.5);
    page.drawText(tl, {
      x: (PAGE_W - tw) / 2,
      y,
      size: 10.5,
      font: fontBold,
      color: bodyText,
    });
    y -= 14.5;
  }
  y -= 8;

  // === A. IDENTITAS MODUL ===
  drawSectionBar('A.   IDENTITAS MODUL');
  const identRows: Array<[string, string]> = [
    ['Nama Sekolah', plan.identitas.namaSekolah],
    ['Nama Penyusun', plan.identitas.namaPenyusun],
    ['Mata Pelajaran', plan.identitas.mataPelajaran],
    ['Kelas / Fase / Semester', plan.identitas.kelasFaseSemester],
    ['Alokasi Waktu', plan.identitas.alokasiWaktu],
    ['Tahun Pelajaran', plan.identitas.tahunPelajaran],
  ];
  drawBorderedRow((ix, iw, startY, dryRun) => {
    const labelW = 148;
    const valX = ix + labelW + 12;
    const valW = iw - labelW - 14;
    let curY = startY;
    identRows.forEach(([k, v], idx) => {
      const vLines = wrapTextToWidth(v, fontBold, 9.5, valW);
      const rowH = Math.max(1, vLines.length) * 13 + 5;
      if (!dryRun) {
        page.drawText(sanitizePdfWinAnsi(k), {
          x: ix,
          y: curY,
          size: 9.5,
          font: fontRegular,
          color: bodyText,
        });
        page.drawText(':', {
          x: ix + labelW,
          y: curY,
          size: 9.5,
          font: fontRegular,
          color: mutedText,
        });
        drawLines(vLines, valX, curY, 9.5, fontBold, darkText, 13);
        if (idx < identRows.length - 1) {
          page.drawLine({
            start: { x: ix, y: curY - (Math.max(1, vLines.length) - 1) * 13 - 5 },
            end: { x: ix + iw, y: curY - (Math.max(1, vLines.length) - 1) * 13 - 5 },
            thickness: 0.4,
            color: softDivider,
          });
        }
      }
      curY -= rowH;
    });
    return curY - startY;
  });
  y -= 10;

  // === B. IDENTIFIKASI (4-column x 2-row bordered cards matching web!) ===
  drawSectionBar('B.   IDENTIFIKASI');
  const selectedSet = new Set(plan.dimensiProfilLulusan.map((d) => d.toLowerCase()));
  drawBorderedRow((ix, iw, startY, dryRun) => {
    let curY = startY;
    if (!dryRun) {
      page.drawText('Dimensi Profil Lulusan', {
        x: ix,
        y: curY,
        size: 9.8,
        font: fontBold,
        color: darkText,
      });
    }
    curY -= 13.5;
    if (!dryRun) {
      page.drawText('Pilihlah dimensi profil lulusan yang akan dicapai dalam pembelajaran:', {
        x: ix,
        y: curY,
        size: 8.8,
        font: fontItalic,
        color: mutedText,
      });
    }
    curY -= 12;

    const gap = 6;
    const cols = 4;
    const cardW = (iw - gap * (cols - 1)) / cols;
    const rows = [DIMENSI_PROFIL_LULUSAN.slice(0, 4), DIMENSI_PROFIL_LULUSAN.slice(4, 8)];

    for (const row of rows) {
      const cardLayouts = row.map((dim) => {
        const checked = selectedSet.has(dim.toLowerCase());
        const lines = wrapTextToWidth(dim, checked ? fontBold : fontRegular, 8.3, cardW - 22);
        return { dim, checked, lines };
      });
      const maxLines = Math.max(...cardLayouts.map((c) => c.lines.length), 1);
      const cardH = maxLines * 11 + 12;

      if (!dryRun) {
        cardLayouts.forEach((c, ci) => {
          const cx = ix + ci * (cardW + gap);
          page.drawRectangle({
            x: cx,
            y: curY - cardH + 6,
            width: cardW,
            height: cardH,
            color: c.checked ? emeraldBg : rgb(1, 1, 1),
            borderColor: c.checked ? emeraldBorder : borderCol,
            borderWidth: c.checked ? 0.9 : 0.65,
          });
          // Draw clean vector checkbox
          const boxX = cx + 6;
          const boxY = curY - 5;
          page.drawRectangle({
            x: boxX,
            y: boxY,
            width: 8.5,
            height: 8.5,
            color: c.checked ? emeraldText : rgb(1, 1, 1),
            borderColor: c.checked ? emeraldText : mutedText,
            borderWidth: 0.7,
          });
          if (c.checked) {
            page.drawLine({
              start: { x: boxX + 2, y: boxY + 4.3 },
              end: { x: boxX + 3.8, y: boxY + 2.2 },
              thickness: 1.2,
              color: rgb(1, 1, 1),
            });
            page.drawLine({
              start: { x: boxX + 3.8, y: boxY + 2.2 },
              end: { x: boxX + 6.8, y: boxY + 6.6 },
              thickness: 1.2,
              color: rgb(1, 1, 1),
            });
          }
          drawLines(
            c.lines,
            cx + 18,
            curY - 3.5,
            8.3,
            c.checked ? fontBold : fontRegular,
            c.checked ? darkText : mutedText,
            11,
          );
        });
      }
      curY -= cardH + gap;
    }

    if (plan.alasanPemilihanDimensi) {
      const rLines = wrapTextToWidth(plan.alasanPemilihanDimensi, fontRegular, 8.8, iw - 18);
      const boxH = rLines.length * 12 + 12;
      if (!dryRun) {
        page.drawRectangle({
          x: ix,
          y: curY - boxH + 8,
          width: iw,
          height: boxH,
          color: grayBg,
          borderColor: softDivider,
          borderWidth: 0.7,
        });
        drawLines(rLines, ix + 9, curY - 4, 8.8, fontRegular, bodyText, 12);
      }
      curY -= boxH + 2;
    }

    return curY - startY;
  });
  y -= 10;

  // === C. DESAIN PEMBELAJARAN ===
  drawSectionBar('C.   DESAIN PEMBELAJARAN');
  // 1. Tujuan Pembelajaran
  drawBorderedRow((ix, iw, startY, dryRun) => {
    let curY = startY;
    if (!dryRun) {
      page.drawText('Tujuan Pembelajaran', { x: ix, y: curY, size: 9.8, font: fontBold, color: darkText });
    }
    curY -= 14;
    for (const t of plan.desainPembelajaran.tujuanPembelajaran) {
      const lines = wrapTextToWidth(`- ${t}`, fontRegular, 9.2, iw - 10);
      if (!dryRun) drawLines(lines, ix + 6, curY, 9.2, fontRegular, bodyText, 13);
      curY -= lines.length * 13 + 2;
    }
    if (plan.desainPembelajaran.catatanSumberTujuan) {
      const cLines = wrapTextToWidth(
        `Catatan sumber: ${plan.desainPembelajaran.catatanSumberTujuan}`,
        fontItalic,
        8.6,
        iw,
      );
      curY -= 2;
      if (!dryRun) drawLines(cLines, ix, curY, 8.6, fontItalic, mutedText, 12);
      curY -= cLines.length * 12;
    }
    return curY - startY;
  });

  const desainSimpleRows: Array<[string, string]> = [
    ['Praktik Pedagogis', plan.desainPembelajaran.praktikPedagogis],
    ['Kemitraan Pembelajaran (opsional)', plan.desainPembelajaran.kemitraanPembelajaran],
    ['Lingkungan Pembelajaran', plan.desainPembelajaran.lingkunganPembelajaran],
    ['Pemanfaatan Digital (opsional)', plan.desainPembelajaran.pemanfaatanDigital],
  ];
  for (const [heading, body] of desainSimpleRows) {
    drawBorderedRow((ix, iw, startY, dryRun) => {
      let curY = startY;
      if (!dryRun) {
        page.drawText(sanitizePdfWinAnsi(heading), {
          x: ix,
          y: curY,
          size: 9.8,
          font: fontBold,
          color: darkText,
        });
      }
      curY -= 14;
      const lines = wrapTextToWidth(body, fontRegular, 9.2, iw);
      if (!dryRun) drawLines(lines, ix, curY, 9.2, fontRegular, bodyText, 13);
      curY -= lines.length * 13;
      return curY - startY;
    });
  }
  y -= 10;

  // === D. PENGALAMAN BELAJAR ===
  drawSectionBar('D.   PENGALAMAN BELAJAR');
  // Intro row
  drawBorderedRow(
    (ix, iw, startY, dryRun) => {
      let curY = startY;
      if (!dryRun) {
        page.drawText('Langkah-Langkah Pembelajaran', {
          x: ix,
          y: curY,
          size: 9.8,
          font: fontBold,
          color: darkText,
        });
        const meetStr = sanitizePdfWinAnsi(plan.pengalamanBelajar.jumlahPertemuan);
        const mw = fontRegular.widthOfTextAtSize(meetStr, 8.8);
        page.drawText(meetStr, {
          x: ix + iw - mw,
          y: curY,
          size: 8.8,
          font: fontRegular,
          color: mutedText,
        });
      }
      curY -= 14;
      const gLines = wrapTextToWidth(plan.pengalamanBelajar.gambaranUmum, fontItalic, 9, iw);
      if (!dryRun) drawLines(gLines, ix, curY, 9, fontItalic, bodyText, 12.5);
      curY -= gLines.length * 12.5;
      return curY - startY;
    },
    { fill: grayBg },
  );

  // Memahami & Mengaplikasi phase helper
  const renderPhaseRow = (
    phaseTitle: string,
    phase: {
      prinsipPembelajaran: string[];
      deskripsiKegiatan: string;
      langkahKegiatan: string[];
      pengetahuanTerkait?: string;
      referensiHalaman?: string;
    },
  ) => {
    drawBorderedRow((ix, iw, startY, dryRun) => {
      let curY = startY;
      if (!dryRun) {
        page.drawText(phaseTitle, { x: ix, y: curY, size: 9.8, font: fontBold, color: darkText });
        if (phase.referensiHalaman) {
          const refStr = sanitizePdfWinAnsi(`Sumber: ${phase.referensiHalaman}`);
          const rw = fontBold.widthOfTextAtSize(refStr, 8.6);
          page.drawText(refStr, { x: ix + iw - rw, y: curY, size: 8.6, font: fontBold, color: blueText });
        }
      }
      curY -= 13;
      const prinsipPrefix = 'Prinsip pembelajaran: ';
      const prinsipVal = sanitizePdfWinAnsi(phase.prinsipPembelajaran.join(', '));
      if (!dryRun) {
        page.drawText(prinsipPrefix, { x: ix, y: curY, size: 8.8, font: fontItalic, color: mutedText });
        const pw = fontItalic.widthOfTextAtSize(prinsipPrefix, 8.8);
        page.drawText(prinsipVal, { x: ix + pw, y: curY, size: 8.8, font: fontBold, color: emeraldText });
      }
      curY -= 14;

      if (phase.deskripsiKegiatan) {
        const dLines = wrapTextToWidth(phase.deskripsiKegiatan, fontRegular, 9.2, iw);
        if (!dryRun) drawLines(dLines, ix, curY, 9.2, fontRegular, bodyText, 13);
        curY -= dLines.length * 13 + 3;
      }

      phase.langkahKegiatan.forEach((step, idx) => {
        const sLines = wrapTextToWidth(`${idx + 1}. ${step}`, fontRegular, 9.2, iw - 12);
        if (!dryRun) drawLines(sLines, ix + 8, curY, 9.2, fontRegular, bodyText, 13);
        curY -= sLines.length * 13 + 2;
      });

      if (phase.pengetahuanTerkait) {
        curY -= 2;
        const pLines = wrapTextToWidth(
          `Pengetahuan Esensial, Aplikatif & Nilai Karakter: ${phase.pengetahuanTerkait}`,
          fontRegular,
          8.7,
          iw - 18,
        );
        const calloutH = pLines.length * 12 + 12;
        if (!dryRun) {
          page.drawRectangle({
            x: ix,
            y: curY - calloutH + 8,
            width: iw,
            height: calloutH,
            color: emeraldBg,
            borderColor: emeraldBorder,
            borderWidth: 0.65,
          });
          drawLines(pLines, ix + 9, curY - 4, 8.7, fontRegular, bodyText, 12);
        }
        curY -= calloutH + 2;
      }

      return curY - startY;
    });
  };

  renderPhaseRow('Memahami', plan.pengalamanBelajar.memahami);
  renderPhaseRow('Mengaplikasi', plan.pengalamanBelajar.mengaplikasi);

  // Merefleksi (a & b)
  drawBorderedRow((ix, iw, startY, dryRun) => {
    const ref = plan.pengalamanBelajar.merefleksi;
    let curY = startY;
    if (!dryRun) {
      page.drawText('Merefleksi', { x: ix, y: curY, size: 9.8, font: fontBold, color: darkText });
      if (ref.referensiHalaman) {
        const refStr = sanitizePdfWinAnsi(`Sumber: ${ref.referensiHalaman}`);
        const rw = fontBold.widthOfTextAtSize(refStr, 8.6);
        page.drawText(refStr, { x: ix + iw - rw, y: curY, size: 8.6, font: fontBold, color: blueText });
      }
    }
    curY -= 13;
    const prinsipPrefix = 'Prinsip pembelajaran: ';
    const prinsipVal = sanitizePdfWinAnsi(ref.prinsipPembelajaran.join(', '));
    if (!dryRun) {
      page.drawText(prinsipPrefix, { x: ix, y: curY, size: 8.8, font: fontItalic, color: mutedText });
      const pw = fontItalic.widthOfTextAtSize(prinsipPrefix, 8.8);
      page.drawText(prinsipVal, { x: ix + pw, y: curY, size: 8.8, font: fontBold, color: emeraldText });
    }
    curY -= 15;

    const headA = wrapTextToWidth(
      'a. Evaluasi dan pemaknaan proses, hasil tindakan/praktik nyata, serta tindak lanjut:',
      fontBold,
      9.2,
      iw - 6,
    );
    if (!dryRun) drawLines(headA, ix + 2, curY, 9.2, fontBold, darkText, 13);
    curY -= headA.length * 13 + 2;
    for (const item of ref.evaluasiDanTindakLanjut) {
      const lines = wrapTextToWidth(`- ${item}`, fontRegular, 9.1, iw - 18);
      if (!dryRun) drawLines(lines, ix + 14, curY, 9.1, fontRegular, bodyText, 13);
      curY -= lines.length * 13 + 2;
    }

    curY -= 4;
    const headB = wrapTextToWidth(
      'b. Pengelolaan proses belajar secara mandiri (strategi berhasil & perbaikan motivasi/kepercayaan diri):',
      fontBold,
      9.2,
      iw - 6,
    );
    if (!dryRun) drawLines(headB, ix + 2, curY, 9.2, fontBold, darkText, 13);
    curY -= headB.length * 13 + 2;
    for (const item of ref.pengelolaanBelajarMandiri) {
      const lines = wrapTextToWidth(`- ${item}`, fontRegular, 9.1, iw - 18);
      if (!dryRun) drawLines(lines, ix + 14, curY, 9.1, fontRegular, bodyText, 13);
      curY -= lines.length * 13 + 2;
    }
    return curY - startY;
  });
  y -= 10;

  // === E. ASESMEN PEMBELAJARAN (with 3-column Assessment cards!) ===
  drawSectionBar('E.   Asesmen Pembelajaran');
  drawBorderedRow((ix, iw, startY, dryRun) => {
    const as = plan.asesmenPembelajaran;
    let curY = startY;
    if (as.ringkasan) {
      const rLines = wrapTextToWidth(as.ringkasan, fontItalic, 9.1, iw);
      if (!dryRun) drawLines(rLines, ix, curY, 9.1, fontItalic, bodyText, 13);
      curY -= rLines.length * 13 + 5;
    }

    if (as.asesmenAwal) {
      const aLines = wrapTextToWidth(as.asesmenAwal, fontRegular, 9, iw - 18);
      const boxH = aLines.length * 12.5 + 24;
      if (!dryRun) {
        page.drawRectangle({
          x: ix,
          y: curY - boxH + 8,
          width: iw,
          height: boxH,
          color: grayBg,
          borderColor: softDivider,
          borderWidth: 0.7,
        });
        page.drawText('Asesmen Awal Pembelajaran', {
          x: ix + 9,
          y: curY - 4,
          size: 9.2,
          font: fontBold,
          color: darkText,
        });
        drawLines(aLines, ix + 9, curY - 17, 9, fontRegular, bodyText, 12.5);
      }
      curY -= boxH + 8;
    }

    // 3-column color-coded Assessment cards (matching web 3-column grid!)
    const colGap = 8;
    const colW = (iw - colGap * 2) / 3;
    const cards = [
      {
        title: 'Assessment as Learning',
        sub: 'Penilaian diri & sejawat',
        body: as.assessmentAsLearning,
        bg: blueBg,
        border: blueBorder,
        accent: blueText,
      },
      {
        title: 'Assessment for Learning',
        sub: 'Umpan balik proses belajar',
        body: as.assessmentForLearning,
        bg: emeraldBg,
        border: emeraldBorder,
        accent: emeraldText,
      },
      {
        title: 'Assessment of Learning',
        sub: 'Pencapaian & tindak lanjut',
        body: as.assessmentOfLearning,
        bg: amberBg,
        border: amberBorder,
        accent: amberText,
      },
    ];
    const measured = cards.map((c) => ({
      ...c,
      bodyLines: wrapTextToWidth(c.body, fontRegular, 8.6, colW - 16),
    }));
    const maxBodyLines = Math.max(...measured.map((c) => c.bodyLines.length), 1);
    const cardH = maxBodyLines * 11.8 + 38;

    if (!dryRun) {
      measured.forEach((c, ci) => {
        const cx = ix + ci * (colW + colGap);
        page.drawRectangle({
          x: cx,
          y: curY - cardH + 8,
          width: colW,
          height: cardH,
          color: c.bg,
          borderColor: c.border,
          borderWidth: 0.75,
        });
        page.drawText(c.title, {
          x: cx + 8,
          y: curY - 5,
          size: 8.8,
          font: fontBold,
          color: c.accent,
        });
        page.drawText(c.sub, {
          x: cx + 8,
          y: curY - 15.5,
          size: 7.8,
          font: fontItalic,
          color: mutedText,
        });
        drawLines(c.bodyLines, cx + 8, curY - 28, 8.6, fontRegular, bodyText, 11.8);
      });
    }
    curY -= cardH + 10;

    if (as.teknikDanInstrumen.length > 0) {
      if (!dryRun) {
        page.drawText('Teknik & Instrumen Penilaian yang Digunakan:', {
          x: ix,
          y: curY,
          size: 9,
          font: fontBold,
          color: darkText,
        });
      }
      curY -= 14;
      const chipLines = wrapTextToWidth(as.teknikDanInstrumen.join('   |   '), fontRegular, 8.8, iw - 16);
      const chipBoxH = chipLines.length * 12 + 10;
      if (!dryRun) {
        page.drawRectangle({
          x: ix,
          y: curY - chipBoxH + 8,
          width: iw,
          height: chipBoxH,
          color: grayBg,
          borderColor: softDivider,
          borderWidth: 0.65,
        });
        drawLines(chipLines, ix + 8, curY - 3, 8.8, fontRegular, bodyText, 12);
      }
      curY -= chipBoxH + 2;
    }

    return curY - startY;
  });

  // === LEMBAR PENGESAHAN (TANDA TANGAN 1. KEPALA SEKOLAH & 2. GURU) ===
  y -= 22;
  ensureSpace(125);
  const sigLeftX = MARGIN_X + 18;
  const sigRightX = MARGIN_X + CONTENT_W / 2 + 24;
  const sigColW = CONTENT_W / 2 - 36;

  // Row 1: Mengetahui, | Tempat, Tanggal
  page.drawText('Mengetahui,', { x: sigLeftX, y, size: 9.8, font: fontRegular, color: bodyText });
  const tanggalLines = wrapTextToWidth(plan.pengesahan.tempatTanggal, fontRegular, 9.8, sigColW);
  drawLines(tanggalLines, sigRightX, y, 9.8, fontRegular, bodyText, 13);
  y -= 14;

  // Row 2: Kepala Sekolah | Guru Mata Pelajaran
  page.drawText('Kepala Sekolah', { x: sigLeftX, y, size: 9.8, font: fontRegular, color: bodyText });
  page.drawText('Guru Mata Pelajaran', {
    x: sigRightX,
    y,
    size: 9.8,
    font: fontRegular,
    color: bodyText,
  });

  // Signature writing gap
  y -= 62;

  // Row 3: Underlined bold names
  const ksName = sanitizePdfWinAnsi(plan.pengesahan.namaKepalaSekolah);
  const guruName = sanitizePdfWinAnsi(plan.pengesahan.namaGuru);
  page.drawText(ksName, { x: sigLeftX, y, size: 9.8, font: fontBold, color: darkText });
  const ksW = Math.min(fontBold.widthOfTextAtSize(ksName, 9.8), sigColW);
  page.drawLine({
    start: { x: sigLeftX, y: y - 2 },
    end: { x: sigLeftX + ksW, y: y - 2 },
    thickness: 0.75,
    color: darkText,
  });

  page.drawText(guruName, { x: sigRightX, y, size: 9.8, font: fontBold, color: darkText });
  const guruW = Math.min(fontBold.widthOfTextAtSize(guruName, 9.8), sigColW);
  page.drawLine({
    start: { x: sigRightX, y: y - 2 },
    end: { x: sigRightX + guruW, y: y - 2 },
    thickness: 0.75,
    color: darkText,
  });
  y -= 14;

  // Row 4: NIP lines
  page.drawText(sanitizePdfWinAnsi(`NIP. ${plan.pengesahan.nipKepalaSekolah}`), {
    x: sigLeftX,
    y,
    size: 9.2,
    font: fontRegular,
    color: bodyText,
  });
  page.drawText(sanitizePdfWinAnsi(`NIP. ${plan.pengesahan.nipGuru}`), {
    x: sigRightX,
    y,
    size: 9.2,
    font: fontRegular,
    color: bodyText,
  });

  // Page footer on all pages
  const totalPages = pages.length;
  const refFooter =
    sourceReferences.length > 0
      ? `BUKUCERDAS AI - Perencanaan Pembelajaran Mendalam (${sourceReferences.join(', ')})`
      : 'BUKUCERDAS AI - Perencanaan Pembelajaran Mendalam';
  const footerClean = sanitizePdfWinAnsi(refFooter);

  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: MARGIN_X, y: 38 },
      end: { x: PAGE_W - MARGIN_X, y: 38 },
      thickness: 0.5,
      color: borderCol,
    });
    p.drawText(footerClean, { x: MARGIN_X, y: 24, size: 8.2, font: fontRegular, color: mutedText });
    const pageStr = `Halaman ${idx + 1} / ${totalPages}`;
    const numW = fontRegular.widthOfTextAtSize(pageStr, 8.2);
    p.drawText(pageStr, {
      x: PAGE_W - MARGIN_X - numW,
      y: 24,
      size: 8.2,
      font: fontRegular,
      color: mutedText,
    });
  });

  return pdf.save();
}

/**
 * Dedicated Landscape A4 vector PDF renderer matching Format_ATP.pdf 1:1:
 * Centered KOP + thick black rule, Bagian A 4-column Identitas table,
 * Bagian B navy sequential TP flow bars + arrows, Bagian C 8-column table with
 * repeating navy header across pages, Bagian D 6-column Rekapitulasi + TOTAL row,
 * and centered 2-column Kepala Sekolah & Guru pengesahan block.
 */
async function renderAtpOfficialPdf(
  atp: NormalizedAtp,
  sourceReferences: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Landscape A4 in points
  const PAGE_W = 841.89;
  const PAGE_H = 595.28;
  const MARGIN_X = 36;
  const TOP_Y = PAGE_H - 36;
  const BOTTOM_Y = 40;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const navyBg = rgb(0.106, 0.212, 0.365); // #1B365D
  const white = rgb(1, 1, 1);
  const darkText = rgb(0.06, 0.09, 0.14);
  const mutedText = rgb(0.35, 0.42, 0.5);
  const blackBorder = rgb(0.12, 0.16, 0.22);
  const lightBorder = rgb(0.68, 0.74, 0.8);
  const lightFill = rgb(0.97, 0.98, 0.99);

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function addNewPage() {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = TOP_Y;
  }

  function ensureSpace(h: number): boolean {
    if (y - h < BOTTOM_Y) {
      addNewPage();
      return true;
    }
    return false;
  }

  // KOP Header + Thick Rule
  const kopLines = atp.kop
    .split('\n')
    .map((l) => sanitizePdfWinAnsi(l))
    .filter(Boolean);
  for (const kl of kopLines.length > 0 ? kopLines : ['KOP']) {
    const w = fontBold.widthOfTextAtSize(kl, 12);
    page.drawText(kl, {
      x: Math.max(MARGIN_X, (PAGE_W - w) / 2),
      y,
      size: 12,
      font: fontBold,
      color: darkText,
    });
    y -= 16;
  }
  y -= 2;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 2,
    color: darkText,
  });
  y -= 22;

  function drawSectionHeading(title: string) {
    ensureSpace(26);
    page.drawText(sanitizePdfWinAnsi(title), {
      x: MARGIN_X,
      y,
      size: 11,
      font: fontBold,
      color: darkText,
    });
    y -= 14;
  }

  // === BAGIAN A — IDENTITAS ===
  drawSectionHeading('BAGIAN A - IDENTITAS');
  const idCols = [CONTENT_W * 0.19, CONTENT_W * 0.31, CONTENT_W * 0.19, CONTENT_W * 0.31];
  const idRows: Array<[string, string, string, string]> = [
    ['Satuan Pendidikan', atp.identitas.satuanPendidikan, 'Mata Pelajaran', atp.identitas.mataPelajaran],
    ['Fase / Kelas', atp.identitas.faseKelas, 'Tahun Pelajaran', atp.identitas.tahunPelajaran],
    ['Nama Guru', atp.identitas.namaGuru, 'Alokasi Waktu', atp.identitas.alokasiWaktu],
  ];

  for (const row of idRows) {
    const cellLines = row.map((cell, ci) =>
      wrapTextToWidth(cell, ci % 2 === 0 ? fontBold : fontRegular, 9, idCols[ci] - 12),
    );
    const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
    const rowH = Math.max(24, maxLines * 12 + 10);
    ensureSpace(rowH);

    let cx = MARGIN_X;
    for (let ci = 0; ci < 4; ci++) {
      const cw = idCols[ci];
      page.drawRectangle({
        x: cx,
        y: y - rowH,
        width: cw,
        height: rowH,
        color: ci % 2 === 0 ? lightFill : white,
        borderColor: blackBorder,
        borderWidth: 0.9,
      });
      const font = ci % 2 === 0 ? fontBold : fontRegular;
      let ly = y - 14;
      for (const line of cellLines[ci]) {
        if (line) {
          page.drawText(line, { x: cx + 6, y: ly, size: 9, font, color: darkText });
        }
        ly -= 12;
      }
      cx += cw;
    }
    y -= rowH;
  }
  y -= 18;

  // === BAGIAN B — ALUR URUTAN TUJUAN PEMBELAJARAN ===
  drawSectionHeading('BAGIAN B - ALUR URUTAN TUJUAN PEMBELAJARAN');
  const barH = 16;
  const arrowH = 12;
  const alurPadding = 10;
  const alurInnerH =
    atp.alurUrutan.length > 0
      ? atp.alurUrutan.length * barH + Math.max(0, atp.alurUrutan.length - 1) * arrowH
      : barH;
  const alurBoxH = alurInnerH + alurPadding * 2;
  ensureSpace(Math.min(alurBoxH, 160));

  // If very tall (> remaining space), draw cleanly with automatic page break per bar
  if (y - alurBoxH >= BOTTOM_Y) {
    page.drawRectangle({
      x: MARGIN_X,
      y: y - alurBoxH,
      width: CONTENT_W,
      height: alurBoxH,
      borderColor: lightBorder,
      borderWidth: 0.9,
      color: white,
    });
    let ay = y - alurPadding;
    atp.alurUrutan.forEach((step, idx) => {
      page.drawRectangle({
        x: MARGIN_X + 10,
        y: ay - barH,
        width: CONTENT_W - 20,
        height: barH,
        color: navyBg,
      });
      const label = sanitizePdfWinAnsi(
        step.ringkasan ? `${step.kodeTp} - ${step.ringkasan}` : step.kodeTp,
      );
      const clipped = wrapTextToWidth(label, fontBold, 8.8, CONTENT_W - 36)[0] ?? label;
      page.drawText(clipped, {
        x: MARGIN_X + 16,
        y: ay - 11.5,
        size: 8.8,
        font: fontBold,
        color: white,
      });
      ay -= barH;
      if (idx < atp.alurUrutan.length - 1) {
        page.drawText('->', {
          x: MARGIN_X + 14,
          y: ay - 9.5,
          size: 9,
          font: fontBold,
          color: darkText,
        });
        ay -= arrowH;
      }
    });
    y -= alurBoxH + 18;
  } else {
    atp.alurUrutan.forEach((step, idx) => {
      ensureSpace(barH + arrowH + 4);
      page.drawRectangle({
        x: MARGIN_X,
        y: y - barH,
        width: CONTENT_W,
        height: barH,
        color: navyBg,
      });
      const label = sanitizePdfWinAnsi(
        step.ringkasan ? `${step.kodeTp} - ${step.ringkasan}` : step.kodeTp,
      );
      const clipped = wrapTextToWidth(label, fontBold, 8.8, CONTENT_W - 16)[0] ?? label;
      page.drawText(clipped, { x: MARGIN_X + 8, y: y - 11.5, size: 8.8, font: fontBold, color: white });
      y -= barH;
      if (idx < atp.alurUrutan.length - 1) {
        page.drawText('->', { x: MARGIN_X + 6, y: y - 9.5, size: 9, font: fontBold, color: darkText });
        y -= arrowH;
      }
    });
    y -= 16;
  }

  // === BAGIAN C — TABEL ALUR TUJUAN PEMBELAJARAN ===
  const cCols = [
    CONTENT_W * 0.04, // No
    CONTENT_W * 0.08, // Kode TP
    CONTENT_W * 0.12, // Elemen CP
    CONTENT_W * 0.27, // Tujuan Pembelajaran
    CONTENT_W * 0.15, // Materi Pokok
    CONTENT_W * 0.13, // Kompetensi
    CONTENT_W * 0.16, // Profil Pelajar Pancasila
    CONTENT_W * 0.05, // JP
  ];
  const cHeaders = [
    'No',
    'Kode TP',
    'Elemen CP',
    'Tujuan Pembelajaran',
    'Materi Pokok',
    'Kompetensi',
    'Profil Pelajar Pancasila',
    'JP',
  ];

  function drawTableHeader(cols: number[], headers: string[]) {
    const headerH = 26;
    ensureSpace(headerH + 20);
    let hx = MARGIN_X;
    for (let i = 0; i < headers.length; i++) {
      const cw = cols[i];
      page.drawRectangle({
        x: hx,
        y: y - headerH,
        width: cw,
        height: headerH,
        color: navyBg,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const hLines = wrapTextToWidth(headers[i], fontBold, 8.4, cw - 6);
      const totalTextH = hLines.length * 10;
      let ty = y - (headerH - totalTextH) / 2 - 8;
      for (const hl of hLines) {
        const tw = fontBold.widthOfTextAtSize(hl, 8.4);
        page.drawText(hl, {
          x: hx + Math.max(3, (cw - tw) / 2),
          y: ty,
          size: 8.4,
          font: fontBold,
          color: white,
        });
        ty -= 10;
      }
      hx += cw;
    }
    y -= headerH;
  }

  drawSectionHeading('BAGIAN C - TABEL ALUR TUJUAN PEMBELAJARAN');
  drawTableHeader(cCols, cHeaders);

  for (const row of atp.tabelAtp) {
    const cells = [
      String(row.no),
      row.kodeTp,
      row.elemenCp,
      row.tujuanPembelajaran,
      row.materiPokok,
      row.kompetensi,
      row.profilPelajarPancasila,
      String(row.jp),
    ];
    const wrappedCells = cells.map((val, idx) =>
      wrapTextToWidth(val, idx === 1 || idx === 7 ? fontBold : fontRegular, 8.4, cCols[idx] - 8),
    );
    const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
    const rowH = Math.max(24, maxLines * 11 + 10);

    if (y - rowH < BOTTOM_Y) {
      addNewPage();
      drawTableHeader(cCols, cHeaders);
    }

    let cx = MARGIN_X;
    for (let i = 0; i < cells.length; i++) {
      const cw = cCols[i];
      page.drawRectangle({
        x: cx,
        y: y - rowH,
        width: cw,
        height: rowH,
        color: white,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const font = i === 1 || i === 7 ? fontBold : fontRegular;
      const centered = i === 0 || i === 1 || i === 7;
      let ty = y - 13;
      for (const line of wrappedCells[i]) {
        if (line) {
          const tw = font.widthOfTextAtSize(line, 8.4);
          page.drawText(line, {
            x: centered ? cx + Math.max(3, (cw - tw) / 2) : cx + 4,
            y: ty,
            size: 8.4,
            font,
            color: darkText,
          });
        }
        ty -= 11;
      }
      cx += cw;
    }
    y -= rowH;
  }
  y -= 18;

  // === BAGIAN D — REKAPITULASI ALOKASI WAKTU ===
  const dCols = [
    CONTENT_W * 0.07, // No
    CONTENT_W * 0.37, // Elemen CP
    CONTENT_W * 0.14, // Jumlah TP
    CONTENT_W * 0.14, // JP Sem 1
    CONTENT_W * 0.14, // JP Sem 2
    CONTENT_W * 0.14, // Total JP
  ];
  const dHeaders = ['No', 'Elemen CP', 'Jumlah TP', 'JP Sem 1', 'JP Sem 2', 'Total JP'];

  drawSectionHeading('BAGIAN D - REKAPITULASI ALOKASI WAKTU');
  drawTableHeader(dCols, dHeaders);

  for (const r of atp.rekapitulasi) {
    const cells = [
      String(r.no),
      r.elemenCp,
      String(r.jumlahTp),
      String(r.jpSem1),
      String(r.jpSem2),
      String(r.totalJp),
    ];
    const wrapped = cells.map((val, idx) =>
      wrapTextToWidth(val, idx === 5 ? fontBold : fontRegular, 8.8, dCols[idx] - 10),
    );
    const maxLines = Math.max(1, ...wrapped.map((l) => l.length));
    const rowH = Math.max(22, maxLines * 11.5 + 8);

    if (y - rowH < BOTTOM_Y) {
      addNewPage();
      drawTableHeader(dCols, dHeaders);
    }

    let cx = MARGIN_X;
    for (let i = 0; i < cells.length; i++) {
      const cw = dCols[i];
      page.drawRectangle({
        x: cx,
        y: y - rowH,
        width: cw,
        height: rowH,
        color: white,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const font = i === 5 ? fontBold : fontRegular;
      const centered = i !== 1;
      let ty = y - 14;
      for (const line of wrapped[i]) {
        if (line) {
          const tw = font.widthOfTextAtSize(line, 8.8);
          page.drawText(line, {
            x: centered ? cx + Math.max(4, (cw - tw) / 2) : cx + 6,
            y: ty,
            size: 8.8,
            font,
            color: darkText,
          });
        }
        ty -= 11.5;
      }
      cx += cw;
    }
    y -= rowH;
  }

  // TOTAL Row
  const totalRowH = 24;
  ensureSpace(totalRowH);
  const labelW = dCols[0] + dCols[1];
  page.drawRectangle({
    x: MARGIN_X,
    y: y - totalRowH,
    width: labelW,
    height: totalRowH,
    color: lightFill,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  const totalLabel = 'TOTAL';
  const tlW = fontBold.widthOfTextAtSize(totalLabel, 9);
  page.drawText(totalLabel, {
    x: MARGIN_X + labelW - tlW - 10,
    y: y - 15,
    size: 9,
    font: fontBold,
    color: darkText,
  });

  const totalVals = [
    String(atp.totalRekap.jumlahTp),
    String(atp.totalRekap.jpSem1),
    String(atp.totalRekap.jpSem2),
    String(atp.totalRekap.totalJp),
  ];
  let tx = MARGIN_X + labelW;
  for (let i = 0; i < totalVals.length; i++) {
    const cw = dCols[i + 2];
    page.drawRectangle({
      x: tx,
      y: y - totalRowH,
      width: cw,
      height: totalRowH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.9,
    });
    const tw = fontBold.widthOfTextAtSize(totalVals[i], 9);
    page.drawText(totalVals[i], {
      x: tx + (cw - tw) / 2,
      y: y - 15,
      size: 9,
      font: fontBold,
      color: darkText,
    });
    tx += cw;
  }
  y -= totalRowH + 26;

  // === LEMBAR PENGESAHAN (TANDA TANGAN KEPALA SEKOLAH & GURU) ===
  const sigBlockH = 112;
  ensureSpace(sigBlockH);
  const leftCenterX = MARGIN_X + CONTENT_W * 0.25;
  const rightCenterX = MARGIN_X + CONTENT_W * 0.75;

  const drawCenteredSigText = (
    text: string,
    cx: number,
    ty: number,
    font: PDFFont,
    size: number,
    underline = false,
  ) => {
    const clean = sanitizePdfWinAnsi(text);
    const tw = font.widthOfTextAtSize(clean, size);
    const startX = cx - tw / 2;
    page.drawText(clean, { x: startX, y: ty, size, font, color: darkText });
    if (underline) {
      page.drawLine({
        start: { x: startX, y: ty - 2 },
        end: { x: startX + tw, y: ty - 2 },
        thickness: 0.8,
        color: darkText,
      });
    }
  };

  drawCenteredSigText('Mengetahui,', leftCenterX, y, fontRegular, 9.5);
  drawCenteredSigText('Kepala Sekolah', leftCenterX, y - 14, fontBold, 9.5);
  drawCenteredSigText(atp.pengesahan.namaKepalaSekolah, leftCenterX, y - 78, fontBold, 9.5, true);
  drawCenteredSigText(`NIP. ${atp.pengesahan.nipKepalaSekolah}`, leftCenterX, y - 93, fontRegular, 9);

  drawCenteredSigText(atp.pengesahan.tempatTanggal, rightCenterX, y, fontRegular, 9.5);
  drawCenteredSigText('Guru', rightCenterX, y - 14, fontBold, 9.5);
  drawCenteredSigText(atp.pengesahan.namaGuru, rightCenterX, y - 78, fontBold, 9.5, true);
  drawCenteredSigText(`NIP. ${atp.pengesahan.nipGuru}`, rightCenterX, y - 93, fontRegular, 9);

  // Page footers
  const footerBase = sanitizePdfWinAnsi(
    `BUKUCERDAS AI - Alur Tujuan Pembelajaran (ATP)${sourceReferences.length > 0 ? ` | Sumber: ${sourceReferences.join(', ')}` : ''}`,
  );
  pages.forEach((p, idx) => {
    const pageNum = `Halaman ${idx + 1} / ${pages.length}`;
    p.drawText(footerBase, {
      x: MARGIN_X,
      y: 20,
      size: 7.5,
      font: fontRegular,
      color: mutedText,
    });
    const pw = fontRegular.widthOfTextAtSize(pageNum, 7.5);
    p.drawText(pageNum, {
      x: PAGE_W - MARGIN_X - pw,
      y: 20,
      size: 7.5,
      font: fontRegular,
      color: mutedText,
    });
  });

  return pdf.save();
}

/**
 * Dedicated Portrait A4 vector PDF renderer matching Fotmat_Program_Tahunan.pdf 1:1:
 * Centered KOP + thick black rule, PROGRAM TAHUNAN (PROTA), navy left-accent section headers,
 * Bagian A 2-col Identitas, Bagian B 7-col Distribusi Minggu Efektif (merged Sem 1 & 2, Subtotals,
 * TOTAL KESELURUHAN), Bagian C 6-col Rencana Program Tahunan (SEMESTER 1 & 2 shaded banners,
 * TOTAL ALOKASI WAKTU), and centered 2-column Kepala Sekolah & Guru pengesahan.
 */
async function renderProtaOfficialPdf(
  prota: NormalizedProta,
  sourceReferences: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Portrait A4 in points
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_X = 38;
  const TOP_Y = PAGE_H - 38;
  const BOTTOM_Y = 42;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const navyBg = rgb(0.106, 0.212, 0.365); // #1B365D
  const white = rgb(1, 1, 1);
  const darkText = rgb(0.06, 0.09, 0.14);
  const mutedText = rgb(0.35, 0.42, 0.5);
  const blueRef = rgb(0.06, 0.32, 0.73);
  const blackBorder = rgb(0.12, 0.16, 0.22);
  const secBannerBg = rgb(0.945, 0.96, 0.975); // #F1F5F9
  const semBannerBg = rgb(0.898, 0.906, 0.922); // #E5E7EB
  const lightFill = rgb(0.97, 0.98, 0.99);

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function addNewPage() {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = TOP_Y;
  }

  function ensureSpace(h: number): boolean {
    if (y - h < BOTTOM_Y) {
      addNewPage();
      return true;
    }
    return false;
  }

  // KOP + Thick black line
  const kopLines = prota.kop
    .split('\n')
    .map((l) => sanitizePdfWinAnsi(l))
    .filter(Boolean);
  for (const kl of kopLines.length > 0 ? kopLines : ['KOP']) {
    const w = fontBold.widthOfTextAtSize(kl, 11.5);
    page.drawText(kl, {
      x: Math.max(MARGIN_X, (PAGE_W - w) / 2),
      y,
      size: 11.5,
      font: fontBold,
      color: darkText,
    });
    y -= 15;
  }
  y -= 2;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 2,
    color: darkText,
  });
  y -= 24;

  // Main Document Title
  const mainTitle = 'PROGRAM TAHUNAN (PROTA)';
  const mtW = fontBold.widthOfTextAtSize(mainTitle, 13.5);
  page.drawText(mainTitle, {
    x: (PAGE_W - mtW) / 2,
    y,
    size: 13.5,
    font: fontBold,
    color: darkText,
  });
  y -= 22;

  function drawSectionBanner(title: string) {
    const h = 20;
    ensureSpace(h + 24);
    page.drawRectangle({
      x: MARGIN_X,
      y: y - h,
      width: CONTENT_W,
      height: h,
      color: secBannerBg,
    });
    page.drawRectangle({
      x: MARGIN_X,
      y: y - h,
      width: 4,
      height: h,
      color: navyBg,
    });
    page.drawText(sanitizePdfWinAnsi(title), {
      x: MARGIN_X + 10,
      y: y - 13.5,
      size: 10,
      font: fontBold,
      color: darkText,
    });
    y -= h + 8;
  }

  function drawTableHeader(cols: number[], headers: string[]) {
    const headerH = 26;
    ensureSpace(headerH + 22);
    let hx = MARGIN_X;
    for (let i = 0; i < headers.length; i++) {
      const cw = cols[i];
      page.drawRectangle({
        x: hx,
        y: y - headerH,
        width: cw,
        height: headerH,
        color: navyBg,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const hLines = wrapTextToWidth(headers[i], fontBold, 8.2, cw - 6);
      const totalH = hLines.length * 9.5;
      let ty = y - (headerH - totalH) / 2 - 7.5;
      for (const hl of hLines) {
        const tw = fontBold.widthOfTextAtSize(hl, 8.2);
        page.drawText(hl, {
          x: hx + Math.max(2, (cw - tw) / 2),
          y: ty,
          size: 8.2,
          font: fontBold,
          color: white,
        });
        ty -= 9.5;
      }
      hx += cw;
    }
    y -= headerH;
  }

  // === BAGIAN A — IDENTITAS ===
  drawSectionBanner('BAGIAN A - IDENTITAS');
  const idLabelW = CONTENT_W * 0.31;
  const idValW = CONTENT_W - idLabelW;
  const idRows: Array<[string, string]> = [
    ['Satuan Pendidikan', prota.identitas.satuanPendidikan],
    ['Mata Pelajaran', prota.identitas.mataPelajaran],
    ['Fase / Kelas', prota.identitas.faseKelas],
    ['Tahun Pelajaran', prota.identitas.tahunPelajaran],
    ['Alokasi Waktu', prota.identitas.alokasiWaktu],
  ];

  for (const [lbl, val] of idRows) {
    const valLines = wrapTextToWidth(val, fontRegular, 9, idValW - 14);
    const rowH = Math.max(22, valLines.length * 12 + 10);
    ensureSpace(rowH);

    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: idLabelW,
      height: rowH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    page.drawText(sanitizePdfWinAnsi(lbl), {
      x: MARGIN_X + 7,
      y: y - 14,
      size: 9,
      font: fontBold,
      color: darkText,
    });

    page.drawRectangle({
      x: MARGIN_X + idLabelW,
      y: y - rowH,
      width: idValW,
      height: rowH,
      color: white,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    let ty = y - 14;
    for (const line of valLines) {
      if (line) {
        page.drawText(line, { x: MARGIN_X + idLabelW + 7, y: ty, size: 9, font: fontRegular, color: darkText });
      }
      ty -= 12;
    }
    y -= rowH;
  }
  y -= 16;

  // === BAGIAN B — DISTRIBUSI MINGGU EFEKTIF ===
  const bCols = [
    CONTENT_W * 0.11, // Sem / Subtotal label
    CONTENT_W * 0.14, // Bulan
    CONTENT_W * 0.14, // Minggu Kalender
    CONTENT_W * 0.12, // Tdk Efektif
    CONTENT_W * 0.10, // Efektif
    CONTENT_W * 0.08, // JP
    CONTENT_W * 0.31, // Keterangan
  ];
  const bHeaders = ['Sem', 'Bulan', 'Minggu Kalender', 'Tdk Efektif', 'Efektif', 'JP', 'Keterangan'];

  drawSectionBanner('BAGIAN B - DISTRIBUSI MINGGU EFEKTIF');
  drawTableHeader(bCols, bHeaders);

  const renderSemesterBlock = (
    semLabel: string,
    rows: NormalizedProtaWeekRow[],
    subtotalLabel: string,
    subtotal: NormalizedProtaWeekTotals,
  ) => {
    // Track contiguous vertical span per page for the merged Sem column
    let spanStartPage = page;
    let spanTopY = y;
    let spanHeight = 0;

    const flushSemSpan = () => {
      if (spanHeight <= 0) return;
      spanStartPage.drawRectangle({
        x: MARGIN_X,
        y: spanTopY - spanHeight,
        width: bCols[0],
        height: spanHeight,
        color: white,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const tw = fontBold.widthOfTextAtSize(semLabel, 9);
      spanStartPage.drawText(semLabel, {
        x: MARGIN_X + (bCols[0] - tw) / 2,
        y: spanTopY - spanHeight / 2 - 3,
        size: 9,
        font: fontBold,
        color: darkText,
      });
    };

    for (const r of rows) {
      const ketLines = wrapTextToWidth(r.keterangan, fontRegular, 8.2, bCols[6] - 8);
      const rowH = Math.max(21, ketLines.length * 10.5 + 9);

      if (y - rowH < BOTTOM_Y) {
        flushSemSpan();
        addNewPage();
        drawTableHeader(bCols, bHeaders);
        spanStartPage = page;
        spanTopY = y;
        spanHeight = 0;
      }

      const cells = [
        r.bulan,
        String(r.mingguKalender),
        String(r.tidakEfektif),
        String(r.efektif),
        String(r.jp),
        r.keterangan,
      ];
      let cx = MARGIN_X + bCols[0];
      for (let i = 0; i < cells.length; i++) {
        const cw = bCols[i + 1];
        page.drawRectangle({
          x: cx,
          y: y - rowH,
          width: cw,
          height: rowH,
          color: white,
          borderColor: blackBorder,
          borderWidth: 0.8,
        });
        const isBold = i === 3 || i === 4;
        const font = isBold ? fontBold : fontRegular;
        const centered = i >= 1 && i <= 4;
        const lines = i === 5 ? ketLines : [sanitizePdfWinAnsi(cells[i])];
        let ty = y - 13.5;
        for (const line of lines) {
          if (line) {
            const tw = font.widthOfTextAtSize(line, 8.2);
            page.drawText(line, {
              x: centered ? cx + (cw - tw) / 2 : cx + 5,
              y: ty,
              size: 8.2,
              font,
              color: darkText,
            });
          }
          ty -= 10.5;
        }
        cx += cw;
      }

      spanHeight += rowH;
      y -= rowH;
    }
    flushSemSpan();

    // Subtotal row (col 0 = Subtotal N, cols 1..4 merged, col 5 = JP, col 6 = Keterangan)
    const subH = 22;
    if (y - subH < BOTTOM_Y) {
      addNewPage();
      drawTableHeader(bCols, bHeaders);
    }
    // Col 0
    page.drawRectangle({
      x: MARGIN_X,
      y: y - subH,
      width: bCols[0],
      height: subH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    page.drawText(subtotalLabel, {
      x: MARGIN_X + 5,
      y: y - 14,
      size: 8.4,
      font: fontBold,
      color: darkText,
    });
    // Merged Cols 1..4
    const mergedW = bCols[1] + bCols[2] + bCols[3] + bCols[4];
    page.drawRectangle({
      x: MARGIN_X + bCols[0],
      y: y - subH,
      width: mergedW,
      height: subH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    const subInfo = sanitizePdfWinAnsi(
      `${subtotal.mingguKalender} Kalender | ${subtotal.tidakEfektif} Tdk Efektif | ${subtotal.efektif} Efektif`,
    );
    const siW = fontRegular.widthOfTextAtSize(subInfo, 8);
    page.drawText(subInfo, {
      x: MARGIN_X + bCols[0] + mergedW - siW - 6,
      y: y - 14,
      size: 8,
      font: fontRegular,
      color: darkText,
    });
    // Col 5 (JP)
    const jpX = MARGIN_X + bCols[0] + mergedW;
    page.drawRectangle({
      x: jpX,
      y: y - subH,
      width: bCols[5],
      height: subH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    const jpStr = String(subtotal.jp);
    const jpW = fontBold.widthOfTextAtSize(jpStr, 8.6);
    page.drawText(jpStr, {
      x: jpX + (bCols[5] - jpW) / 2,
      y: y - 14,
      size: 8.6,
      font: fontBold,
      color: darkText,
    });
    // Col 6 (Keterangan)
    const ketX = jpX + bCols[5];
    page.drawRectangle({
      x: ketX,
      y: y - subH,
      width: bCols[6],
      height: subH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    page.drawText(`Semester ${semLabel}`, {
      x: ketX + 5,
      y: y - 14,
      size: 8.2,
      font: fontRegular,
      color: mutedText,
    });
    y -= subH;
  };

  renderSemesterBlock('1', prota.sem1Weeks, 'Subtotal 1', prota.subtotal1);
  renderSemesterBlock('2', prota.sem2Weeks, 'Subtotal 2', prota.subtotal2);

  // TOTAL KESELURUHAN row (cols 0..4 merged right-aligned, col 5 = total JP, col 6 = summary)
  const totH = 24;
  if (y - totH < BOTTOM_Y) {
    addNewPage();
    drawTableHeader(bCols, bHeaders);
  }
  const totLabelW = bCols[0] + bCols[1] + bCols[2] + bCols[3] + bCols[4];
  page.drawRectangle({
    x: MARGIN_X,
    y: y - totH,
    width: totLabelW,
    height: totH,
    color: secBannerBg,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  const totLbl = 'TOTAL KESELURUHAN';
  const totLblW = fontBold.widthOfTextAtSize(totLbl, 8.8);
  page.drawText(totLbl, {
    x: MARGIN_X + totLabelW - totLblW - 8,
    y: y - 15,
    size: 8.8,
    font: fontBold,
    color: darkText,
  });

  const totJpX = MARGIN_X + totLabelW;
  page.drawRectangle({
    x: totJpX,
    y: y - totH,
    width: bCols[5],
    height: totH,
    color: secBannerBg,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  const totJpStr = String(prota.totalWeeks.jp);
  const totJpW = fontBold.widthOfTextAtSize(totJpStr, 9);
  page.drawText(totJpStr, {
    x: totJpX + (bCols[5] - totJpW) / 2,
    y: y - 15,
    size: 9,
    font: fontBold,
    color: darkText,
  });

  const totKetX = totJpX + bCols[5];
  page.drawRectangle({
    x: totKetX,
    y: y - totH,
    width: bCols[6],
    height: totH,
    color: secBannerBg,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  page.drawText(
    sanitizePdfWinAnsi(`${prota.totalWeeks.efektif} Minggu Efektif (${prota.identitas.jpPerMinggu} JP/mgg)`),
    {
      x: totKetX + 5,
      y: y - 15,
      size: 8,
      font: fontBold,
      color: darkText,
    },
  );
  y -= totH + 18;

  // === BAGIAN C — RENCANA PROGRAM TAHUNAN ===
  const cCols = [
    CONTENT_W * 0.06, // No
    CONTENT_W * 0.11, // Kode TP
    CONTENT_W * 0.43, // Tujuan Pembelajaran & Materi Pokok
    CONTENT_W * 0.18, // Elemen CP
    CONTENT_W * 0.12, // Alokasi JP
    CONTENT_W * 0.10, // Semester
  ];
  const cHeaders = [
    'No',
    'Kode TP',
    'Tujuan Pembelajaran & Materi Pokok',
    'Elemen CP',
    'Alokasi JP',
    'Semester',
  ];

  drawSectionBanner('BAGIAN C - RENCANA PROGRAM TAHUNAN');
  drawTableHeader(cCols, cHeaders);

  const renderSemesterPlans = (bannerText: string, plans: NormalizedProta['sem1Plans']) => {
    const bannerH = 20;
    if (y - bannerH - 22 < BOTTOM_Y) {
      addNewPage();
      drawTableHeader(cCols, cHeaders);
    }
    page.drawRectangle({
      x: MARGIN_X,
      y: y - bannerH,
      width: CONTENT_W,
      height: bannerH,
      color: semBannerBg,
      borderColor: blackBorder,
      borderWidth: 0.85,
    });
    page.drawText(bannerText, {
      x: MARGIN_X + 7,
      y: y - 13.5,
      size: 8.6,
      font: fontBold,
      color: darkText,
    });
    y -= bannerH;

    for (const r of plans) {
      const tpLines = wrapTextToWidth(r.tujuanPembelajaran, fontRegular, 8.2, cCols[2] - 10);
      const materiText = r.referensiHalaman
        ? `Materi Pokok: ${r.materiPokok} (${r.referensiHalaman})`
        : `Materi Pokok: ${r.materiPokok}`;
      const materiLines = wrapTextToWidth(materiText, fontBold, 7.8, cCols[2] - 10);
      const elemenLines = wrapTextToWidth(r.elemenCp, fontRegular, 8.2, cCols[3] - 8);
      const kodeLines = wrapTextToWidth(r.kodeTp, fontBold, 8.2, cCols[1] - 6);

      const contentLinesCount = tpLines.length + materiLines.length;
      const maxLines = Math.max(contentLinesCount, elemenLines.length, kodeLines.length, 1);
      const rowH = Math.max(24, maxLines * 10.5 + 12);

      if (y - rowH < BOTTOM_Y) {
        addNewPage();
        drawTableHeader(cCols, cHeaders);
      }

      let cx = MARGIN_X;
      for (let i = 0; i < cCols.length; i++) {
        page.drawRectangle({
          x: cx,
          y: y - rowH,
          width: cCols[i],
          height: rowH,
          color: white,
          borderColor: blackBorder,
          borderWidth: 0.8,
        });
        cx += cCols[i];
      }

      // Col 0: No
      const noStr = String(r.no);
      const noW = fontRegular.widthOfTextAtSize(noStr, 8.2);
      page.drawText(noStr, {
        x: MARGIN_X + (cCols[0] - noW) / 2,
        y: y - 13,
        size: 8.2,
        font: fontRegular,
        color: darkText,
      });

      // Col 1: Kode TP
      let ky = y - 13;
      for (const kl of kodeLines) {
        const kw = fontBold.widthOfTextAtSize(kl, 8.2);
        page.drawText(kl, {
          x: MARGIN_X + cCols[0] + Math.max(2, (cCols[1] - kw) / 2),
          y: ky,
          size: 8.2,
          font: fontBold,
          color: darkText,
        });
        ky -= 10.5;
      }

      // Col 2: TP + Materi Pokok
      const col2X = MARGIN_X + cCols[0] + cCols[1] + 5;
      let ty = y - 13;
      for (const tl of tpLines) {
        if (tl) {
          page.drawText(tl, { x: col2X, y: ty, size: 8.2, font: fontRegular, color: darkText });
        }
        ty -= 10.5;
      }
      ty -= 1;
      for (const ml of materiLines) {
        if (ml) {
          page.drawText(ml, { x: col2X, y: ty, size: 7.8, font: fontBold, color: blueRef });
        }
        ty -= 10;
      }

      // Col 3: Elemen CP
      const col3X = MARGIN_X + cCols[0] + cCols[1] + cCols[2] + 4;
      let ey = y - 13;
      for (const el of elemenLines) {
        if (el) {
          page.drawText(el, { x: col3X, y: ey, size: 8.2, font: fontRegular, color: darkText });
        }
        ey -= 10.5;
      }

      // Col 4: Alokasi JP
      const col4X = MARGIN_X + cCols[0] + cCols[1] + cCols[2] + cCols[3];
      const jpTxt = `${r.alokasiJp} JP`;
      const jpTxtW = fontBold.widthOfTextAtSize(jpTxt, 8.2);
      page.drawText(jpTxt, {
        x: col4X + (cCols[4] - jpTxtW) / 2,
        y: y - 13,
        size: 8.2,
        font: fontBold,
        color: darkText,
      });

      // Col 5: Semester
      const col5X = col4X + cCols[4];
      const semTxt = String(r.semester);
      const semTxtW = fontRegular.widthOfTextAtSize(semTxt, 8.2);
      page.drawText(semTxt, {
        x: col5X + (cCols[5] - semTxtW) / 2,
        y: y - 13,
        size: 8.2,
        font: fontRegular,
        color: darkText,
      });

      y -= rowH;
    }
  };

  renderSemesterPlans('SEMESTER 1', prota.sem1Plans);
  renderSemesterPlans('SEMESTER 2', prota.sem2Plans);

  // TOTAL ALOKASI WAKTU row
  const totPlanH = 24;
  if (y - totPlanH < BOTTOM_Y) {
    addNewPage();
    drawTableHeader(cCols, cHeaders);
  }
  const planLabelW = cCols[0] + cCols[1] + cCols[2] + cCols[3];
  page.drawRectangle({
    x: MARGIN_X,
    y: y - totPlanH,
    width: planLabelW,
    height: totPlanH,
    color: secBannerBg,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  page.drawText('TOTAL ALOKASI WAKTU', {
    x: MARGIN_X + 7,
    y: y - 15,
    size: 8.8,
    font: fontBold,
    color: darkText,
  });

  const planJpX = MARGIN_X + planLabelW;
  page.drawRectangle({
    x: planJpX,
    y: y - totPlanH,
    width: cCols[4],
    height: totPlanH,
    color: secBannerBg,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  const totalAlokStr = `${prota.totalAlokasiJp} JP`;
  const taW = fontBold.widthOfTextAtSize(totalAlokStr, 8.8);
  page.drawText(totalAlokStr, {
    x: planJpX + (cCols[4] - taW) / 2,
    y: y - 15,
    size: 8.8,
    font: fontBold,
    color: darkText,
  });

  const planSemX = planJpX + cCols[4];
  page.drawRectangle({
    x: planSemX,
    y: y - totPlanH,
    width: cCols[5],
    height: totPlanH,
    color: secBannerBg,
    borderColor: blackBorder,
    borderWidth: 0.9,
  });
  const s12 = '1 & 2';
  const s12W = fontBold.widthOfTextAtSize(s12, 8.6);
  page.drawText(s12, {
    x: planSemX + (cCols[5] - s12W) / 2,
    y: y - 15,
    size: 8.6,
    font: fontBold,
    color: darkText,
  });
  y -= totPlanH + 28;

  // === LEMBAR PENGESAHAN (TANDA TANGAN KEPALA SEKOLAH & GURU) ===
  const sigBlockH = 112;
  ensureSpace(sigBlockH);
  const leftCenterX = MARGIN_X + CONTENT_W * 0.25;
  const rightCenterX = MARGIN_X + CONTENT_W * 0.75;

  const drawCenteredSigText = (
    text: string,
    cx: number,
    ty: number,
    font: PDFFont,
    size: number,
    underline = false,
  ) => {
    const clean = sanitizePdfWinAnsi(text);
    const tw = font.widthOfTextAtSize(clean, size);
    const startX = cx - tw / 2;
    page.drawText(clean, { x: startX, y: ty, size, font, color: darkText });
    if (underline) {
      page.drawLine({
        start: { x: startX, y: ty - 2 },
        end: { x: startX + tw, y: ty - 2 },
        thickness: 0.8,
        color: darkText,
      });
    }
  };

  drawCenteredSigText('Mengetahui,', leftCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Kepala Sekolah', leftCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(prota.pengesahan.namaKepalaSekolah, leftCenterX, y - 76, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${prota.pengesahan.nipKepalaSekolah}`, leftCenterX, y - 90, fontRegular, 8.8);

  drawCenteredSigText(prota.pengesahan.tempatTanggal, rightCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Guru', rightCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(prota.pengesahan.namaGuru, rightCenterX, y - 76, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${prota.pengesahan.nipGuru}`, rightCenterX, y - 90, fontRegular, 8.8);

  // Page footers
  const footerBase = sanitizePdfWinAnsi(
    `BUKUCERDAS AI - Program Tahunan (PROTA)${sourceReferences.length > 0 ? ` | Sumber: ${sourceReferences.join(', ')}` : ''}`,
  );
  pages.forEach((p, idx) => {
    const pageNum = `Halaman ${idx + 1} / ${pages.length}`;
    p.drawText(footerBase, {
      x: MARGIN_X,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: mutedText,
    });
    const pw = fontRegular.widthOfTextAtSize(pageNum, 7.5);
    p.drawText(pageNum, {
      x: PAGE_W - MARGIN_X - pw,
      y: 22,
      size: 7.5,
      font: fontRegular,
      color: mutedText,
    });
  });

  return pdf.save();
}

/**
 * Dedicated Landscape A4 vector PDF renderer matching Format_Program_Semester.pdf 1:1:
 * Centered KOP + thick horizontal rule, PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN ...,
 * 2-column identity metadata block, visual Legenda, 6-month x 4-week navy-header matrix table
 * with repeating headers across pages, Catatan bullets, and centered Kepala Sekolah & Guru pengesahan.
 */
async function renderProsemOfficialPdf(
  prosem: NormalizedProsem,
  sourceReferences: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  // Landscape A4 in points
  const PAGE_W = 841.89;
  const PAGE_H = 595.28;
  const MARGIN_X = 34;
  const TOP_Y = PAGE_H - 34;
  const BOTTOM_Y = 38;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const navyBg = rgb(0.106, 0.212, 0.365); // #1B365D
  const subNavyBg = rgb(0.149, 0.286, 0.471); // #264978
  const white = rgb(1, 1, 1);
  const darkText = rgb(0.06, 0.09, 0.14);
  const mutedText = rgb(0.35, 0.42, 0.5);
  const blackBorder = rgb(0.12, 0.16, 0.22);
  const lightFill = rgb(0.945, 0.96, 0.975);

  // Legend cell colors
  const jpBg = rgb(0.859, 0.918, 0.996); // #DBEAFE
  const jpFg = rgb(0.106, 0.212, 0.365);
  const liburBg = rgb(0.996, 0.886, 0.886); // #FEE2E2
  const liburFg = rgb(0.6, 0.106, 0.106);
  const ptsBg = rgb(0.996, 0.953, 0.78); // #FEF3C7
  const ptsFg = rgb(0.573, 0.251, 0.055);
  const pasBg = rgb(0.929, 0.914, 0.996); // #EDE9FE
  const pasFg = rgb(0.357, 0.129, 0.714);

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function addNewPage() {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = TOP_Y;
  }

  function ensureSpace(h: number): boolean {
    if (y - h < BOTTOM_Y) {
      addNewPage();
      return true;
    }
    return false;
  }

  // KOP + Thick black line
  const kopLines = prosem.kop
    .split('\n')
    .map((l) => sanitizePdfWinAnsi(l))
    .filter(Boolean);
  for (const kl of kopLines.length > 0 ? kopLines : ['KOP']) {
    const w = fontBold.widthOfTextAtSize(kl, 11.5);
    page.drawText(kl, {
      x: Math.max(MARGIN_X, (PAGE_W - w) / 2),
      y,
      size: 11.5,
      font: fontBold,
      color: darkText,
    });
    y -= 15;
  }
  y -= 2;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 2,
    color: darkText,
  });
  y -= 24;

  // Main Centered Title
  const mainTitle = sanitizePdfWinAnsi(
    `PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN ${prosem.identitas.tahunPelajaran}`,
  );
  const mtW = fontBold.widthOfTextAtSize(mainTitle, 13);
  page.drawText(mainTitle, {
    x: Math.max(MARGIN_X, (PAGE_W - mtW) / 2),
    y,
    size: 13,
    font: fontBold,
    color: darkText,
  });
  y -= 22;

  // 2-Column Identity Metadata Block (matching reference PDF)
  const leftLabelX = MARGIN_X;
  const leftValX = MARGIN_X + 95;
  const rightLabelX = MARGIN_X + CONTENT_W * 0.52;
  const rightValX = rightLabelX + 82;

  const drawMetaPair = (lKey: string, lVal: string, rKey: string, rVal: string) => {
    page.drawText(lKey, { x: leftLabelX, y, size: 9, font: fontBold, color: darkText });
    page.drawText(`: ${sanitizePdfWinAnsi(lVal)}`, {
      x: leftValX,
      y,
      size: 9,
      font: fontRegular,
      color: darkText,
    });
    page.drawText(rKey, { x: rightLabelX, y, size: 9, font: fontBold, color: darkText });
    page.drawText(`: ${sanitizePdfWinAnsi(rVal)}`, {
      x: rightValX,
      y,
      size: 9,
      font: fontRegular,
      color: darkText,
    });
    y -= 16;
  };

  drawMetaPair(
    'Mata Pelajaran',
    prosem.identitas.mataPelajaran,
    'Fase / Kelas',
    prosem.identitas.faseKelas,
  );
  drawMetaPair(
    'Guru Pengampu',
    prosem.identitas.guruPengampu,
    'Semester',
    prosem.identitas.semesterLabel,
  );
  y -= 4;

  // Visual Legenda line right above the table
  let lx = MARGIN_X;
  page.drawText('Legenda:', { x: lx, y, size: 8.3, font: fontBold, color: darkText });
  lx += 44;

  const legendItems: Array<{ code: string; desc: string; bg: ReturnType<typeof rgb>; fg: ReturnType<typeof rgb> }> = [
    { code: 'JP', desc: 'JP Aktif', bg: jpBg, fg: jpFg },
    { code: 'L', desc: 'Libur', bg: liburBg, fg: liburFg },
    { code: 'STS', desc: 'PTS/Sumatif Tengah', bg: ptsBg, fg: ptsFg },
    {
      code: prosem.identitas.semester === 2 ? 'PAT' : 'SAS',
      desc: 'PAS/PAT',
      bg: pasBg,
      fg: pasFg,
    },
  ];
  legendItems.forEach((item, idx) => {
    const pillW = Math.max(18, fontBold.widthOfTextAtSize(item.code, 7.2) + 6);
    page.drawRectangle({
      x: lx,
      y: y - 2.5,
      width: pillW,
      height: 11,
      color: item.bg,
      borderColor: blackBorder,
      borderWidth: 0.45,
    });
    const cw = fontBold.widthOfTextAtSize(item.code, 7.2);
    page.drawText(item.code, {
      x: lx + (pillW - cw) / 2,
      y: y + 0.5,
      size: 7.2,
      font: fontBold,
      color: item.fg,
    });
    lx += pillW + 4;
    const descTxt = idx < legendItems.length - 1 ? `${item.desc}   |` : item.desc;
    page.drawText(descTxt, { x: lx, y, size: 8, font: fontRegular, color: darkText });
    lx += fontRegular.widthOfTextAtSize(descTxt, 8) + 8;
  });
  y -= 14;

  // Table Geometry: No (3.5%), TP (26.5%), JP (4.5%), 6 Months x 4 weeks (54.5%), Ket (11%)
  const colNoW = CONTENT_W * 0.035;
  const colTpW = CONTENT_W * 0.265;
  const colJpW = CONTENT_W * 0.045;
  const monthsTotalW = CONTENT_W * 0.545;
  const monthW = monthsTotalW / prosem.months.length;
  const weekW = monthW / 4;
  const colKetW = CONTENT_W - colNoW - colTpW - colJpW - monthsTotalW;

  const drawMatrixHeader = () => {
    const topH = 18;
    const subH = 13;
    const totalH = topH + subH;
    ensureSpace(totalH + 24);

    // No, Tujuan Pembelajaran, JP spanning 2 rows
    const fixedCols: Array<{ x: number; w: number; label: string }> = [
      { x: MARGIN_X, w: colNoW, label: 'No' },
      { x: MARGIN_X + colNoW, w: colTpW, label: 'Tujuan Pembelajaran' },
      { x: MARGIN_X + colNoW + colTpW, w: colJpW, label: 'JP' },
      { x: MARGIN_X + colNoW + colTpW + colJpW + monthsTotalW, w: colKetW, label: 'Ket' },
    ];
    for (const fc of fixedCols) {
      page.drawRectangle({
        x: fc.x,
        y: y - totalH,
        width: fc.w,
        height: totalH,
        color: navyBg,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const tw = fontBold.widthOfTextAtSize(fc.label, 8.2);
      page.drawText(fc.label, {
        x: fc.x + Math.max(2, (fc.w - tw) / 2),
        y: y - totalH / 2 - 3,
        size: 8.2,
        font: fontBold,
        color: white,
      });
    }

    // 6 Month headers + 4 week subheaders each
    let mx = MARGIN_X + colNoW + colTpW + colJpW;
    for (const m of prosem.months) {
      page.drawRectangle({
        x: mx,
        y: y - topH,
        width: monthW,
        height: topH,
        color: navyBg,
        borderColor: blackBorder,
        borderWidth: 0.8,
      });
      const cleanM = sanitizePdfWinAnsi(m);
      const mw = fontBold.widthOfTextAtSize(cleanM, 8);
      page.drawText(cleanM, {
        x: mx + Math.max(2, (monthW - mw) / 2),
        y: y - 12,
        size: 8,
        font: fontBold,
        color: white,
      });

      for (let w = 0; w < 4; w++) {
        const wx = mx + w * weekW;
        page.drawRectangle({
          x: wx,
          y: y - totalH,
          width: weekW,
          height: subH,
          color: subNavyBg,
          borderColor: blackBorder,
          borderWidth: 0.6,
        });
        const wStr = String(w + 1);
        const ww = fontBold.widthOfTextAtSize(wStr, 6.8);
        page.drawText(wStr, {
          x: wx + (weekW - ww) / 2,
          y: y - topH - 9.2,
          size: 6.8,
          font: fontBold,
          color: white,
        });
      }
      mx += monthW;
    }

    y -= totalH;
  };

  drawMatrixHeader();

  // Body Rows
  for (const row of prosem.rows) {
    const tpLines = wrapTextToWidth(row.tujuanPembelajaran, fontRegular, 8, colTpW - 8);
    const ketLines = wrapTextToWidth(row.keterangan, fontRegular, 7.5, colKetW - 8);
    const maxLines = Math.max(tpLines.length, ketLines.length, 1);
    const rowH = Math.max(24, maxLines * 10.5 + 10);

    if (y - rowH < BOTTOM_Y) {
      addNewPage();
      drawMatrixHeader();
    }

    // No cell
    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: colNoW,
      height: rowH,
      color: white,
      borderColor: blackBorder,
      borderWidth: 0.8,
    });
    const noStr = String(row.no);
    const noW = fontBold.widthOfTextAtSize(noStr, 8);
    page.drawText(noStr, {
      x: MARGIN_X + (colNoW - noW) / 2,
      y: y - 13.5,
      size: 8,
      font: fontBold,
      color: darkText,
    });

    // Tujuan Pembelajaran cell
    const tpX = MARGIN_X + colNoW;
    page.drawRectangle({
      x: tpX,
      y: y - rowH,
      width: colTpW,
      height: rowH,
      color: white,
      borderColor: blackBorder,
      borderWidth: 0.8,
    });
    let ty = y - 13;
    for (const line of tpLines) {
      if (line) {
        page.drawText(line, { x: tpX + 4, y: ty, size: 8, font: fontRegular, color: darkText });
      }
      ty -= 10.5;
    }

    // JP cell
    const jpX = tpX + colTpW;
    page.drawRectangle({
      x: jpX,
      y: y - rowH,
      width: colJpW,
      height: rowH,
      color: white,
      borderColor: blackBorder,
      borderWidth: 0.8,
    });
    const jpStr = String(row.jp);
    const jpW = fontBold.widthOfTextAtSize(jpStr, 8.2);
    page.drawText(jpStr, {
      x: jpX + (colJpW - jpW) / 2,
      y: y - rowH / 2 - 3,
      size: 8.2,
      font: fontBold,
      color: darkText,
    });

    // 6 months x 4 weeks cells
    let wx = jpX + colJpW;
    for (const m of prosem.months) {
      const monthCells = row.weeksByMonth[m] ?? [];
      for (let w = 0; w < 4; w++) {
        const cell = monthCells[w] ?? { status: '', jp: 0, label: '' };
        let fill = white;
        let fg = darkText;
        if (cell.status === 'jp') {
          fill = jpBg;
          fg = jpFg;
        } else if (cell.status === 'libur') {
          fill = liburBg;
          fg = liburFg;
        } else if (cell.status === 'pts') {
          fill = ptsBg;
          fg = ptsFg;
        } else if (cell.status === 'pas') {
          fill = pasBg;
          fg = pasFg;
        }

        page.drawRectangle({
          x: wx,
          y: y - rowH,
          width: weekW,
          height: rowH,
          color: fill,
          borderColor: blackBorder,
          borderWidth: 0.65,
        });

        if (cell.label) {
          const lbl = sanitizePdfWinAnsi(cell.label);
          const fontSize = lbl.length >= 3 ? 6.2 : 7.2;
          const lw = fontBold.widthOfTextAtSize(lbl, fontSize);
          page.drawText(lbl, {
            x: wx + Math.max(0.8, (weekW - lw) / 2),
            y: y - rowH / 2 - 2.5,
            size: fontSize,
            font: fontBold,
            color: fg,
          });
        }
        wx += weekW;
      }
    }

    // Ket cell
    const ketX = jpX + colJpW + monthsTotalW;
    page.drawRectangle({
      x: ketX,
      y: y - rowH,
      width: colKetW,
      height: rowH,
      color: white,
      borderColor: blackBorder,
      borderWidth: 0.8,
    });
    let ky = y - 13;
    for (const line of ketLines) {
      if (line) {
        page.drawText(line, { x: ketX + 4, y: ky, size: 7.5, font: fontRegular, color: darkText });
      }
      ky -= 10;
    }

    y -= rowH;
  }

  // Total Row
  const totH = 22;
  if (y - totH < BOTTOM_Y) {
    addNewPage();
    drawMatrixHeader();
  }
  const leftTotW = colNoW + colTpW;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - totH,
    width: leftTotW,
    height: totH,
    color: lightFill,
    borderColor: blackBorder,
    borderWidth: 0.85,
  });
  const totLbl = `TOTAL ALOKASI JP SEMESTER ${prosem.identitas.semester}`;
  const tlW = fontBold.widthOfTextAtSize(totLbl, 8.2);
  page.drawText(totLbl, {
    x: MARGIN_X + leftTotW - tlW - 6,
    y: y - 14,
    size: 8.2,
    font: fontBold,
    color: darkText,
  });

  page.drawRectangle({
    x: MARGIN_X + leftTotW,
    y: y - totH,
    width: colJpW,
    height: totH,
    color: lightFill,
    borderColor: blackBorder,
    borderWidth: 0.85,
  });
  const totJpStr = String(prosem.totalJp);
  const tjpW = fontBold.widthOfTextAtSize(totJpStr, 8.5);
  page.drawText(totJpStr, {
    x: MARGIN_X + leftTotW + (colJpW - tjpW) / 2,
    y: y - 14,
    size: 8.5,
    font: fontBold,
    color: darkText,
  });

  page.drawRectangle({
    x: MARGIN_X + leftTotW + colJpW,
    y: y - totH,
    width: monthsTotalW + colKetW,
    height: totH,
    color: lightFill,
    borderColor: blackBorder,
    borderWidth: 0.85,
  });
  page.drawText(`${prosem.rows.length} Tujuan Pembelajaran Terjadwal`, {
    x: MARGIN_X + leftTotW + colJpW + 8,
    y: y - 14,
    size: 8,
    font: fontRegular,
    color: mutedText,
  });
  y -= totH + 16;

  // === CATATAN SECTION ===
  ensureSpace(20 + prosem.catatan.length * 14);
  page.drawText('Catatan:', { x: MARGIN_X, y, size: 9.2, font: fontBold, color: darkText });
  y -= 14;
  for (const note of prosem.catatan) {
    const nLines = wrapTextToWidth(`- ${note}`, fontRegular, 8.6, CONTENT_W - 18);
    ensureSpace(nLines.length * 12 + 4);
    for (const nl of nLines) {
      page.drawText(nl, { x: MARGIN_X + 12, y, size: 8.6, font: fontRegular, color: darkText });
      y -= 12;
    }
  }
  y -= 18;

  // === LEMBAR PENGESAHAN (TANDA TANGAN KEPALA SEKOLAH & GURU) ===
  const sigBlockH = 104;
  ensureSpace(sigBlockH);
  const leftCenterX = MARGIN_X + CONTENT_W * 0.25;
  const rightCenterX = MARGIN_X + CONTENT_W * 0.75;

  const drawCenteredSigText = (
    text: string,
    cx: number,
    ty: number,
    font: PDFFont,
    size: number,
    underline = false,
  ) => {
    const clean = sanitizePdfWinAnsi(text);
    const tw = font.widthOfTextAtSize(clean, size);
    const startX = cx - tw / 2;
    page.drawText(clean, { x: startX, y: ty, size, font, color: darkText });
    if (underline) {
      page.drawLine({
        start: { x: startX, y: ty - 2 },
        end: { x: startX + tw, y: ty - 2 },
        thickness: 0.8,
        color: darkText,
      });
    }
  };

  drawCenteredSigText('Mengetahui,', leftCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Kepala Sekolah', leftCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(prosem.pengesahan.namaKepalaSekolah, leftCenterX, y - 72, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${prosem.pengesahan.nipKepalaSekolah}`, leftCenterX, y - 86, fontRegular, 8.8);

  drawCenteredSigText(prosem.pengesahan.tempatTanggal, rightCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Guru', rightCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(prosem.pengesahan.namaGuru, rightCenterX, y - 72, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${prosem.pengesahan.nipGuru}`, rightCenterX, y - 86, fontRegular, 8.8);

  // Page footers
  const footerBase = sanitizePdfWinAnsi(
    `BUKUCERDAS AI - Program Semester (PROSEM)${sourceReferences.length > 0 ? ` | Sumber: ${sourceReferences.join(', ')}` : ''}`,
  );
  pages.forEach((p, idx) => {
    const pageNum = `Halaman ${idx + 1} / ${pages.length}`;
    p.drawText(footerBase, {
      x: MARGIN_X,
      y: 18,
      size: 7.4,
      font: fontRegular,
      color: mutedText,
    });
    const pw = fontRegular.widthOfTextAtSize(pageNum, 7.4);
    p.drawText(pageNum, {
      x: PAGE_W - MARGIN_X - pw,
      y: 18,
      size: 7.4,
      font: fontRegular,
      color: mutedText,
    });
  });

  return pdf.save();
}

/**
 * Renders Analisis Capaian Pembelajaran (CP) in Portrait A4 with 1:1 fidelity to Format_Analisis_CP.pdf:
 * - Centered KOP + thick black divider
 * - Bold uppercase underlined headings (BAGIAN A s.d. BAGIAN G)
 * - Navy (#1B365D) table headers with crisp black borders and automatic header repetition on page breaks
 * - Crisp drawn vector checkmark in Bagian G Relevansi column
 * - Centered 2-column Kepala Sekolah & Guru pengesahan block
 */
async function renderAnalisisCpOfficialPdf(
  analisis: NormalizedAnalisisCp,
  sourceReferences: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const PAGE_W = 595.28; // Portrait A4 width pt
  const PAGE_H = 841.89; // Portrait A4 height pt
  const MARGIN_X = 40;
  const TOP_Y = PAGE_H - 40;
  const BOTTOM_Y = 44;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const navy = rgb(0.106, 0.212, 0.365); // #1B365D
  const lightFill = rgb(0.973, 0.98, 0.988); // #F8FAFC
  const blackBorder = rgb(0.06, 0.09, 0.16); // #0F172A
  const darkText = rgb(0.06, 0.09, 0.16);
  const mutedText = rgb(0.392, 0.455, 0.545);
  const white = rgb(1, 1, 1);

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function newPage() {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = TOP_Y;
  }

  function ensureSpace(needed: number) {
    if (y - needed < BOTTOM_Y) {
      newPage();
    }
  }

  // Centered KOP + thick black bottom rule
  const kopLines = sanitizePdfWinAnsi(analisis.kop)
    .split('\n')
    .filter(Boolean);
  for (const kl of kopLines.length > 0 ? kopLines : ['KOP']) {
    const kw = fontBold.widthOfTextAtSize(kl, 11);
    page.drawText(kl, {
      x: (PAGE_W - kw) / 2,
      y,
      size: 11,
      font: fontBold,
      color: darkText,
    });
    y -= 14;
  }
  y -= 2;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 2.4,
    color: blackBorder,
  });
  y -= 20;

  // Underlined bold section heading matching Format_Analisis_CP.pdf
  function drawUnderlinedHeading(title: string) {
    ensureSpace(58);
    const clean = sanitizePdfWinAnsi(title);
    const textW = fontBold.widthOfTextAtSize(clean, 10.2);
    page.drawText(clean, {
      x: MARGIN_X,
      y,
      size: 10.2,
      font: fontBold,
      color: darkText,
    });
    page.drawLine({
      start: { x: MARGIN_X, y: y - 2.2 },
      end: { x: MARGIN_X + textW, y: y - 2.2 },
      thickness: 0.9,
      color: darkText,
    });
    y -= 14;
  }

  interface GridCol {
    header: string;
    width: number;
    align?: 'left' | 'center';
    bold?: boolean;
    checkmark?: boolean;
  }

  function drawNavyHeader(cols: GridCol[]) {
    const lineH = 11;
    const headerWrapped = cols.map((c) => wrapTextToWidth(c.header, fontBold, 8.6, c.width - 8));
    const maxLines = Math.max(...headerWrapped.map((l) => l.length), 1);
    const hdrH = Math.max(24, maxLines * lineH + 10);
    ensureSpace(hdrH + 22);

    let cx = MARGIN_X;
    cols.forEach((col, ci) => {
      page.drawRectangle({
        x: cx,
        y: y - hdrH,
        width: col.width,
        height: hdrH,
        color: navy,
        borderColor: blackBorder,
        borderWidth: 0.85,
      });
      const lines = headerWrapped[ci];
      const blockH = lines.length * lineH;
      let ty = y - (hdrH - blockH) / 2 - 8.2;
      for (const ln of lines) {
        const tw = fontBold.widthOfTextAtSize(ln, 8.6);
        page.drawText(ln, {
          x: cx + (col.width - tw) / 2,
          y: ty,
          size: 8.6,
          font: fontBold,
          color: white,
        });
        ty -= lineH;
      }
      cx += col.width;
    });
    y -= hdrH;
  }

  function drawVectorCheckmark(cx: number, cy: number) {
    page.drawLine({
      start: { x: cx - 4.2, y: cy + 0.5 },
      end: { x: cx - 1.2, y: cy - 3.2 },
      thickness: 1.4,
      color: darkText,
    });
    page.drawLine({
      start: { x: cx - 1.2, y: cy - 3.2 },
      end: { x: cx + 4.8, y: cy + 4.0 },
      thickness: 1.4,
      color: darkText,
    });
  }

  function drawGridTable(cols: GridCol[], rows: string[][]) {
    drawNavyHeader(cols);
    const fontSize = 8.4;
    const lineH = 11.4;

    for (const row of rows) {
      const cellLines = cols.map((col, ci) => {
        if (col.checkmark) return [];
        const f = col.bold ? fontBold : fontRegular;
        return wrapTextToWidth(row[ci] ?? '', f, fontSize, col.width - 10);
      });
      const maxLines = Math.max(...cellLines.map((l) => l.length), 1);
      const rowH = Math.max(24, maxLines * lineH + 10);

      if (y - rowH < BOTTOM_Y) {
        newPage();
        drawNavyHeader(cols);
      }

      let cx = MARGIN_X;
      cols.forEach((col, ci) => {
        page.drawRectangle({
          x: cx,
          y: y - rowH,
          width: col.width,
          height: rowH,
          color: white,
          borderColor: blackBorder,
          borderWidth: 0.75,
        });

        if (col.checkmark) {
          const val = row[ci] ?? '';
          if (val === 'YES') {
            drawVectorCheckmark(cx + col.width / 2, y - rowH / 2);
          } else {
            const dashW = fontRegular.widthOfTextAtSize('-', fontSize);
            page.drawText('-', {
              x: cx + (col.width - dashW) / 2,
              y: y - rowH / 2 - 3,
              size: fontSize,
              font: fontRegular,
              color: mutedText,
            });
          }
        } else {
          const f = col.bold ? fontBold : fontRegular;
          const lines = cellLines[ci];
          let ty = y - 12.5;
          for (const ln of lines) {
            const tw = f.widthOfTextAtSize(ln, fontSize);
            const tx = col.align === 'center' ? cx + (col.width - tw) / 2 : cx + 5;
            page.drawText(ln, {
              x: tx,
              y: ty,
              size: fontSize,
              font: f,
              color: darkText,
            });
            ty -= lineH;
          }
        }
        cx += col.width;
      });
      y -= rowH;
    }
    y -= 16;
  }

  // === BAGIAN A — IDENTITAS ===
  drawUnderlinedHeading('BAGIAN A - IDENTITAS');
  const identRows: Array<[string, string]> = [
    ['Satuan Pendidikan', analisis.identitas.satuanPendidikan],
    ['Mata Pelajaran', analisis.identitas.mataPelajaran],
    ['Fase / Kelas', analisis.identitas.faseKelas],
    ['Tahun Pelajaran', analisis.identitas.tahunPelajaran],
    ['Nama Guru', analisis.identitas.namaGuru],
    ['NIP / NUPTK', analisis.identitas.nipNuptk],
  ];
  const idLblW = CONTENT_W * 0.32;
  const idValW = CONTENT_W - idLblW;

  for (const [lbl, val] of identRows) {
    const valLines = wrapTextToWidth(val, fontRegular, 8.8, idValW - 12);
    const rowH = Math.max(22, valLines.length * 12 + 10);
    ensureSpace(rowH);

    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: idLblW,
      height: rowH,
      color: lightFill,
      borderColor: blackBorder,
      borderWidth: 0.75,
    });
    page.drawRectangle({
      x: MARGIN_X + idLblW,
      y: y - rowH,
      width: idValW,
      height: rowH,
      color: white,
      borderColor: blackBorder,
      borderWidth: 0.75,
    });

    page.drawText(sanitizePdfWinAnsi(lbl), {
      x: MARGIN_X + 6,
      y: y - 14,
      size: 8.8,
      font: fontBold,
      color: darkText,
    });
    let ty = y - 14;
    for (const vl of valLines) {
      page.drawText(vl, {
        x: MARGIN_X + idLblW + 6,
        y: ty,
        size: 8.8,
        font: fontRegular,
        color: darkText,
      });
      ty -= 12;
    }
    y -= rowH;
  }
  y -= 16;

  // === BAGIAN B — RASIONAL MATA PELAJARAN ===
  drawUnderlinedHeading('BAGIAN B - RASIONAL MATA PELAJARAN');
  drawGridTable(
    [
      { header: 'No', width: CONTENT_W * 0.09, align: 'center' },
      { header: 'Uraian', width: CONTENT_W * 0.24, bold: true },
      { header: 'Deskripsi', width: CONTENT_W * 0.67 },
    ],
    analisis.rasionalMapel.map((r) => [String(r.no), r.uraian, r.deskripsi]),
  );

  // === BAGIAN C — TUJUAN MATA PELAJARAN ===
  drawUnderlinedHeading('BAGIAN C - TUJUAN MATA PELAJARAN');
  drawGridTable(
    [
      { header: 'No', width: CONTENT_W * 0.08, align: 'center' },
      { header: 'Tujuan', width: CONTENT_W * 0.23, bold: true },
      { header: 'Indikator Umum', width: CONTENT_W * 0.69 },
    ],
    analisis.tujuanMapel.map((r) => [String(r.no), r.tujuan, r.indikatorUmum]),
  );

  // === BAGIAN D — KARAKTERISTIK MATA PELAJARAN & ELEMEN CP ===
  drawUnderlinedHeading('BAGIAN D - KARAKTERISTIK MATA PELAJARAN & ELEMEN CP');
  drawGridTable(
    [
      { header: 'No', width: CONTENT_W * 0.07, align: 'center' },
      { header: 'Elemen', width: CONTENT_W * 0.2, bold: true },
      { header: 'Deskripsi Elemen', width: CONTENT_W * 0.26 },
      { header: 'Cakupan Konten Utama', width: CONTENT_W * 0.47 },
    ],
    analisis.karakteristikElemen.map((r) => [
      String(r.no),
      r.elemen,
      r.deskripsiElemen,
      r.cakupanKontenUtama,
    ]),
  );

  // === BAGIAN E — CAPAIAN PEMBELAJARAN FASE ===
  drawUnderlinedHeading('BAGIAN E - CAPAIAN PEMBELAJARAN FASE');
  drawGridTable(
    [
      { header: 'Fase', width: CONTENT_W * 0.12, align: 'center', bold: true },
      { header: 'Capaian Pembelajaran', width: CONTENT_W * 0.34 },
      { header: 'Kompetensi Kunci', width: CONTENT_W * 0.26 },
      { header: 'Konten / Materi Pokok', width: CONTENT_W * 0.28 },
    ],
    analisis.capaianFase.map((r) => [
      r.fase,
      r.capaianPembelajaran,
      r.kompetensiKunci,
      r.kontenMateriPokok,
    ]),
  );

  // === BAGIAN F — PENJABARAN KATA KERJA OPERASIONAL (KKO) ===
  drawUnderlinedHeading('BAGIAN F - PENJABARAN KATA KERJA OPERASIONAL (KKO)');
  drawGridTable(
    [
      { header: 'No', width: CONTENT_W * 0.08, align: 'center' },
      { header: 'Elemen', width: CONTENT_W * 0.32, bold: true },
      { header: 'KKO & Arah Tujuan Pembelajaran', width: CONTENT_W * 0.6 },
    ],
    analisis.penjabaranKko.map((r) => [String(r.no), r.elemen, r.kkoArahTp]),
  );

  // === BAGIAN G — KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA ===
  drawUnderlinedHeading('BAGIAN G - KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA');
  drawGridTable(
    [
      { header: 'No', width: CONTENT_W * 0.08, align: 'center' },
      { header: 'Dimensi Profil Lulusan', width: CONTENT_W * 0.38, bold: true },
      { header: 'Elemen Terkait', width: CONTENT_W * 0.36 },
      { header: 'Relevansi', width: CONTENT_W * 0.18, align: 'center', checkmark: true },
    ],
    analisis.keterkaitanProfil.map((r) => [
      String(r.no),
      r.dimensiProfilLulusan,
      r.elemenTerkait,
      r.relevansi ? 'YES' : 'NO',
    ]),
  );

  // === LEMBAR PENGESAHAN (TANDA TANGAN KEPALA SEKOLAH & GURU) ===
  const sigBlockH = 110;
  ensureSpace(sigBlockH);
  y -= 6;
  const leftCenterX = MARGIN_X + CONTENT_W * 0.25;
  const rightCenterX = MARGIN_X + CONTENT_W * 0.75;

  const drawCenteredSigText = (
    text: string,
    cx: number,
    ty: number,
    font: PDFFont,
    size: number,
    underline = false,
  ) => {
    const clean = sanitizePdfWinAnsi(text);
    const tw = font.widthOfTextAtSize(clean, size);
    const startX = cx - tw / 2;
    page.drawText(clean, { x: startX, y: ty, size, font, color: darkText });
    if (underline) {
      page.drawLine({
        start: { x: startX, y: ty - 2 },
        end: { x: startX + tw, y: ty - 2 },
        thickness: 0.8,
        color: darkText,
      });
    }
  };

  drawCenteredSigText('Mengetahui,', leftCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Kepala Sekolah', leftCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(analisis.pengesahan.namaKepalaSekolah, leftCenterX, y - 72, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${analisis.pengesahan.nipKepalaSekolah}`, leftCenterX, y - 86, fontRegular, 8.8);

  drawCenteredSigText(analisis.pengesahan.tempatTanggal, rightCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Guru', rightCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(analisis.pengesahan.namaGuru, rightCenterX, y - 72, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${analisis.pengesahan.nipGuru}`, rightCenterX, y - 86, fontRegular, 8.8);

  // Page footers
  const footerBase = sanitizePdfWinAnsi(
    `BUKUCERDAS AI - Analisis Capaian Pembelajaran (CP)${sourceReferences.length > 0 ? ` | Sumber: ${sourceReferences.join(', ')}` : ''}`,
  );
  pages.forEach((p, idx) => {
    const pageNum = `Halaman ${idx + 1} / ${pages.length}`;
    p.drawText(footerBase, {
      x: MARGIN_X,
      y: 20,
      size: 7.4,
      font: fontRegular,
      color: mutedText,
    });
    const pw = fontRegular.widthOfTextAtSize(pageNum, 7.4);
    p.drawText(pageNum, {
      x: PAGE_W - MARGIN_X - pw,
      y: 20,
      size: 7.4,
      font: fontRegular,
      color: mutedText,
    });
  });

  return pdf.save();
}

/**
 * Renders Tujuan Pembelajaran (TP) in Portrait A4 with 1:1 fidelity to Format_Tujuan_Pembelajaran.pdf:
 * - Centered navy KOP + 3-column No. Dokumen / Revisi / Tgl. Terbit control bar
 * - Centered bold underlined navy title: TUJUAN PEMBELAJARAN (TP)
 * - Navy uppercase headings with full-width navy bottom border (BAGIAN A – BAGIAN D)
 * - Bagian A: 4-col Identitas Perangkat
 * - Bagian B: Navy-accented Panduan Kode callout box + 3-col Elemen CP table
 * - Bagian C: 6-col Daftar TP table with repeating headers across pages + TOTAL ALOKASI WAKTU KESELURUHAN
 * - Bagian D: 5-col Rekapitulasi Alokasi Waktu per Elemen + TOTAL KESELURUHAN
 * - Centered 2-column Kepala Sekolah & Guru pengesahan block
 */
async function renderTujuanPembelajaranOfficialPdf(
  tp: NormalizedTujuanPembelajaran,
  sourceReferences: string[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdf.embedFont(StandardFonts.HelveticaOblique);
  const fontMono = await pdf.embedFont(StandardFonts.Courier);
  const fontMonoBold = await pdf.embedFont(StandardFonts.CourierBold);

  const PAGE_W = 595.28; // Portrait A4 width pt
  const PAGE_H = 841.89; // Portrait A4 height pt
  const MARGIN_X = 38;
  const TOP_Y = PAGE_H - 38;
  const BOTTOM_Y = 44;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const navy = rgb(0.106, 0.212, 0.365); // #1B365D
  const lightFill = rgb(0.955, 0.968, 0.98); // #F1F5F9
  const metaBg = rgb(0.973, 0.98, 0.988); // #F8FAFC
  const borderGray = rgb(0.58, 0.64, 0.72); // #94A3B8
  const darkText = rgb(0.06, 0.09, 0.16);
  const mutedText = rgb(0.39, 0.45, 0.54);
  const white = rgb(1, 1, 1);

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function addNewPage() {
    page = pdf.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    y = TOP_Y;
  }

  function ensureSpace(h: number): boolean {
    if (y - h < BOTTOM_Y) {
      addNewPage();
      return true;
    }
    return false;
  }

  // KOP
  const kopLines = tp.kop
    .split('\n')
    .map((l) => sanitizePdfWinAnsi(l))
    .filter(Boolean);
  for (const kl of kopLines.length > 0 ? kopLines : ['KOP']) {
    const w = fontBold.widthOfTextAtSize(kl, 12);
    page.drawText(kl, {
      x: Math.max(MARGIN_X, (PAGE_W - w) / 2),
      y,
      size: 12,
      font: fontBold,
      color: navy,
    });
    y -= 15;
  }
  y -= 2;

  // 3-Column Document Control Strip (No. Dokumen | Revisi | Tgl. Terbit)
  const metaH = 22;
  const mCol1 = CONTENT_W * 0.42;
  const mCol2 = CONTENT_W * 0.22;
  const mCol3 = CONTENT_W - mCol1 - mCol2;

  const metaCols = [
    { x: MARGIN_X, w: mCol1, lbl: 'No. Dokumen: ', val: tp.dokumen.noDokumen, align: 'left' as const },
    { x: MARGIN_X + mCol1, w: mCol2, lbl: 'Revisi: ', val: tp.dokumen.revisi, align: 'center' as const },
    { x: MARGIN_X + mCol1 + mCol2, w: mCol3, lbl: 'Tgl. Terbit: ', val: tp.dokumen.tglTerbit, align: 'right' as const },
  ];

  for (const mc of metaCols) {
    page.drawRectangle({
      x: mc.x,
      y: y - metaH,
      width: mc.w,
      height: metaH,
      color: metaBg,
      borderColor: borderGray,
      borderWidth: 0.75,
    });
    const cleanLbl = sanitizePdfWinAnsi(mc.lbl);
    const cleanVal = sanitizePdfWinAnsi(mc.val);
    const lw = fontBold.widthOfTextAtSize(cleanLbl, 8.2);
    const gap = 3;
    const vw = fontRegular.widthOfTextAtSize(cleanVal, 8.2);
    const totW = lw + gap + vw;
    let sx = mc.x + 6;
    if (mc.align === 'center') sx = mc.x + Math.max(4, (mc.w - totW) / 2);
    if (mc.align === 'right') sx = mc.x + Math.max(4, mc.w - totW - 6);
    page.drawText(cleanLbl, { x: sx, y: y - 14, size: 8.2, font: fontBold, color: darkText });
    page.drawText(cleanVal, { x: sx + lw + gap, y: y - 14, size: 8.2, font: fontRegular, color: darkText });
  }
  y -= metaH + 22;

  // Centered Underlined Main Title
  const mainTitle = 'TUJUAN PEMBELAJARAN (TP)';
  const mtW = fontBold.widthOfTextAtSize(mainTitle, 13.5);
  const mtX = (PAGE_W - mtW) / 2;
  page.drawText(mainTitle, { x: mtX, y, size: 13.5, font: fontBold, color: navy });
  page.drawLine({
    start: { x: mtX, y: y - 2.5 },
    end: { x: mtX + mtW, y: y - 2.5 },
    thickness: 1.4,
    color: navy,
  });
  y -= 22;

  function drawSectionHeading(title: string) {
    ensureSpace(44);
    const clean = sanitizePdfWinAnsi(title);
    page.drawText(clean, { x: MARGIN_X, y, size: 10, font: fontBold, color: navy });
    page.drawLine({
      start: { x: MARGIN_X, y: y - 4 },
      end: { x: PAGE_W - MARGIN_X, y: y - 4 },
      thickness: 1.4,
      color: navy,
    });
    y -= 16;
  }

  function drawNavyHeader(cols: number[], headers: string[]) {
    const headerH = 26;
    ensureSpace(headerH + 20);
    let hx = MARGIN_X;
    for (let i = 0; i < headers.length; i++) {
      const cw = cols[i];
      page.drawRectangle({
        x: hx,
        y: y - headerH,
        width: cw,
        height: headerH,
        color: navy,
        borderColor: borderGray,
        borderWidth: 0.7,
      });
      const hLines = wrapTextToWidth(headers[i], fontBold, 8.3, cw - 6);
      const totalTextH = hLines.length * 9.5;
      let ty = y - (headerH - totalTextH) / 2 - 7.5;
      for (const hl of hLines) {
        const tw = fontBold.widthOfTextAtSize(hl, 8.3);
        page.drawText(hl, {
          x: hx + Math.max(2, (cw - tw) / 2),
          y: ty,
          size: 8.3,
          font: fontBold,
          color: white,
        });
        ty -= 9.5;
      }
      hx += cw;
    }
    y -= headerH;
  }

  // === BAGIAN A — IDENTITAS PERANGKAT ===
  drawSectionHeading('BAGIAN A - IDENTITAS PERANGKAT');
  const idCols = [CONTENT_W * 0.2, CONTENT_W * 0.3, CONTENT_W * 0.2, CONTENT_W * 0.3];
  const idPairs: Array<[string, string, string, string]> = [
    ['Satuan Pendidikan', tp.identitas.satuanPendidikan, 'Fase / Kelas', tp.identitas.faseKelas],
    ['Mata Pelajaran', tp.identitas.mataPelajaran, 'Tahun Pelajaran', tp.identitas.tahunPelajaran],
    ['Penyusun', tp.identitas.penyusun, 'Total Alokasi Waktu', tp.identitas.totalAlokasiWaktu],
  ];

  for (let rIdx = 0; rIdx < idPairs.length; rIdx++) {
    const [l1, v1, l2, v2] = idPairs[rIdx];
    const v1Lines = wrapTextToWidth(v1, fontRegular, 8.6, idCols[1] - 10);
    const v2Lines = wrapTextToWidth(v2, rIdx === 2 ? fontBold : fontRegular, 8.6, idCols[3] - 10);
    const maxL = Math.max(v1Lines.length, v2Lines.length, 1);
    const rowH = Math.max(22, maxL * 11 + 10);
    ensureSpace(rowH);

    const cells = [
      { x: MARGIN_X, w: idCols[0], lines: wrapTextToWidth(l1, fontBold, 8.5, idCols[0] - 8), bg: lightFill, font: fontBold, color: darkText },
      { x: MARGIN_X + idCols[0], w: idCols[1], lines: v1Lines, bg: white, font: fontRegular, color: darkText },
      { x: MARGIN_X + idCols[0] + idCols[1], w: idCols[2], lines: wrapTextToWidth(l2, fontBold, 8.5, idCols[2] - 8), bg: lightFill, font: fontBold, color: darkText },
      { x: MARGIN_X + idCols[0] + idCols[1] + idCols[2], w: idCols[3], lines: v2Lines, bg: white, font: rIdx === 2 ? fontBold : fontRegular, color: rIdx === 2 ? navy : darkText },
    ];
    for (const c of cells) {
      page.drawRectangle({
        x: c.x,
        y: y - rowH,
        width: c.w,
        height: rowH,
        color: c.bg,
        borderColor: borderGray,
        borderWidth: 0.75,
      });
      let ty = y - 13.5;
      for (const ln of c.lines) {
        if (ln) {
          page.drawText(ln, { x: c.x + 5, y: ty, size: 8.5, font: c.font, color: c.color });
        }
        ty -= 11;
      }
    }
    y -= rowH;
  }
  y -= 16;

  // === BAGIAN B — PANDUAN KODE TUJUAN PEMBELAJARAN ===
  drawSectionHeading('BAGIAN B - PANDUAN KODE TUJUAN PEMBELAJARAN');

  // Callout box with navy left accent bar
  const formatLine1 = `Format Pengodean TP: ${tp.panduanKode.formatKode}`;
  const contohLines = wrapTextToWidth(`Contoh: ${tp.panduanKode.contohKode}`, fontRegular, 8.2, CONTENT_W - 22);
  const calloutH = 16 + contohLines.length * 11 + 10;
  ensureSpace(calloutH + 8);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - calloutH,
    width: CONTENT_W,
    height: calloutH,
    color: lightFill,
    borderColor: borderGray,
    borderWidth: 0.65,
  });
  page.drawRectangle({
    x: MARGIN_X,
    y: y - calloutH,
    width: 3.5,
    height: calloutH,
    color: navy,
  });
  const fmtPrefix = 'Format Pengodean TP:';
  const fmtPrefixW = fontBold.widthOfTextAtSize(fmtPrefix, 8.3);
  page.drawText(fmtPrefix, { x: MARGIN_X + 10, y: y - 13, size: 8.3, font: fontBold, color: darkText });
  page.drawText(sanitizePdfWinAnsi(tp.panduanKode.formatKode), {
    x: MARGIN_X + 10 + fmtPrefixW + 4,
    y: y - 13,
    size: 8.1,
    font: fontMonoBold,
    color: navy,
  });
  let cy = y - 26;
  for (let i = 0; i < contohLines.length; i++) {
    page.drawText(contohLines[i], {
      x: MARGIN_X + 10,
      y: cy,
      size: 8.1,
      font: i === 0 ? fontItalic : fontRegular,
      color: darkText,
    });
    cy -= 11;
  }
  void formatLine1;
  y -= calloutH + 10;

  // Bagian B Table: Kode | Nama Elemen | Deskripsi Capaian Pembelajaran (CP)
  const bCols = [CONTENT_W * 0.1, CONTENT_W * 0.28, CONTENT_W * 0.62];
  const bHeaders = ['Kode', 'Nama Elemen', 'Deskripsi Capaian Pembelajaran (CP)'];
  drawNavyHeader(bCols, bHeaders);

  for (const el of tp.elemenCp) {
    const c0 = wrapTextToWidth(el.kode, fontBold, 8.5, bCols[0] - 6);
    const c1 = wrapTextToWidth(el.namaElemen, fontBold, 8.5, bCols[1] - 10);
    const c2 = wrapTextToWidth(el.deskripsiCp, fontRegular, 8.4, bCols[2] - 10);
    const maxL = Math.max(c0.length, c1.length, c2.length, 1);
    const rowH = Math.max(22, maxL * 11 + 10);
    if (y - rowH < BOTTOM_Y) {
      addNewPage();
      drawNavyHeader(bCols, bHeaders);
    }

    const rowCols = [
      { lines: c0, font: fontBold, color: navy, centered: true },
      { lines: c1, font: fontBold, color: darkText, centered: false },
      { lines: c2, font: fontRegular, color: darkText, centered: false },
    ];
    let rx = MARGIN_X;
    for (let i = 0; i < rowCols.length; i++) {
      const cw = bCols[i];
      page.drawRectangle({
        x: rx,
        y: y - rowH,
        width: cw,
        height: rowH,
        color: white,
        borderColor: borderGray,
        borderWidth: 0.75,
      });
      let ty = y - 13;
      for (const ln of rowCols[i].lines) {
        if (ln) {
          const tw = rowCols[i].font.widthOfTextAtSize(ln, 8.4);
          page.drawText(ln, {
            x: rowCols[i].centered ? rx + Math.max(3, (cw - tw) / 2) : rx + 5,
            y: ty,
            size: 8.4,
            font: rowCols[i].font,
            color: rowCols[i].color,
          });
        }
        ty -= 11;
      }
      rx += cw;
    }
    y -= rowH;
  }
  y -= 16;

  // === BAGIAN C — DAFTAR TUJUAN PEMBELAJARAN (TP) ===
  const cCols = [
    CONTENT_W * 0.06, // No
    CONTENT_W * 0.16, // Kode TP
    CONTENT_W * 0.17, // Elemen CP
    CONTENT_W * 0.37, // Tujuan Pembelajaran (TP)
    CONTENT_W * 0.14, // Aspek Kompetensi
    CONTENT_W * 0.10, // Alokasi JP
  ];
  const cHeaders = ['No', 'Kode TP', 'Elemen CP', 'Tujuan Pembelajaran (TP)', 'Aspek Kompetensi', 'Alokasi JP'];
  drawSectionHeading('BAGIAN C - DAFTAR TUJUAN PEMBELAJARAN (TP)');
  drawNavyHeader(cCols, cHeaders);

  for (const row of tp.daftarTp) {
    const tpText = row.referensiHalaman
      ? `${row.tujuanPembelajaran} (${row.referensiHalaman})`
      : row.tujuanPembelajaran;
    const w0 = [String(row.no)];
    const w1 = wrapTextToWidth(row.kodeTp, fontMonoBold, 7.6, cCols[1] - 6);
    const w2 = wrapTextToWidth(row.elemenCp, fontBold, 8.1, cCols[2] - 8);
    const w3 = wrapTextToWidth(tpText, fontRegular, 8.2, cCols[3] - 10);
    const w4 = wrapTextToWidth(row.aspekKompetensi, fontRegular, 8, cCols[4] - 8);
    const w5 = [`${row.alokasiJp} JP`];

    const maxL = Math.max(w0.length, w1.length, w2.length, w3.length, w4.length, w5.length, 1);
    const rowH = Math.max(22, maxL * 10.6 + 10);
    if (y - rowH < BOTTOM_Y) {
      addNewPage();
      drawNavyHeader(cCols, cHeaders);
    }

    const rowCols = [
      { lines: w0, font: fontRegular, size: 8.2, color: darkText, centered: true },
      { lines: w1, font: fontMonoBold, size: 7.5, color: navy, centered: true },
      { lines: w2, font: fontBold, size: 8.1, color: darkText, centered: false },
      { lines: w3, font: fontRegular, size: 8.2, color: darkText, centered: false },
      { lines: w4, font: fontRegular, size: 8, color: darkText, centered: true },
      { lines: w5, font: fontBold, size: 8.2, color: darkText, centered: true },
    ];
    let rx = MARGIN_X;
    for (let i = 0; i < rowCols.length; i++) {
      const cw = cCols[i];
      const rc = rowCols[i];
      page.drawRectangle({
        x: rx,
        y: y - rowH,
        width: cw,
        height: rowH,
        color: white,
        borderColor: borderGray,
        borderWidth: 0.75,
      });
      let ty = y - 13;
      for (const ln of rc.lines) {
        if (ln) {
          const tw = rc.font.widthOfTextAtSize(ln, rc.size);
          page.drawText(ln, {
            x: rc.centered ? rx + Math.max(2, (cw - tw) / 2) : rx + 5,
            y: ty,
            size: rc.size,
            font: rc.font,
            color: rc.color,
          });
        }
        ty -= 10.6;
      }
      rx += cw;
    }
    y -= rowH;
  }

  // Bagian C Total Row
  const cTotH = 24;
  if (y - cTotH < BOTTOM_Y) {
    addNewPage();
    drawNavyHeader(cCols, cHeaders);
  }
  const cLabelW = cCols[0] + cCols[1] + cCols[2] + cCols[3] + cCols[4];
  page.drawRectangle({
    x: MARGIN_X,
    y: y - cTotH,
    width: cLabelW,
    height: cTotH,
    color: lightFill,
    borderColor: borderGray,
    borderWidth: 0.85,
  });
  const cTotLbl = 'TOTAL ALOKASI WAKTU KESELURUHAN';
  const cTotLblW = fontBold.widthOfTextAtSize(cTotLbl, 8.6);
  page.drawText(cTotLbl, {
    x: MARGIN_X + (cLabelW - cTotLblW) / 2,
    y: y - 15,
    size: 8.6,
    font: fontBold,
    color: darkText,
  });

  page.drawRectangle({
    x: MARGIN_X + cLabelW,
    y: y - cTotH,
    width: cCols[5],
    height: cTotH,
    color: lightFill,
    borderColor: borderGray,
    borderWidth: 0.85,
  });
  const cTotJpStr = `${tp.totalJp} JP`;
  const cTotJpW = fontBold.widthOfTextAtSize(cTotJpStr, 8.6);
  page.drawText(cTotJpStr, {
    x: MARGIN_X + cLabelW + (cCols[5] - cTotJpW) / 2,
    y: y - 15,
    size: 8.6,
    font: fontBold,
    color: navy,
  });
  y -= cTotH + 18;

  // === BAGIAN D — REKAPITULASI ALOKASI WAKTU PER ELEMEN ===
  const dCols = [
    CONTENT_W * 0.08, // No
    CONTENT_W * 0.44, // Elemen CP
    CONTENT_W * 0.16, // Jumlah TP
    CONTENT_W * 0.16, // Total JP
    CONTENT_W * 0.16, // Persentase (%)
  ];
  const dHeaders = ['No', 'Elemen CP', 'Jumlah TP', 'Total JP', 'Persentase (%)'];
  drawSectionHeading('BAGIAN D - REKAPITULASI ALOKASI WAKTU PER ELEMEN');
  drawNavyHeader(dCols, dHeaders);

  for (const r of tp.rekapitulasi) {
    const elLines = wrapTextToWidth(r.elemenCp, fontBold, 8.5, dCols[1] - 10);
    const rowH = Math.max(22, elLines.length * 11 + 10);
    if (y - rowH < BOTTOM_Y) {
      addNewPage();
      drawNavyHeader(dCols, dHeaders);
    }

    const rowCells = [
      { lines: [String(r.no)], font: fontRegular, centered: true },
      { lines: elLines, font: fontBold, centered: false },
      { lines: [String(r.jumlahTp)], font: fontRegular, centered: true },
      { lines: [`${r.totalJp} JP`], font: fontBold, centered: true },
      { lines: [r.persentaseLabel], font: fontRegular, centered: true },
    ];
    let rx = MARGIN_X;
    for (let i = 0; i < rowCells.length; i++) {
      const cw = dCols[i];
      const rc = rowCells[i];
      page.drawRectangle({
        x: rx,
        y: y - rowH,
        width: cw,
        height: rowH,
        color: white,
        borderColor: borderGray,
        borderWidth: 0.75,
      });
      let ty = y - 13.5;
      for (const ln of rc.lines) {
        if (ln) {
          const tw = rc.font.widthOfTextAtSize(ln, 8.5);
          page.drawText(ln, {
            x: rc.centered ? rx + Math.max(3, (cw - tw) / 2) : rx + 6,
            y: ty,
            size: 8.5,
            font: rc.font,
            color: darkText,
          });
        }
        ty -= 11;
      }
      rx += cw;
    }
    y -= rowH;
  }

  // Bagian D Total Row
  const dTotH = 24;
  if (y - dTotH < BOTTOM_Y) {
    addNewPage();
    drawNavyHeader(dCols, dHeaders);
  }
  const dLabelW = dCols[0] + dCols[1];
  page.drawRectangle({
    x: MARGIN_X,
    y: y - dTotH,
    width: dLabelW,
    height: dTotH,
    color: lightFill,
    borderColor: borderGray,
    borderWidth: 0.85,
  });
  const dTotLbl = 'TOTAL KESELURUHAN';
  const dTotLblW = fontBold.widthOfTextAtSize(dTotLbl, 8.6);
  page.drawText(dTotLbl, {
    x: MARGIN_X + (dLabelW - dTotLblW) / 2,
    y: y - 15,
    size: 8.6,
    font: fontBold,
    color: darkText,
  });

  const dSummaryVals = [
    String(tp.totalTp),
    `${tp.totalJp} JP`,
    tp.totalJp > 0 ? '100%' : '0%',
  ];
  let dx = MARGIN_X + dLabelW;
  for (let i = 0; i < dSummaryVals.length; i++) {
    const cw = dCols[i + 2];
    page.drawRectangle({
      x: dx,
      y: y - dTotH,
      width: cw,
      height: dTotH,
      color: lightFill,
      borderColor: borderGray,
      borderWidth: 0.85,
    });
    const tw = fontBold.widthOfTextAtSize(dSummaryVals[i], 8.6);
    page.drawText(dSummaryVals[i], {
      x: dx + (cw - tw) / 2,
      y: y - 15,
      size: 8.6,
      font: fontBold,
      color: navy,
    });
    dx += cw;
  }
  y -= dTotH + 28;

  // === LEMBAR PENGESAHAN ===
  ensureSpace(106);
  const leftCenterX = MARGIN_X + CONTENT_W * 0.25;
  const rightCenterX = MARGIN_X + CONTENT_W * 0.75;

  const drawCenteredSigText = (
    text: string,
    cx: number,
    ty: number,
    font: PDFFont,
    size: number,
    underline = false,
  ) => {
    const clean = sanitizePdfWinAnsi(text);
    const tw = font.widthOfTextAtSize(clean, size);
    const startX = cx - tw / 2;
    page.drawText(clean, { x: startX, y: ty, size, font, color: darkText });
    if (underline) {
      page.drawLine({
        start: { x: startX, y: ty - 2 },
        end: { x: startX + tw, y: ty - 2 },
        thickness: 0.8,
        color: darkText,
      });
    }
  };

  drawCenteredSigText('Mengetahui,', leftCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Kepala Sekolah', leftCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(tp.pengesahan.namaKepalaSekolah, leftCenterX, y - 74, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${tp.pengesahan.nipKepalaSekolah}`, leftCenterX, y - 88, fontRegular, 8.8);

  drawCenteredSigText(tp.pengesahan.tempatTanggal, rightCenterX, y, fontRegular, 9.2);
  drawCenteredSigText('Guru', rightCenterX, y - 14, fontBold, 9.2);
  drawCenteredSigText(tp.pengesahan.namaGuru, rightCenterX, y - 74, fontBold, 9.2, true);
  drawCenteredSigText(`NIP. ${tp.pengesahan.nipGuru}`, rightCenterX, y - 88, fontRegular, 8.8);

  // Page footers
  const footerBase = sanitizePdfWinAnsi(
    `BUKUCERDAS AI - Tujuan Pembelajaran (TP)${sourceReferences.length > 0 ? ` | Sumber: ${sourceReferences.join(', ')}` : ''}`,
  );
  pages.forEach((p, idx) => {
    const pageNum = `Halaman ${idx + 1} / ${pages.length}`;
    p.drawText(footerBase, {
      x: MARGIN_X,
      y: 20,
      size: 7.4,
      font: fontRegular,
      color: mutedText,
    });
    const pw = fontRegular.widthOfTextAtSize(pageNum, 7.4);
    p.drawText(pageNum, {
      x: PAGE_W - MARGIN_X - pw,
      y: 20,
      size: 7.4,
      font: fontRegular,
      color: mutedText,
    });
  });

  void fontMono;
  return pdf.save();
}

/**
 * Generates a real, multi-page A4 binary PDF using pdf-lib.
 * Works 100% reliably inside sandboxed iframes, Chromebooks, mobile, and desktop browsers.
 */
export async function generatePrintablePdfBytes(docModel: PrintableDocument): Promise<Uint8Array> {
  if (docModel.rppData) {
    return renderRppOfficialPdf(docModel.rppData.plan, docModel.rppData.sourceReferences);
  }
  if (docModel.atpData) {
    return renderAtpOfficialPdf(docModel.atpData.atp, docModel.atpData.sourceReferences);
  }
  if (docModel.protaData) {
    return renderProtaOfficialPdf(docModel.protaData.prota, docModel.protaData.sourceReferences);
  }
  if (docModel.prosemData) {
    return renderProsemOfficialPdf(docModel.prosemData.prosem, docModel.prosemData.sourceReferences);
  }
  if (docModel.analisisCpData) {
    return renderAnalisisCpOfficialPdf(
      docModel.analisisCpData.analisis,
      docModel.analisisCpData.sourceReferences,
    );
  }
  if (docModel.tujuanPembelajaranData) {
    return renderTujuanPembelajaranOfficialPdf(
      docModel.tujuanPembelajaranData.tp,
      docModel.tujuanPembelajaranData.sourceReferences,
    );
  }
  const pdf = await PDFDocument.create();
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdf.embedFont(StandardFonts.HelveticaOblique);

  const PAGE_W = 595.28; // A4 width pt
  const PAGE_H = 841.89; // A4 height pt
  const MARGIN_X = 46;
  const TOP_Y = PAGE_H - 48;
  const BOTTOM_Y = 54;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const isSage = docModel.theme === 'rpp_sage';
  const headerBg = isSage ? rgb(0.85, 0.92, 0.83) : rgb(0.91, 0.94, 0.99);
  const headerTextColor = isSage ? rgb(0.08, 0.14, 0.1) : rgb(0.06, 0.32, 0.73);
  const accentColor = isSage ? rgb(0.14, 0.45, 0.24) : rgb(0.06, 0.32, 0.73);
  const darkText = rgb(0.08, 0.11, 0.16);
  const mutedText = rgb(0.36, 0.42, 0.5);
  const borderColor = rgb(0.76, 0.8, 0.85);

  const pages: PDFPage[] = [];
  let page = pdf.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP_Y;

  function ensureSpace(neededHeight: number) {
    if (y - neededHeight < BOTTOM_Y) {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      pages.push(page);
      y = TOP_Y;
    }
  }

  function drawWrapped(
    text: string,
    opts: {
      font?: PDFFont;
      size?: number;
      color?: ReturnType<typeof rgb>;
      x?: number;
      maxWidth?: number;
      lineGap?: number;
    } = {},
  ) {
    const font = opts.font ?? fontRegular;
    const size = opts.size ?? 10;
    const color = opts.color ?? darkText;
    const x = opts.x ?? MARGIN_X;
    const maxWidth = opts.maxWidth ?? CONTENT_W - (x - MARGIN_X);
    const lineHeight = size + (opts.lineGap ?? 4.5);

    const lines = wrapTextToWidth(text, font, size, maxWidth);
    for (const line of lines) {
      ensureSpace(lineHeight);
      if (line) {
        page.drawText(line, { x, y, size, font, color });
      }
      y -= lineHeight;
    }
  }

  // Document Header
  const titleClean = sanitizePdfWinAnsi(docModel.documentTitle);
  const titleW = fontBold.widthOfTextAtSize(titleClean, 14);
  if (isSage && titleW <= CONTENT_W) {
    page.drawText(titleClean, {
      x: (PAGE_W - titleW) / 2,
      y,
      size: 14,
      font: fontBold,
      color: darkText,
    });
    y -= 20;
  } else {
    drawWrapped(titleClean, { font: fontBold, size: 14, color: accentColor, lineGap: 5 });
  }

  if (docModel.subtitle) {
    const subClean = sanitizePdfWinAnsi(docModel.subtitle);
    const subW = fontRegular.widthOfTextAtSize(subClean, 11);
    if (isSage && subW <= CONTENT_W) {
      page.drawText(subClean, {
        x: (PAGE_W - subW) / 2,
        y,
        size: 11,
        font: fontRegular,
        color: mutedText,
      });
      y -= 16;
    } else {
      drawWrapped(subClean, { font: fontRegular, size: 10.5, color: mutedText, lineGap: 4 });
    }
  }

  if (docModel.metaLine) {
    drawWrapped(docModel.metaLine, { font: fontItalic, size: 9, color: mutedText, lineGap: 4 });
  }

  y -= 4;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 1,
    color: accentColor,
  });
  y -= 16;

  // Render Sections
  for (const section of docModel.sections) {
    ensureSpace(44);
    const barHeight = 22;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - barHeight + 6,
      width: CONTENT_W,
      height: barHeight,
      color: headerBg,
      borderColor,
      borderWidth: 0.7,
    });
    page.drawText(sanitizePdfWinAnsi(section.title), {
      x: MARGIN_X + 10,
      y: y - 9,
      size: 10.5,
      font: fontBold,
      color: headerTextColor,
    });
    y -= barHeight + 8;

    for (const block of section.blocks) {
      if (block.heading) {
        ensureSpace(22);
        drawWrapped(block.heading, { font: fontBold, size: 10, color: darkText, lineGap: 3.5 });
      }
      if (block.sublabel) {
        drawWrapped(block.sublabel, { font: fontItalic, size: 9, color: mutedText, lineGap: 3.5 });
      }

      if (block.kind === 'kv_table' && block.rows) {
        for (const row of block.rows) {
          const labelW = 148;
          const valX = MARGIN_X + labelW + 10;
          const valMaxW = CONTENT_W - labelW - 14;
          const valLines = wrapTextToWidth(row.value, fontRegular, 9.5, valMaxW);
          const rowH = Math.max(1, valLines.length) * 13.5 + 3;
          ensureSpace(rowH);

          page.drawText(sanitizePdfWinAnsi(row.label), {
            x: MARGIN_X + 4,
            y,
            size: 9.5,
            font: fontBold,
            color: darkText,
          });
          page.drawText(':', {
            x: MARGIN_X + labelW,
            y,
            size: 9.5,
            font: fontRegular,
            color: mutedText,
          });
          for (let li = 0; li < valLines.length; li++) {
            page.drawText(valLines[li], {
              x: valX,
              y: y - li * 13.5,
              size: 9.5,
              font: fontRegular,
              color: darkText,
            });
          }
          y -= rowH;
        }
        y -= 4;
      } else if (block.kind === 'checklist' && block.checklist) {
        const colW = CONTENT_W / 2;
        for (let i = 0; i < block.checklist.length; i += 2) {
          const left = block.checklist[i];
          const right = block.checklist[i + 1];
          const leftText = `${left.checked ? '[V]' : '[ ]'} ${left.label}`;
          const rightText = right ? `${right.checked ? '[V]' : '[ ]'} ${right.label}` : '';
          const leftLines = wrapTextToWidth(leftText, left.checked ? fontBold : fontRegular, 9.5, colW - 10);
          const rightLines = right
            ? wrapTextToWidth(rightText, right.checked ? fontBold : fontRegular, 9.5, colW - 10)
            : [];
          const rowLines = Math.max(leftLines.length, rightLines.length, 1);
          const rowH = rowLines * 13.5 + 3;
          ensureSpace(rowH);

          for (let li = 0; li < leftLines.length; li++) {
            page.drawText(leftLines[li], {
              x: MARGIN_X + 4,
              y: y - li * 13.5,
              size: 9.5,
              font: left.checked ? fontBold : fontRegular,
              color: left.checked ? accentColor : mutedText,
            });
          }
          if (right) {
            for (let li = 0; li < rightLines.length; li++) {
              page.drawText(rightLines[li], {
                x: MARGIN_X + colW + 4,
                y: y - li * 13.5,
                size: 9.5,
                font: right.checked ? fontBold : fontRegular,
                color: right.checked ? accentColor : mutedText,
              });
            }
          }
          y -= rowH;
        }
        y -= 4;
      } else if (block.kind === 'callout' && block.text) {
        const lines = wrapTextToWidth(block.text, fontRegular, 9.5, CONTENT_W - 20);
        const boxH = Math.max(1, lines.length) * 13.5 + 14;
        ensureSpace(boxH + 4);
        page.drawRectangle({
          x: MARGIN_X,
          y: y - boxH + 10,
          width: CONTENT_W,
          height: boxH,
          color: rgb(0.97, 0.98, 0.99),
          borderColor,
          borderWidth: 0.6,
        });
        for (let li = 0; li < lines.length; li++) {
          page.drawText(lines[li], {
            x: MARGIN_X + 10,
            y: y - 4 - li * 13.5,
            size: 9.5,
            font: fontRegular,
            color: darkText,
          });
        }
        y -= boxH + 6;
      } else if (block.kind === 'answer_box') {
        if (block.text) {
          drawWrapped(block.text, { font: fontRegular, size: 9.5, lineGap: 4 });
        }
        const answerText = (block.items ?? []).join('\n');
        const ansLines = wrapTextToWidth(answerText, fontItalic, 9.5, CONTENT_W - 20);
        const boxH = Math.max(2, ansLines.length) * 14 + 14;
        ensureSpace(boxH + 6);
        page.drawRectangle({
          x: MARGIN_X,
          y: y - boxH + 10,
          width: CONTENT_W,
          height: boxH,
          color: rgb(0.99, 0.99, 1),
          borderColor,
          borderWidth: 0.7,
        });
        for (let li = 0; li < ansLines.length; li++) {
          page.drawText(ansLines[li], {
            x: MARGIN_X + 10,
            y: y - 4 - li * 14,
            size: 9.5,
            font: fontItalic,
            color: darkText,
          });
        }
        y -= boxH + 8;
      } else {
        if (block.text) {
          drawWrapped(block.text, { font: fontRegular, size: 9.5, lineGap: 4 });
        }
        if (block.items && block.items.length > 0) {
          block.items.forEach((item, idx) => {
            const prefix = block.kind === 'numbered' ? `${idx + 1}. ` : '- ';
            drawWrapped(`${prefix}${item}`, {
              font: fontRegular,
              size: 9.5,
              x: MARGIN_X + 10,
              maxWidth: CONTENT_W - 12,
              lineGap: 3.5,
            });
          });
        }
        y -= 4;
      }
    }
    y -= 6;
  }

  // Add page numbers & clean footer on every page
  const totalPages = pages.length;
  const footerLabel = sanitizePdfWinAnsi(docModel.footerNote || 'BUKUCERDAS AI');
  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: MARGIN_X, y: 40 },
      end: { x: PAGE_W - MARGIN_X, y: 40 },
      thickness: 0.5,
      color: borderColor,
    });
    p.drawText(footerLabel, {
      x: MARGIN_X,
      y: 26,
      size: 8.5,
      font: fontRegular,
      color: mutedText,
    });
    const pageNumStr = `Halaman ${idx + 1} / ${totalPages}`;
    const numW = fontRegular.widthOfTextAtSize(pageNumStr, 8.5);
    p.drawText(pageNumStr, {
      x: PAGE_W - MARGIN_X - numW,
      y: 26,
      size: 8.5,
      font: fontRegular,
      color: mutedText,
    });
  });

  return pdf.save();
}

/**
 * Generates a self-contained A4 printable HTML document (for standalone download or iframe print).
 * When rppData is present, reproduces the exact web columns, 4-column Dimensi grid, 3-column
 * Assessment cards, spacing, and 2-column Kepala Sekolah & Guru signature block.
 */
export function buildStandalonePrintHtml(docModel: PrintableDocument): string {
  if (docModel.tujuanPembelajaranData) {
    const { tp, sourceReferences } = docModel.tujuanPembelajaranData;
    const elemenRows = tp.elemenCp
      .map(
        (el) => `<tr>
          <td class="c b navy">${escapeHtml(el.kode)}</td>
          <td class="b">${escapeHtml(el.namaElemen)}</td>
          <td class="j">${escapeHtml(el.deskripsiCp)}</td>
        </tr>`,
      )
      .join('');
    const tpRows = tp.daftarTp
      .map(
        (row) => `<tr>
          <td class="c">${row.no}</td>
          <td class="c mono b navy">${escapeHtml(row.kodeTp)}</td>
          <td class="b">${escapeHtml(row.elemenCp)}</td>
          <td>${escapeHtml(row.tujuanPembelajaran)}${row.referensiHalaman ? ` <span style="color:#0F52BA;font-size:10.5px;">(${escapeHtml(row.referensiHalaman)})</span>` : ''}</td>
          <td class="c">${escapeHtml(row.aspekKompetensi)}</td>
          <td class="c b">${row.alokasiJp} JP</td>
        </tr>`,
      )
      .join('');
    const rekapRows = tp.rekapitulasi
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td class="b">${escapeHtml(r.elemenCp)}</td>
          <td class="c">${r.jumlahTp}</td>
          <td class="c b">${r.totalJp} JP</td>
          <td class="c">${escapeHtml(r.persentaseLabel)}</td>
        </tr>`,
      )
      .join('');

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Tujuan Pembelajaran (TP) - ${escapeHtml(tp.identitas.mataPelajaran)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', Calibri, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 20px; line-height: 1.45; font-size: 12px; }
    .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn { background: #0F52BA; color: #fff; border: none; border-radius: 10px; padding: 9px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 10px; padding: 32px 36px; }
    .kop { text-align: center; font-size: 14px; font-weight: 800; color: #1B365D; margin-bottom: 8px; white-space: pre-line; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    table.docmeta td { border: 1px solid #94A3B8; background: #F8FAFC; padding: 5px 10px; font-size: 11px; }
    h1 { text-align: center; font-size: 16px; font-weight: 800; color: #1B365D; text-decoration: underline; text-underline-offset: 4px; margin: 12px 0 16px; }
    h2 { font-size: 12px; font-weight: 800; color: #1B365D; text-transform: uppercase; border-bottom: 2px solid #1B365D; padding-bottom: 3px; margin: 18px 0 8px; }
    table.ident td { border: 1px solid #94A3B8; padding: 6px 9px; font-size: 11.5px; vertical-align: top; }
    table.ident td.lbl { width: 20%; background: #F1F5F9; font-weight: 700; color: #1E293B; }
    table.ident td.val { width: 30%; }
    .callout { background: #F8FAFC; border: 1px solid #CBD5E1; border-left: 4px solid #1B365D; padding: 8px 12px; margin-bottom: 10px; font-size: 11.5px; }
    .mono { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 10.5px; }
    table.grid th { background: #1B365D; color: #FFFFFF; border: 1px solid #64748B; padding: 6px; font-size: 11px; font-weight: 700; text-align: center; }
    table.grid td { border: 1px solid #94A3B8; padding: 6px 7px; font-size: 11.5px; vertical-align: top; }
    table.grid tr.tot td { background: #F1F5F9; font-weight: 800; }
    td.c { text-align: center; }
    td.b { font-weight: 700; }
    td.j { text-align: justify; }
    .navy { color: #1B365D; }
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 32px; text-align: center; font-size: 12px; break-inside: avoid; }
    .sig-space { height: 64px; }
    .sig-name { font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
    footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #CBD5E1; display: flex; justify-content: space-between; font-size: 10.5px; color: #64748B; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
      table.grid th, table.ident td.lbl, table.docmeta td, .callout, table.grid tr.tot td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Cetak Dokumen Ini</button>
  </div>
  <article class="paper">
    <div class="kop">${escapeHtml(tp.kop)}</div>
    <table class="docmeta">
      <tr>
        <td style="width:42%;"><strong>No. Dokumen:</strong> <span class="mono">${escapeHtml(tp.dokumen.noDokumen)}</span></td>
        <td style="width:22%;text-align:center;"><strong>Revisi:</strong> <span class="mono">${escapeHtml(tp.dokumen.revisi)}</span></td>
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
        <td class="val b navy">${escapeHtml(tp.identitas.totalAlokasiWaktu)}</td>
      </tr>
    </table>

    <h2>BAGIAN B &mdash; PANDUAN KODE TUJUAN PEMBELAJARAN</h2>
    <div class="callout">
      <div><strong>Format Pengodean TP:</strong> <span class="mono navy" style="font-weight:700;">${escapeHtml(tp.panduanKode.formatKode)}</span></div>
      <div style="margin-top:3px;"><em>Contoh:</em> <span class="mono">${escapeHtml(tp.panduanKode.contohKode)}</span></div>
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
          <td colspan="5" class="c">TOTAL ALOKASI WAKTU KESELURUHAN</td>
          <td class="c navy">${tp.totalJp} JP</td>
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
          <td colspan="2" class="c">TOTAL KESELURUHAN</td>
          <td class="c navy">${tp.totalTp}</td>
          <td class="c navy">${tp.totalJp} JP</td>
          <td class="c navy">${tp.totalJp > 0 ? '100%' : '0%'}</td>
        </tr>
      </tbody>
    </table>

    <div class="sig-grid">
      <div>
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(tp.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(tp.pengesahan.nipKepalaSekolah)}</div>
      </div>
      <div>
        <div>${escapeHtml(tp.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(tp.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(tp.pengesahan.nipGuru)}</div>
      </div>
    </div>

    <footer>
      <span>${sourceReferences.length > 0 ? `Sumber Buku: ${escapeHtml(sourceReferences.join(', '))}` : 'Dokumen Tujuan Pembelajaran (TP) Kurikulum Merdeka'}</span>
      <span>BUKUCERDAS AI &middot; Tujuan Pembelajaran (TP)</span>
    </footer>
  </article>
</body>
</html>`;
  }

  if (docModel.analisisCpData) {
    const { analisis, sourceReferences } = docModel.analisisCpData;
    const rasionalRows = analisis.rasionalMapel
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td class="b">${escapeHtml(r.uraian)}</td>
          <td class="j">${escapeHtml(r.deskripsi)}</td>
        </tr>`,
      )
      .join('');
    const tujuanRows = analisis.tujuanMapel
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td class="b">${escapeHtml(r.tujuan)}</td>
          <td class="j">${escapeHtml(r.indikatorUmum)}</td>
        </tr>`,
      )
      .join('');
    const elemenRows = analisis.karakteristikElemen
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td class="b">${escapeHtml(r.elemen)}</td>
          <td>${escapeHtml(r.deskripsiElemen)}</td>
          <td>${escapeHtml(r.cakupanKontenUtama)}</td>
        </tr>`,
      )
      .join('');
    const faseRows = analisis.capaianFase
      .map(
        (r) => `<tr>
          <td class="c b">${escapeHtml(r.fase)}</td>
          <td class="j">${escapeHtml(r.capaianPembelajaran)}</td>
          <td>${escapeHtml(r.kompetensiKunci)}</td>
          <td>${escapeHtml(r.kontenMateriPokok)}</td>
        </tr>`,
      )
      .join('');
    const kkoRows = analisis.penjabaranKko
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td class="b">${escapeHtml(r.elemen)}</td>
          <td>${escapeHtml(r.kkoArahTp)}</td>
        </tr>`,
      )
      .join('');
    const profilRows = analisis.keterkaitanProfil
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td class="b">${escapeHtml(r.dimensiProfilLulusan)}</td>
          <td>${escapeHtml(r.elemenTerkait)}</td>
          <td class="c b" style="font-size:14px;">${r.relevansi ? '&#10003;' : '-'}</td>
        </tr>`,
      )
      .join('');

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>ANALISIS CP - ${escapeHtml(analisis.identitas.mataPelajaran)}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 24px; line-height: 1.48; font-size: 12px; }
    .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; }
    .btn { background: #1B365D; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 14px; padding: 32px 36px; }
    .kop { text-align: center; font-size: 14px; font-weight: 800; padding-bottom: 10px; border-bottom: 3px solid #0F172A; margin-bottom: 18px; white-space: pre-line; }
    h2 { font-size: 13px; font-weight: 800; color: #0F172A; text-transform: uppercase; text-decoration: underline; text-underline-offset: 3px; margin: 20px 0 8px; letter-spacing: 0.25px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    table.ident td { border: 1.2px solid #0F172A; padding: 7px 10px; vertical-align: top; }
    table.ident td.lbl { width: 32%; font-weight: 700; background: #F8FAFC; }
    table.grid thead { display: table-header-group; }
    table.grid th { background: #1B365D; color: #fff; border: 1.2px solid #0F172A; padding: 7px 6px; font-size: 11.5px; font-weight: 700; text-align: center; }
    table.grid td { border: 1.2px solid #0F172A; padding: 6px 8px; vertical-align: top; font-size: 11.5px; }
    table.grid td.c { text-align: center; }
    table.grid td.b { font-weight: 700; }
    table.grid td.j { text-align: justify; }
    .sig-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; margin-top: 32px; padding: 8px 16px 0; break-inside: avoid; }
    .sig-col { text-align: center; font-size: 12px; color: #0F172A; }
    .sig-space { height: 66px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #E2E8F0; font-size: 10.5px; color: #64748B; text-align: right; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar"><button class="btn" onclick="window.print()">Cetak Dokumen Analisis CP</button></div>
  <article class="paper">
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
        <tr><th style="width:9%;">No</th><th style="width:24%;">Uraian</th><th style="width:67%;">Deskripsi</th></tr>
      </thead>
      <tbody>${rasionalRows}</tbody>
    </table>

    <h2>BAGIAN C &mdash; TUJUAN MATA PELAJARAN</h2>
    <table class="grid">
      <thead>
        <tr><th style="width:8%;">No</th><th style="width:22%;">Tujuan</th><th style="width:70%;">Indikator Umum</th></tr>
      </thead>
      <tbody>${tujuanRows}</tbody>
    </table>

    <h2>BAGIAN D &mdash; KARAKTERISTIK MATA PELAJARAN &amp; ELEMEN CP</h2>
    <table class="grid">
      <thead>
        <tr><th style="width:7%;">No</th><th style="width:20%;">Elemen</th><th style="width:25%;">Deskripsi Elemen</th><th style="width:48%;">Cakupan Konten Utama</th></tr>
      </thead>
      <tbody>${elemenRows}</tbody>
    </table>

    <h2>BAGIAN E &mdash; CAPAIAN PEMBELAJARAN FASE</h2>
    <table class="grid">
      <thead>
        <tr><th style="width:12%;">Fase</th><th style="width:34%;">Capaian Pembelajaran</th><th style="width:26%;">Kompetensi Kunci</th><th style="width:28%;">Konten / Materi Pokok</th></tr>
      </thead>
      <tbody>${faseRows}</tbody>
    </table>

    <h2>BAGIAN F &mdash; PENJABARAN KATA KERJA OPERASIONAL (KKO)</h2>
    <table class="grid">
      <thead>
        <tr><th style="width:8%;">No</th><th style="width:32%;">Elemen</th><th style="width:60%;">KKO &amp; Arah Tujuan Pembelajaran</th></tr>
      </thead>
      <tbody>${kkoRows}</tbody>
    </table>

    <h2>BAGIAN G &mdash; KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA</h2>
    <table class="grid">
      <thead>
        <tr><th style="width:8%;">No</th><th style="width:38%;">Dimensi Profil Lulusan</th><th style="width:36%;">Elemen Terkait</th><th style="width:18%;">Relevansi</th></tr>
      </thead>
      <tbody>${profilRows}</tbody>
    </table>

    <div class="sig-grid">
      <div class="sig-col">
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(analisis.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(analisis.pengesahan.nipKepalaSekolah)}</div>
      </div>
      <div class="sig-col">
        <div>${escapeHtml(analisis.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(analisis.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(analisis.pengesahan.nipGuru)}</div>
      </div>
    </div>

    <footer>BUKUCERDAS AI &middot; Analisis Capaian Pembelajaran (CP)${sourceReferences.length > 0 ? ` &middot; Referensi: ${escapeHtml(sourceReferences.join(', '))}` : ''}</footer>
  </article>
</body>
</html>`;
  }

  if (docModel.prosemData) {
    const { prosem, sourceReferences } = docModel.prosemData;
    const cellClass = (status: string) => {
      if (status === 'jp') return 'cell-jp';
      if (status === 'libur') return 'cell-libur';
      if (status === 'pts') return 'cell-pts';
      if (status === 'pas') return 'cell-pas';
      return '';
    };

    const monthHeaders = prosem.months
      .map((m) => `<th colspan="4">${escapeHtml(m)}</th>`)
      .join('');
    const weekSubHeaders = prosem.months
      .map(
        () =>
          `<th class="wk-sub">1</th><th class="wk-sub">2</th><th class="wk-sub">3</th><th class="wk-sub">4</th>`,
      )
      .join('');

    const rowsHtml = prosem.rows
      .map((row) => {
        const weekTds = prosem.months
          .flatMap((m) =>
            (row.weeksByMonth[m] ?? []).map(
              (cell) => `<td class="wk ${cellClass(cell.status)}">${escapeHtml(cell.label)}</td>`,
            ),
          )
          .join('');
        return `<tr>
          <td class="c b">${row.no}</td>
          <td>${escapeHtml(row.tujuanPembelajaran)}</td>
          <td class="c b">${row.jp}</td>
          ${weekTds}
          <td style="font-size:10.5px;">${escapeHtml(row.keterangan)}</td>
        </tr>`;
      })
      .join('');

    const catatanHtml = prosem.catatan
      .map((c) => `<li>${escapeHtml(c)}</li>`)
      .join('');

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>PROGRAM SEMESTER (PROSEM) - ${escapeHtml(prosem.identitas.mataPelajaran)}</title>
  <style>
    @page { size: A4 landscape; margin: 13mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 24px; line-height: 1.45; font-size: 12px; }
    .toolbar { max-width: 1120px; margin: 0 auto 14px; display: flex; justify-content: flex-end; }
    .btn { background: #1B365D; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 1120px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 14px; padding: 30px 34px; }
    .kop { text-align: center; font-size: 14.5px; font-weight: 800; padding-bottom: 10px; border-bottom: 3px solid #0F172A; margin-bottom: 18px; white-space: pre-line; }
    h1 { text-align: center; font-size: 16.5px; font-weight: 800; margin: 0 0 18px; letter-spacing: 0.3px; }
    .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 32px; margin-bottom: 10px; font-size: 12px; }
    .meta-row { display: flex; gap: 8px; }
    .meta-lbl { width: 128px; font-weight: 700; color: #0F172A; shrink: 0; }
    .legend { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 11px; color: #1E293B; margin: 6px 0 10px; }
    .swatch { display: inline-block; padding: 1px 6px; border: 1px solid #94A3B8; border-radius: 4px; font-weight: 700; font-size: 10px; margin-right: 4px; }
    table.prosem { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    table.prosem thead { display: table-header-group; }
    table.prosem th { background: #1B365D; color: #fff; border: 1.2px solid #0F172A; padding: 6px 4px; font-size: 11px; font-weight: 700; text-align: center; }
    table.prosem th.wk-sub { background: #264978; font-size: 9.5px; padding: 2px 1px; width: 2.25%; }
    table.prosem td { border: 1.2px solid #0F172A; padding: 6px 5px; vertical-align: top; font-size: 11px; }
    table.prosem td.c { text-align: center; }
    table.prosem td.b { font-weight: 700; }
    table.prosem td.wk { text-align: center; vertical-align: middle; font-size: 9.5px; font-weight: 700; padding: 4px 1px; }
    .cell-jp { background: #DBEAFE; color: #1B365D; }
    .cell-libur { background: #FEE2E2; color: #991B1B; }
    .cell-pts { background: #FEF3C7; color: #92400E; }
    .cell-pas { background: #EDE9FE; color: #5B21B6; }
    tr.total-row td { background: #F1F5F9; font-weight: 800; }
    .catatan-title { font-weight: 800; font-size: 12px; margin: 12px 0 4px; }
    ul.catatan { margin: 0 0 18px 20px; padding: 0; font-size: 11.5px; }
    ul.catatan li { margin-bottom: 3px; }
    .sig-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 36px; margin-top: 28px; padding: 8px 24px 0; break-inside: avoid; }
    .sig-col { text-align: center; font-size: 12px; color: #0F172A; }
    .sig-space { height: 64px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #E2E8F0; font-size: 10.5px; color: #64748B; text-align: right; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar"><button class="btn" onclick="window.print()">Cetak Dokumen PROSEM</button></div>
  <article class="paper">
    <div class="kop">${escapeHtml(prosem.kop)}</div>
    <h1>PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN ${escapeHtml(prosem.identitas.tahunPelajaran)}</h1>

    <div class="meta-grid">
      <div class="meta-row"><span class="meta-lbl">Mata Pelajaran</span><span>: ${escapeHtml(prosem.identitas.mataPelajaran)}</span></div>
      <div class="meta-row"><span class="meta-lbl">Fase / Kelas</span><span>: ${escapeHtml(prosem.identitas.faseKelas)}</span></div>
      <div class="meta-row"><span class="meta-lbl">Guru Pengampu</span><span>: ${escapeHtml(prosem.identitas.guruPengampu)}</span></div>
      <div class="meta-row"><span class="meta-lbl">Semester</span><span>: ${escapeHtml(prosem.identitas.semesterLabel)}</span></div>
    </div>

    <div class="legend">
      <strong>Legenda:</strong>
      <span><span class="swatch cell-jp">JP</span>JP Aktif</span>
      <span>|</span>
      <span><span class="swatch cell-libur">L</span>Libur</span>
      <span>|</span>
      <span><span class="swatch cell-pts">STS</span>PTS/Sumatif Tengah</span>
      <span>|</span>
      <span><span class="swatch cell-pas">${prosem.identitas.semester === 2 ? 'PAT' : 'SAS'}</span>PAS/PAT</span>
    </div>

    <table class="prosem">
      <thead>
        <tr>
          <th rowspan="2" style="width:3.5%;">No</th>
          <th rowspan="2" style="width:27%;">Tujuan Pembelajaran</th>
          <th rowspan="2" style="width:4.5%;">JP</th>
          ${monthHeaders}
          <th rowspan="2" style="width:11%;">Ket</th>
        </tr>
        <tr>
          ${weekSubHeaders}
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr class="total-row">
          <td colspan="2" style="text-align:right;padding-right:10px;">TOTAL ALOKASI JP SEMESTER ${prosem.identitas.semester}</td>
          <td class="c">${prosem.totalJp}</td>
          <td colspan="25" style="font-weight:600;color:#334155;">${prosem.rows.length} Tujuan Pembelajaran Terjadwal</td>
        </tr>
      </tbody>
    </table>

    <div class="catatan-title">Catatan:</div>
    <ul class="catatan">${catatanHtml}</ul>

    <div class="sig-grid">
      <div class="sig-col">
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(prosem.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(prosem.pengesahan.nipKepalaSekolah)}</div>
      </div>
      <div class="sig-col">
        <div>${escapeHtml(prosem.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(prosem.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(prosem.pengesahan.nipGuru)}</div>
      </div>
    </div>

    <footer>BUKUCERDAS AI &middot; Program Semester (PROSEM)${sourceReferences.length > 0 ? ` &middot; Referensi: ${escapeHtml(sourceReferences.join(', '))}` : ''}</footer>
  </article>
</body>
</html>`;
  }

  if (docModel.protaData) {
    const { prota, sourceReferences } = docModel.protaData;
    const renderWeekRows = (
      semLabel: string,
      rows: NormalizedProtaWeekRow[],
      subtotalLabel: string,
      subtotal: NormalizedProtaWeekTotals,
    ) => {
      const body = rows
        .map(
          (r, idx) => `<tr>
            ${idx === 0 ? `<td rowspan="${rows.length}" class="c b" style="vertical-align:middle;">${semLabel}</td>` : ''}
            <td>${escapeHtml(r.bulan)}</td>
            <td class="c">${r.mingguKalender}</td>
            <td class="c">${r.tidakEfektif}</td>
            <td class="c b">${r.efektif}</td>
            <td class="c b">${r.jp}</td>
            <td>${escapeHtml(r.keterangan)}</td>
          </tr>`,
        )
        .join('');
      return `${body}
        <tr class="sub-row">
          <td class="b">${subtotalLabel}</td>
          <td colspan="4" style="text-align:right;padding-right:10px;">${subtotal.mingguKalender} Minggu Kalender &middot; ${subtotal.tidakEfektif} Tdk Efektif &middot; <strong>${subtotal.efektif} Minggu Efektif</strong></td>
          <td class="c b">${subtotal.jp}</td>
          <td>Semester ${semLabel}</td>
        </tr>`;
    };

    const renderPlanRows = (rows: NormalizedProta['sem1Plans']) =>
      rows
        .map(
          (r) => `<tr>
            <td class="c">${r.no}</td>
            <td class="c b">${escapeHtml(r.kodeTp)}</td>
            <td class="j">
              <div>${escapeHtml(r.tujuanPembelajaran)}</div>
              <div style="margin-top:3px;font-size:11px;color:#334155;"><strong>Materi Pokok:</strong> ${escapeHtml(r.materiPokok)}${r.referensiHalaman ? ` <span style="color:#0F52BA;">(${escapeHtml(r.referensiHalaman)})</span>` : ''}</div>
            </td>
            <td>${escapeHtml(r.elemenCp)}</td>
            <td class="c b">${r.alokasiJp} JP</td>
            <td class="c">${r.semester}</td>
          </tr>`,
        )
        .join('');

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>PROGRAM TAHUNAN (PROTA) - ${escapeHtml(prota.identitas.mataPelajaran)}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 24px; line-height: 1.45; font-size: 12px; }
    .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: flex-end; }
    .btn { background: #1B365D; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 14px; padding: 32px 36px; }
    .kop { text-align: center; font-size: 14px; font-weight: 800; padding-bottom: 10px; border-bottom: 3px solid #0F172A; margin-bottom: 18px; white-space: pre-line; }
    h1 { text-align: center; font-size: 17px; font-weight: 800; margin: 0 0 18px; letter-spacing: 0.4px; }
    .sec-bar { background: #F1F5F9; border-left: 5px solid #1B365D; padding: 6px 12px; font-size: 12.5px; font-weight: 800; color: #0F172A; margin: 18px 0 8px; text-transform: uppercase; letter-spacing: 0.3px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    table.ident td { border: 1.2px solid #0F172A; padding: 7px 10px; vertical-align: top; }
    table.ident td.lbl { width: 32%; font-weight: 700; background: #F8FAFC; }
    table.grid thead { display: table-header-group; }
    table.grid th { background: #1B365D; color: #fff; border: 1.2px solid #0F172A; padding: 7px 6px; font-size: 11.5px; font-weight: 700; text-align: center; }
    table.grid td { border: 1.2px solid #0F172A; padding: 6px 7px; vertical-align: top; font-size: 11.5px; }
    table.grid td.c { text-align: center; }
    table.grid td.b { font-weight: 700; }
    table.grid td.j { text-align: justify; }
    tr.sub-row td { background: #F8FAFC; }
    tr.total-row td { font-weight: 800; background: #F1F5F9; }
    tr.sem-banner td { background: #E5E7EB; font-weight: 800; color: #0F172A; padding: 6px 10px; }
    .sig-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; margin-top: 32px; padding: 8px 16px 0; break-inside: avoid; }
    .sig-col { text-align: center; font-size: 12px; color: #0F172A; }
    .sig-space { height: 66px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #E2E8F0; font-size: 10.5px; color: #64748B; text-align: right; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar"><button class="btn" onclick="window.print()">Cetak Dokumen PROTA</button></div>
  <article class="paper">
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
          <th style="width:10%;">Sem</th>
          <th style="width:14%;">Bulan</th>
          <th style="width:14%;">Minggu Kalender</th>
          <th style="width:12%;">Tdk Efektif</th>
          <th style="width:10%;">Efektif</th>
          <th style="width:8%;">JP</th>
          <th style="width:32%;">Keterangan</th>
        </tr>
      </thead>
      <tbody>
        ${renderWeekRows('1', prota.sem1Weeks, 'Subtotal 1', prota.subtotal1)}
        ${renderWeekRows('2', prota.sem2Weeks, 'Subtotal 2', prota.subtotal2)}
        <tr class="total-row">
          <td colspan="5" style="text-align:right;padding-right:10px;">TOTAL KESELURUHAN</td>
          <td class="c">${prota.totalWeeks.jp}</td>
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
          <td class="c">${prota.totalAlokasiJp} JP</td>
          <td class="c">1 &amp; 2</td>
        </tr>
      </tbody>
    </table>

    <div class="sig-grid">
      <div class="sig-col">
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(prota.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(prota.pengesahan.nipKepalaSekolah)}</div>
      </div>
      <div class="sig-col">
        <div>${escapeHtml(prota.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(prota.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(prota.pengesahan.nipGuru)}</div>
      </div>
    </div>

    <footer>BUKUCERDAS AI &middot; Program Tahunan (PROTA)${sourceReferences.length > 0 ? ` &middot; Referensi: ${escapeHtml(sourceReferences.join(', '))}` : ''}</footer>
  </article>
</body>
</html>`;
  }

  if (docModel.atpData) {
    const { atp, sourceReferences } = docModel.atpData;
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
          <td class="c">${r.no}</td>
          <td class="c b">${escapeHtml(r.kodeTp)}</td>
          <td>${escapeHtml(r.elemenCp)}</td>
          <td class="j">${escapeHtml(r.tujuanPembelajaran)}</td>
          <td>${escapeHtml(r.materiPokok)}</td>
          <td>${escapeHtml(r.kompetensi)}</td>
          <td>${escapeHtml(r.profilPelajarPancasila)}</td>
          <td class="c b">${r.jp}</td>
        </tr>`,
      )
      .join('');

    const rekapRowsHtml = atp.rekapitulasi
      .map(
        (r) => `<tr>
          <td class="c">${r.no}</td>
          <td>${escapeHtml(r.elemenCp)}</td>
          <td class="c">${r.jumlahTp}</td>
          <td class="c">${r.jpSem1}</td>
          <td class="c">${r.jpSem2}</td>
          <td class="c b">${r.totalJp}</td>
        </tr>`,
      )
      .join('');

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>ALUR TUJUAN PEMBELAJARAN (ATP) - ${escapeHtml(atp.identitas.mataPelajaran)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 24px; line-height: 1.5; font-size: 12.5px; }
    .toolbar { max-width: 1120px; margin: 0 auto 14px; display: flex; justify-content: flex-end; }
    .btn { background: #1B365D; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 1120px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 14px; padding: 32px 36px; }
    .kop { text-align: center; font-size: 15px; font-weight: 800; padding-bottom: 10px; border-bottom: 3px solid #0F172A; margin-bottom: 18px; white-space: pre-line; }
    h2 { font-size: 13.5px; font-weight: 800; color: #0F172A; margin: 18px 0 8px; text-transform: uppercase; letter-spacing: 0.3px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    table.ident td { border: 1.2px solid #0F172A; padding: 7px 10px; vertical-align: top; }
    table.ident td.lbl { width: 20%; font-weight: 700; background: #F8FAFC; }
    table.ident td.val { width: 30%; font-weight: 600; }
    .alur-box { border: 1px solid #94A3B8; padding: 12px 14px; margin-bottom: 16px; }
    .tp-bar { background: #1B365D; color: #fff; font-weight: 700; padding: 5px 12px; font-size: 12px; }
    .tp-arrow { color: #0F172A; font-weight: 700; font-size: 13px; padding: 2px 6px; }
    table.atp-grid thead { display: table-header-group; }
    table.atp-grid th { background: #1B365D; color: #fff; border: 1.2px solid #0F172A; padding: 8px 6px; font-size: 12px; font-weight: 700; text-align: center; }
    table.atp-grid td { border: 1.2px solid #0F172A; padding: 7px 8px; vertical-align: top; font-size: 12px; }
    table.atp-grid td.c { text-align: center; }
    table.atp-grid td.b { font-weight: 700; }
    table.atp-grid td.j { text-align: justify; }
    table.atp-grid tr.total-row td { font-weight: 800; background: #F8FAFC; }
    .sig-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 36px; margin-top: 34px; padding: 8px 24px 0; break-inside: avoid; }
    .sig-col { text-align: center; font-size: 12.5px; color: #0F172A; }
    .sig-space { height: 68px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    footer { margin-top: 22px; padding-top: 8px; border-top: 1px solid #E2E8F0; font-size: 11px; color: #64748B; text-align: right; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar"><button class="btn" onclick="window.print()">Cetak Dokumen ATP</button></div>
  <article class="paper">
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
    <table class="atp-grid">
      <thead>
        <tr>
          <th style="width:4%;">No</th>
          <th style="width:8%;">Kode TP</th>
          <th style="width:12%;">Elemen CP</th>
          <th style="width:27%;">Tujuan Pembelajaran</th>
          <th style="width:15%;">Materi Pokok</th>
          <th style="width:13%;">Kompetensi</th>
          <th style="width:15%;">Profil Pelajar Pancasila</th>
          <th style="width:6%;">JP</th>
        </tr>
      </thead>
      <tbody>${tabelRowsHtml}</tbody>
    </table>

    <h2>BAGIAN D &mdash; REKAPITULASI ALOKASI WAKTU</h2>
    <table class="atp-grid">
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
          <td colspan="2" style="text-align:right;padding-right:12px;">TOTAL</td>
          <td class="c">${atp.totalRekap.jumlahTp}</td>
          <td class="c">${atp.totalRekap.jpSem1}</td>
          <td class="c">${atp.totalRekap.jpSem2}</td>
          <td class="c">${atp.totalRekap.totalJp}</td>
        </tr>
      </tbody>
    </table>

    <div class="sig-grid">
      <div class="sig-col">
        <div>Mengetahui,</div>
        <div style="font-weight:700;">Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(atp.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(atp.pengesahan.nipKepalaSekolah)}</div>
      </div>
      <div class="sig-col">
        <div>${escapeHtml(atp.pengesahan.tempatTanggal)}</div>
        <div style="font-weight:700;">Guru</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(atp.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(atp.pengesahan.nipGuru)}</div>
      </div>
    </div>

    <footer>BUKUCERDAS AI &middot; Alur Tujuan Pembelajaran (ATP)${sourceReferences.length > 0 ? ` &middot; Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</footer>
  </article>
</body>
</html>`;
  }

  if (docModel.rppData) {
    const { plan, sourceReferences } = docModel.rppData;
    const selectedSet = new Set(plan.dimensiProfilLulusan.map((d) => d.toLowerCase()));
    const dimensiCards = DIMENSI_PROFIL_LULUSAN.map((dim) => {
      const checked = selectedSet.has(dim.toLowerCase());
      return `<div class="dim-card ${checked ? 'checked' : ''}">
        <span class="chk-box">${checked ? '&#9745;' : '&#9744;'}</span>
        <span>${escapeHtml(dim)}</span>
      </div>`;
    }).join('');

    const renderList = (items: string[], ordered = false) => {
      if (!items.length) return '';
      const tag = ordered ? 'ol' : 'ul';
      return `<${tag}>${items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</${tag}>`;
    };

    return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>PERENCANAAN PEMBELAJARAN - ${escapeHtml(plan.tema)}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 24px; line-height: 1.6; font-size: 13px; }
    .toolbar { max-width: 820px; margin: 0 auto 16px; display: flex; justify-content: flex-end; }
    .btn { background: #0F52BA; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 14px; padding: 36px 40px; }
    header { text-align: center; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 18px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; }
    .theme { margin: 4px 0 0; font-size: 14px; font-weight: 600; color: #334155; }
    .sec { border: 1px solid #CBD5E1; border-radius: 8px; overflow: hidden; margin-bottom: 16px; }
    .sec-bar { background: #D9EAD3; padding: 8px 16px; font-weight: 800; font-size: 13px; border-bottom: 1px solid #CBD5E1; letter-spacing: 0.2px; }
    .sec-pad { padding: 14px 16px; }
    .row-div > div { padding: 14px 16px; border-bottom: 1px solid #CBD5E1; }
    .row-div > div:last-child { border-bottom: none; }
    table.ident { width: 100%; border-collapse: collapse; }
    table.ident td { padding: 5px 4px; border-bottom: 1px solid #F1F5F9; vertical-align: top; }
    table.ident tr:last-child td { border-bottom: none; }
    table.ident td.k { width: 32%; color: #334155; font-weight: 500; }
    table.ident td.sep { width: 16px; color: #94A3B8; }
    table.ident td.v { font-weight: 700; color: #0F172A; }
    h4 { margin: 0 0 4px; font-size: 13px; font-weight: 700; color: #0F172A; }
    p { margin: 0 0 6px; text-align: justify; }
    .italic-sub { font-style: italic; font-size: 12px; color: #475569; margin-bottom: 8px; text-align: left; }
    .prinsip-val { font-style: normal; font-weight: 700; color: #065F46; }
    .flex-between { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .src-ref { font-size: 11.5px; font-weight: 700; color: #0F52BA; white-space: nowrap; }
    .dim-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; }
    .dim-card { display: flex; align-items: flex-start; gap: 6px; border: 1px solid #CBD5E1; border-radius: 10px; padding: 8px 10px; font-size: 11.5px; color: #475569; background: #fff; }
    .dim-card.checked { border-color: #34D399; background: #ECFDF5; color: #0F172A; font-weight: 700; }
    .chk-box { color: #047857; font-size: 13px; line-height: 1.2; }
    .callout-gray { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 12px; font-size: 12px; color: #334155; margin-top: 10px; }
    .callout-sage { background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 10px; padding: 9px 12px; font-size: 12px; color: #1E293B; margin-top: 8px; }
    ul, ol { margin: 4px 0 6px 20px; padding: 0; }
    li { margin-bottom: 4px; text-align: justify; }
    .assess-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 10px 0; }
    .a-card { border-radius: 10px; padding: 11px 12px; font-size: 12px; }
    .a-as { background: #EFF6FF; border: 1px solid #BFDBFE; }
    .a-for { background: #ECFDF5; border: 1px solid #A7F3D0; }
    .a-of { background: #FFFBEB; border: 1px solid #FDE68A; }
    .a-title { font-weight: 700; font-size: 12px; margin-bottom: 2px; }
    .a-sub { font-size: 10.5px; color: #64748B; margin-bottom: 6px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .chip { border: 1px solid #E2E8F0; background: #F8FAFC; border-radius: 8px; padding: 4px 10px; font-size: 11.5px; font-weight: 500; }
    .sig-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; margin-top: 32px; padding: 8px 16px 0; break-inside: avoid; }
    .sig-col { font-size: 13px; color: #0F172A; }
    .sig-space { height: 68px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #E2E8F0; font-size: 11px; color: #64748B; text-align: right; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar"><button class="btn" onclick="window.print()">Cetak Dokumen Ini</button></div>
  <article class="paper">
    <header>
      <h1>PERENCANAAN PEMBELAJARAN</h1>
      <p class="theme" style="text-align:center;">&ldquo;${escapeHtml(plan.tema)}&rdquo;</p>
    </header>

    <section class="sec">
      <div class="sec-bar">A. &nbsp;IDENTITAS MODUL</div>
      <div class="sec-pad">
        <table class="ident">
          <tr><td class="k">Nama Sekolah</td><td class="sep">:</td><td class="v">${escapeHtml(plan.identitas.namaSekolah)}</td></tr>
          <tr><td class="k">Nama Penyusun</td><td class="sep">:</td><td class="v">${escapeHtml(plan.identitas.namaPenyusun)}</td></tr>
          <tr><td class="k">Mata Pelajaran</td><td class="sep">:</td><td class="v">${escapeHtml(plan.identitas.mataPelajaran)}</td></tr>
          <tr><td class="k">Kelas / Fase / Semester</td><td class="sep">:</td><td class="v">${escapeHtml(plan.identitas.kelasFaseSemester)}</td></tr>
          <tr><td class="k">Alokasi Waktu</td><td class="sep">:</td><td class="v">${escapeHtml(plan.identitas.alokasiWaktu)}</td></tr>
          <tr><td class="k">Tahun Pelajaran</td><td class="sep">:</td><td class="v">${escapeHtml(plan.identitas.tahunPelajaran)}</td></tr>
        </table>
      </div>
    </section>

    <section class="sec">
      <div class="sec-bar">B. &nbsp;IDENTIFIKASI</div>
      <div class="sec-pad">
        <h4>Dimensi Profil Lulusan</h4>
        <p class="italic-sub">Pilihlah dimensi profil lulusan yang akan dicapai dalam pembelajaran:</p>
        <div class="dim-grid">${dimensiCards}</div>
        ${plan.alasanPemilihanDimensi ? `<div class="callout-gray">${escapeHtml(plan.alasanPemilihanDimensi)}</div>` : ''}
      </div>
    </section>

    <section class="sec">
      <div class="sec-bar">C. &nbsp;DESAIN PEMBELAJARAN</div>
      <div class="row-div">
        <div>
          <h4>Tujuan Pembelajaran</h4>
          ${renderList(plan.desainPembelajaran.tujuanPembelajaran)}
          ${plan.desainPembelajaran.catatanSumberTujuan ? `<p class="italic-sub" style="margin:6px 0 0;">Catatan sumber: ${escapeHtml(plan.desainPembelajaran.catatanSumberTujuan)}</p>` : ''}
        </div>
        <div><h4>Praktik Pedagogis</h4><p>${escapeHtml(plan.desainPembelajaran.praktikPedagogis)}</p></div>
        <div><h4>Kemitraan Pembelajaran (opsional)</h4><p>${escapeHtml(plan.desainPembelajaran.kemitraanPembelajaran)}</p></div>
        <div><h4>Lingkungan Pembelajaran</h4><p>${escapeHtml(plan.desainPembelajaran.lingkunganPembelajaran)}</p></div>
        <div><h4>Pemanfaatan Digital (opsional)</h4><p>${escapeHtml(plan.desainPembelajaran.pemanfaatanDigital)}</p></div>
      </div>
    </section>

    <section class="sec">
      <div class="sec-bar">D. &nbsp;PENGALAMAN BELAJAR</div>
      <div class="row-div">
        <div style="background:#F8FAFC;">
          <div class="flex-between"><h4>Langkah-Langkah Pembelajaran</h4><span style="font-size:11.5px;color:#475569;">${escapeHtml(plan.pengalamanBelajar.jumlahPertemuan)}</span></div>
          <p class="italic-sub" style="margin:4px 0 0;">${escapeHtml(plan.pengalamanBelajar.gambaranUmum)}</p>
        </div>
        <div>
          <div class="flex-between">
            <div><h4>Memahami</h4><p class="italic-sub">Prinsip pembelajaran: <span class="prinsip-val">${escapeHtml(plan.pengalamanBelajar.memahami.prinsipPembelajaran.join(', '))}</span></p></div>
            ${plan.pengalamanBelajar.memahami.referensiHalaman ? `<span class="src-ref">Sumber: ${escapeHtml(plan.pengalamanBelajar.memahami.referensiHalaman)}</span>` : ''}
          </div>
          ${plan.pengalamanBelajar.memahami.deskripsiKegiatan ? `<p>${escapeHtml(plan.pengalamanBelajar.memahami.deskripsiKegiatan)}</p>` : ''}
          ${renderList(plan.pengalamanBelajar.memahami.langkahKegiatan, true)}
          ${plan.pengalamanBelajar.memahami.pengetahuanTerkait ? `<div class="callout-sage"><strong>Pengetahuan Esensial, Aplikatif &amp; Nilai Karakter:</strong> ${escapeHtml(plan.pengalamanBelajar.memahami.pengetahuanTerkait)}</div>` : ''}
        </div>
        <div>
          <div class="flex-between">
            <div><h4>Mengaplikasi</h4><p class="italic-sub">Prinsip pembelajaran: <span class="prinsip-val">${escapeHtml(plan.pengalamanBelajar.mengaplikasi.prinsipPembelajaran.join(', '))}</span></p></div>
            ${plan.pengalamanBelajar.mengaplikasi.referensiHalaman ? `<span class="src-ref">Sumber: ${escapeHtml(plan.pengalamanBelajar.mengaplikasi.referensiHalaman)}</span>` : ''}
          </div>
          ${plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan ? `<p>${escapeHtml(plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan)}</p>` : ''}
          ${renderList(plan.pengalamanBelajar.mengaplikasi.langkahKegiatan, true)}
        </div>
        <div>
          <div class="flex-between">
            <div><h4>Merefleksi</h4><p class="italic-sub">Prinsip pembelajaran: <span class="prinsip-val">${escapeHtml(plan.pengalamanBelajar.merefleksi.prinsipPembelajaran.join(', '))}</span></p></div>
            ${plan.pengalamanBelajar.merefleksi.referensiHalaman ? `<span class="src-ref">Sumber: ${escapeHtml(plan.pengalamanBelajar.merefleksi.referensiHalaman)}</span>` : ''}
          </div>
          <p style="font-weight:700;margin-top:4px;">a. Evaluasi dan pemaknaan proses, hasil tindakan/praktik nyata, serta tindak lanjut:</p>
          ${renderList(plan.pengalamanBelajar.merefleksi.evaluasiDanTindakLanjut)}
          <p style="font-weight:700;margin-top:8px;">b. Pengelolaan proses belajar secara mandiri (strategi berhasil &amp; perbaikan motivasi/kepercayaan diri):</p>
          ${renderList(plan.pengalamanBelajar.merefleksi.pengelolaanBelajarMandiri)}
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="sec-bar">E. &nbsp;Asesmen Pembelajaran</div>
      <div class="sec-pad">
        ${plan.asesmenPembelajaran.ringkasan ? `<p class="italic-sub">${escapeHtml(plan.asesmenPembelajaran.ringkasan)}</p>` : ''}
        ${plan.asesmenPembelajaran.asesmenAwal ? `<div class="callout-gray" style="margin-top:0;margin-bottom:10px;"><strong style="color:#0F172A;">Asesmen Awal Pembelajaran</strong><p style="margin:4px 0 0;">${escapeHtml(plan.asesmenPembelajaran.asesmenAwal)}</p></div>` : ''}
        <div class="assess-grid">
          <div class="a-card a-as">
            <div class="a-title" style="color:#0F52BA;">Assessment as Learning</div>
            <div class="a-sub">Asesmen sebagai pembelajaran (penilaian diri &amp; sejawat)</div>
            <div>${escapeHtml(plan.asesmenPembelajaran.assessmentAsLearning)}</div>
          </div>
          <div class="a-card a-for">
            <div class="a-title" style="color:#065F46;">Assessment for Learning</div>
            <div class="a-sub">Asesmen untuk pembelajaran (umpan balik proses)</div>
            <div>${escapeHtml(plan.asesmenPembelajaran.assessmentForLearning)}</div>
          </div>
          <div class="a-card a-of">
            <div class="a-title" style="color:#78350F;">Assessment of Learning</div>
            <div class="a-sub">Asesmen hasil pembelajaran (pencapaian &amp; tindak lanjut)</div>
            <div>${escapeHtml(plan.asesmenPembelajaran.assessmentOfLearning)}</div>
          </div>
        </div>
        ${plan.asesmenPembelajaran.teknikDanInstrumen.length > 0 ? `<div style="margin-top:8px;"><strong style="font-size:12px;">Teknik &amp; Instrumen Penilaian yang Digunakan:</strong><div class="chips">${plan.asesmenPembelajaran.teknikDanInstrumen.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</div></div>` : ''}
      </div>
    </section>

    <div class="sig-grid">
      <div class="sig-col">
        <div>Mengetahui,</div>
        <div>Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(plan.pengesahan.namaKepalaSekolah)}</div>
        <div>NIP. ${escapeHtml(plan.pengesahan.nipKepalaSekolah)}</div>
      </div>
      <div class="sig-col">
        <div>${escapeHtml(plan.pengesahan.tempatTanggal)}</div>
        <div>Guru Mata Pelajaran</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(plan.pengesahan.namaGuru)}</div>
        <div>NIP. ${escapeHtml(plan.pengesahan.nipGuru)}</div>
      </div>
    </div>

    <footer>BUKUCERDAS AI · Perencanaan Pembelajaran Mendalam${sourceReferences.length > 0 ? ` · Sumber: ${escapeHtml(sourceReferences.join(', '))}` : ''}</footer>
  </article>
</body>
</html>`;
  }

  const isSage = docModel.theme === 'rpp_sage';
  const barBg = isSage ? '#D9EAD3' : '#E8F0FE';
  const barColor = isSage ? '#111827' : '#0F52BA';

  const sectionsHtml = docModel.sections
    .map((sec) => {
      const blocksHtml = sec.blocks
        .map((b) => {
          const headingHtml = b.heading ? `<h4>${escapeHtml(b.heading)}</h4>` : '';
          const subHtml = b.sublabel ? `<p class="sub">${escapeHtml(b.sublabel)}</p>` : '';
          let bodyHtml = '';

          if (b.kind === 'kv_table' && b.rows) {
            bodyHtml = `<table class="kv">${b.rows
              .map(
                (r) =>
                  `<tr><td class="k">${escapeHtml(r.label)}</td><td class="sep">:</td><td>${escapeHtml(r.value)}</td></tr>`,
              )
              .join('')}</table>`;
          } else if (b.kind === 'checklist' && b.checklist) {
            bodyHtml = `<div class="checks">${b.checklist
              .map(
                (c) =>
                  `<div class="chk ${c.checked ? 'on' : ''}">${c.checked ? '&#9745;' : '&#9744;'} ${escapeHtml(c.label)}</div>`,
              )
              .join('')}</div>`;
          } else if (b.kind === 'answer_box') {
            bodyHtml = `${b.text ? `<p>${escapeHtml(b.text)}</p>` : ''}<div class="ans-box">${escapeHtml((b.items ?? []).join('\n')).replace(/\n/g, '<br/>')}</div>`;
          } else if (b.kind === 'callout') {
            bodyHtml = `<div class="callout">${escapeHtml(b.text ?? '').replace(/\n/g, '<br/>')}</div>`;
          } else {
            const pHtml = b.text
              ? `<p>${escapeHtml(b.text).replace(/\n/g, '<br/>')}</p>`
              : '';
            const listHtml =
              b.items && b.items.length > 0
                ? b.kind === 'numbered'
                  ? `<ol>${b.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ol>`
                  : `<ul>${b.items.map((it) => `<li>${escapeHtml(it)}</li>`).join('')}</ul>`
                : '';
            bodyHtml = `${pHtml}${listHtml}`;
          }

          return `<div class="blk">${headingHtml}${subHtml}${bodyHtml}</div>`;
        })
        .join('');

      return `<section class="sec"><div class="sec-bar">${escapeHtml(sec.title)}</div><div class="sec-body">${blocksHtml}</div></section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docModel.documentTitle)} - BUKUCERDAS AI</title>
  <style>
    @page { size: A4; margin: 15mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif; color: #0F172A; background: #F1F5F9; margin: 0; padding: 24px; line-height: 1.55; font-size: 13px; }
    .toolbar { max-width: 820px; margin: 0 auto 16px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn { background: #0F52BA; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    .paper { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 12px; padding: 36px 40px; }
    header { text-align: ${isSage ? 'center' : 'left'}; border-bottom: 2px solid ${barColor}; padding-bottom: 12px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 19px; color: ${barColor}; }
    .subtitle { margin: 4px 0 0; font-size: 14px; color: #334155; font-weight: 600; }
    .meta { margin: 4px 0 0; font-size: 11.5px; color: #64748B; }
    .sec { border: 1px solid #94A3B8; border-radius: 6px; overflow: hidden; margin-bottom: 14px; break-inside: avoid-page; }
    .sec-bar { background: ${barBg}; color: ${barColor}; font-weight: 800; padding: 7px 14px; font-size: 12.5px; border-bottom: 1px solid #94A3B8; }
    .sec-body { padding: 12px 16px; }
    .blk { margin-bottom: 12px; }
    .blk:last-child { margin-bottom: 0; }
    h4 { margin: 0 0 4px; font-size: 13px; color: #0F172A; }
    p { margin: 0 0 6px; }
    p.sub { font-size: 11.5px; font-style: italic; color: #475569; margin-bottom: 6px; }
    ul, ol { margin: 4px 0 6px 20px; padding: 0; }
    li { margin-bottom: 4px; }
    table.kv { width: 100%; border-collapse: collapse; }
    table.kv td { padding: 3px 4px; vertical-align: top; }
    table.kv td.k { width: 32%; font-weight: 600; color: #334155; }
    table.kv td.sep { width: 14px; color: #64748B; }
    .checks { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px 14px; margin-top: 6px; }
    .chk { font-size: 12.5px; color: #475569; }
    .chk.on { font-weight: 700; color: #065F46; }
    .callout { background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px 12px; }
    .ans-box { min-height: 54px; border: 1px dashed #94A3B8; border-radius: 8px; padding: 10px 12px; background: #F8FAFC; margin-top: 6px; font-style: italic; color: #334155; }
    footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #CBD5E1; font-size: 11px; color: #64748B; text-align: right; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .paper { border: none; border-radius: 0; padding: 0; max-width: 100%; }
      .sec-bar { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Cetak Dokumen Ini</button>
  </div>
  <div class="paper">
    <header>
      <h1>${escapeHtml(docModel.documentTitle)}</h1>
      ${docModel.subtitle ? `<p class="subtitle">${escapeHtml(docModel.subtitle)}</p>` : ''}
      ${docModel.metaLine ? `<p class="meta">${escapeHtml(docModel.metaLine)}</p>` : ''}
    </header>
    ${sectionsHtml}
    <footer>${escapeHtml(docModel.footerNote || 'BUKUCERDAS AI')}</footer>
  </div>
</body>
</html>`;
}
