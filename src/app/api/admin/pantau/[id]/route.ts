import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { loadServerState } from '@/lib/server-store';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const state = await loadServerState({ includeSnapshots: false });
  const found = state.daftarBerkas.find((b) => b.id === id);
  if (!found) {
    return NextResponse.json(
      { ok: false, message: 'Berkas tidak ditemukan.' },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      berkas: found,
      bolehLihatKet: true,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
