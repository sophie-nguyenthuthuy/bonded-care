'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertOctagon, Home, LayoutDashboard, ScrollText, ShieldCheck } from 'lucide-react';
import { Topbar } from '@/components/layout/topbar';
import { cn } from '@/lib/cn';

const ITEMS = [
  { href: '/admin', label: 'Tổng quan', icon: LayoutDashboard, exact: true },
  { href: '/admin/kyc', label: 'Hàng đợi KYC', icon: ShieldCheck },
  { href: '/admin/su-co', label: 'Sự cố', icon: AlertOctagon },
  { href: '/admin/bhxh', label: 'BHXH', icon: ScrollText },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-slate-900 p-4 text-slate-100 md:block">
        <Link href="/" className="mb-6 flex items-center gap-2 text-white">
          <Home className="h-5 w-5" />
          <span className="text-base font-bold">Bonded Care · Admin</span>
        </Link>
        <nav className="space-y-1">
          {ITEMS.map((item) => {
            const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 overflow-x-hidden p-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
