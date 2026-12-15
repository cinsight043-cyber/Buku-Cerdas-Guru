import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Gamepad2,
  Printer,
  RefreshCw,
  Trophy,
  XCircle,
} from 'lucide-react';
import type {
  ConceptMapContent,
  EducationalGameContent,
  LkpdContent,
  VisualIllustrationContent,
} from '../types';
import { checkWordScrambleAnswer, scrambleWordDeterministic } from '../utils/eduLogic';
import { buildLkpdPrintableDoc, type PrintableDocument } from '../utils/pdfPrintEngine';

export function ConceptMapRenderer({ content }: { content: ConceptMapContent }) {
  const branches = content.branches ?? [];
  const [activeBranchId, setActiveBranchId] = useState<string | null>(branches[0]?.id ?? null);
  const activeBranch = branches.find((b) => b.id === activeBranchId) ?? branches[0];

  const centerX = 400;
  const centerY = 210;
  const radiusX = 250;
  const radiusY = 130;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-semibold text-[#0F52BA]">Peta Konsep Interaktif</p>
        <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{content.centralTopic}</h2>
        <p className="text-xs text-slate-600 mt-1">{content.centralSummary}</p>
      </div>

      {/* SVG Node-Link Hierarchy Visualization */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 overflow-x-auto">
        <svg
          viewBox="0 0 800 420"
          className="w-full min-w-[640px] h-auto"
          role="img"
          aria-label={`Peta konsep ${content.centralTopic}`}
        >
          <defs>
            <linearGradient id="centerGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F52BA" />
              <stop offset="100%" stopColor="#0A3C8A" />
            </linearGradient>
          </defs>

          {/* Connecting curved lines & relation labels */}
          {branches.map((branch, idx) => {
            const angle = (idx / Math.max(1, branches.length)) * Math.PI * 2 - Math.PI / 2;
            const bx = centerX + Math.cos(angle) * radiusX;
            const by = centerY + Math.sin(angle) * radiusY;
            const midX = (centerX + bx) / 2;
            const midY = (centerY + by) / 2;
            const isActive = branch.id === activeBranch?.id;

            return (
              <g key={branch.id}>
                <line
                  x1={centerX}
                  y1={centerY}
                  x2={bx}
                  y2={by}
                  stroke={isActive ? '#0F52BA' : '#CBD5E1'}
                  strokeWidth={isActive ? 3 : 2}
                  strokeDasharray={isActive ? undefined : '4 4'}
                />
                <rect
                  x={midX - 54}
                  y={midY - 12}
                  width={108}
                  height={22}
                  rx={6}
                  fill="#F8FAFC"
                  stroke="#E2E8F0"
                />
                <text
                  x={midX}
                  y={midY + 3}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#475569"
                  fontWeight="600"
                >
                  {branch.relationLabel.slice(0, 18)}
                </text>

                <g
                  onClick={() => setActiveBranchId(branch.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={bx - 92}
                    y={by - 30}
                    width={184}
                    height={60}
                    rx={14}
                    fill={isActive ? '#EFF6FF' : '#FFFFFF'}
                    stroke={isActive ? '#0F52BA' : '#CBD5E1'}
                    strokeWidth={isActive ? 2.5 : 1.5}
                  />
                  <text
                    x={bx}
                    y={by - 4}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#0F172A"
                  >
                    {branch.title.slice(0, 24)}
                  </text>
                  <text
                    x={bx}
                    y={by + 15}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748B"
                  >
                    {branch.subNodes.length} submateri · {branch.sourcePage}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Central Node */}
          <rect
            x={centerX - 105}
            y={centerY - 38}
            width={210}
            height={76}
            rx={18}
            fill="url(#centerGrad)"
          />
          <text
            x={centerX}
            y={centerY - 4}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="#FFFFFF"
          >
            {content.centralTopic.slice(0, 26)}
          </text>
          <text
            x={centerX}
            y={centerY + 16}
            textAnchor="middle"
            fontSize="10"
            fill="#FFC107"
            fontWeight="600"
          >
            Klik cabang untuk detail
          </text>
        </svg>
      </div>

      {/* Selected Branch Hierarchy Details */}
      {activeBranch && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500">
                Hubungan: <span className="font-semibold text-[#0F52BA]">{activeBranch.relationLabel}</span>
              </p>
              <h3 className="text-base font-bold text-slate-900">{activeBranch.title}</h3>
            </div>
            <span className="text-xs font-mono-num text-slate-500">{activeBranch.sourcePage}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeBranch.subNodes.map((sub, i) => (
              <div
                key={i}
                className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1"
              >
                <p className="text-[11px] font-semibold text-[#0F52BA]">{sub.relation}</p>
                <p className="text-sm font-bold text-slate-900">{sub.label}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{sub.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function LkpdRenderer({
  content,
  onOpenPrintPreview,
}: {
  content: LkpdContent;
  onOpenPrintPreview?: (doc: PrintableDocument) => void;
}) {
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState(content.grade || '');
  const [studentNumber, setStudentNumber] = useState('');
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [reflectionAnswers, setReflectionAnswers] = useState<Record<number, string>>({});

  function handlePrintLkpd() {
    const printable = buildLkpdPrintableDoc(content, {
      studentName,
      studentClass,
      studentNumber,
      answers,
      reflectionAnswers,
    });
    if (onOpenPrintPreview) {
      onOpenPrintPreview(printable);
    } else {
      window.print();
    }
  }

  return (
    <div className="space-y-6 print-sheet">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            LEMBAR KERJA PESERTA DIDIK (LKPD DIGITAL)
          </p>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-1">{content.title}</h2>
          <p className="text-xs text-slate-600 mt-1">
            {content.subject} · {content.grade}
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrintLkpd}
          className="no-print inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F52BA] text-white text-xs font-semibold hover:bg-[#0A3C8A] cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Cetak LKPD
        </button>
      </div>

      {/* Identitas Siswa */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Identitas Peserta Didik</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="lkpd-nama" className="block text-xs text-slate-500 mb-1">
              Nama Siswa
            </label>
            <input
              id="lkpd-nama"
              type="text"
              placeholder="Ketik nama lengkap..."
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="lkpd-kelas" className="block text-xs text-slate-500 mb-1">
              Kelas
            </label>
            <input
              id="lkpd-kelas"
              type="text"
              value={studentClass}
              onChange={(e) => setStudentClass(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="lkpd-absen" className="block text-xs text-slate-500 mb-1">
              Nomor Absen / Kelompok
            </label>
            <input
              id="lkpd-absen"
              type="text"
              placeholder="Contoh: 12 / Kelompok 2"
              value={studentNumber}
              onChange={(e) => setStudentNumber(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </div>
        </div>
      </section>

      {/* Petunjuk & Tujuan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-blue-50/70 border border-blue-200/70 p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#0F52BA]">Petunjuk Pengerjaan</h3>
          <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-800 leading-relaxed">
            {(content.petunjukPengerjaan ?? []).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
        </section>
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Tujuan Aktivitas</h3>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700 leading-relaxed">
            {(content.tujuanAktivitas ?? []).map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Pertanyaan Pemantik */}
      <section className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-5 space-y-2">
        <h3 className="text-sm font-bold text-amber-950">Pertanyaan Pemantik</h3>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-800">
          {(content.pertanyaanPemantik ?? []).map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ul>
      </section>

      {/* Kegiatan Eksplorasi */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">Kegiatan Eksplorasi</h3>
        {(content.kegiatanEksplorasi ?? []).map((step) => (
          <div key={step.langkah} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900">
                Langkah {step.langkah}: {step.judul}
              </h4>
              <span className="text-xs font-mono-num text-[#0F52BA]">{step.referensiHalaman}</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{step.instruksi}</p>
            <textarea
              rows={3}
              placeholder={step.ruangJawaban}
              value={answers[step.langkah] ?? ''}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [step.langkah]: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
            />
          </div>
        ))}
      </section>

      {/* Aktivitas Individu / Kelompok */}
      {content.aktivitasKelompok && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
          <p className="text-xs font-semibold text-[#0F52BA]">
            Aktivitas {content.aktivitasKelompok.mode}
          </p>
          <h3 className="text-base font-bold text-slate-900">{content.aktivitasKelompok.judul}</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{content.aktivitasKelompok.tugas}</p>
          <p className="text-xs text-slate-600 pt-1">
            <span className="font-semibold text-slate-800">Hasil yang diharapkan: </span>
            {content.aktivitasKelompok.produkDiharapkan}
          </p>
        </section>
      )}

      {/* Refleksi & Rubrik Penilaian */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Refleksi Siswa</h3>
        {(content.refleksiSiswa ?? []).map((prompt, i) => (
          <div key={i} className="space-y-1.5">
            <p className="text-xs font-medium text-slate-800">{prompt}</p>
            <input
              type="text"
              placeholder="Tuliskan refleksi singkatmu..."
              value={reflectionAnswers[i] ?? ''}
              onChange={(e) =>
                setReflectionAnswers((prev) => ({ ...prev, [i]: e.target.value }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
            />
          </div>
        ))}
      </section>

      {Array.isArray(content.rubrikPenilaian) && content.rubrikPenilaian.length > 0 && (
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-900">Rubrik Penilaian Guru</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Kriteria</th>
                  <th className="py-3 px-4 font-semibold">Sangat Baik</th>
                  <th className="py-3 px-4 font-semibold">Baik</th>
                  <th className="py-3 px-4 font-semibold">Perlu Bimbingan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {content.rubrikPenilaian.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.kriteria}</td>
                    <td className="py-3 px-4 text-slate-700">{row.sangatBaik}</td>
                    <td className="py-3 px-4 text-slate-700">{row.baik}</td>
                    <td className="py-3 px-4 text-slate-700">{row.perluBimbingan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

type MiniGameMode = 'quickQuiz' | 'wordScramble' | 'matchingGame' | 'trueFalseSprint' | 'guessConcept';

export function EducationalGameRenderer({ content }: { content: EducationalGameContent }) {
  const [mode, setMode] = useState<MiniGameMode>('quickQuiz');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Quick Quiz state
  const [qqIdx, setQqIdx] = useState(0);

  // Word Scramble state
  const [wsIdx, setWsIdx] = useState(0);
  const [wsGuess, setWsGuess] = useState('');

  // Matching Game state
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  // True/False state
  const [tfIdx, setTfIdx] = useState(0);

  // Guess Concept state
  const [gcIdx, setGcIdx] = useState(0);

  const modes: Array<{ id: MiniGameMode; label: string }> = [
    { id: 'quickQuiz', label: 'Kuis Cepat' },
    { id: 'wordScramble', label: 'Susun Kata' },
    { id: 'matchingGame', label: 'Cocokkan Pasangan' },
    { id: 'trueFalseSprint', label: 'Benar / Salah' },
    { id: 'guessConcept', label: 'Tebak Konsep' },
  ];

  function recordOutcome(ok: boolean, text: string) {
    setFeedback({ ok, text });
    if (ok) {
      setScore((s) => s + 20);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  }

  const qqList = content.quickQuiz ?? [];
  const wsList = content.wordScramble ?? [];
  const mgList = content.matchingGame ?? [];
  const tfList = content.trueFalseSprint ?? [];
  const gcList = content.guessConcept ?? [];

  const currentQq = qqList[qqIdx % Math.max(1, qqList.length)];
  const currentWs = wsList[wsIdx % Math.max(1, wsList.length)];
  const currentTf = tfList[tfIdx % Math.max(1, tfList.length)];
  const currentGc = gcList[gcIdx % Math.max(1, gcList.length)];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#0F52BA] to-[#1A65D6] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FFC107] text-slate-900 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#FFC107]">
              Arena Permainan Edukasi · {content.levelCount || 3} Tantangan Level
            </p>
            <h2 className="text-xl font-extrabold">{content.title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-5 font-mono-num text-sm">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#FFC107]" />
            <span className="font-bold">{score} Poin</span>
          </div>
          <div className="text-blue-100 text-xs">Beruntun: {streak}x</div>
        </div>
      </div>

      {/* Game Mode Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setFeedback(null);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === m.id
                ? 'bg-white text-[#0F52BA] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2 border ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Mode 1: Quick Quiz */}
      {mode === 'quickQuiz' && currentQq && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[#0F52BA]">
              Level {currentQq.level} · Soal {(qqIdx % qqList.length) + 1}/{qqList.length}
            </span>
            <span className="font-mono-num">{currentQq.sourcePage}</span>
          </div>
          <p className="text-base font-bold text-slate-900">{currentQq.question}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQq.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const ok = idx === currentQq.correctIndex;
                  recordOutcome(
                    ok,
                    ok
                      ? `Tepat! (+20 poin) — Sumber: ${currentQq.sourcePage}`
                      : `Belum tepat. Jawaban benar: ${currentQq.options[currentQq.correctIndex]}`,
                  );
                  setQqIdx((i) => i + 1);
                }}
                className="text-left px-4 py-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#0F52BA] hover:text-white hover:border-[#0F52BA] text-sm font-semibold transition-colors cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode 2: Word Scramble */}
      {mode === 'wordScramble' && currentWs && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[#0F52BA]">
              Level {currentWs.level} · Susun Kata Istilah Buku
            </span>
            <span className="font-mono-num">{currentWs.sourcePage}</span>
          </div>
          <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-5 text-center space-y-2">
            <p className="text-xs text-slate-600">Petunjuk: {currentWs.clue}</p>
            <p className="font-mono-num text-2xl sm:text-3xl font-extrabold tracking-[0.25em] text-[#0F52BA]">
              {scrambleWordDeterministic(currentWs.word)}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={wsGuess}
              onChange={(e) => setWsGuess(e.target.value)}
              placeholder="Ketik kata yang benar..."
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
            />
            <button
              type="button"
              onClick={() => {
                const ok = checkWordScrambleAnswer(wsGuess, currentWs.word);
                recordOutcome(
                  ok,
                  ok
                    ? `Hebat! Kata "${currentWs.word}" benar (+20 poin).`
                    : `Coba lagi atau lanjut! Kata yang benar adalah "${currentWs.word}".`,
                );
                setWsGuess('');
                setWsIdx((i) => i + 1);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#0F52BA] text-white text-sm font-bold hover:bg-[#0A3C8A] cursor-pointer"
            >
              Periksa Kata
            </button>
          </div>
        </div>
      )}

      {/* Mode 3: Matching Pairs */}
      {mode === 'matchingGame' && mgList.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Klik istilah di kiri lalu pasangkan dengan definisi di kanan.</span>
            <span className="font-mono-num font-semibold text-[#0F52BA]">
              Cocok: {matchedIds.length}/{mgList.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              {mgList.map((item) => {
                const done = matchedIds.includes(item.id);
                const selected = selectedTermId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={done}
                    onClick={() => setSelectedTermId(item.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : selected
                          ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                          : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-[#0F52BA]'
                    }`}
                  >
                    {item.term} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>
            <div className="space-y-2.5">
              {[...mgList].reverse().map((item) => {
                const done = matchedIds.includes(item.id);
                return (
                  <button
                    key={`def-${item.id}`}
                    type="button"
                    disabled={done || !selectedTermId}
                    onClick={() => {
                      if (selectedTermId === item.id) {
                        setMatchedIds((prev) => [...prev, item.id]);
                        recordOutcome(true, `Pasangan "${item.term}" tepat! (+20 poin)`);
                      } else {
                        recordOutcome(false, 'Pasangan definisi belum cocok, coba lagi.');
                      }
                      setSelectedTermId(null);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-[#FFC107] hover:bg-amber-50/50'
                    }`}
                  >
                    {item.definition}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mode 4: True / False Sprint */}
      {mode === 'trueFalseSprint' && currentTf && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 text-center">
          <p className="text-xs font-mono-num text-slate-500">
            Pernyataan {(tfIdx % tfList.length) + 1}/{tfList.length} · {currentTf.sourcePage}
          </p>
          <p className="text-lg font-bold text-slate-900 max-w-xl mx-auto">{currentTf.statement}</p>
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                const ok = currentTf.isTrue === true;
                recordOutcome(ok, `${ok ? 'Benar!' : 'Salah.'} ${currentTf.explanation}`);
                setTfIdx((i) => i + 1);
              }}
              className="px-8 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 cursor-pointer"
            >
              BENAR
            </button>
            <button
              type="button"
              onClick={() => {
                const ok = currentTf.isTrue === false;
                recordOutcome(ok, `${ok ? 'Tepat!' : 'Kurang tepat.'} ${currentTf.explanation}`);
                setTfIdx((i) => i + 1);
              }}
              className="px-8 py-3 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 cursor-pointer"
            >
              SALAH
            </button>
          </div>
        </div>
      )}

      {/* Mode 5: Guess Concept / Tebak Gambar Konsep */}
      {mode === 'guessConcept' && currentGc && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[#0F52BA]">Tebak Gambar & Petunjuk Konsep</span>
            <span className="font-mono-num">{currentGc.sourcePage}</span>
          </div>
          <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-5 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white border border-amber-200 flex items-center justify-center text-3xl shrink-0">
              {currentGc.emojiIcon || '🔍'}
            </div>
            <ul className="list-disc pl-5 text-xs text-slate-800 space-y-1.5">
              {currentGc.visualClues.map((clue, idx) => (
                <li key={idx}>{clue}</li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {currentGc.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const ok = idx === currentGc.correctIndex;
                  recordOutcome(
                    ok,
                    `${ok ? 'Tebakan tepat! (+20 poin)' : 'Belum tepat.'} ${currentGc.explanation}`,
                  );
                  setGcIdx((i) => i + 1);
                }}
                className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#0F52BA] hover:text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const ICON_GLYPHS: Record<string, string> = {
  sun: '☀️',
  book: '📘',
  atom: '⚛️',
  leaf: '🌿',
  globe: '🌍',
  lightbulb: '💡',
  gear: '⚙️',
  wave: '🌊',
  star: '⭐',
  flask: '🧪',
};

export function VisualGeneratorRenderer({
  content,
  isRegenerating,
  onRegenerateVisual,
}: {
  content: VisualIllustrationContent;
  isRegenerating: boolean;
  onRegenerateVisual: (styleVariant: string, customFocus: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string>(content.styleVariant || 'diorama_3d');
  const [customFocus, setCustomFocus] = useState('');
  const [activeElementId, setActiveElementId] = useState<string | null>(
    content.sceneElements?.[0]?.id ?? null,
  );

  const elements = content.sceneElements ?? [];
  const connections = content.connections ?? [];
  const activeElement = elements.find((e) => e.id === activeElementId) ?? elements[0];

  function handleDownloadSvg() {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(content.title || 'ilustrasi_edukatif').replace(/[^a-zA-Z0-9_-]+/g, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#0F52BA]">
            AI Visual Generator · Ilustrasi Kartun Edukatif 3D · Sumber: {content.sourcePage}
          </p>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{content.title}</h2>
          <p className="text-xs text-slate-600 mt-1">{content.educationalGoal}</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-[#0F52BA] hover:text-[#0F52BA] whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Unduh Ilustrasi (SVG)
        </button>
      </div>

      {/* 3D-Shaded Educational Vector Diorama */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 overflow-x-auto shadow-sm">
        <svg
          ref={svgRef}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 800 440"
          className="w-full min-w-[640px] h-auto rounded-2xl"
          role="img"
          aria-label={content.title}
        >
          <defs>
            <linearGradient id="bgSky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={content.palette?.background || '#EFF6FF'} />
              <stop offset="100%" stopColor="#FFFBEB" />
            </linearGradient>
            <linearGradient id="cardBlue3d" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D6BE4" />
              <stop offset="100%" stopColor="#0F52BA" />
            </linearGradient>
            <linearGradient id="gold3d" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFD54F" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <filter id="softDrop" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F52BA" floodOpacity="0.16" />
            </filter>
            <marker id="arrowBlue" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#0F52BA" />
            </marker>
          </defs>

          <rect x="0" y="0" width="800" height="440" rx="20" fill="url(#bgSky)" />
          {/* Soft educational hills backdrop */}
          <path
            d="M0 370 Q200 320 420 365 T800 350 L800 440 L0 440 Z"
            fill="#DBEAFE"
            opacity="0.7"
          />
          <circle cx="720" cy="64" r="34" fill="url(#gold3d)" opacity="0.85" />

          {/* Header strip inside graphic */}
          <rect x="24" y="20" width="440" height="36" rx="12" fill="#FFFFFF" opacity="0.9" />
          <text x="42" y="43" fontSize="13" fontWeight="800" fill="#0F52BA" fontFamily="sans-serif">
            {content.topic.slice(0, 44)}
          </text>

          {/* Connections */}
          {connections.map((conn, idx) => {
            const from = elements.find((e) => e.id === conn.fromId);
            const to = elements.find((e) => e.id === conn.toId);
            if (!from || !to) return null;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2 - 10;
            return (
              <g key={idx}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#0F52BA"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  markerEnd="url(#arrowBlue)"
                />
                <rect x={mx - 48} y={my - 11} width="96" height="20" rx="8" fill="#FFFFFF" stroke="#BFDBFE" />
                <text x={mx} y={my + 3} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E3A8A" fontFamily="sans-serif">
                  {conn.label.slice(0, 16)}
                </text>
              </g>
            );
          })}

          {/* 3D Cartoon Nodes */}
          {elements.map((el, idx) => {
            const cx = Math.min(690, Math.max(110, Number(el.x) || 160 + idx * 140));
            const cy = Math.min(350, Math.max(105, Number(el.y) || 210));
            const isSelected = el.id === activeElement?.id;
            return (
              <g
                key={el.id}
                onClick={() => setActiveElementId(el.id)}
                style={{ cursor: 'pointer' }}
                filter="url(#softDrop)"
              >
                <rect
                  x={cx - 82}
                  y={cy - 44}
                  width="164"
                  height="88"
                  rx="20"
                  fill={isSelected ? 'url(#cardBlue3d)' : '#FFFFFF'}
                  stroke={isSelected ? '#FFC107' : '#BFDBFE'}
                  strokeWidth={isSelected ? 3 : 2}
                />
                <circle
                  cx={cx}
                  cy={cy - 18}
                  r="19"
                  fill={isSelected ? '#FFC107' : '#EFF6FF'}
                />
                <text x={cx} y={cy - 11} textAnchor="middle" fontSize="18">
                  {ICON_GLYPHS[el.iconType] || '📘'}
                </text>
                <text
                  x={cx}
                  y={cy + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill={isSelected ? '#FFFFFF' : '#0F172A'}
                  fontFamily="sans-serif"
                >
                  {el.label.slice(0, 20)}
                </text>
              </g>
            );
          })}

          <text x="24" y="422" fontSize="10" fill="#475569" fontFamily="monospace">
            BUKUCERDAS AI · Sumber Buku: {content.sourcePage}
          </text>
        </svg>
      </div>

      {/* Interactive Callout Box */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-7 rounded-2xl bg-blue-50/70 border border-blue-200/80 p-4 space-y-1.5">
          <p className="text-xs font-bold text-[#0F52BA]">
            Detail Elemen: {activeElement?.label ?? content.topic}
          </p>
          <p className="text-sm text-slate-800 leading-relaxed">
            {activeElement?.description ?? content.caption}
          </p>
          <p className="text-xs text-slate-500 pt-1">{content.caption}</p>
        </div>

        {/* Option to change/regenerate visual */}
        <div className="md:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <p className="text-xs font-bold text-slate-900">Opsi Mengganti Ilustrasi</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'diorama_3d', label: 'Diorama 3D' },
              { id: 'diagram_alur', label: 'Diagram Alur' },
              { id: 'kartu_konsep', label: 'Kartu Konsep' },
              { id: 'skema_sains', label: 'Skema Sains' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStyle(st.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  selectedStyle === st.id
                    ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={customFocus}
            onChange={(e) => setCustomFocus(e.target.value)}
            placeholder="Fokus visual opsional (misal: proses fotosintesis)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
          />
          <button
            type="button"
            disabled={isRegenerating}
            onClick={() => onRegenerateVisual(selectedStyle, customFocus)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFC107] text-slate-900 text-xs font-bold hover:bg-[#F2B500] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
            {isRegenerating ? 'Membuat Ulang Ilustrasi...' : 'Ganti & Buat Ulang Gambar'}
          </button>
        </div>
      </div>
    </div>
  );
}
