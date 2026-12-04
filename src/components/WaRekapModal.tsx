'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  adalahTuntasSpp,
  hitungLamaHari,
  normalisasiNamaTeks,
  type RekapPetugasItem,
} from '@/lib/berkas-engine';
import type { BerkasRecord } from '@/types/simon';

export type ModeWaRekap = 'PU' | 'PG';

interface WaRekapModalProps {
  open: boolean;
  initialMode: ModeWaRekap;
  initialPetugasTunggal: string | null; // null = semua aktif; string = 1 nama PU/PG tertentu
  daftarBerkas: BerkasRecord[];
  rekapPU: RekapPetugasItem[];
  rekapPG: RekapPetugasItem[];
  belumSetorPU: number;
  onTutup: () => void;
  onToast: (msg: string) => void;
}

interface OpsiIsiPesan {
  judulRingkasan: boolean;
  totalBerkas: boolean;
  jumlahAktif: boolean;
  belumSetor: boolean;
  tunggakanBatas: boolean;
  persenTuntas: boolean;
  daftarNomorBerkas: boolean;
  kalimatPenutup: boolean;
}

const DEFAULT_OPSI: OpsiIsiPesan = {
  judulRingkasan: true,
  totalBerkas: false,
  jumlahAktif: true,
  belumSetor: true,
  tunggakanBatas: true,
  persenTuntas: true,
  daftarNomorBerkas: false,
  kalimatPenutup: true,
};

