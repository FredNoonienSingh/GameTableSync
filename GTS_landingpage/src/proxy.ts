import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

const LOCALE_PREFIX_RE = /^\/(de|en|fr|pl)(\/|$)/;

export default function proxy(request: NextRequest) {
  const response = intlMiddleware(request);

  // For non-locale paths (e.g. /pricing, /organizers, /players, /imprint, /blog),
  // upgrade next-intl's 307 redirect to a 308 Permanent Redirect so search engines
  // consolidate indexed bare paths cleanly onto localized canonical URLs.
  const { pathname } = request.nextUrl;
  const location = response.headers.get('location');
  if (
    location &&
    pathname !== '/' &&
    !LOCALE_PREFIX_RE.test(pathname) &&
    (response.status === 307 || response.status === 302)
  ) {
    const permanent = NextResponse.redirect(location, 308);
    const vary = response.headers.get('vary');
    if (vary) permanent.headers.set('vary', vary);
    const link = response.headers.get('link');
    if (link) permanent.headers.set('link', link);
    return permanent;
  }

  return response;
}

export const config = {
  // Match every application route while skipping API routes, Next internals, and static files
  // (robots.txt, sitemap.xml, manifest.webmanifest, icon.png, apple-icon.png, etc.)
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
