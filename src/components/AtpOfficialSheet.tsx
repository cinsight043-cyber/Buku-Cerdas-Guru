import type { NormalizedAtp } from '../utils/eduLogic';

interface AtpOfficialSheetProps {
  atp: NormalizedAtp;
  sourceReferences: string[];
  id?: string;
  className?: string;
}

export function AtpOfficialSheet({
  atp,
  sourceReferences,
  id,
  className = '',
}: AtpOfficialSheetProps) {
  return (
    <article
      id={id}
      className={`bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10 space-y-6 print-sheet text-slate-900 ${className}`}
    >
      {/* KOP + Thick Black Divider matching Format_ATP.pdf */}
      <header className="text-center pb-3 border-b-[3px] border-slate-900">
        <div className="text-sm sm:text-base font-extrabold tracking-wide text-slate-900 whitespace-pre-line leading-snug">
          {atp.kop}
        </div>
      </header>

      {/* BAGIAN A — IDENTITAS */}
      <section className="space-y-2.5">
        <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
          BAGIAN A &mdash; IDENTITAS
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-xs sm:text-sm">
            <tbody>
              <tr>
                <td className="w-[20%] border border-slate-900 bg-slate-50/70 px-3 py-2 font-bold text-slate-900">
                  Satuan Pendidikan
                </td>
                <td className="w-[30%] border border-slate-900 px-3 py-2 font-medium text-slate-900">
                  {atp.identitas.satuanPendidikan}
                </td>
                <td className="w-[20%] border border-slate-900 bg-slate-50/70 px-3 py-2 font-bold text-slate-900">
                  Mata Pelajaran
                </td>
                <td className="w-[30%] border border-slate-900 px-3 py-2 font-medium text-slate-900">
                  {atp.identitas.mataPelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-bold text-slate-900">
                  Fase / Kelas
                </td>
                <td className="border border-slate-900 px-3 py-2 font-medium text-slate-900">
                  {atp.identitas.faseKelas}
                </td>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-bold text-slate-900">
                  Tahun Pelajaran
                </td>
                <td className="border border-slate-900 px-3 py-2 font-medium text-slate-900">
                  {atp.identitas.tahunPelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-bold text-slate-900">
                  Nama Guru
                </td>
                <td className="border border-slate-900 px-3 py-2 font-medium text-slate-900">
                  {atp.identitas.namaGuru}
                </td>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-bold text-slate-900">
                  Alokasi Waktu
                </td>
                <td className="border border-slate-900 px-3 py-2 font-medium text-slate-900">
                  {atp.identitas.alokasiWaktu}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN B — ALUR URUTAN TUJUAN PEMBELAJARAN */}
      <section className="space-y-2.5">
        <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
          BAGIAN B &mdash; ALUR URUTAN TUJUAN PEMBELAJARAN
        </h2>
        <div className="border border-slate-400 p-3.5 sm:p-4 space-y-1 bg-white">
          {atp.alurUrutan.map((step, idx) => (
            <div key={`${step.kodeTp}-${idx}`} className="space-y-1">
              <div className="bg-[#1B365D] text-white px-3 py-1.5 text-xs sm:text-[13px] font-bold flex flex-wrap items-center gap-x-2">
                <span className="font-mono-num">{step.kodeTp}</span>
                {step.ringkasan && (
                  <span className="font-normal text-slate-100">&mdash; {step.ringkasan}</span>
                )}
              </div>
              {idx < atp.alurUrutan.length - 1 && (
                <div className="px-1.5 text-sm font-bold text-slate-900 leading-none select-none">
                  &rarr;
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* BAGIAN C — TABEL ALUR TUJUAN PEMBELAJARAN */}
      <section className="space-y-2.5">
        <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
          BAGIAN C &mdash; TABEL ALUR TUJUAN PEMBELAJARAN
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[4%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[8%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Kode TP
                </th>
                <th className="w-[12%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Elemen CP
                </th>
                <th className="w-[27%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Tujuan Pembelajaran
                </th>
                <th className="w-[15%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Materi Pokok
                </th>
                <th className="w-[13%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Kompetensi
                </th>
                <th className="w-[15%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Profil Pelajar Pancasila
                </th>
                <th className="w-[6%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  JP
                </th>
              </tr>
            </thead>
            <tbody>
              {atp.tabelAtp.map((row) => (
                <tr key={`${row.kodeTp}-${row.no}`} className="align-top bg-white">
                  <td className="border border-slate-900 px-2 py-2 text-center font-mono-num">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-2 py-2 text-center font-bold font-mono-num whitespace-nowrap">
                    {row.kodeTp}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 font-medium text-slate-900">
                    {row.elemenCp}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 leading-relaxed text-justify text-slate-800">
                    {row.tujuanPembelajaran}
                    {row.referensiHalaman && (
                      <span className="block text-[11px] font-mono-num text-[#0F52BA] mt-1 text-left">
                        Sumber: {row.referensiHalaman}
                      </span>
                    )}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-slate-800">
                    {row.materiPokok}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-slate-800">
                    {row.kompetensi}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-slate-800">
                    {row.profilPelajarPancasila}
                  </td>
                  <td className="border border-slate-900 px-2 py-2 text-center font-bold font-mono-num">
                    {row.jp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN D — REKAPITULASI ALOKASI WAKTU */}
      <section className="space-y-2.5">
        <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-slate-900">
          BAGIAN D &mdash; REKAPITULASI ALOKASI WAKTU
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#1B365D] text-white text-xs">
                <th className="w-[7%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[37%] border border-slate-900 px-3 py-2.5 text-center font-bold">
                  Elemen CP
                </th>
                <th className="w-[14%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Jumlah TP
                </th>
                <th className="w-[14%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  JP Sem 1
                </th>
                <th className="w-[14%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  JP Sem 2
                </th>
                <th className="w-[14%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Total JP
                </th>
              </tr>
            </thead>
            <tbody>
              {atp.rekapitulasi.map((row) => (
                <tr key={`${row.elemenCp}-${row.no}`} className="bg-white">
                  <td className="border border-slate-900 px-2.5 py-2 text-center font-mono-num">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-3 py-2 font-medium text-slate-900">
                    {row.elemenCp}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-center font-mono-num">
                    {row.jumlahTp}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-center font-mono-num">
                    {row.jpSem1}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-center font-mono-num">
                    {row.jpSem2}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2 text-center font-bold font-mono-num">
                    {row.totalJp}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-extrabold text-slate-900">
                <td
                  colSpan={2}
                  className="border border-slate-900 px-3 py-2.5 text-right tracking-wide"
                >
                  TOTAL
                </td>
                <td className="border border-slate-900 px-2.5 py-2.5 text-center font-mono-num">
                  {atp.totalRekap.jumlahTp}
                </td>
                <td className="border border-slate-900 px-2.5 py-2.5 text-center font-mono-num">
                  {atp.totalRekap.jpSem1}
                </td>
                <td className="border border-slate-900 px-2.5 py-2.5 text-center font-mono-num">
                  {atp.totalRekap.jpSem2}
                </td>
                <td className="border border-slate-900 px-2.5 py-2.5 text-center font-mono-num">
                  {atp.totalRekap.totalJp}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* LEMBAR PENGESAHAN (KEPALA SEKOLAH & GURU) */}
      <section
        aria-label="Pengesahan Alur Tujuan Pembelajaran"
        className="pt-6 pb-2 break-inside-avoid"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 sm:gap-12 px-2 sm:px-8 text-xs sm:text-sm text-slate-900 text-center">
          {/* 1. Kepala Sekolah */}
          <div className="space-y-0.5">
            <p className="text-slate-700">Mengetahui,</p>
            <p className="font-bold text-slate-900">Kepala Sekolah</p>
            <div className="h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-700 underline-offset-4 text-slate-900">
              {atp.pengesahan.namaKepalaSekolah}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {atp.pengesahan.nipKepalaSekolah}
            </p>
          </div>

          {/* 2. Guru */}
          <div className="space-y-0.5">
            <p className="text-slate-700">{atp.pengesahan.tempatTanggal}</p>
            <p className="font-bold text-slate-900">Guru</p>
            <div className="h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-700 underline-offset-4 text-slate-900">
              {atp.pengesahan.namaGuru}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {atp.pengesahan.nipGuru}
            </p>
          </div>
        </div>
      </section>

      {/* Footer Reference */}
      <footer className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Sumber Buku:{' '}
          <strong className="font-mono-num text-slate-700">
            {sourceReferences.join(', ') || 'Sesuai Buku Sumber'}
          </strong>
        </span>
        <span>BUKUCERDAS AI · Alur Tujuan Pembelajaran (ATP)</span>
      </footer>
    </article>
  );
}
