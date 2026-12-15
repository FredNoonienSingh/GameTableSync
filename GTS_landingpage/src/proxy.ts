import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

const LOCALE_PREFIX_RE = /^\/(de|en|fr|pl)(\/|$)/;

export default function proxy(request: NextRequest) {
  const response = intlMiddleware(request);
  const { pathname, search } = request.nextUrl;
  const location = response.headers.get('location');

  // 1. Canonical host enforcement: strip leading "www." with a 301 Permanent Redirect.
  //    If next-intl also resolved a localized path (e.g. /organizers -> /en/organizers),
  //    combine both into a single-hop 301 directly to https://gametablesync.com/<locale>/...
  const rawHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (rawHost.startsWith('www.')) {
    const apexHost = rawHost.slice(4);
    let targetPathAndSearch = `${pathname}${search}`;
    if (location) {
      try {
        const parsed = new URL(location, `https://${rawHost}`);
        targetPathAndSearch = `${parsed.pathname}${parsed.search}`;
      } catch {
        if (location.startsWith('/')) {
          targetPathAndSearch = location;
        }
      }
    }
    const permanent = NextResponse.redirect(`https://${apexHost}${targetPathAndSearch}`, 301);
    const vary = response.headers.get('vary');
    if (vary) permanent.headers.set('vary', vary);
    return permanent;
  }

  // 2. For non-locale paths on the apex host (e.g. /pricing, /organizers, /players, /imprint),
  //    upgrade next-intl's 307 redirect to a 308 Permanent Redirect so search engines
  //    consolidate bare paths cleanly onto localized canonical URLs.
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
