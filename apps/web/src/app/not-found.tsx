import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-5xl font-bold text-slate-900">404</h1>
      <p className="mt-2 text-slate-600">Trang bạn tìm không tồn tại.</p>
      <Link href="/" className="mt-6">
        <Button>Về trang chủ</Button>
      </Link>
    </main>
  );
}
