import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import {
  buildAnalisisCpDocHtml,
  buildAtpDocHtml,
  buildLessonPlanDocHtml,
  buildPresentationHtml,
  buildProsemDocHtml,
  buildProtaDocHtml,
  buildTujuanPembelajaranDocHtml,
  buildWhatsAppShareUrl,
  checkWordScrambleAnswer,
  computeDashboardMetrics,
  escapeHtml,
  formatFileSize,
  gradeQuizAttempt,
  isValidFirestoreId,
  normalizeAnalisisCpContent,
  normalizeAtpContent,
  normalizeLessonPlanContent,
  normalizeProsemContent,
  normalizeProtaContent,
  normalizeTujuanPembelajaranContent,
  sanitizeTextForBlueprint,
  scrambleWordDeterministic,
  validatePdfUpload,
} from './eduLogic';
import {
  buildAnalisisCpPrintableDoc,
  buildAtpPrintableDoc,
  buildLkpdPrintableDoc,
  buildMediaPrintableDoc,
  buildProsemPrintableDoc,
  buildProtaPrintableDoc,
  buildQuestionsPrintableDoc,
  buildRppPrintableDoc,
  buildStandalonePrintHtml,
  buildTujuanPembelajaranPrintableDoc,
  generatePrintablePdfBytes,
  sanitizePdfWinAnsi,
} from './pdfPrintEngine';
import type {
  AnalisisCpContent,
  AtpContent,
  LessonPlanContent,
  ProsemContent,
  ProtaContent,
  QuizQuestionItem,
  TujuanPembelajaranContent,
} from '../types';

test('validatePdfUpload rejects non-PDF, empty, and oversized files', () => {
  assert.equal(validatePdfUpload('buku.docx', 'application/msword', 1024, 20).valid, false);
  assert.equal(validatePdfUpload('kosong.pdf', 'application/pdf', 0, 20).valid, false);
  assert.equal(
    validatePdfUpload('besar.pdf', 'application/pdf', 25 * 1024 * 1024, 20).valid,
    false,
  );
  assert.equal(
    validatePdfUpload('ipas-kelas5.pdf', 'application/pdf', 4 * 1024 * 1024, 20).valid,
    true,
  );
});

