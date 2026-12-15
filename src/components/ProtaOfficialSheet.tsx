import { Fragment } from 'react';
import type {
  NormalizedProta,
  NormalizedProtaPlanRow,
  NormalizedProtaWeekRow,
  NormalizedProtaWeekTotals,
} from '../utils/eduLogic';

interface ProtaOfficialSheetProps {
  prota: NormalizedProta;
  sourceReferences: string[];
  id?: string;
  className?: string;
}

/**
 * 1:1 official Program Tahunan (PROTA) document renderer mirroring Fotmat_Program_Tahunan.pdf:
 * - Centered KOP header with thick black bottom rule & PROGRAM TAHUNAN (PROTA) title
 * - Navy left-accent section banners (BAGIAN A, B, C)
 * - BAGIAN A — IDENTITAS (2-column 5-row bordered table)
 * - BAGIAN B — DISTRIBUSI MINGGU EFEKTIF (7-column navy-header table with merged Sem 1 & 2 cells,
 *   Subtotal 1, Subtotal 2, and TOTAL KESELURUHAN)
 * - BAGIAN C — RENCANA PROGRAM TAHUNAN (6-column navy-header table with SEMESTER 1 & SEMESTER 2
 *   shaded dividers, grounded TP + Materi Pokok, and TOTAL ALOKASI WAKTU)
 * - Centered 2-column Kepala Sekolah & Guru pengesahan block
 */
