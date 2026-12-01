import { NextResponse } from 'next/server';
import { hitungStatistikData } from '@/lib/berkas-engine';
import {
  getVersiAktifMeta,
  loadServerState,
  maskBerkasForPublic,
} from '@/lib/server-store';

export async function GET() {
  const state = await loadServerState();
  const bolehLihatKet = state.config.izinKeterangan.USER === true;
  const daftarBerkas = maskBerkasForPublic(state.daftarBerkas, bolehLihatKet);
  const stats = hitungStatistikData(daftarBerkas);
  const versiAktifObj = getVersiAktifMeta(
    state.riwayatUnggahan,
    state.config.versiUnggahanAktif
  );

  return NextResponse.json(
    {
      daftarBerkas,
      stats,
      bolehLihatKet,
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      versiAktifObj,
      totalBerkas: daftarBerkas.length,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
