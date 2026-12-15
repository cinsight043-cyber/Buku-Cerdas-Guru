import { CheckSquare, Square } from 'lucide-react';
import { DIMENSI_PROFIL_LULUSAN } from '../types';
import type { NormalizedDeepLearningRpp } from '../utils/eduLogic';

interface RppOfficialSheetProps {
  plan: NormalizedDeepLearningRpp;
  sourceReferences: string[];
  interactive?: boolean;
  onToggleDimensi?: (dimensi: string) => void;
  id?: string;
  className?: string;
}

export function RppOfficialSheet({
  plan,
  sourceReferences,
  interactive = false,
  onToggleDimensi,
  id,
  className = '',
}: RppOfficialSheetProps) {
  const selectedDimensiSet = new Set(
    (plan.dimensiProfilLulusan ?? []).map((d) => d.toLowerCase()),
  );

  const dimensiGridClass = interactive
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5'
    : 'grid grid-cols-2 sm:grid-cols-4 gap-2.5';

  const assessmentGridClass = interactive
    ? 'grid grid-cols-1 md:grid-cols-3 gap-3'
    : 'grid grid-cols-1 sm:grid-cols-3 gap-3';

  return (
    <article
      id={id}
      className={`bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-10 space-y-6 print-sheet text-slate-900 ${className}`}
    >
      {/* Document Centered Title */}
      <header className="text-center space-y-1 pb-2">
        <h2 className="text-lg sm:text-xl font-extrabold tracking-wide uppercase text-slate-900">
          PERENCANAAN PEMBELAJARAN
        </h2>
        <p className="text-sm sm:text-base font-medium text-slate-700">
          &ldquo;{plan.tema}&rdquo;
        </p>
      </header>

      {/* A. IDENTITAS MODUL */}
      <section className="border border-slate-300 rounded-lg overflow-hidden">
        <div className="bg-[#D9EAD3] px-4 py-2 border-b border-slate-300">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900">
            A. &nbsp;IDENTITAS MODUL
          </h3>
        </div>
        <div className="p-4 sm:p-5">
          <dl className="grid grid-cols-1 gap-2 text-xs sm:text-sm">
            {[
              ['Nama Sekolah', plan.identitas.namaSekolah],
              ['Nama Penyusun', plan.identitas.namaPenyusun],
              ['Mata Pelajaran', plan.identitas.mataPelajaran],
              ['Kelas / Fase / Semester', plan.identitas.kelasFaseSemester],
              ['Alokasi Waktu', plan.identitas.alokasiWaktu],
              ['Tahun Pelajaran', plan.identitas.tahunPelajaran],
            ].map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-2 border-b border-slate-100 pb-1.5 last:border-0 last:pb-0"
              >
                <dt className="sm:col-span-4 font-medium text-slate-700">{label}</dt>
                <dd className="sm:col-span-8 text-slate-900 font-semibold flex gap-2">
                  <span className="hidden sm:inline text-slate-400">:</span>
                  <span>{value}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* B. IDENTIFIKASI */}
      <section className="border border-slate-300 rounded-lg overflow-hidden">
        <div className="bg-[#D9EAD3] px-4 py-2 border-b border-slate-300">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900">
            B. &nbsp;IDENTIFIKASI
          </h3>
        </div>
        <div className="p-4 sm:p-5 space-y-3">
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900">
              Dimensi Profil Lulusan
            </h4>
            <p className="text-xs italic text-slate-600 mt-0.5">
              {interactive
                ? 'Pilihlah dimensi profil lulusan yang akan dicapai dalam pembelajaran (klik kotak untuk menyesuaikan):'
                : 'Pilihlah dimensi profil lulusan yang akan dicapai dalam pembelajaran:'}
            </p>
          </div>

          <div className={dimensiGridClass}>
            {DIMENSI_PROFIL_LULUSAN.map((dimensi) => {
              const checked = selectedDimensiSet.has(dimensi.toLowerCase());
              const cardClasses = `text-left flex items-start gap-2 rounded-xl border p-2.5 text-xs transition-colors ${
                checked
                  ? 'bg-emerald-50/90 border-emerald-400 text-slate-900 font-semibold'
                  : 'bg-white border-slate-200 text-slate-600'
              }`;

              if (interactive && onToggleDimensi) {
                return (
                  <button
                    key={dimensi}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => onToggleDimensi(dimensi)}
                    className={`${cardClasses} hover:border-slate-300 cursor-pointer`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-snug">{dimensi}</span>
                  </button>
                );
              }

              return (
                <div key={dimensi} className={cardClasses}>
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-snug">{dimensi}</span>
                </div>
              );
            })}
          </div>

          {plan.alasanPemilihanDimensi && (
            <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-200/80 leading-relaxed text-justify">
              {plan.alasanPemilihanDimensi}
            </p>
          )}
        </div>
      </section>

      {/* C. DESAIN PEMBELAJARAN */}
      <section className="border border-slate-300 rounded-lg overflow-hidden">
        <div className="bg-[#D9EAD3] px-4 py-2 border-b border-slate-300">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900">
            C. &nbsp;DESAIN PEMBELAJARAN
          </h3>
        </div>

        <div className="divide-y divide-slate-300 text-xs sm:text-sm">
          <div className="p-4 sm:p-5 space-y-2">
            <h4 className="font-bold text-slate-900">Tujuan Pembelajaran</h4>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-800 leading-relaxed text-justify">
              {plan.desainPembelajaran.tujuanPembelajaran.map((tujuan, idx) => (
                <li key={idx}>{tujuan}</li>
              ))}
            </ul>
            {plan.desainPembelajaran.catatanSumberTujuan && (
              <p className="text-xs italic text-slate-600 pt-1 leading-relaxed">
                Catatan sumber: {plan.desainPembelajaran.catatanSumberTujuan}
              </p>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <h4 className="font-bold text-slate-900">Praktik Pedagogis</h4>
            <p className="text-slate-800 leading-relaxed text-justify">
              {plan.desainPembelajaran.praktikPedagogis}
            </p>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <h4 className="font-bold text-slate-900">Kemitraan Pembelajaran (opsional)</h4>
            <p className="text-slate-800 leading-relaxed text-justify">
              {plan.desainPembelajaran.kemitraanPembelajaran}
            </p>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <h4 className="font-bold text-slate-900">Lingkungan Pembelajaran</h4>
            <p className="text-slate-800 leading-relaxed text-justify">
              {plan.desainPembelajaran.lingkunganPembelajaran}
            </p>
          </div>

          <div className="p-4 sm:p-5 space-y-1.5">
            <h4 className="font-bold text-slate-900">Pemanfaatan Digital (opsional)</h4>
            <p className="text-slate-800 leading-relaxed text-justify">
              {plan.desainPembelajaran.pemanfaatanDigital}
            </p>
          </div>
        </div>
      </section>

      {/* D. PENGALAMAN BELAJAR */}
      <section className="border border-slate-300 rounded-lg overflow-hidden">
        <div className="bg-[#D9EAD3] px-4 py-2 border-b border-slate-300">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900">
            D. &nbsp;PENGALAMAN BELAJAR
          </h3>
        </div>

        <div className="divide-y divide-slate-300 text-xs sm:text-sm">
          {/* Langkah-Langkah Pembelajaran Intro */}
          <div className="p-4 sm:p-5 space-y-1.5 bg-slate-50/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-slate-900">Langkah-Langkah Pembelajaran</h4>
              <span className="text-xs font-mono-num text-slate-600">
                {plan.pengalamanBelajar.jumlahPertemuan}
              </span>
            </div>
            <p className="text-xs italic text-slate-700 leading-relaxed text-justify">
              {plan.pengalamanBelajar.gambaranUmum}
            </p>
          </div>

          {/* Memahami */}
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-bold text-slate-900">Memahami</h4>
                <p className="text-xs italic text-slate-600">
                  Prinsip pembelajaran:{' '}
                  <span className="font-semibold text-emerald-800 not-italic">
                    {plan.pengalamanBelajar.memahami.prinsipPembelajaran.join(', ')}
                  </span>
                </p>
              </div>
              {plan.pengalamanBelajar.memahami.referensiHalaman && (
                <span className="text-xs font-mono-num text-[#0F52BA] font-semibold">
                  Sumber: {plan.pengalamanBelajar.memahami.referensiHalaman}
                </span>
              )}
            </div>
            {plan.pengalamanBelajar.memahami.deskripsiKegiatan && (
              <p className="text-slate-800 leading-relaxed text-justify">
                {plan.pengalamanBelajar.memahami.deskripsiKegiatan}
              </p>
            )}
            {plan.pengalamanBelajar.memahami.langkahKegiatan.length > 0 && (
              <ol className="list-decimal pl-5 space-y-1.5 text-slate-800 leading-relaxed text-justify">
                {plan.pengalamanBelajar.memahami.langkahKegiatan.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            )}
            {plan.pengalamanBelajar.memahami.pengetahuanTerkait && (
              <p className="text-xs text-slate-700 bg-emerald-50/60 border border-emerald-200/70 rounded-xl px-3.5 py-2 leading-relaxed text-justify">
                <strong>Pengetahuan Esensial, Aplikatif &amp; Nilai Karakter:</strong>{' '}
                {plan.pengalamanBelajar.memahami.pengetahuanTerkait}
              </p>
            )}
          </div>

          {/* Mengaplikasi */}
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-bold text-slate-900">Mengaplikasi</h4>
                <p className="text-xs italic text-slate-600">
                  Prinsip pembelajaran:{' '}
                  <span className="font-semibold text-emerald-800 not-italic">
                    {plan.pengalamanBelajar.mengaplikasi.prinsipPembelajaran.join(', ')}
                  </span>
                </p>
              </div>
              {plan.pengalamanBelajar.mengaplikasi.referensiHalaman && (
                <span className="text-xs font-mono-num text-[#0F52BA] font-semibold">
                  Sumber: {plan.pengalamanBelajar.mengaplikasi.referensiHalaman}
                </span>
              )}
            </div>
            {plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan && (
              <p className="text-slate-800 leading-relaxed text-justify">
                {plan.pengalamanBelajar.mengaplikasi.deskripsiKegiatan}
              </p>
            )}
            {plan.pengalamanBelajar.mengaplikasi.langkahKegiatan.length > 0 && (
              <ol className="list-decimal pl-5 space-y-1.5 text-slate-800 leading-relaxed text-justify">
                {plan.pengalamanBelajar.mengaplikasi.langkahKegiatan.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            )}
          </div>

          {/* Merefleksi */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-bold text-slate-900">Merefleksi</h4>
                <p className="text-xs italic text-slate-600">
                  Prinsip pembelajaran:{' '}
                  <span className="font-semibold text-emerald-800 not-italic">
                    {plan.pengalamanBelajar.merefleksi.prinsipPembelajaran.join(', ')}
                  </span>
                </p>
              </div>
              {plan.pengalamanBelajar.merefleksi.referensiHalaman && (
                <span className="text-xs font-mono-num text-[#0F52BA] font-semibold">
                  Sumber: {plan.pengalamanBelajar.merefleksi.referensiHalaman}
                </span>
              )}
            </div>

            <div className="space-y-2.5 pl-1">
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">
                  a. Evaluasi dan pemaknaan proses, hasil tindakan/praktik nyata, serta tindak
                  lanjut:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-slate-800 leading-relaxed text-justify">
                  {plan.pengalamanBelajar.merefleksi.evaluasiDanTindakLanjut.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-slate-900">
                  b. Pengelolaan proses belajar secara mandiri (strategi berhasil &amp; perbaikan
                  motivasi/kepercayaan diri):
                </p>
                <ul className="list-disc pl-6 space-y-1 text-slate-800 leading-relaxed text-justify">
                  {plan.pengalamanBelajar.merefleksi.pengelolaanBelajarMandiri.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* E. Asesmen Pembelajaran */}
      <section className="border border-slate-300 rounded-lg overflow-hidden">
        <div className="bg-[#D9EAD3] px-4 py-2 border-b border-slate-300">
          <h3 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900">
            E. &nbsp;Asesmen Pembelajaran
          </h3>
        </div>
        <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
          {plan.asesmenPembelajaran.ringkasan && (
            <p className="italic text-slate-700 text-justify">
              {plan.asesmenPembelajaran.ringkasan}
            </p>
          )}

          {plan.asesmenPembelajaran.asesmenAwal && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <p className="font-bold text-slate-900 mb-1">Asesmen Awal Pembelajaran</p>
              <p className="text-justify">{plan.asesmenPembelajaran.asesmenAwal}</p>
            </div>
          )}

          <div className={assessmentGridClass}>
            <div className="rounded-xl bg-blue-50/60 border border-blue-200/80 p-3.5 space-y-1">
              <p className="font-bold text-[#0F52BA] text-xs">Assessment as Learning</p>
              <p className="text-[11px] text-slate-500">
                Asesmen sebagai pembelajaran (penilaian diri &amp; sejawat)
              </p>
              <p className="text-xs text-slate-800 pt-1 leading-relaxed text-justify">
                {plan.asesmenPembelajaran.assessmentAsLearning}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-3.5 space-y-1">
              <p className="font-bold text-emerald-900 text-xs">Assessment for Learning</p>
              <p className="text-[11px] text-slate-500">
                Asesmen untuk pembelajaran (umpan balik proses)
              </p>
              <p className="text-xs text-slate-800 pt-1 leading-relaxed text-justify">
                {plan.asesmenPembelajaran.assessmentForLearning}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3.5 space-y-1">
              <p className="font-bold text-amber-950 text-xs">Assessment of Learning</p>
              <p className="text-[11px] text-slate-500">
                Asesmen hasil pembelajaran (pencapaian &amp; tindak lanjut)
              </p>
              <p className="text-xs text-slate-800 pt-1 leading-relaxed text-justify">
                {plan.asesmenPembelajaran.assessmentOfLearning}
              </p>
            </div>
          </div>

          {plan.asesmenPembelajaran.teknikDanInstrumen.length > 0 && (
            <div className="pt-1">
              <p className="font-bold text-slate-900 mb-1.5 text-xs">
                Teknik &amp; Instrumen Penilaian yang Digunakan:
              </p>
              <div className="flex flex-wrap gap-2">
                {plan.asesmenPembelajaran.teknikDanInstrumen.map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* LEMBAR PENGESAHAN (TANDA TANGAN KEPALA SEKOLAH & GURU) */}
      <section
        aria-label="Pengesahan Perencanaan Pembelajaran"
        className="pt-6 pb-2 break-inside-avoid"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 sm:gap-12 px-2 sm:px-6 text-xs sm:text-sm text-slate-900">
          {/* 1. Kepala Sekolah */}
          <div className="space-y-0.5 text-center sm:text-left">
            <p className="text-slate-700">Mengetahui,</p>
            <p className="font-bold text-slate-900">Kepala Sekolah</p>
            <div className="h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-700 underline-offset-4 text-slate-900">
              {plan.pengesahan.namaKepalaSekolah}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {plan.pengesahan.nipKepalaSekolah}
            </p>
          </div>

          {/* 2. Guru */}
          <div className="space-y-0.5 text-center sm:text-left sm:pl-10">
            <p className="text-slate-700">{plan.pengesahan.tempatTanggal}</p>
            <p className="font-bold text-slate-900">Guru Mata Pelajaran</p>
            <div className="h-20" aria-hidden="true" />
            <p className="font-bold underline decoration-slate-700 underline-offset-4 text-slate-900">
              {plan.pengesahan.namaGuru}
            </p>
            <p className="text-xs text-slate-700 font-mono-num">
              NIP. {plan.pengesahan.nipGuru}
            </p>
          </div>
        </div>
      </section>

      {/* Footer Reference */}
      <footer className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Sumber Buku:{' '}
          <strong className="font-mono-num text-slate-700">
            {sourceReferences.join(', ') || 'Sesuai Bab'}
          </strong>
        </span>
        <span>BUKUCERDAS AI · Perencanaan Pembelajaran Mendalam (Deep Learning)</span>
      </footer>
    </article>
  );
}
