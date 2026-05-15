'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  Camera,
  Home,
  LayoutDashboard,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/cn';

const ITEMS = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/nguoi-giup-viec', label: 'Người giúp việc', icon: Users },
  { href: '/dat-lich', label: 'Đặt lịch', icon: CalendarDays },
  { href: '/camera', label: 'Camera', icon: Camera },
  { href: '/su-co', label: 'Sự cố', icon: ShieldAlert },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-4 md:block">
      <Link href="/" className="mb-6 flex items-center gap-2 text-brand-700">
        <Home className="h-5 w-5" />
        <span className="text-base font-bold">Bonded Care</span>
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
  );
}
