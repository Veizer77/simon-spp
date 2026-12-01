import { NextResponse } from 'next/server';
import { buildSessionCookieOptions, isSameOriginRequest } from '@/lib/auth';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, message: 'Origin permintaan tidak diizinkan.' },
      { status: 403 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    ...buildSessionCookieOptions(0),
    value: '',
  });
  return response;
}