export function ProtaOfficialSheet({
  prota,
  sourceReferences,
  id,
  className = '',
}: ProtaOfficialSheetProps) {
  const renderSemesterWeekRows = (
    semLabel: string,
    rows: NormalizedProtaWeekRow[],
    subtotalLabel: string,
    subtotal: NormalizedProtaWeekTotals,
  ) => (
    <Fragment key={`sem-${semLabel}`}>
      {rows.map((r, idx) => (
        <tr key={`${semLabel}-${r.bulan}`}>
          {idx === 0 && (
            <td
              rowSpan={rows.length}
              className="border border-slate-900 px-2 py-2 text-center align-middle font-bold text-slate-900 bg-white"
            >
              {semLabel}
            </td>
          )}
          <td className="border border-slate-900 px-2.5 py-2 text-slate-900">{r.bulan}</td>
          <td className="border border-slate-900 px-2 py-2 text-center font-mono-num text-slate-800">
            {r.mingguKalender}
          </td>
          <td className="border border-slate-900 px-2 py-2 text-center font-mono-num text-slate-800">
            {r.tidakEfektif}
          </td>
          <td className="border border-slate-900 px-2 py-2 text-center font-mono-num font-bold text-slate-900">
            {r.efektif}
          </td>
          <td className="border border-slate-900 px-2 py-2 text-center font-mono-num font-bold text-[#1B365D]">
            {r.jp}
          </td>
          <td className="border border-slate-900 px-2.5 py-2 text-slate-700">{r.keterangan}</td>
        </tr>
      ))}
      <tr className="bg-slate-50">
        <td className="border border-slate-900 px-2.5 py-2 font-bold text-slate-900">
          {subtotalLabel}
        </td>
        <td
          colSpan={4}
          className="border border-slate-900 px-3 py-2 text-right text-[11px] text-slate-700"
        >
          <span className="font-mono-num">{subtotal.mingguKalender}</span> Minggu Kalender ·{' '}
          <span className="font-mono-num">{subtotal.tidakEfektif}</span> Tdk Efektif ·{' '}
          <strong className="text-slate-900 font-mono-num">{subtotal.efektif} Minggu Efektif</strong>
        </td>
        <td className="border border-slate-900 px-2 py-2 text-center font-mono-num font-extrabold text-slate-900">
          {subtotal.jp}
        </td>
        <td className="border border-slate-900 px-2.5 py-2 text-[11px] text-slate-600">
          Semester {semLabel}
        </td>
      </tr>
    </Fragment>
  );

  const renderPlanRows = (rows: NormalizedProtaPlanRow[]) =>
    rows.map((r) => (
      <tr key={`${r.semester}-${r.no}-${r.kodeTp}`}>
        <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
          {r.no}
        </td>
        <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-bold font-mono-num text-slate-900 whitespace-nowrap">
          {r.kodeTp}
        </td>
        <td className="border border-slate-900 px-3 py-2.5 align-top text-slate-800 leading-relaxed text-justify">
          <div>{r.tujuanPembelajaran}</div>
          <div className="mt-1 text-[11px] text-slate-700 text-left">
            <strong className="text-slate-900">Materi Pokok:</strong> {r.materiPokok}
            {r.referensiHalaman && (
              <span className="ml-1.5 font-mono-num font-semibold text-[#0F52BA]">
                ({r.referensiHalaman})
              </span>
            )}
          </div>
        </td>
        <td className="border border-slate-900 px-2.5 py-2.5 align-top text-slate-800">
          {r.elemenCp}
        </td>
        <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-bold font-mono-num text-slate-900 whitespace-nowrap">
          {r.alokasiJp} JP
        </td>
        <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
          {r.semester}
        </td>
      </tr>
    ));

  return (
    <article
      id={id}
      className={`bg-white rounded-3xl border border-slate-200/90 shadow-xs px-5 py-7 sm:px-10 sm:py-10 space-y-6 text-slate-900 ${className}`}
    >
      {/* KOP + Thick Horizontal Divider */}
      <header className="space-y-4">
        <div className="text-center border-b-[3px] border-slate-900 pb-3">
          <p className="text-sm sm:text-base font-bold tracking-wide text-slate-900 whitespace-pre-line">
            {prota.kop}
          </p>
        </div>
        <h2 className="text-center text-base sm:text-lg font-extrabold tracking-wide text-slate-950 uppercase">
          PROGRAM TAHUNAN (PROTA)
        </h2>
      </header>

      {/* BAGIAN A — IDENTITAS */}
      <section className="space-y-2.5">
        <div className="border-l-4 border-[#1B365D] bg-slate-100/90 px-3 py-1.5">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase">
            BAGIAN A — IDENTITAS
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-[13px]">
            <tbody>
              <tr>
                <td className="w-[34%] sm:w-[30%] border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Satuan Pendidikan
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {prota.identitas.satuanPendidikan}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Mata Pelajaran
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800 font-medium">
                  {prota.identitas.mataPelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Fase / Kelas
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {prota.identitas.faseKelas}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Tahun Pelajaran
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {prota.identitas.tahunPelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Alokasi Waktu
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800 font-semibold">
                  {prota.identitas.alokasiWaktu}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN B — DISTRIBUSI MINGGU EFEKTIF */}
      <section className="space-y-2.5">
        <div className="border-l-4 border-[#1B365D] bg-slate-100/90 px-3 py-1.5">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase">
            BAGIAN B — DISTRIBUSI MINGGU EFEKTIF
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[10%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Sem
                </th>
                <th className="w-[14%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Bulan
                </th>
                <th className="w-[14%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Minggu Kalender
                </th>
                <th className="w-[12%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Tdk Efektif
                </th>
                <th className="w-[10%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Efektif
                </th>
                <th className="w-[8%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  JP
                </th>
                <th className="w-[32%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Keterangan
                </th>
              </tr>
            </thead>
            <tbody>
              {renderSemesterWeekRows('1', prota.sem1Weeks, 'Subtotal 1', prota.subtotal1)}
              {renderSemesterWeekRows('2', prota.sem2Weeks, 'Subtotal 2', prota.subtotal2)}
              <tr className="bg-slate-100 font-extrabold text-slate-950">
                <td
                  colSpan={5}
                  className="border border-slate-900 px-3 py-2.5 text-right tracking-wide uppercase"
                >
                  TOTAL KESELURUHAN
                </td>
                <td className="border border-slate-900 px-2 py-2.5 text-center font-mono-num text-[#1B365D]">
                  {prota.totalWeeks.jp}
                </td>
                <td className="border border-slate-900 px-2.5 py-2.5 text-[11px] font-bold text-slate-800">
                  {prota.totalWeeks.efektif} Minggu Efektif ({prota.identitas.jpPerMinggu} JP/mgg)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN C — RENCANA PROGRAM TAHUNAN */}
      <section className="space-y-2.5">
        <div className="border-l-4 border-[#1B365D] bg-slate-100/90 px-3 py-1.5">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase">
            BAGIAN C — RENCANA PROGRAM TAHUNAN
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[6%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[11%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Kode TP
                </th>
                <th className="w-[43%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Tujuan Pembelajaran &amp; Materi Pokok
                </th>
                <th className="w-[18%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Elemen CP
                </th>
                <th className="w-[12%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Alokasi JP
                </th>
                <th className="w-[10%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Semester
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-slate-200/90">
                <td
                  colSpan={6}
                  className="border border-slate-900 px-3 py-2 font-extrabold text-slate-950 tracking-wide"
                >
                  SEMESTER 1
                </td>
              </tr>
              {renderPlanRows(prota.sem1Plans)}

              <tr className="bg-slate-200/90">
                <td
                  colSpan={6}
                  className="border border-slate-900 px-3 py-2 font-extrabold text-slate-950 tracking-wide"
                >
                  SEMESTER 2
                </td>
              </tr>
              {renderPlanRows(prota.sem2Plans)}

              <tr className="bg-slate-100 font-extrabold text-slate-950">
                <td
                  colSpan={4}
                  className="border border-slate-900 px-3 py-2.5 tracking-wide uppercase"
                >
                  TOTAL ALOKASI WAKTU
                </td>
                <td className="border border-slate-900 px-2 py-2.5 text-center font-mono-num text-[#1B365D]">
                  {prota.totalAlokasiJp} JP
                </td>
                <td className="border border-slate-900 px-2 py-2.5 text-center font-mono-num text-slate-800">
                  1 &amp; 2
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* LEMBAR PENGESAHAN (TANDA TANGAN 1. KEPALA SEKOLAH, 2. GURU) */}
      <section aria-label="Pengesahan Program Tahunan" className="pt-8 pb-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 text-center text-xs sm:text-[13px] text-slate-900">
          <div className="space-y-0.5">
            <p className="text-slate-700">Mengetahui,</p>
            <p className="font-bold text-slate-900">Kepala Sekolah</p>
            <div className="h-16 sm:h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-900 underline-offset-4">
              {prota.pengesahan.namaKepalaSekolah}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {prota.pengesahan.nipKepalaSekolah}
            </p>
          </div>
          <div className="space-y-0.5">
            <p className="text-slate-700">{prota.pengesahan.tempatTanggal}</p>
            <p className="font-bold text-slate-900">Guru</p>
            <div className="h-16 sm:h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-900 underline-offset-4">
              {prota.pengesahan.namaGuru}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {prota.pengesahan.nipGuru}
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Sumber Buku:{' '}
          <strong className="font-mono-num text-slate-700">
            {sourceReferences.join(', ') || 'Sesuai Buku Pelajaran'}
          </strong>
        </span>
        <span>BUKUCERDAS AI · Program Tahunan (PROTA)</span>
      </footer>
    </article>
  );
}
