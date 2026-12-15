import type { NormalizedProsem, NormalizedProsemCell } from '../utils/eduLogic';

interface ProsemOfficialSheetProps {
  prosem: NormalizedProsem;
  sourceReferences: string[];
  id?: string;
  className?: string;
}

function getWeekCellClasses(cell: NormalizedProsemCell): string {
  switch (cell.status) {
    case 'jp':
      return 'bg-[#DBEAFE] text-[#1B365D] font-bold';
    case 'libur':
      return 'bg-[#FEE2E2] text-[#991B1B] font-bold';
    case 'pts':
      return 'bg-[#FEF3C7] text-[#92400E] font-bold';
    case 'pas':
      return 'bg-[#EDE9FE] text-[#5B21B6] font-bold';
    default:
      return 'bg-white text-slate-900';
  }
}

/**
 * Official Landscape A4 Program Semester (PROSEM) sheet replicating
 * Format_Program_Semester.pdf 1:1 (KOP + horizontal rule, PROGRAM SEMESTER (PROSEM)
 * TAHUN PELAJARAN ..., 2-column metadata, visual Legenda, 6-month x 4-week navy-header matrix,
 * Catatan bullets, and centered 2-column Kepala Sekolah & Guru pengesahan).
 */
export function ProsemOfficialSheet({
  prosem,
  sourceReferences,
  id,
  className = '',
}: ProsemOfficialSheetProps) {
  const pasCode = prosem.identitas.semester === 2 ? 'PAT' : 'SAS';

  return (
    <article
      id={id}
      className={`bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 lg:p-10 text-slate-900 shadow-xs space-y-5 ${className}`}
    >
      {/* KOP Header + Thick Bottom Horizontal Line */}
      <header className="text-center border-b-[3px] border-slate-900 pb-3">
        <div className="text-sm sm:text-base font-extrabold tracking-wide text-slate-900 whitespace-pre-line">
          {prosem.kop}
        </div>
      </header>

      {/* Main Centered Title */}
      <div className="text-center pt-1">
        <h2 className="text-base sm:text-xl font-extrabold tracking-wide text-slate-950 uppercase">
          PROGRAM SEMESTER (PROSEM) TAHUN PELAJARAN {prosem.identitas.tahunPelajaran}
        </h2>
      </div>

      {/* 2-Column Identity Metadata Block (matching reference PDF) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-1.5 text-xs sm:text-sm pt-1">
        <div className="flex items-start gap-2">
          <span className="w-32 sm:w-36 font-semibold text-slate-800 shrink-0">Mata Pelajaran</span>
          <span className="text-slate-900 font-medium">: {prosem.identitas.mataPelajaran}</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="w-32 sm:w-36 font-semibold text-slate-800 shrink-0">Fase / Kelas</span>
          <span className="text-slate-900 font-medium">: {prosem.identitas.faseKelas}</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="w-32 sm:w-36 font-semibold text-slate-800 shrink-0">Guru Pengampu</span>
          <span className="text-slate-900 font-medium">: {prosem.identitas.guruPengampu}</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="w-32 sm:w-36 font-semibold text-slate-800 shrink-0">Semester</span>
          <span className="text-slate-900 font-medium">: {prosem.identitas.semesterLabel}</span>
        </div>
      </section>

      {/* Visual Legenda Line directly above table */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] sm:text-xs text-slate-800 pt-1">
        <span className="font-bold text-slate-900">Legenda:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold border border-slate-400 bg-[#DBEAFE] text-[#1B365D]">
            JP
          </span>
          <span>JP Aktif</span>
        </span>
        <span className="text-slate-400" aria-hidden="true">|</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold border border-slate-400 bg-[#FEE2E2] text-[#991B1B]">
            L
          </span>
          <span>Libur</span>
        </span>
        <span className="text-slate-400" aria-hidden="true">|</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold border border-slate-400 bg-[#FEF3C7] text-[#92400E]">
            STS
          </span>
          <span>PTS/Sumatif Tengah</span>
        </span>
        <span className="text-slate-400" aria-hidden="true">|</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold border border-slate-400 bg-[#EDE9FE] text-[#5B21B6]">
            {pasCode}
          </span>
          <span>PAS/PAT</span>
        </span>
      </div>

      {/* Main 6-Month x 4-Week Matrix Table */}
      <section className="overflow-x-auto">
        <table className="w-full min-w-[940px] border-collapse text-xs">
          <thead>
            <tr className="bg-[#1B365D] text-white">
              <th
                rowSpan={2}
                className="border border-slate-900 px-1.5 py-2 text-center font-bold w-[3.5%]"
              >
                No
              </th>
              <th
                rowSpan={2}
                className="border border-slate-900 px-2.5 py-2 text-center font-bold w-[27%]"
              >
                Tujuan Pembelajaran
              </th>
              <th
                rowSpan={2}
                className="border border-slate-900 px-1.5 py-2 text-center font-bold w-[4.5%]"
              >
                JP
              </th>
              {prosem.months.map((month) => (
                <th
                  key={month}
                  colSpan={4}
                  className="border border-slate-900 px-1 py-1.5 text-center font-bold w-[9%]"
                >
                  {month}
                </th>
              ))}
              <th
                rowSpan={2}
                className="border border-slate-900 px-2 py-2 text-center font-bold w-[11%]"
              >
                Ket
              </th>
            </tr>
            <tr className="bg-[#264978] text-white">
              {prosem.months.flatMap((month) =>
                [1, 2, 3, 4].map((wk) => (
                  <th
                    key={`${month}-w${wk}`}
                    className="border border-slate-900 px-0.5 py-1 text-center text-[10px] font-semibold w-[2.25%]"
                  >
                    {wk}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {prosem.rows.map((row) => (
              <tr key={row.no} className="align-top">
                <td className="border border-slate-900 px-1.5 py-2 text-center font-semibold font-mono-num">
                  {row.no}
                </td>
                <td className="border border-slate-900 px-2.5 py-2 leading-relaxed">
                  {row.tujuanPembelajaran}
                </td>
                <td className="border border-slate-900 px-1.5 py-2 text-center font-bold font-mono-num align-middle">
                  {row.jp}
                </td>
                {prosem.months.flatMap((month) =>
                  (row.weeksByMonth[month] ?? []).map((cell, wkIdx) => (
                    <td
                      key={`${row.no}-${month}-${wkIdx}`}
                      className={`border border-slate-900 px-0.5 py-1.5 text-center align-middle text-[10px] font-mono-num ${getWeekCellClasses(cell)}`}
                    >
                      {cell.label}
                    </td>
                  )),
                )}
                <td className="border border-slate-900 px-2 py-2 text-[11px] leading-snug text-slate-800">
                  {row.keterangan}
                </td>
              </tr>
            ))}
            <tr className="bg-slate-100 font-bold text-slate-950">
              <td colSpan={2} className="border border-slate-900 px-2.5 py-2 text-right">
                TOTAL ALOKASI JP SEMESTER {prosem.identitas.semester}
              </td>
              <td className="border border-slate-900 px-1.5 py-2 text-center font-mono-num">
                {prosem.totalJp}
              </td>
              <td
                colSpan={25}
                className="border border-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700"
              >
                {prosem.rows.length} Tujuan Pembelajaran Terjadwal
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Catatan Section */}
      <section className="space-y-1.5 pt-1 text-xs sm:text-sm text-slate-900">
        <h3 className="font-extrabold text-slate-950">Catatan:</h3>
        <ul className="list-disc pl-6 space-y-1 leading-relaxed text-slate-800">
          {prosem.catatan.map((note, idx) => (
            <li key={idx}>{note}</li>
          ))}
        </ul>
      </section>

      {/* Bottom Pengesahan (Tanda Tangan 1. Kepala Sekolah, 2. Guru) */}
      <section className="pt-6 border-t border-slate-200 break-inside-avoid">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 px-2 sm:px-8 text-xs sm:text-sm text-slate-900 text-center">
          <div className="space-y-0.5">
            <p>Mengetahui,</p>
            <p className="font-bold">Kepala Sekolah</p>
            <div className="h-16 sm:h-20" aria-hidden="true" />
            <p className="font-bold underline underline-offset-4">
              {prosem.pengesahan.namaKepalaSekolah}
            </p>
            <p className="text-xs text-slate-700">NIP. {prosem.pengesahan.nipKepalaSekolah}</p>
          </div>
          <div className="space-y-0.5">
            <p>{prosem.pengesahan.tempatTanggal}</p>
            <p className="font-bold">Guru</p>
            <div className="h-16 sm:h-20" aria-hidden="true" />
            <p className="font-bold underline underline-offset-4">{prosem.pengesahan.namaGuru}</p>
            <p className="text-xs text-slate-700">NIP. {prosem.pengesahan.nipGuru}</p>
          </div>
        </div>
      </section>

      {sourceReferences.length > 0 && (
        <footer className="border-t border-slate-200 pt-3 text-[11px] text-slate-500 text-right">
          Referensi Buku Sumber: {sourceReferences.join(', ')}
        </footer>
      )}
    </article>
  );
}