test('formatFileSize formats bytes, KB, and MB accurately', () => {
  assert.equal(formatFileSize(500), '500 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(3 * 1024 * 1024), '3.00 MB');
});

test('isValidFirestoreId and sanitizeTextForBlueprint enforce schema boundaries', () => {
  assert.equal(isValidFirestoreId('book_123-abc'), true);
  assert.equal(isValidFirestoreId('bad/id$!'), false);
  assert.equal(sanitizeTextForBlueprint('  Halo   dunia  ', 50), 'Halo dunia');
  assert.equal(sanitizeTextForBlueprint('abcdefghij', 5).length, 5);
});

test('gradeQuizAttempt grades PG, Benar/Salah, Isian Singkat, Menjodohkan, and HOTS accurately', () => {
  const questions: QuizQuestionItem[] = [
    {
      id: 'q1',
      type: 'pilihan_ganda',
      cognitiveLevel: 'C2',
      difficulty: 'mudah',
      question: 'Sifat cahaya yang membuat bayangan terbentuk adalah?',
      options: ['Merambat lurus', 'Membelok', 'Menyerap', 'Memudar'],
      correctAnswer: 'Merambat lurus',
      explanation: 'Cahaya merambat lurus.',
      sourceMaterial: 'Sifat Cahaya',
      sourcePage: 'Hal. 4',
    },
    {
      id: 'q2',
      type: 'benar_salah',
      cognitiveLevel: 'C1',
      difficulty: 'mudah',
      question: 'Bunyi dapat merambat di ruang hampa.',
      options: ['Benar', 'Salah'],
      correctAnswer: 'Salah',
      explanation: 'Bunyi memerlukan medium.',
      sourceMaterial: 'Sifat Bunyi',
      sourcePage: 'Hal. 12',
    },
    {
      id: 'q3',
      type: 'isian_singkat',
      cognitiveLevel: 'C2',
      difficulty: 'sedang',
      question: 'Tumbuhan hijau berperan sebagai ... dalam ekosistem.',
      correctAnswer: 'produsen',
      explanation: 'Tumbuhan membuat makanan sendiri.',
      sourceMaterial: 'Rantai Makanan',
      sourcePage: 'Hal. 45',
    },
    {
      id: 'q4',
      type: 'hots',
      cognitiveLevel: 'C5',
      difficulty: 'hots',
      question: 'Mengapa berkurangnya populasi ular dapat mengganggu keseimbangan sawah?',
      correctAnswer: 'Populasi tikus meningkat pesat sehingga merusak tanaman padi',
      explanation: 'Ular adalah predator tikus.',
      sourceMaterial: 'Keseimbangan Ekosistem',
      sourcePage: 'Hal. 52',
    },
  ];

  const result = gradeQuizAttempt(questions, {
    q1: 'Merambat lurus',
    q2: 'Salah',
    q3: 'Produsen',
    q4: 'Karena populasi tikus meningkat drastis dan merusak tanaman padi di sawah.',
  });

  assert.equal(result.score, 100);
  assert.equal(result.correctAnswers, 4);
  assert.equal(result.predikat, 'Sangat Baik');

  const partial = gradeQuizAttempt(questions, {
    q1: 'Merambat lurus',
    q2: 'Benar',
    q3: 'konsumen',
    q4: 'tidak tahu',
  });
  assert.equal(partial.score, 25);
  assert.equal(partial.correctAnswers, 1);
  assert.equal(partial.predikat, 'Perlu Pendampingan');
});

test('computeDashboardMetrics calculates KPI totals and average student score', () => {
  const metrics = computeDashboardMetrics(
    [
      {
        bookId: 'b1',
        userId: 'u1',
        title: 'IPAS 5',
        subject: 'IPAS',
        grade: 'Kelas 5 SD',
        phase: 'Fase C',
        fileName: 'ipas.pdf',
        fileSize: 120000,
        fileUrl: '',
        totalPages: 120,
        analysisStatus: 'completed',
        tableOfContents: [],
        createdAt: '2026-01-01T00:00:00Z',
      },
    ],
    [
      {
        chapterId: 'c1',
        bookId: 'b1',
        userId: 'u1',
        chapterNumber: 1,
        title: 'Bab 1',
        summary: 'Ringkasan',
        learningObjectives: [],
        subchapters: [],
        keyConcepts: [],
        exampleProblems: [],
        practiceExercises: [],
        tablesAndIllustrations: [],
        sourcePages: 'Hal. 1-10',
        createdAt: '2026-01-01T00:00:00Z',
      },
    ],
    [
      {
        mediaId: 'm1',
        bookId: 'b1',
        chapterId: 'c1',
        userId: 'u1',
        mediaType: 'materi',
        title: 'Materi 1',
        content: {},
        sourceReferences: ['Hal. 1'],
        isShared: false,
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        mediaId: 'm2',
        bookId: 'b1',
        chapterId: 'c1',
        userId: 'u1',
        mediaType: 'kuis',
        title: 'Kuis 1',
        content: {},
        sourceReferences: ['Hal. 2'],
        isShared: false,
        createdAt: '2026-01-01T00:00:00Z',
      },
    ],
    [],
    [
      {
        resultId: 'r1',
        userId: 'u1',
        studentName: 'Budi',
        quizId: 'q1',
        bookId: 'b1',
        chapterId: 'c1',
        score: 80,
        totalQuestions: 5,
        correctAnswers: 4,
        completedAt: '2026-01-01T00:00:00Z',
      },
      {
        resultId: 'r2',
        userId: 'u1',
        studentName: 'Siti',
        quizId: 'q1',
        bookId: 'b1',
        chapterId: 'c1',
        score: 100,
        totalQuestions: 5,
        correctAnswers: 5,
        completedAt: '2026-01-01T00:00:00Z',
      },
    ],
  );

  assert.equal(metrics.totalBooks, 1);
  assert.equal(metrics.totalMaterials, 2);
  assert.equal(metrics.totalMedia, 2);
  assert.equal(metrics.totalQuizzes, 1);
  assert.equal(metrics.averageStudentScore, 90);
});

test('word scramble and safe export helpers prevent XSS and validate answers', () => {
  const scrambled = scrambleWordDeterministic('EKOSISTEM');
  assert.notEqual(scrambled, 'EKOSISTEM');
  assert.equal(scrambled.length, 'EKOSISTEM'.length);
  assert.equal(checkWordScrambleAnswer('ekosistem', 'EKOSISTEM'), true);

  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  const waUrl = buildWhatsAppShareUrl('Materi IPAS', 'Ringkasan', 'javascript:alert(1)');
  assert.equal(waUrl.startsWith('https://wa.me/?text='), true);
  assert.equal(waUrl.includes('javascript'), false);

  const html = buildPresentationHtml(
    {
      deckTitle: 'Bab 1 <img onerror=alert(1)>',
      targetAudience: 'Kelas 5 SD',
      slides: [
        {
          slideNumber: 1,
          category: 'pembuka',
          title: 'Slide 1',
          bullets: ['Poin A'],
          visualHint: 'Ilustrasi',
          teacherNotes: 'Catatan',
          sourcePage: 'Hal. 2',
        },
      ],
    },
    'Buku IPAS',
  );
  assert.equal(html.includes('<img onerror'), false);
  assert.equal(html.includes('&lt;img onerror=alert(1)&gt;'), true);
});

test('normalizeLessonPlanContent and buildLessonPlanDocHtml support Deep Learning format A-E and legacy fallback', () => {
  const deepLearningPlan: LessonPlanContent = {
    tema: 'Sifat Cahaya & <script>alert(1)</script>',
    identitas: {
      namaSekolah: 'SDN Nusantara 01',
      namaPenyusun: 'Ibu Sari, S.Pd.',
      mataPelajaran: 'IPAS',
      kelasFaseSemester: 'Kelas V / Fase C / Semester 1',
      alokasiWaktu: '2 x 35 menit',
      tahunPelajaran: '2025/2026',
    },
    identifikasi: {
      dimensiProfilLulusan: ['Penalaran Kritis', 'Kolaborasi', 'Kreativitas'],
    },
    desainPembelajaran: {
      tujuanPembelajaran: ['Mengidentifikasi sifat-sifat cahaya melalui percobaan sederhana.'],
      catatanSumberTujuan: 'Diambil langsung dari Bab 1 Hal. 2.',
      praktikPedagogis: 'Pembelajaran Berbasis Inkuiri dan Eksperimen.',
      kemitraanPembelajaran: 'Kolaborasi bersama orang tua di rumah.',
      lingkunganPembelajaran: 'Kelas inklusif yang saling memuliakan.',
      pemanfaatanDigital: 'Media interaktif BUKUCERDAS AI.',
    },
    pengalamanBelajar: {
      gambaranUmum: 'Peserta didik aktif memahami, mengaplikasi, dan merefleksi.',
      jumlahPertemuan: '1 Pertemuan',
      memahami: {
        prinsipPembelajaran: ['Berkesadaran', 'Bermakna'],
        deskripsiKegiatan: 'Eksplorasi sifat cahaya.',
        langkahKegiatan: ['Mengamati sinar matahari masuk celah jendela.'],
        pengetahuanTerkait: 'Sifat cahaya merambat lurus dan dibiaskan.',
        referensiHalaman: 'Hal. 2',
      },
      mengaplikasi: {
        prinsipPembelajaran: ['Bermakna', 'Menggembirakan'],
        deskripsiKegiatan: 'Percobaan pensil dalam gelas air.',
        langkahKegiatan: ['Melakukan percobaan pembiasan bersama kelompok.'],
        referensiHalaman: 'Hal. 2',
      },
      merefleksi: {
        prinsipPembelajaran: ['Berkesadaran'],
        evaluasiDanTindakLanjut: ['Menyimpulkan hasil percobaan cahaya.'],
        pengelolaanBelajarMandiri: ['Mencatat strategi belajar yang efektif.'],
        referensiHalaman: 'Hal. 2-3',
      },
    },
    asesmenPembelajaran: {
      ringkasan: 'Penilaian awal, proses, dan akhir.',
      asesmenAwal: 'Pertanyaan pemantik lisan.',
      assessmentAsLearning: 'Penilaian diri dan penilaian sejawat.',
      assessmentForLearning: 'Observasi dan umpan balik proses percobaan.',
      assessmentOfLearning: 'Tes tertulis akhir bab dan tindak lanjut.',
      teknikDanInstrumen: ['Observasi', 'Penilaian Diri', 'Tes Tertulis'],
    },
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Desember 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  };

  const normalized = normalizeLessonPlanContent(deepLearningPlan);
  assert.equal(normalized.identitas.namaSekolah, 'SDN Nusantara 01');
  assert.deepEqual(normalized.dimensiProfilLulusan, ['Penalaran Kritis', 'Kolaborasi', 'Kreativitas']);
  assert.equal(normalized.pengesahan.namaKepalaSekolah, 'Drs. Ahmad Fauzi, M.Pd.');
  assert.equal(normalized.pengesahan.nipKepalaSekolah, '197204101998021001');
  assert.equal(normalized.pengesahan.namaGuru, 'Ibu Sari, S.Pd.');
  assert.equal(normalized.pengesahan.nipGuru, '198905122015032001');
  assert.equal(normalized.pengesahan.tempatTanggal, 'Jakarta, 14 Desember 2026');

  const docHtml = buildLessonPlanDocHtml(normalized, ['Hal. 2-3']);
  assert.equal(docHtml.includes('PERENCANAAN PEMBELAJARAN'), true);
  assert.equal(docHtml.includes('IDENTITAS MODUL'), true);
  assert.equal(docHtml.includes('IDENTIFIKASI'), true);
  assert.equal(docHtml.includes('DESAIN PEMBELAJARAN'), true);
  assert.equal(docHtml.includes('PENGALAMAN BELAJAR'), true);
  assert.equal(docHtml.includes('Asesmen Pembelajaran'), true);
  assert.equal(docHtml.includes('Assessment as Learning'), true);
  assert.equal(docHtml.includes('Assessment for Learning'), true);
  assert.equal(docHtml.includes('Assessment of Learning'), true);
  assert.equal(docHtml.includes('Kepala Sekolah'), true);
  assert.equal(docHtml.includes('Guru Mata Pelajaran'), true);
  assert.equal(docHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(docHtml.includes('197204101998021001'), true);
  assert.equal(docHtml.includes('198905122015032001'), true);
  assert.equal(docHtml.includes('Jakarta, 14 Desember 2026'), true);
  assert.equal(docHtml.includes('&#9745;'), true);
  assert.equal(docHtml.includes('&#9744;'), true);
  assert.equal(docHtml.includes('<script>alert(1)</script>'), false);

  // Legacy RPP backward compatibility
  const legacyPlan: LessonPlanContent = {
    identitas: {
      satuanPendidikan: 'SD Negeri 02',
      mataPelajaran: 'IPAS',
      kelasFase: 'Kelas V / Fase C',
      materiPokok: 'Bab 2: Ekosistem',
      alokasiWaktu: '2 x 35 menit',
    },
    tujuanPembelajaran: ['Menganalisis rantai makanan.'],
    kegiatanPendahuluan: [{ langkah: 'Apersepsi ekosistem sawah.', durasi: '10 menit' }],
    kegiatanInti: [
      { fase: 'Eksplorasi', aktivitas: 'Membaca diagram rantai makanan.', durasi: '20 menit', referensiHalaman: 'Hal. 4' },
      { fase: 'Aplikasi', aktivitas: 'Membuat bagan jaring makanan.', durasi: '25 menit', referensiHalaman: 'Hal. 5' },
    ],
    kegiatanPenutup: [{ langkah: 'Refleksi hasil belajar.', durasi: '15 menit' }],
    asesmen: { formatif: 'Observasi diskusi', sumatif: 'Kuis bab', instrumen: 'Rubrik' },
    refleksiGuru: ['Mencatat pemahaman siswa.'],
  };
  const legacyNormalized = normalizeLessonPlanContent(legacyPlan);
  assert.equal(legacyNormalized.tema, 'Bab 2: Ekosistem');
  assert.equal(legacyNormalized.desainPembelajaran.tujuanPembelajaran[0], 'Menganalisis rantai makanan.');
  assert.equal(legacyNormalized.pengalamanBelajar.memahami.langkahKegiatan.length, 2);
  assert.equal(legacyNormalized.pengalamanBelajar.mengaplikasi.langkahKegiatan.length, 1);
  assert.equal(legacyNormalized.asesmenPembelajaran.assessmentForLearning, 'Observasi diskusi');
  assert.equal(legacyNormalized.pengesahan.namaGuru, 'Guru Mata Pelajaran');
});

test('pdfPrintEngine builds valid binary A4 PDFs and safe standalone print HTML for RPP, LKPD, Soal, and Media', async () => {
  assert.equal(sanitizePdfWinAnsi('Halo “Dunia” — ☑ • → 🚀'), 'Halo "Dunia" - [V] - ->');

  const rppNormalized = normalizeLessonPlanContent({
    tema: 'Bab 1: Melihat karena Cahaya',
    identitas: {
      namaSekolah: 'SDN Merdeka 01',
      namaPenyusun: 'Ibu Sari, S.Pd.',
      mataPelajaran: 'IPAS',
      kelasFaseSemester: 'Kelas V / Fase C / Semester 1',
      alokasiWaktu: '2 x 35 menit',
      tahunPelajaran: '2025/2026',
    },
    identifikasi: { dimensiProfilLulusan: ['Penalaran Kritis', 'Kolaborasi'] },
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Desember 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  });
  const rppDoc = buildRppPrintableDoc(rppNormalized, ['Hal. 2-3']);
  assert.equal(Boolean(rppDoc.rppData), true);
  const rppBytes = await generatePrintablePdfBytes(rppDoc);
  const rppHeader = Buffer.from(rppBytes.subarray(0, 5)).toString('ascii');
  assert.equal(rppHeader, '%PDF-');
  const loadedRpp = await PDFDocument.load(rppBytes);
  assert.equal(loadedRpp.getPageCount() >= 1, true);

  const rppPrintHtml = buildStandalonePrintHtml(rppDoc);
  assert.equal(rppPrintHtml.includes('dim-grid'), true);
  assert.equal(rppPrintHtml.includes('assess-grid'), true);
  assert.equal(rppPrintHtml.includes('sig-grid'), true);
  assert.equal(rppPrintHtml.includes('Kepala Sekolah'), true);
  assert.equal(rppPrintHtml.includes('Guru Mata Pelajaran'), true);
  assert.equal(rppPrintHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(rppPrintHtml.includes('198905122015032001'), true);
  assert.equal(rppPrintHtml.includes('Jakarta, 14 Desember 2026'), true);

  const lkpdDoc = buildLkpdPrintableDoc(
    {
      title: 'Eksperimen Cahaya',
      subject: 'IPAS',
      grade: 'Kelas V',
      petunjukPengerjaan: ['Siapkan gelas dan pensil'],
      tujuanAktivitas: ['Mengamati pembiasan cahaya'],
      pertanyaanPemantik: ['Mengapa pensil terlihat patah?'],
      kegiatanEksplorasi: [
        {
          langkah: 1,
          judul: 'Amati Gelas Air',
          instruksi: 'Masukkan pensil ke gelas berisi air.',
          ruangJawaban: 'Catat hasil pengamatan',
          referensiHalaman: 'Hal. 2',
        },
      ],
      aktivitasKelompok: {
        judul: 'Diskusi Kelompok',
        mode: 'Kelompok',
        tugas: 'Bandingkan hasil pengamatan.',
        produkDiharapkan: 'Laporan singkat',
      },
      refleksiSiswa: ['Apa yang kamu pelajari hari ini?'],
      rubrikPenilaian: [
        {
          kriteria: 'Ketepatan pengamatan',
          sangatBaik: 'Sangat lengkap',
          baik: 'Lengkap',
          perluBimbingan: 'Perlu bantuan',
        },
      ],
    },
    { studentName: 'Budi Santoso', answers: { 1: 'Pensil tampak bengkok karena pembiasan.' } },
  );
  const lkpdBytes = await generatePrintablePdfBytes(lkpdDoc);
  assert.equal((await PDFDocument.load(lkpdBytes)).getPageCount() >= 1, true);
  const lkpdHtml = buildStandalonePrintHtml(lkpdDoc);
  assert.equal(lkpdHtml.includes('Budi Santoso'), true);
  assert.equal(lkpdHtml.includes('Pensil tampak bengkok karena pembiasan.'), true);

  const quizDocWithoutKeys = buildQuestionsPrintableDoc(
    {
      quizId: 'q1',
      bookId: 'b1',
      chapterId: 'c1',
      userId: 'u1',
      title: 'Latihan Bab 1 <script>x</script>',
      difficulty: 'sedang',
      cognitiveLevel: 'C2 Memahami',
      questions: [
        {
          id: 's1',
          type: 'pilihan_ganda',
          cognitiveLevel: 'C2',
          difficulty: 'mudah',
          question: 'Cahaya merambat secara?',
          options: ['Lurus', 'Melingkar'],
          correctAnswer: 'Lurus',
          explanation: 'Sifat cahaya merambat lurus.',
          sourceMaterial: 'Sifat Cahaya',
          sourcePage: 'Hal. 2',
        },
      ],
      answerKeys: ['Lurus'],
      explanations: ['Sifat cahaya merambat lurus.'],
      sourceReferences: ['Hal. 2'],
      createdAt: '2026-01-01T00:00:00Z',
    },
    false,
  );
  const quizHtml = buildStandalonePrintHtml(quizDocWithoutKeys);
  assert.equal(quizHtml.includes('Kunci Jawaban:'), false);
  assert.equal(quizHtml.includes('<script>x</script>'), false);

  const mediaDoc = buildMediaPrintableDoc(
    {
      mediaId: 'm1',
      bookId: 'b1',
      chapterId: 'c1',
      userId: 'u1',
      mediaType: 'materi',
      title: 'Materi Cahaya',
      content: {
        judul: 'Sifat Cahaya',
        tujuanPembelajaran: ['Memahami sifat cahaya'],
        penjelasanMateri: [
          {
            subjudul: 'Merambat Lurus',
            isiDariBuku: 'Cahaya merambat lurus.',
            penjelasanTambahanAi: 'Contohnya senter di ruang gelap.',
            referensiHalaman: 'Hal. 2',
          },
        ],
        poinPenting: ['Merambat lurus'],
        contohKehidupanSehariHari: [],
        ilustrasiPendukung: { judul: 'Cahaya', deskripsiVisual: 'Sinar', labelKonsep: [] },
        rangkuman: 'Cahaya memiliki 5 sifat.',
        refleksiPembelajaran: ['Apa contoh sifat cahaya di rumah?'],
      },
      sourceReferences: ['Hal. 2'],
      isShared: false,
      createdAt: '2026-01-01T00:00:00Z',
    },
    'Buku IPAS',
  );
  const mediaBytes = await generatePrintablePdfBytes(mediaDoc);
  assert.equal((await PDFDocument.load(mediaBytes)).getPageCount() >= 1, true);
});

test('ATP normalization, Elemen CP JP totals, Word (.doc), HTML, and Landscape A4 PDF work accurately', async () => {
  const sampleAtp: AtpContent = {
    kop: 'DINAS PENDIDIKAN — SDN MERDEKA 01',
    identitas: {
      satuanPendidikan: 'SDN Merdeka 01',
      mataPelajaran: 'IPAS',
      faseKelas: 'Fase C / Kelas V',
      tahunPelajaran: '2025/2026',
      namaGuru: 'Ibu Sari, S.Pd.',
    },
    tabelAtp: [
      {
        kodeTp: 'TP 1.1',
        elemenCp: 'Pemahaman IPAS',
        tujuanPembelajaran: 'Mengidentifikasi sifat cahaya <script>x</script> melalui percobaan.',
        materiPokok: 'Sifat-Sifat Cahaya',
        kompetensi: 'Identifikasi, Analisis',
        profilPelajarPancasila: 'Bernalar Kritis, Kreatif',
        jp: 6,
        semester: 1,
        referensiHalaman: 'Hal. 2',
      },
      {
        kodeTp: 'TP 1.2',
        elemenCp: 'Keterampilan Proses',
        tujuanPembelajaran: 'Mendemonstrasikan perambatan bunyi pada berbagai medium.',
        materiPokok: 'Sifat Bunyi',
        kompetensi: 'Eksperimen, Komunikasi',
        profilPelajarPancasila: 'Mandiri, Gotong Royong',
        jp: 4,
        semester: 1,
        referensiHalaman: 'Hal. 3',
      },
      {
        kodeTp: 'TP 2.1',
        elemenCp: 'Pemahaman IPAS',
        tujuanPembelajaran: 'Menganalisis rantai makanan dan keseimbangan ekosistem sawah.',
        materiPokok: 'Harmoni Ekosistem',
        kompetensi: 'Analisis, Evaluasi',
        profilPelajarPancasila: 'Bernalar Kritis, Peduli Lingkungan',
        jp: 8,
        semester: 2,
        referensiHalaman: 'Hal. 4-5',
      },
    ],
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Desember 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  };

  const normalized = normalizeAtpContent(sampleAtp, 'IPAS');
  assert.equal(normalized.identitas.alokasiWaktu, '18 JP');
  assert.equal(normalized.alurUrutan.length, 3);
  assert.equal(normalized.rekapitulasi.length, 2);
  assert.deepEqual(normalized.rekapitulasi[0], {
    no: 1,
    elemenCp: 'Pemahaman IPAS',
    jumlahTp: 2,
    jpSem1: 6,
    jpSem2: 8,
    totalJp: 14,
  });
  assert.deepEqual(normalized.rekapitulasi[1], {
    no: 2,
    elemenCp: 'Keterampilan Proses',
    jumlahTp: 1,
    jpSem1: 4,
    jpSem2: 0,
    totalJp: 4,
  });
  assert.deepEqual(normalized.totalRekap, {
    jumlahTp: 3,
    jpSem1: 10,
    jpSem2: 8,
    totalJp: 18,
  });

  const docHtml = buildAtpDocHtml(normalized, ['Hal. 2-5']);
  assert.equal(docHtml.includes('BAGIAN A'), true);
  assert.equal(docHtml.includes('BAGIAN B'), true);
  assert.equal(docHtml.includes('BAGIAN C'), true);
  assert.equal(docHtml.includes('BAGIAN D'), true);
  assert.equal(docHtml.includes('TOTAL'), true);
  assert.equal(docHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(docHtml.includes('198905122015032001'), true);
  assert.equal(docHtml.includes('<script>x</script>'), false);

  const printable = buildAtpPrintableDoc(normalized, ['Hal. 2-5']);
  assert.equal(Boolean(printable.atpData), true);

  const printHtml = buildStandalonePrintHtml(printable);
  assert.equal(printHtml.includes('A4 landscape'), true);
  assert.equal(printHtml.includes('BAGIAN D'), true);
  assert.equal(printHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);

  const pdfBytes = await generatePrintablePdfBytes(printable);
  assert.equal(Buffer.from(pdfBytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(pdfBytes);
  assert.equal(loaded.getPageCount() >= 1, true);
  const firstPage = loaded.getPage(0);
  // Landscape A4: width > height
  assert.equal(firstPage.getWidth() > firstPage.getHeight(), true);
});

test('PROTA normalization, Minggu Efektif subtotals, Word (.doc), HTML, and Portrait A4 PDF work accurately', async () => {
  const sampleProta: ProtaContent = {
    kop: 'PEMERINTAH PROVINSI DKI JAKARTA — SDN MERDEKA 01',
    identitas: {
      satuanPendidikan: 'SDN Merdeka 01',
      mataPelajaran: 'IPAS',
      faseKelas: 'Fase C / Kelas V',
      tahunPelajaran: '2025/2026',
      jpPerMinggu: 4,
    },
    distribusiMinggu: [
      { semester: 1, bulan: 'Juli', mingguKalender: 4, tidakEfektif: 2, keterangan: 'MPLS' },
      { semester: 1, bulan: 'Agustus', mingguKalender: 4, tidakEfektif: 0, keterangan: 'KBM Efektif' },
    ],
    rencanaProgram: [
      {
        kodeTp: 'TP 1.1',
        tujuanPembelajaran: 'Mengidentifikasi sifat cahaya <script>x</script> dari buku.',
        materiPokok: 'Sifat-Sifat Cahaya',
        elemenCp: 'Pemahaman IPAS',
        alokasiJp: 12,
        semester: 1,
        referensiHalaman: 'Hal. 2',
      },
      {
        kodeTp: 'TP 1.2',
        tujuanPembelajaran: 'Menjelaskan perambatan bunyi pada medium.',
        materiPokok: 'Sifat Bunyi',
        elemenCp: 'Keterampilan Proses',
        alokasiJp: 10,
        semester: 1,
        referensiHalaman: 'Hal. 3',
      },
      {
        kodeTp: 'TP 2.1',
        tujuanPembelajaran: 'Menganalisis rantai makanan pada ekosistem sawah.',
        materiPokok: 'Harmoni dalam Ekosistem',
        elemenCp: 'Pemahaman IPAS',
        alokasiJp: 14,
        semester: 2,
        referensiHalaman: 'Hal. 4-5',
      },
    ],
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Desember 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  };

  const normalized = normalizeProtaContent(sampleProta, 'IPAS');
  assert.equal(normalized.sem1Weeks.length, 6);
  assert.equal(normalized.sem2Weeks.length, 6);
  // Juli: 4 - 2 = 2 efektif * 4 JP = 8 JP
  assert.equal(normalized.sem1Weeks[0].efektif, 2);
  assert.equal(normalized.sem1Weeks[0].jp, 8);
  assert.equal(normalized.totalWeeks.efektif, normalized.subtotal1.efektif + normalized.subtotal2.efektif);
  assert.equal(normalized.totalWeeks.jp, normalized.totalWeeks.efektif * 4);
  assert.equal(normalized.sem1Plans.length, 2);
  assert.equal(normalized.sem2Plans.length, 1);
  assert.equal(normalized.sem2Plans[0].no, 3);
  assert.equal(normalized.totalAlokasiJp, 36);
  assert.equal(normalized.identitas.alokasiWaktu, '36 JP (4 JP / Minggu)');

  const docHtml = buildProtaDocHtml(normalized, ['Hal. 2-5']);
  assert.equal(docHtml.includes('PROGRAM TAHUNAN (PROTA)'), true);
  assert.equal(docHtml.includes('BAGIAN A'), true);
  assert.equal(docHtml.includes('BAGIAN B'), true);
  assert.equal(docHtml.includes('BAGIAN C'), true);
  assert.equal(docHtml.includes('Subtotal 1'), true);
  assert.equal(docHtml.includes('Subtotal 2'), true);
  assert.equal(docHtml.includes('TOTAL KESELURUHAN'), true);
  assert.equal(docHtml.includes('SEMESTER 1'), true);
  assert.equal(docHtml.includes('SEMESTER 2'), true);
  assert.equal(docHtml.includes('TOTAL ALOKASI WAKTU'), true);
  assert.equal(docHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(docHtml.includes('<script>x</script>'), false);

  const printable = buildProtaPrintableDoc(normalized, ['Hal. 2-5']);
  assert.equal(Boolean(printable.protaData), true);

  const printHtml = buildStandalonePrintHtml(printable);
  assert.equal(printHtml.includes('A4 portrait'), true);
  assert.equal(printHtml.includes('TOTAL KESELURUHAN'), true);
  assert.equal(printHtml.includes('TOTAL ALOKASI WAKTU'), true);

  const pdfBytes = await generatePrintablePdfBytes(printable);
  assert.equal(Buffer.from(pdfBytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(pdfBytes);
  assert.equal(loaded.getPageCount() >= 1, true);
  const firstPage = loaded.getPage(0);
  // Portrait A4: height > width
  assert.equal(firstPage.getHeight() > firstPage.getWidth(), true);
});

test('PROSEM normalization, Sem 1 & 2 weekly matrix, Word (.doc), HTML, and Landscape A4 PDF work accurately', async () => {
  const sampleProsem: ProsemContent = {
    kop: 'PEMERINTAH PROVINSI DKI JAKARTA — SDN MERDEKA 01',
    identitas: {
      mataPelajaran: 'IPAS',
      faseKelas: 'Fase C / Kelas V',
      guruPengampu: 'Ibu Sari, S.Pd.',
      semester: 1,
      tahunPelajaran: '2026/2027',
    },
    daftarMateri: [
      {
        tujuanPembelajaran: 'Mengidentifikasi sifat-sifat cahaya <script>x</script> dan penerapannya.',
        jp: 9,
        distribusiBulan: {
          Juli: ['L', 'L', '3', '3'],
          Agustus: ['3', '', '', ''],
          September: ['', '', '', 'STS'],
          Desember: ['', 'SAS', 'L', 'L'],
        },
        keterangan: 'Bab 1 · Hal. 2',
      },
      {
        tujuanPembelajaran: 'Menjelaskan cara bunyi dihasilkan dan merambat melalui medium.',
        jp: 6,
        distribusiBulan: {
          Agustus: ['', '3', '3', ''],
          September: ['', '', '', 'STS'],
          Desember: ['', 'SAS', 'L', 'L'],
        },
        keterangan: 'Bab 1 · Hal. 3',
      },
    ],
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Juli 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  };

  const norm1 = normalizeProsemContent(sampleProsem, 'IPAS');
  assert.deepEqual(norm1.months, ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']);
  assert.equal(norm1.identitas.semesterLabel, 'Ganjil (1)');
  assert.equal(norm1.rows.length, 2);
  assert.equal(norm1.rows[0].jp, 9);
  assert.equal(norm1.rows[1].jp, 6);
  assert.equal(norm1.totalJp, 15);
  assert.equal(norm1.rows[0].weeksByMonth.Juli.length, 4);
  assert.equal(norm1.rows[0].weeksByMonth.Juli[0].status, 'libur');
  assert.equal(norm1.rows[0].weeksByMonth.Juli[2].status, 'jp');
  assert.equal(norm1.rows[0].weeksByMonth.September[3].status, 'pts');
  assert.equal(norm1.rows[0].weeksByMonth.Desember[1].status, 'pas');
  assert.equal(norm1.rows[0].weeksByMonth.Desember[1].label, 'SAS');
  assert.equal(norm1.catatan.length, 3);

  // Semester 2 defaults to Januari-Juni and PAT
  const norm2 = normalizeProsemContent({
    ...sampleProsem,
    identitas: { ...sampleProsem.identitas, semester: 2 },
    daftarMateri: [
      {
        tujuanPembelajaran: 'Menganalisis rantai makanan ekosistem sawah.',
        jp: 6,
        distribusiBulan: {
          Januari: ['L', '3', '3', ''],
          Juni: ['', 'PAT', 'L', 'L'],
        },
      },
    ],
  });
  assert.deepEqual(norm2.months, ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni']);
  assert.equal(norm2.identitas.semesterLabel, 'Genap (2)');
  assert.equal(norm2.rows[0].weeksByMonth.Juni[1].label, 'PAT');

  const docHtml = buildProsemDocHtml(norm1, ['Hal. 2-3']);
  assert.equal(docHtml.includes('PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN 2026/2027'), true);
  assert.equal(docHtml.includes('Mata Pelajaran'), true);
  assert.equal(docHtml.includes('Guru Pengampu'), true);
  assert.equal(docHtml.includes('Catatan:'), true);
  assert.equal(docHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(docHtml.includes('Jakarta, 14 Juli 2026'), true);
  assert.equal(docHtml.includes('<script>x</script>'), false);

  const printable = buildProsemPrintableDoc(norm1, ['Hal. 2-3']);
  assert.equal(Boolean(printable.prosemData), true);

  const printHtml = buildStandalonePrintHtml(printable);
  assert.equal(printHtml.includes('A4 landscape'), true);
  assert.equal(printHtml.includes('PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN 2026/2027'), true);
  assert.equal(printHtml.includes('STS'), true);
  assert.equal(printHtml.includes('SAS'), true);

  const pdfBytes = await generatePrintablePdfBytes(printable);
  assert.equal(Buffer.from(pdfBytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(pdfBytes);
  assert.equal(loaded.getPageCount() >= 1, true);
  const firstPage = loaded.getPage(0);
  // Landscape A4: width > height
  assert.equal(firstPage.getWidth() > firstPage.getHeight(), true);
});

test('Analisis CP normalization (Bagian A-G), Word (.doc), HTML, and Portrait A4 PDF work accurately', async () => {
  const sampleAnalisis: AnalisisCpContent = {
    kop: 'PEMERINTAH PROVINSI DKI JAKARTA — SDN MERDEKA 01',
    identitas: {
      satuanPendidikan: 'SDN Merdeka 01',
      mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
      faseKelas: 'Fase C / Kelas V',
      tahunPelajaran: '2026/2027',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipNuptk: '198905122015032001',
    },
    rasionalMapel: [
      {
        uraian: 'Pentingnya Mapel',
        deskripsi: 'Membantu peserta didik memahami fenomena alam cahaya, bunyi, dan ekosistem <script>x</script>.',
      },
      {
        uraian: 'Kaitan Profil Lulusan',
        deskripsi: 'Menguatkan penalaran kritis, kreativitas, dan kepedulian terhadap lingkungan.',
      },
      {
        uraian: 'Orientasi Pembelajaran',
        deskripsi: 'Berbasis inkuiri, observasi langsung, dan kontekstual kehidupan sehari-hari.',
      },
    ],
    tujuanMapel: [
      {
        tujuan: 'Pemahaman Konsep IPAS',
        indikatorUmum: 'Mampu mengidentifikasi sifat cahaya, sifat bunyi, serta hubungan antar makhluk hidup.',
      },
      {
        tujuan: 'Analisis Kontekstual',
        indikatorUmum: 'Mampu menganalisis dampak perubahan populasi terhadap keseimbangan jaring-jaring makanan.',
      },
    ],
    karakteristikElemen: [
      {
        elemen: 'Pemahaman IPAS',
        deskripsiElemen: 'Penguasaan konsep sains dan sosial secara terpadu.',
        cakupanKontenUtama: 'Sifat-Sifat Cahaya, Perambatan Bunyi, Rantai Makanan, Ekosistem.',
      },
      {
        elemen: 'Keterampilan Proses',
        deskripsiElemen: 'Mengamati, mempertanyakan, menyelidiki, dan mengomunikasikan hasil.',
        cakupanKontenUtama: 'Percobaan pembiasan cahaya, simulasi rantai makanan sawah.',
      },
    ],
    capaianFase: [
      {
        fase: 'Fase C',
        capaianPembelajaran: 'Peserta didik memahami sifat cahaya dan bunyi serta keterkaitan makhluk hidup dalam ekosistem.',
        kompetensiKunci: 'Mengidentifikasi, Menjelaskan, Menganalisis, Mengevaluasi',
        kontenMateriPokok: 'Cahaya, Bunyi, Rantai Makanan, Keseimbangan Ekosistem',
      },
    ],
    penjabaranKko: [
      {
        elemen: 'Pemahaman IPAS',
        kkoArahTp: 'Mengidentifikasi, Menjelaskan, Menganalisis, Mengevaluasi',
      },
      {
        elemen: 'Keterampilan Proses',
        kkoArahTp: 'Mengamati, Menyajikan, Menyimpulkan',
      },
    ],
    keterkaitanProfil: [
      { dimensiProfilLulusan: 'Bernalar Kritis', elemenTerkait: 'Semua Elemen', relevansi: true },
      { dimensiProfilLulusan: 'Kreatif', elemenTerkait: 'Keterampilan Proses', relevansi: true },
      { dimensiProfilLulusan: 'Mandiri', elemenTerkait: 'Pemahaman IPAS', relevansi: true },
      { dimensiProfilLulusan: 'Berkebinekaan Global', elemenTerkait: 'Semua Elemen', relevansi: false },
    ],
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Juli 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  };

  const normalized = normalizeAnalisisCpContent(sampleAnalisis, 'IPAS');
  assert.equal(normalized.rasionalMapel.length, 3);
  assert.equal(normalized.rasionalMapel[0].uraian, 'Pentingnya Mapel');
  assert.equal(normalized.rasionalMapel[1].uraian, 'Kaitan Profil Lulusan');
  assert.equal(normalized.rasionalMapel[2].uraian, 'Orientasi Pembelajaran');
  assert.equal(normalized.identitas.nipNuptk, '198905122015032001');
  assert.equal(normalized.karakteristikElemen.length, 2);
  assert.equal(normalized.capaianFase.length, 1);
  assert.equal(normalized.penjabaranKko.length, 2);
  assert.equal(normalized.keterkaitanProfil[0].relevansi, true);
  assert.equal(normalized.keterkaitanProfil[3].relevansi, false);

  const docHtml = buildAnalisisCpDocHtml(normalized, ['Hal. 2-5']);
  assert.equal(docHtml.includes('BAGIAN A'), true);
  assert.equal(docHtml.includes('BAGIAN B'), true);
  assert.equal(docHtml.includes('BAGIAN C'), true);
  assert.equal(docHtml.includes('BAGIAN D'), true);
  assert.equal(docHtml.includes('BAGIAN E'), true);
  assert.equal(docHtml.includes('BAGIAN F'), true);
  assert.equal(docHtml.includes('BAGIAN G'), true);
  assert.equal(docHtml.includes('NIP / NUPTK'), true);
  assert.equal(docHtml.includes('&#10003;'), true);
  assert.equal(docHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(docHtml.includes('<script>x</script>'), false);

  const printable = buildAnalisisCpPrintableDoc(normalized, ['Hal. 2-5']);
  assert.equal(Boolean(printable.analisisCpData), true);

  const printHtml = buildStandalonePrintHtml(printable);
  assert.equal(printHtml.includes('A4 portrait'), true);
  assert.equal(printHtml.includes('BAGIAN G'), true);
  assert.equal(printHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);

  const pdfBytes = await generatePrintablePdfBytes(printable);
  assert.equal(Buffer.from(pdfBytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(pdfBytes);
  assert.equal(loaded.getPageCount() >= 1, true);
  const firstPage = loaded.getPage(0);
  // Portrait A4: height > width
  assert.equal(firstPage.getHeight() > firstPage.getWidth(), true);
});

test('Tujuan Pembelajaran normalization (Bagian A-D), JP/percentage recapitulation, Word (.doc), HTML, and Portrait A4 PDF work accurately', async () => {
  const sampleTp: TujuanPembelajaranContent = {
    kop: 'PEMERINTAH PROVINSI DKI JAKARTA — SDN MERDEKA 01',
    dokumen: {
      noDokumen: 'ADM-TP-IPAS-FaseC/KelasV',
      revisi: '00',
      tglTerbit: '14 Juli 2026',
    },
    identitas: {
      satuanPendidikan: 'SDN Merdeka 01',
      mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
      faseKelas: 'Fase C / Kelas V',
      tahunPelajaran: '2026/2027',
      penyusun: 'Ibu Sari, S.Pd.',
    },
    elemenCp: [
      {
        kode: 'E1',
        namaElemen: 'Pemahaman IPAS',
        deskripsiCp: 'Memahami sifat cahaya, bunyi, dan harmoni ekosistem <script>x</script>.',
      },
      {
        kode: 'E2',
        namaElemen: 'Keterampilan Proses',
        deskripsiCp: 'Mengamati, menyelidiki, dan menyajikan hasil pengamatan secara ilmiah.',
      },
    ],
    daftarTp: [
      {
        kodeTp: 'TP.IPAS.E1.01',
        elemenCp: 'Pemahaman IPAS',
        tujuanPembelajaran: 'Peserta didik mampu mengidentifikasi sifat-sifat cahaya.',
        aspekKompetensi: 'Pemahaman (C2)',
        alokasiJp: 6,
        referensiHalaman: 'Hal. 2',
      },
      {
        kodeTp: 'TP.IPAS.E1.02',
        elemenCp: 'Pemahaman IPAS',
        tujuanPembelajaran: 'Peserta didik mampu menganalisis rantai makanan ekosistem sawah.',
        aspekKompetensi: 'Analisis (C4)',
        alokasiJp: 6,
        referensiHalaman: 'Hal. 4',
      },
      {
        kodeTp: 'TP.IPAS.E2.01',
        elemenCp: 'Keterampilan Proses',
        tujuanPembelajaran: 'Peserta didik mampu melakukan percobaan perambatan bunyi.',
        aspekKompetensi: 'Penerapan (C3)',
        alokasiJp: 4,
        referensiHalaman: 'Hal. 3',
      },
    ],
    pengesahan: {
      tempatTanggal: 'Jakarta, 14 Juli 2026',
      namaKepalaSekolah: 'Drs. Ahmad Fauzi, M.Pd.',
      nipKepalaSekolah: '197204101998021001',
      namaGuru: 'Ibu Sari, S.Pd.',
      nipGuru: '198905122015032001',
    },
  };

  const normalized = normalizeTujuanPembelajaranContent(sampleTp, 'IPAS');
  assert.equal(normalized.dokumen.noDokumen, 'ADM-TP-IPAS-FaseC/KelasV');
  assert.equal(normalized.totalTp, 3);
  assert.equal(normalized.totalJp, 16);
  assert.equal(normalized.identitas.totalAlokasiWaktu, '16 JP');
  assert.equal(normalized.rekapitulasi.length, 2);
  assert.equal(normalized.rekapitulasi[0].jumlahTp, 2);
  assert.equal(normalized.rekapitulasi[0].totalJp, 12);
  assert.equal(normalized.rekapitulasi[0].persentaseLabel, '75%');
  assert.equal(normalized.rekapitulasi[1].jumlahTp, 1);
  assert.equal(normalized.rekapitulasi[1].totalJp, 4);
  assert.equal(normalized.rekapitulasi[1].persentaseLabel, '25%');
  const sumPct = normalized.rekapitulasi.reduce((acc, r) => acc + r.persentase, 0);
  assert.equal(Math.round(sumPct * 10) / 10, 100);

  const docHtml = buildTujuanPembelajaranDocHtml(normalized, ['Hal. 2-4']);
  assert.equal(docHtml.includes('TUJUAN PEMBELAJARAN (TP)'), true);
  assert.equal(docHtml.includes('ADM-TP-IPAS-FaseC/KelasV'), true);
  assert.equal(docHtml.includes('BAGIAN A'), true);
  assert.equal(docHtml.includes('BAGIAN B'), true);
  assert.equal(docHtml.includes('BAGIAN C'), true);
  assert.equal(docHtml.includes('BAGIAN D'), true);
  assert.equal(docHtml.includes('TOTAL ALOKASI WAKTU KESELURUHAN'), true);
  assert.equal(docHtml.includes('TOTAL KESELURUHAN'), true);
  assert.equal(docHtml.includes('Drs. Ahmad Fauzi, M.Pd.'), true);
  assert.equal(docHtml.includes('<script>x</script>'), false);

  const printable = buildTujuanPembelajaranPrintableDoc(normalized, ['Hal. 2-4']);
  assert.equal(Boolean(printable.tujuanPembelajaranData), true);

  const printHtml = buildStandalonePrintHtml(printable);
  assert.equal(printHtml.includes('A4 portrait'), true);
  assert.equal(printHtml.includes('BAGIAN D'), true);
  assert.equal(printHtml.includes('75%'), true);
  assert.equal(printHtml.includes('100%'), true);

  const pdfBytes = await generatePrintablePdfBytes(printable);
  assert.equal(Buffer.from(pdfBytes.subarray(0, 5)).toString('ascii'), '%PDF-');
  const loaded = await PDFDocument.load(pdfBytes);
  assert.equal(loaded.getPageCount() >= 1, true);
  const firstPage = loaded.getPage(0);
  // Portrait A4: height > width
  assert.equal(firstPage.getHeight() > firstPage.getWidth(), true);
});



