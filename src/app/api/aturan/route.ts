import { NextResponse } from 'next/server';
import { buildShellMeta, loadServerState } from '@/lib/server-store';

export async function GET() {
  const state = await loadServerState({ includeSnapshots: false });
  return NextResponse.json(
    {
      tabelPemetaanStatus: state.config.tabelPemetaanStatus,
      tabelNamaPetugas: state.config.tabelNamaPetugas,
      shellMeta: buildShellMeta(state),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
