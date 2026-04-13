import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_PAGES = ['/login', '/register'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoggedIn   = request.cookies.get('isLoggedIn')?.value === 'true';

  // Authenticated users don't need to see auth pages — send them to the app
  if (isLoggedIn && AUTH_PAGES.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL('/dashboard/matches', request.url));
  }

  // Unauthenticated users can't access the dashboard
  if (!isLoggedIn && pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // '/' is intentionally excluded so the landing page renders for everyone
  matcher: ['/login', '/register', '/dashboard/:path*'],
};
