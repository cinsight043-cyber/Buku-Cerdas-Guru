import { Check } from 'lucide-react';
import type { NormalizedAnalisisCp } from '../utils/eduLogic';

interface AnalisisCpOfficialSheetProps {
  analisis: NormalizedAnalisisCp;
  sourceReferences: string[];
  id?: string;
  className?: string;
}

/**
 * 1:1 official Analisis Capaian Pembelajaran (CP) renderer mirroring Format_Analisis_CP.pdf:
 * - Centered KOP header with thick black bottom rule
 * - Bold uppercase underlined section headings (BAGIAN A s.d. BAGIAN G)
 * - Navy (#1B365D) table headers with crisp black borders
 * - Checkmarks in Bagian G Relevansi column
 * - Centered 2-column Kepala Sekolah & Guru pengesahan block
 */
export function AnalisisCpOfficialSheet({
  analisis,
  sourceReferences,
  id,
  className = '',
}: AnalisisCpOfficialSheetProps) {
  return (
    <article
      id={id}
      className={`bg-white rounded-3xl border border-slate-200/90 shadow-xs px-5 py-7 sm:px-10 sm:py-10 space-y-6 text-slate-900 ${className}`}
    >
      {/* KOP + Thick Black Horizontal Rule */}
      <header>
        <div className="text-center border-b-[3px] border-slate-900 pb-3">
          <p className="text-sm sm:text-base font-bold tracking-wide text-slate-900 whitespace-pre-line">
            {analisis.kop}
          </p>
        </div>
      </header>

      {/* BAGIAN A — IDENTITAS */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN A — IDENTITAS
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-[13px]">
            <tbody>
              <tr>
                <td className="w-[34%] sm:w-[30%] border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Satuan Pendidikan
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {analisis.identitas.satuanPendidikan}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Mata Pelajaran
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800 font-medium">
                  {analisis.identitas.mataPelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Fase / Kelas
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {analisis.identitas.faseKelas}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Tahun Pelajaran
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {analisis.identitas.tahunPelajaran}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  Nama Guru
                </td>
                <td className="border border-slate-900 px-3 py-2 text-slate-800">
                  {analisis.identitas.namaGuru}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 bg-slate-50/70 px-3 py-2 font-semibold text-slate-900">
                  NIP / NUPTK
                </td>
                <td className="border border-slate-900 px-3 py-2 font-mono-num text-slate-800">
                  {analisis.identitas.nipNuptk}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN B — RASIONAL MATA PELAJARAN */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN B — RASIONAL MATA PELAJARAN
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[9%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[24%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Uraian
                </th>
                <th className="w-[67%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Deskripsi
                </th>
              </tr>
            </thead>
            <tbody>
              {analisis.rasionalMapel.map((row) => (
                <tr key={`ras-${row.no}`}>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top font-semibold text-slate-900">
                    {row.uraian}
                  </td>
                  <td className="border border-slate-900 px-3 py-2.5 align-top text-slate-800 leading-relaxed text-justify">
                    {row.deskripsi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN C — TUJUAN MATA PELAJARAN */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN C — TUJUAN MATA PELAJARAN
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[8%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[22%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Tujuan
                </th>
                <th className="w-[70%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Indikator Umum
                </th>
              </tr>
            </thead>
            <tbody>
              {analisis.tujuanMapel.map((row) => (
                <tr key={`tuj-${row.no}`}>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top font-semibold text-slate-900">
                    {row.tujuan}
                  </td>
                  <td className="border border-slate-900 px-3 py-2.5 align-top text-slate-800 leading-relaxed text-justify">
                    {row.indikatorUmum}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN D — KARAKTERISTIK MATA PELAJARAN & ELEMEN CP */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN D — KARAKTERISTIK MATA PELAJARAN &amp; ELEMEN CP
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[7%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[20%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Elemen
                </th>
                <th className="w-[25%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Deskripsi Elemen
                </th>
                <th className="w-[48%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Cakupan Konten Utama
                </th>
              </tr>
            </thead>
            <tbody>
              {analisis.karakteristikElemen.map((row) => (
                <tr key={`el-${row.no}`}>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top font-semibold text-slate-900">
                    {row.elemen}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top text-slate-800 leading-relaxed">
                    {row.deskripsiElemen}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top text-slate-800 leading-relaxed">
                    {row.cakupanKontenUtama}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN E — CAPAIAN PEMBELAJARAN FASE */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN E — CAPAIAN PEMBELAJARAN FASE
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[12%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Fase
                </th>
                <th className="w-[34%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Capaian Pembelajaran
                </th>
                <th className="w-[26%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Kompetensi Kunci
                </th>
                <th className="w-[28%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Konten / Materi Pokok
                </th>
              </tr>
            </thead>
            <tbody>
              {analisis.capaianFase.map((row, idx) => (
                <tr key={`fase-${idx}`}>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-bold text-slate-900">
                    {row.fase}
                  </td>
                  <td className="border border-slate-900 px-3 py-2.5 align-top text-slate-800 leading-relaxed text-justify">
                    {row.capaianPembelajaran}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top text-slate-800 leading-relaxed">
                    {row.kompetensiKunci}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top text-slate-800 leading-relaxed">
                    {row.kontenMateriPokok}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN F — PENJABARAN KATA KERJA OPERASIONAL (KKO) */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN F — PENJABARAN KATA KERJA OPERASIONAL (KKO)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[8%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[32%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Elemen
                </th>
                <th className="w-[60%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  KKO &amp; Arah Tujuan Pembelajaran
                </th>
              </tr>
            </thead>
            <tbody>
              {analisis.penjabaranKko.map((row) => (
                <tr key={`kko-${row.no}`}>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top font-semibold text-slate-900">
                    {row.elemen}
                  </td>
                  <td className="border border-slate-900 px-3 py-2.5 align-top text-slate-800 leading-relaxed">
                    {row.kkoArahTp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN G — KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA */}
      <section className="space-y-2.5">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase underline decoration-slate-950 decoration-[1.5px] underline-offset-4">
          BAGIAN G — KETERKAITAN DENGAN PROFIL PELAJAR PANCASILA
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[580px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="w-[8%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  No
                </th>
                <th className="w-[38%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Dimensi Profil Lulusan
                </th>
                <th className="w-[36%] border border-slate-900 px-2.5 py-2.5 text-center font-bold">
                  Elemen Terkait
                </th>
                <th className="w-[18%] border border-slate-900 px-2 py-2.5 text-center font-bold">
                  Relevansi
                </th>
              </tr>
            </thead>
            <tbody>
              {analisis.keterkaitanProfil.map((row) => (
                <tr key={`prof-${row.no}`}>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-top font-mono-num text-slate-800">
                    {row.no}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top font-semibold text-slate-900">
                    {row.dimensiProfilLulusan}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-2.5 align-top text-slate-800">
                    {row.elemenTerkait}
                  </td>
                  <td className="border border-slate-900 px-2 py-2.5 text-center align-middle font-bold text-slate-900">
                    {row.relevansi ? (
                      <span
                        className="inline-flex items-center justify-center"
                        aria-label="Relevan"
                      >
                        <Check className="w-4 h-4 stroke-[2.6] text-slate-900" />
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* LEMBAR PENGESAHAN (TANDA TANGAN 1. KEPALA SEKOLAH, 2. GURU) */}
      <section aria-label="Pengesahan Analisis CP" className="pt-8 pb-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 text-center text-xs sm:text-[13px] text-slate-900">
          <div className="space-y-0.5">
            <p className="text-slate-700">Mengetahui,</p>
            <p className="font-bold text-slate-900">Kepala Sekolah</p>
            <div className="h-16 sm:h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-900 underline-offset-4">
              {analisis.pengesahan.namaKepalaSekolah}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {analisis.pengesahan.nipKepalaSekolah}
            </p>
          </div>
          <div className="space-y-0.5">
            <p className="text-slate-700">{analisis.pengesahan.tempatTanggal}</p>
            <p className="font-bold text-slate-900">Guru</p>
            <div className="h-16 sm:h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-900 underline-offset-4">
              {analisis.pengesahan.namaGuru}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {analisis.pengesahan.nipGuru}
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
        <span>BUKUCERDAS AI · Analisis Capaian Pembelajaran (CP)</span>
      </footer>
    </article>
  );
}
