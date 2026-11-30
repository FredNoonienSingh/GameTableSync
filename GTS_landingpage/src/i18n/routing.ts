import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';
 
export const routing = defineRouting({
  locales: ['en', 'de', 'fr', 'pl'],
  defaultLocale: 'en', // Fallback, falls jemand ohne unterstützte Browser-Locale kommt
});
 
export const { Link, redirect, usePathname, useRouter } = createNavigation(routing);