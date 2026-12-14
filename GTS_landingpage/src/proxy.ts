import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
 
export default createMiddleware(routing);
 
export const config = {
  // Matched alle Routen außer statische Dateien (_next, Bilder, robots.txt, sitemap.xml, etc.)
  matcher: ['/', '/blog', '/blog/:path*', '/docs', '/docs/:path*', '/(de|en|fr|pl)/:path*']
};