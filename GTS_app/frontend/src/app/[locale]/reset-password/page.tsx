'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { AppHeader } from '@gts/ui';
import { useAuth } from '../../../context/AuthContext';

function ResetPasswordTrigger() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = useLocale();
  const { openResetPassword, loginOpened } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token') || '';
    openResetPassword(token);
  }, [searchParams, openResetPassword]);

  useEffect(() => {
    if (!loginOpened) {
      const timer = setTimeout(() => {
        router.replace(`/${locale}`);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [loginOpened, router, locale]);

  return null;
}

export default function ResetPasswordPage() {
  return (
    <>
      <AppHeader />
      <Suspense fallback={null}>
        <ResetPasswordTrigger />
      </Suspense>
    </>
  );
}
