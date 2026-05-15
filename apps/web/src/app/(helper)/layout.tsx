'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, IdCard, CalendarRange } from 'lucide-react';
import { Topbar } from '@/components/layout/topbar';
import { cn } from '@/lib/cn';

const ITEMS = [
  { href: '/ho-so', label: 'Hồ sơ & eKYC', icon: IdCard },
  { href: '/lich-day', label: 'Lịch dạy / lịch ca', icon: CalendarRange },
];

export default function HelperLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-4 md:block">
        <Link href="/" className="mb-6 flex items-center gap-2 text-brand-700">
          <Home className="h-5 w-5" />
          <span className="text-base font-bold">Bonded Care · Helper</span>
        </Link>
        <nav className="space-y-1">
          {ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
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
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
