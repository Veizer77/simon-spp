import { NextResponse } from 'next/server';
import {
  getCachedRingkasBerkas,
  getCachedStats,
  getVersiAktifMeta,
  loadServerState,
  maskBerkasForPublic,
} from '@/lib/server-store';

export async function GET() {
  const state = await loadServerState({ includeSnapshots: false });
  const bolehLihatKet = state.config.izinKeterangan.USER === true;
  const ringkas = getCachedRingkasBerkas(state);
  const daftarBerkas = maskBerkasForPublic(ringkas, bolehLihatKet);
  const stats = getCachedStats(state);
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
