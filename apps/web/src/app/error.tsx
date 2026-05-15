'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error('App error:', error);
  }, [error]);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-3xl font-bold text-slate-900">Đã xảy ra lỗi</h1>
      <p className="mt-2 max-w-md text-slate-600">
        Có lỗi không mong muốn xảy ra. Đội ngũ Bonded Care đã được thông báo.
      </p>
      <Button onClick={() => reset()} className="mt-6">
        Thử lại
      </Button>
    </main>
  );
}
