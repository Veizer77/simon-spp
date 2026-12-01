import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { hitungStatistikData } from '@/lib/berkas-engine';
import { getVersiAktifMeta, loadServerState } from '@/lib/server-store';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const state = await loadServerState();
  const stats = hitungStatistikData(state.daftarBerkas);
  const versiAktifObj = getVersiAktifMeta(
    state.riwayatUnggahan,
    state.config.versiUnggahanAktif
  );

  return NextResponse.json(
    {
      daftarBerkas: state.daftarBerkas,
      stats,
      versiAktifObj,
      bolehLihatKet: true,
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      totalBerkas: state.daftarBerkas.length,
      source: state.source,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