export default function WaRekapModal({
  open,
  initialMode,
  initialPetugasTunggal,
  daftarBerkas,
  rekapPU,
  rekapPG,
  belumSetorPU,
  onTutup,
  onToast,
}: WaRekapModalProps) {
  const [mode, setMode] = useState<ModeWaRekap>(initialMode);
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [opsi, setOpsi] = useState<OpsiIsiPesan>(DEFAULT_OPSI);
  const [catatanPenutup, setCatatanPenutup] = useState(
    'Mohon bantuan tindak lanjut & penyetoran berkas yang masih berjalan. Terima kasih.'
  );
  const [customDraft, setCustomDraft] = useState<string | null>(null);

  const daftarSumber = mode === 'PU' ? rekapPU : rekapPG;

  // Inisialisasi saat modal dibuka
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setCustomDraft(null);
    const list = initialMode === 'PU' ? rekapPU : rekapPG;
    if (initialPetugasTunggal) {
      setSelectedNames([initialPetugasTunggal]);
    } else {
      setSelectedNames(list.filter((r) => r.aktif > 0).map((r) => r.nama));
    }
  }, [open, initialMode, initialPetugasTunggal, rekapPU, rekapPG]);

  // Tutup modal dengan Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onTutup]);

  const handleGantiMode = (nextMode: ModeWaRekap) => {
    setMode(nextMode);
    setCustomDraft(null);
    const list = nextMode === 'PU' ? rekapPU : rekapPG;
    setSelectedNames(list.filter((r) => r.aktif > 0).map((r) => r.nama));
  };

  const toggleNama = (nama: string) => {
    setCustomDraft(null);
    setSelectedNames((prev) =>
      prev.includes(nama) ? prev.filter((n) => n !== nama) : [...prev, nama]
    );
  };

  const pilihPresetPetugas = (jenis: 'TUNGGAKAN' | 'AKTIF' | 'SEMUA' | 'KOSONG') => {
    setCustomDraft(null);
    if (jenis === 'KOSONG') {
      setSelectedNames([]);
    } else if (jenis === 'SEMUA') {
      setSelectedNames(daftarSumber.map((r) => r.nama));
    } else if (jenis === 'AKTIF') {
      setSelectedNames(daftarSumber.filter((r) => r.aktif > 0).map((r) => r.nama));
    } else {
      setSelectedNames(daftarSumber.filter((r) => r.tunggakanBatas > 0).map((r) => r.nama));
    }
  };

  const toggleOpsi = (key: keyof OpsiIsiPesan) => {
    setCustomDraft(null);
    setOpsi((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Kumpulkan daftar nomor berkas belum setor / tunggakan per nama PU atau PG
  const berkasPerPetugas = useMemo(() => {
    const map = new Map<string, BerkasRecord[]>();
    if (!opsi.daftarNomorBerkas) return map;

    daftarBerkas.forEach((b) => {
      if (adalahTuntasSpp(b.statusStandar)) return;
      if (mode === 'PU') {
        const adalahUkur = Boolean(b.noBerkasUkur || !b.nonUkur);
        const pu = normalisasiNamaTeks(b.namaPU || '');
        if (!pu || !adalahUkur || b.tglSetorPUISO) return;
        if (!map.has(pu)) map.set(pu, []);
        map.get(pu)!.push(b);
      } else {
        const pg = normalisasiNamaTeks(b.namaPG || '');
        if (!pg) return;
        if (!map.has(pg)) map.set(pg, []);
        map.get(pg)!.push(b);
      }
    });

    // Urutkan dari yang terlama tertahan
    map.forEach((arr) => {
      arr.sort((a, b) => {
        const hA = hitungLamaHari(a.tglSPKISO || a.tanggalPosisiISO) ?? -1;
        const hB = hitungLamaHari(b.tglSPKISO || b.tanggalPosisiISO) ?? -1;
        return hB - hA;
      });
    });
    return map;
  }, [daftarBerkas, mode, opsi.daftarNomorBerkas]);

  const pesanOtomatis = useMemo(() => {
    const terpilih = daftarSumber.filter((r) => selectedNames.includes(r.nama));
    const lines: string[] = [];
    const batasLabel = mode === 'PU' ? '>10 Hari' : '>4 Hari';
    const belumSetorLabel = mode === 'PU' ? 'Belum Setor PU' : 'Belum Korsub';
    const totalBatasTerpilih = terpilih.reduce((acc, r) => acc + r.tunggakanBatas, 0);
    const totalBelumSetorTerpilih = terpilih.reduce((acc, r) => acc + r.belumSetor, 0);
    const tunggal = terpilih.length === 1;

    if (opsi.judulRingkasan) {
      if (tunggal) {
        lines.push(
          `*REKAP BERKAS ${mode} ${terpilih[0].nama} — SIMON SPP*`
        );
      } else {
        lines.push(
          mode === 'PU'
            ? '*REKAP TUNGGAKAN PETUGAS UKUR (PU) — SIMON SPP*'
            : '*REKAP TUNGGAKAN PETUGAS GAMBAR (PG) — SIMON SPP*'
        );
        lines.push(
          `Total Berkas OPNAME: ${daftarBerkas.length.toLocaleString('id-ID')} | Petugas Dipilih: ${terpilih.length}`
        );
        if (mode === 'PU') {
          lines.push(
            `Belum Setor PU (Dipilih): ${totalBelumSetorTerpilih} (Total Aktif SPK: ${belumSetorPU}) | ${batasLabel}: ${totalBatasTerpilih}`
          );
        } else {
          lines.push(
            `Belum Korsub (Dipilih): ${totalBelumSetorTerpilih} | ${batasLabel}: ${totalBatasTerpilih}`
          );
        }
      }
      lines.push('');
    }

    if (terpilih.length === 0) {
      lines.push('(Belum ada petugas yang dipilih — centang nama petugas di sebelah kiri)');
    } else {
      const batasDaftar = tunggal ? 30 : 10;
      const judulDaftarBerkas =
        mode === 'PU' ? 'Daftar Berkas Belum Setor PU' : 'Daftar Berkas Aktif PG';

      terpilih.forEach((r, idx) => {
        const bagian: string[] = [];
        if (opsi.totalBerkas) bagian.push(`Total ${r.total}`);
        if (opsi.persenTuntas) bagian.push(`Tuntas ${r.selesai} (${r.persenTuntas}%)`);
        if (opsi.jumlahAktif) bagian.push(`Belum Tuntas ${r.aktif}`);
        if (opsi.belumSetor) bagian.push(`${belumSetorLabel} ${r.belumSetor}`);
        if (opsi.tunggakanBatas) bagian.push(`Tunggakan ${batasLabel}: ${r.tunggakanBatas}`);

        const detailTeks = bagian.join(' | ');

        if (tunggal) {
          lines.push(`*${r.nama}*`);
          if (opsi.totalBerkas) lines.push(`• Total Berkas: ${r.total}`);
          if (opsi.persenTuntas) {
            lines.push(`• Selesai / Tuntas: ${r.selesai} berkas (${r.persenTuntas}%)`);
          }
          if (opsi.jumlahAktif) lines.push(`• Belum Tuntas: ${r.aktif}`);
          if (opsi.belumSetor) lines.push(`• ${belumSetorLabel}: ${r.belumSetor}`);
          if (opsi.tunggakanBatas) lines.push(`• Tunggakan ${batasLabel}: ${r.tunggakanBatas}`);
        } else {
          const barisUtama = detailTeks
            ? `${idx + 1}. *${r.nama}*: ${detailTeks}`
            : `${idx + 1}. *${r.nama}*`;
          lines.push(barisUtama);
        }

        if (opsi.daftarNomorBerkas) {
          const listB = berkasPerPetugas.get(r.nama) || [];
          if (listB.length > 0) {
            if (tunggal) {
              lines.push('');
              lines.push(`*${judulDaftarBerkas} (${listB.length}):*`);
            } else {
              lines.push(`   _${judulDaftarBerkas} (${listB.length}):_`);
            }
            listB.slice(0, batasDaftar).forEach((b) => {
              const no = b.noBerkasUkur || b.nonUkur || b.berkas;
              const h = hitungLamaHari(b.tglSPKISO || b.tanggalPosisiISO);
              const ketHari = h !== null ? ` (${h} hr)` : '';
              lines.push(`   - ${no} • ${b.nama}${b.desa ? ` [${b.desa}]` : ''}${ketHari}`);
            });
            if (listB.length > batasDaftar) {
              lines.push(`   - ...dan ${listB.length - batasDaftar} berkas lainnya`);
            }
          }
        }
      });
    }

    if (opsi.kalimatPenutup && catatanPenutup.trim()) {
      lines.push('');
      lines.push(catatanPenutup.trim());
    }

    return lines.join('\n').trim();
  }, [
    daftarSumber,
    selectedNames,
    mode,
    opsi,
    daftarBerkas.length,
    belumSetorPU,
    berkasPerPetugas,
    catatanPenutup,
  ]);

  if (!open) return null;

  const teksFinal = customDraft !== null ? customDraft : pesanOtomatis;

  const handleSalin = async () => {
    if (!teksFinal.trim() || selectedNames.length === 0) {
      onToast('Pilih minimal 1 petugas terlebih dahulu.');
      return;
    }
    try {
      await navigator.clipboard.writeText(teksFinal);
      onToast(`Pesan Rekap ${mode} (${selectedNames.length} petugas) disalin ke clipboard!`);
    } catch {
      onToast('Gagal menyalin otomatis. Anda bisa salin langsung dari kotak pratinjau.');
    }
  };

  const handleBukaWhatsApp = () => {
    if (!teksFinal.trim() || selectedNames.length === 0) {
      onToast('Pilih minimal 1 petugas terlebih dahulu.');
      return;
    }
    const url = `https://wa.me/?text=${encodeURIComponent(teksFinal)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const daftarCheckboxIsi: { key: keyof OpsiIsiPesan; label: string }[] = [
    { key: 'judulRingkasan', label: 'Judul & Ringkasan Total' },
    { key: 'totalBerkas', label: 'Total Berkas' },
    { key: 'persenTuntas', label: 'Selesai / Tuntas (%)' },
    { key: 'jumlahAktif', label: 'Belum Tuntas' },
    {
      key: 'belumSetor',
      label: mode === 'PU' ? 'Belum Setor PU' : 'Belum Masuk Korsub',
    },
    {
      key: 'tunggakanBatas',
      label: mode === 'PU' ? 'Tunggakan > 10 Hari' : 'Tunggakan > 4 Hari',
    },
    {
      key: 'daftarNomorBerkas',
      label:
        mode === 'PU'
          ? 'Daftar No. Berkas Belum Setor'
          : 'Daftar No. Berkas Aktif PG',
    },
    { key: 'kalimatPenutup', label: 'Kalimat Penutup / Catatan' },
  ];

  return (
    <div
      id="modal-wa-rekap"
      role="dialog"
      aria-modal="true"
      aria-label="Susun Pesan WhatsApp Rekap"
      onClick={(e) => {
        if (e.target === e.currentTarget) onTutup();
      }}
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-[#10172A] rounded-[24px] shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header Modal */}
        <div className="px-6 py-4 bg-[#F7F9FC] dark:bg-[#162038] border-b border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Susun &amp; Filter Pesan WhatsApp
            </span>
            <h3 className="text-[18px] font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              Pilih Pesan Rekap {mode === 'PU' ? 'Petugas Ukur (PU)' : 'Petugas Gambar (PG)'}
            </h3>
          </div>
          <button
            type="button"
            id="btn-tutup-wa-modal"
            onClick={onTutup}
            aria-label="Tutup Modal Salin WA"
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/70 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Isi Modal: 2 Kolom (Kiri: Filter & Centang Isi, Kanan: Pratinjau Langsung) */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Kolom Kiri */}
          <div className="lg:col-span-6 space-y-5">
            {/* Switch PU / PG */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Kategori Rekap:</span>
              <div className="inline-flex rounded-xl bg-[#F4F7FB] dark:bg-[#131B31] p-1 border border-slate-200/70 dark:border-slate-700/60">
                <button
                  type="button"
                  id="wa-mode-PU"
                  onClick={() => handleGantiMode('PU')}
                  className={
                    mode === 'PU'
                      ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#10172A] text-brand-blue shadow-2xs transition-smooth'
                      : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }
                >
                  PU ({rekapPU.length})
                </button>
                <button
                  type="button"
                  id="wa-mode-PG"
                  onClick={() => handleGantiMode('PG')}
                  className={
                    mode === 'PG'
                      ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-[#10172A] text-brand-blue shadow-2xs transition-smooth'
                      : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }
                >
                  PG ({rekapPG.length})
                </button>
              </div>
            </div>

            {/* Filter Pilih Petugas */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  1. Pilih {mode} yang Dikirim ({selectedNames.length}/{daftarSumber.length})
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    id="wa-preset-tunggakan"
                    onClick={() => pilihPresetPetugas('TUNGGAKAN')}
                    className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold"
                  >
                    {mode === 'PU' ? '>10 Hr' : '>4 Hr'}
                  </button>
                  <button
                    type="button"
                    id="wa-preset-aktif"
                    onClick={() => pilihPresetPetugas('AKTIF')}
                    className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-brand-blue font-bold"
                  >
                    Aktif
                  </button>
                  <button
                    type="button"
                    id="wa-preset-semua"
                    onClick={() => pilihPresetPetugas('SEMUA')}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold"
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    id="wa-preset-kosong"
                    onClick={() => pilihPresetPetugas('KOSONG')}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 font-semibold"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div
                id="wa-petugas-list"
                className="max-h-40 overflow-y-auto p-2.5 rounded-2xl bg-[#F7F9FC] dark:bg-[#162038] border border-slate-200/80 dark:border-slate-700/60 grid grid-cols-2 gap-1.5"
              >
                {daftarSumber.map((r) => {
                  const checked = selectedNames.includes(r.nama);
                  return (
                    <label
                      key={r.nama}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-smooth ${
                        checked
                          ? 'bg-white dark:bg-[#10172A] border-brand-blue/50 text-slate-900 dark:text-slate-100 font-bold shadow-2xs'
                          : 'bg-transparent border-transparent text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleNama(r.nama)}
                          className="rounded border-slate-300 dark:border-slate-600 text-brand-blue focus:ring-brand-blue"
                        />
                        <span className="truncate">{r.nama}</span>
                      </span>
                      <span
                        className={`text-[10.5px] font-bold tabular-nums shrink-0 ${
                          r.tunggakanBatas > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {r.aktif}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Filter Pilih Isi Pesan */}
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                2. Pilih Informasi yang Ditampilkan di Pesan
              </span>
              <div
                id="wa-opsi-isi-list"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2"
              >
                {daftarCheckboxIsi.map((item) => {
                  const checked = opsi[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-smooth ${
                        checked
                          ? 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/40 text-slate-900 dark:text-slate-100 font-semibold'
                          : 'bg-[#F7F9FC] dark:bg-[#162038] border-slate-200/70 dark:border-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        id={`wa-opt-${item.key}`}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOpsi(item.key)}
                        className="rounded border-slate-300 dark:border-slate-600 text-emerald-600 dark:text-emerald-400 focus:ring-emerald-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>

              {opsi.kalimatPenutup && (
                <div className="pt-1">
                  <label
                    htmlFor="wa-input-penutup"
                    className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
                  >
                    Teks Catatan / Penutup:
                  </label>
                  <input
                    id="wa-input-penutup"
                    type="text"
                    value={catatanPenutup}
                    onChange={(e) => {
                      setCustomDraft(null);
                      setCatatanPenutup(e.target.value);
                    }}
                    className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#10172A] border border-slate-200 dark:border-slate-700/70 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand-blue"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Pratinjau Langsung */}
          <div className="lg:col-span-6 flex flex-col space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Pratinjau Pesan WhatsApp (Bisa Diedit Langsung)
              </span>
              {customDraft !== null && (
                <button
                  type="button"
                  onClick={() => setCustomDraft(null)}
                  className="text-[11px] font-bold text-brand-blue hover:underline"
                >
                  Reset ke Otomatis
                </button>
              )}
            </div>

            <textarea
              id="wa-preview-textarea"
              value={teksFinal}
              onChange={(e) => setCustomDraft(e.target.value)}
              rows={15}
              className="flex-1 w-full min-h-[300px] p-4 rounded-2xl bg-[#ECFDF5]/60 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-400/30 text-[12.5px] leading-relaxed font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-[#10172A] resize-none"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{`${selectedNames.length} ${mode} terpilih`}</span>
              <span>{`${teksFinal.length.toLocaleString('id-ID')} karakter`}</span>
            </div>
          </div>
        </div>

        {/* Footer Aksi */}
        <div className="px-6 py-4 bg-[#F7F9FC] dark:bg-[#162038] border-t border-slate-200/70 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onTutup}
            className="h-10 px-4 rounded-xl bg-white dark:bg-[#10172A] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/70 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-smooth"
          >
            Tutup
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="btn-wa-buka-link"
              onClick={handleBukaWhatsApp}
              className="h-10 px-4 rounded-xl bg-white dark:bg-[#10172A] hover:bg-emerald-50 dark:hover:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-400/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 transition-smooth"
            >
              <span>Buka di WhatsApp →</span>
            </button>
            <button
              type="button"
              id="btn-wa-salin-pesan"
              onClick={handleSalin}
              className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-2 transition-smooth"
            >
              <span>Salin Pesan WA</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
