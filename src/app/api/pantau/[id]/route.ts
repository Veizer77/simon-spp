import { NextResponse } from 'next/server';
import { loadServerState, maskBerkasForPublic } from '@/lib/server-store';
import { migrasiTampilanKolomUser } from '@/lib/storage';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const state = await loadServerState({ includeSnapshots: false });
  const found = state.daftarBerkas.find((b) => b.id === id);
  if (!found) {
    return NextResponse.json(
      { ok: false, message: 'Berkas tidak ditemukan.' },
      { status: 404 }
    );
  }

  const tampilanKolom = migrasiTampilanKolomUser(
    state.config.tampilanKolomUser,
    state.config.izinKeterangan?.USER !== false
  );
  const bolehLihatKet = tampilanKolom.keterangan === true;
  const [masked] = maskBerkasForPublic([found], bolehLihatKet);

  return NextResponse.json(
    {
      ok: true,
      berkas: masked,
      bolehLihatKet,
      tampilanKolom,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
