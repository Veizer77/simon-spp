import { NextResponse } from 'next/server';
import { DEFAULT_TAMPILAN_KOLOM_USER } from '@/data/constants';
import { requireAdmin } from '@/lib/auth';
import {
  getCachedRingkasBerkas,
  getCachedStats,
  getVersiAktifMeta,
  loadServerState,
} from '@/lib/server-store';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState({ includeSnapshots: false });
  const daftarBerkas = getCachedRingkasBerkas(state);
  const stats = getCachedStats(state);
  const versiAktifObj = getVersiAktifMeta(
    state.riwayatUnggahan,
    state.config.versiUnggahanAktif
  );

  return NextResponse.json(
    {
      daftarBerkas,
      stats,
      versiAktifObj,
      bolehLihatKet: true,
      tampilanKolom: DEFAULT_TAMPILAN_KOLOM_USER,
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      totalBerkas: daftarBerkas.length,
      source: state.source,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
