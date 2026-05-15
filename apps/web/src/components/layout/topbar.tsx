'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getSession, logout } from '@/lib/auth';

export function Topbar() {
  const router = useRouter();
  const session = getSession();
  const onLogout = () => {
    logout();
    router.push('/dang-nhap');
  };
  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div className="text-sm text-slate-500">Xin chào, {session?.user.email ?? 'khách'}</div>
      <Button variant="ghost" size="sm" onClick={onLogout}>
        <LogOut className="mr-1 h-4 w-4" /> Đăng xuất
      </Button>
    </header>
  );
}
