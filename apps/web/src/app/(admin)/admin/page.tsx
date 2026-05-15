'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { AlertOctagon, Banknote, ScrollText, ShieldCheck, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { formatVnd } from '@bonded-care/shared/vnd';

interface AdminStats {
  pendingKyc: number;
  flaggedHelpers: number;
  openIncidents: number;
  monthlyGmvVnd: number;
  activeHelpers: number;
  pendingBhxh: number;
}

export default function AdminOverviewPage() {
  const { data } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api<AdminStats>('/admin/stats'),
    staleTime: 30_000,
  });

  const cards = [
    { label: 'KYC chờ duyệt', value: data?.pendingKyc ?? '—', icon: ShieldCheck, href: '/admin/kyc', tone: 'brand' },
    { label: 'Helper bị flag', value: data?.flaggedHelpers ?? '—', icon: Users, href: '/admin/kyc', tone: 'warning' },
    { label: 'Sự cố mở', value: data?.openIncidents ?? '—', icon: AlertOctagon, href: '/admin/su-co', tone: 'danger' },
    { label: 'BHXH chờ nộp', value: data?.pendingBhxh ?? '—', icon: ScrollText, href: '/admin/bhxh', tone: 'brand' },
    { label: 'Helper đang hoạt động', value: data?.activeHelpers ?? '—', icon: Users, href: '/admin/kyc', tone: 'success' },
    { label: 'GMV tháng', value: data ? formatVnd(data.monthlyGmvVnd) : '—', icon: Banknote, href: '/admin', tone: 'success' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan</h1>
        <p className="mt-1 text-sm text-slate-500">Số liệu cập nhật mỗi 30 giây.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}>
              <Card className="transition hover:shadow-md">
                <CardContent className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{c.label}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{c.value}</p>
                  </div>
                  <div className="rounded-md bg-slate-100 p-2 text-slate-700">
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
