import type { NormalizedTujuanPembelajaran } from '../utils/eduLogic';

interface TujuanPembelajaranOfficialSheetProps {
  tp: NormalizedTujuanPembelajaran;
  sourceReferences: string[];
  id?: string;
  className?: string;
}

/**
 * 1:1 Portrait A4 official sheet mirroring Format_Tujuan_Pembelajaran.pdf:
 * - Centered KOP + 3-column No. Dokumen / Revisi / Tgl. Terbit control bar
 * - Centered underlined bold navy title: TUJUAN PEMBELAJARAN (TP)
 * - Full-width navy bottom-bordered section headings (BAGIAN A – BAGIAN D)
 * - Bagian A: 4-column Identitas Perangkat table
 * - Bagian B: Navy-accented Panduan Kode callout box + 3-column Elemen CP table
 * - Bagian C: 6-column Daftar TP table + TOTAL ALOKASI WAKTU KESELURUHAN footer
 * - Bagian D: 5-column Rekapitulasi Alokasi Waktu per Elemen + TOTAL KESELURUHAN footer
 * - Centered 2-column Kepala Sekolah & Guru pengesahan block
 */
export function TujuanPembelajaranOfficialSheet({
  tp,
  sourceReferences,
  id,
  className = '',
}: TujuanPembelajaranOfficialSheetProps) {
  return (
    <article
      id={id}
      className={`bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-10 space-y-6 text-slate-900 ${className}`}
    >
      {/* KOP + Document Control Strip */}
      <header className="space-y-2.5">
        <div className="text-center text-sm sm:text-base font-extrabold tracking-wide text-[#1B365D] whitespace-pre-line">
          {tp.kop}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px] sm:text-xs">
            <tbody>
              <tr className="bg-slate-50/90 text-slate-800">
                <td className="border border-slate-400 px-3 py-1.5 text-left w-[42%]">
                  <span className="font-bold text-slate-900">No. Dokumen:</span>{' '}
                  <span className="font-mono-num">{tp.dokumen.noDokumen}</span>
                </td>
                <td className="border border-slate-400 px-3 py-1.5 text-center w-[22%]">
                  <span className="font-bold text-slate-900">Revisi:</span>{' '}
                  <span className="font-mono-num">{tp.dokumen.revisi}</span>
                </td>
                <td className="border border-slate-400 px-3 py-1.5 text-right w-[36%]">
                  <span className="font-bold text-slate-900">Tgl. Terbit:</span>{' '}
                  <span>{tp.dokumen.tglTerbit}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2 className="text-center text-base sm:text-lg font-extrabold tracking-wide text-[#1B365D] underline underline-offset-4 decoration-2 pt-2">
          TUJUAN PEMBELAJARAN (TP)
        </h2>
      </header>

      {/* BAGIAN A — IDENTITAS PERANGKAT */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#1B365D] border-b-2 border-[#1B365D] pb-1">
          BAGIAN A — IDENTITAS PERANGKAT
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-[13px]">
            <tbody>
              <tr>
                <td className="w-[20%] min-w-[120px] bg-slate-100/90 border border-slate-400 px-3 py-2 font-bold text-slate-800 align-top">
                  Satuan Pendidikan
                </td>
                <td className="w-[30%] border border-slate-400 px-3 py-2 text-slate-900 align-top">
                  {tp.identitas.satuanPendidikan}
                </td>
                <td className="w-[20%] min-w-[115px] bg-slate-100/90 border border-slate-400 px-3 py-2 font-bold text-slate-800 align-top">
                  Fase / Kelas
                </td>
                <td className="w-[30%] border border-slate-400 px-3 py-2 text-slate-900 align-top">
                  {tp.identitas.faseKelas}
                </td>
              </tr>
              <tr>
                <td className="bg-slate-100/90 border border-slate-400 px-3 py-2 font-bold text-slate-800 align-top">
                  Mata Pelajaran
                </td>
                <td className="border border-slate-400 px-3 py-2 text-slate-900 align-top">
                  {tp.identitas.mataPelajaran}
                </td>
                <td className="bg-slate-100/90 border border-slate-400 px-3 py-2 font-bold text-slate-800 align-top">
                  Tahun Pelajaran
                </td>
                <td className="border border-slate-400 px-3 py-2 text-slate-900 font-mono-num align-top">
                  {tp.identitas.tahunPelajaran}
                </td>
              </tr>
              <tr>
                <td className="bg-slate-100/90 border border-slate-400 px-3 py-2 font-bold text-slate-800 align-top">
                  Penyusun
                </td>
                <td className="border border-slate-400 px-3 py-2 text-slate-900 align-top">
                  {tp.identitas.penyusun}
                </td>
                <td className="bg-slate-100/90 border border-slate-400 px-3 py-2 font-bold text-slate-800 align-top">
                  Total Alokasi Waktu
                </td>
                <td className="border border-slate-400 px-3 py-2 font-mono-num font-bold text-[#1B365D] align-top">
                  {tp.identitas.totalAlokasiWaktu}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN B — PANDUAN KODE TUJUAN PEMBELAJARAN */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#1B365D] border-b-2 border-[#1B365D] pb-1">
          BAGIAN B — PANDUAN KODE TUJUAN PEMBELAJARAN
        </h3>

        <div className="bg-slate-50 border border-slate-300 border-l-4 border-l-[#1B365D] px-3.5 py-2.5 text-xs text-slate-800 space-y-1">
          <p>
            <span className="font-bold text-slate-900">Format Pengodean TP:</span>{' '}
            <code className="font-mono text-[11.5px] text-[#1B365D] font-semibold">
              {tp.panduanKode.formatKode}
            </code>
          </p>
          <p className="text-slate-700 leading-relaxed">
            <em className="font-semibold not-italic sm:italic text-slate-900">Contoh:</em>{' '}
            <span className="font-mono text-[11px]">{tp.panduanKode.contohKode}</span>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[10%]">
                  Kode
                </th>
                <th className="border border-slate-500 px-3 py-2 text-center font-bold w-[28%]">
                  Nama Elemen
                </th>
                <th className="border border-slate-500 px-3 py-2 text-center font-bold w-[62%]">
                  Deskripsi Capaian Pembelajaran (CP)
                </th>
              </tr>
            </thead>
            <tbody>
              {tp.elemenCp.map((el) => (
                <tr key={el.kode} className="align-top">
                  <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num font-bold text-[#1B365D]">
                    {el.kode}
                  </td>
                  <td className="border border-slate-400 px-3 py-2 font-semibold text-slate-900">
                    {el.namaElemen}
                  </td>
                  <td className="border border-slate-400 px-3 py-2 text-slate-800 leading-relaxed">
                    {el.deskripsiCp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN C — DAFTAR TUJUAN PEMBELAJARAN (TP) */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#1B365D] border-b-2 border-[#1B365D] pb-1">
          BAGIAN C — DAFTAR TUJUAN PEMBELAJARAN (TP)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="border border-slate-500 px-2 py-2 text-center font-bold w-[6%]">
                  No
                </th>
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[15%]">
                  Kode TP
                </th>
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[18%]">
                  Elemen CP
                </th>
                <th className="border border-slate-500 px-3 py-2 text-center font-bold w-[37%]">
                  Tujuan Pembelajaran (TP)
                </th>
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[14%]">
                  Aspek Kompetensi
                </th>
                <th className="border border-slate-500 px-2 py-2 text-center font-bold w-[10%]">
                  Alokasi JP
                </th>
              </tr>
            </thead>
            <tbody>
              {tp.daftarTp.map((row) => (
                <tr key={`${row.no}-${row.kodeTp}`} className="align-top">
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono-num">
                    {row.no}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono text-[11px] font-bold text-[#1B365D] whitespace-nowrap">
                    {row.kodeTp}
                  </td>
                  <td className="border border-slate-400 px-2.5 py-2 font-semibold text-slate-900">
                    {row.elemenCp}
                  </td>
                  <td className="border border-slate-400 px-3 py-2 text-slate-800 leading-relaxed">
                    <span>{row.tujuanPembelajaran}</span>
                    {row.referensiHalaman && (
                      <span className="ml-1 text-[11px] font-medium text-[#0F52BA]">
                        ({row.referensiHalaman})
                      </span>
                    )}
                  </td>
                  <td className="border border-slate-400 px-2.5 py-2 text-center text-slate-800">
                    {row.aspekKompetensi}
                  </td>
                  <td className="border border-slate-400 px-2 py-2 text-center font-mono-num font-bold text-slate-900 whitespace-nowrap">
                    {row.alokasiJp} JP
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-bold text-slate-900">
                <td
                  colSpan={5}
                  className="border border-slate-400 px-3 py-2 text-center uppercase tracking-wide text-xs"
                >
                  TOTAL ALOKASI WAKTU KESELURUHAN
                </td>
                <td className="border border-slate-400 px-2 py-2 text-center font-mono-num font-extrabold text-[#1B365D] whitespace-nowrap">
                  {tp.totalJp} JP
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN D — REKAPITULASI ALOKASI WAKTU PER ELEMEN */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#1B365D] border-b-2 border-[#1B365D] pb-1">
          BAGIAN D — REKAPITULASI ALOKASI WAKTU PER ELEMEN
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[8%]">
                  No
                </th>
                <th className="border border-slate-500 px-3 py-2 text-center font-bold w-[44%]">
                  Elemen CP
                </th>
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[16%]">
                  Jumlah TP
                </th>
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[16%]">
                  Total JP
                </th>
                <th className="border border-slate-500 px-2.5 py-2 text-center font-bold w-[16%]">
                  Persentase (%)
                </th>
              </tr>
            </thead>
            <tbody>
              {tp.rekapitulasi.map((r) => (
                <tr key={r.no} className="align-top">
                  <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num">
                    {r.no}
                  </td>
                  <td className="border border-slate-400 px-3 py-2 font-semibold text-slate-900">
                    {r.elemenCp}
                  </td>
                  <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num">
                    {r.jumlahTp}
                  </td>
                  <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num font-semibold">
                    {r.totalJp} JP
                  </td>
                  <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num">
                    {r.persentaseLabel}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-bold text-slate-900">
                <td
                  colSpan={2}
                  className="border border-slate-400 px-3 py-2 text-center uppercase tracking-wide text-xs"
                >
                  TOTAL KESELURUHAN
                </td>
                <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num font-extrabold text-[#1B365D]">
                  {tp.totalTp}
                </td>
                <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num font-extrabold text-[#1B365D]">
                  {tp.totalJp} JP
                </td>
                <td className="border border-slate-400 px-2.5 py-2 text-center font-mono-num font-extrabold text-[#1B365D]">
                  {tp.totalJp > 0 ? '100%' : '0%'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Pengesahan (Tanda Tangan Kepala Sekolah & Guru) */}
      <section className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-8 text-center text-xs sm:text-[13px] text-slate-900 break-inside-avoid">
        <div className="space-y-1">
          <p>Mengetahui,</p>
          <p className="font-bold">Kepala Sekolah</p>
          <div className="h-16" aria-hidden="true" />
          <p className="font-bold underline underline-offset-4">
            {tp.pengesahan.namaKepalaSekolah}
          </p>
          <p className="font-mono-num text-[11px] sm:text-xs text-slate-700">
            NIP. {tp.pengesahan.nipKepalaSekolah}
          </p>
        </div>

        <div className="space-y-1">
          <p>{tp.pengesahan.tempatTanggal}</p>
          <p className="font-bold">Guru</p>
          <div className="h-16" aria-hidden="true" />
          <p className="font-bold underline underline-offset-4">{tp.pengesahan.namaGuru}</p>
          <p className="font-mono-num text-[11px] sm:text-xs text-slate-700">
            NIP. {tp.pengesahan.nipGuru}
          </p>
        </div>
      </section>

      {/* Footer Reference */}
      <footer className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          {sourceReferences.length > 0 ? (
            <>
              Sumber Buku:{' '}
              <strong className="font-mono-num text-slate-700">
                {sourceReferences.join(', ')}
              </strong>
            </>
          ) : (
            'Dokumen Tujuan Pembelajaran (TP) Kurikulum Merdeka'
          )}
        </span>
        <span>BUKUCERDAS AI · Tujuan Pembelajaran (TP)</span>
      </footer>
    </article>
  );
}
