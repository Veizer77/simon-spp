import { NextResponse } from 'next/server';
import {
  getCachedRingkasBerkas,
  getCachedStats,
  getVersiAktifMeta,
  loadServerState,
  maskBerkasForPublic,
} from '@/lib/server-store';
import { migrasiTampilanKolomUser } from '@/lib/storage';

export async function GET() {
  const state = await loadServerState({ includeSnapshots: false });
  const tampilanKolom = migrasiTampilanKolomUser(
    state.config.tampilanKolomUser,
    state.config.izinKeterangan?.USER !== false
  );
  const bolehLihatKet = tampilanKolom.keterangan === true;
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
      tampilanKolom,
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      versiAktifObj,
      totalBerkas: daftarBerkas.length,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
