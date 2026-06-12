'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, ShieldCheck, Users, Wallet } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';

interface Stats {
  pendingKyc: number;
  flaggedHelpers: number;
  openIncidents: number;
  monthlyGmvVnd: number;
}

const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api<Stats>('/admin/stats').catch(() => null),
    staleTime: 60_000,
  });

  const cards = [
    { label: 'Hồ sơ KYC chờ duyệt', value: data?.pendingKyc ?? '—', icon: BadgeCheck, href: '/admin/kyc' },
    { label: 'Helper cần rà soát', value: data?.flaggedHelpers ?? '—', icon: Users, href: '/nguoi-giup-viec' },
    { label: 'Sự cố mở', value: data?.openIncidents ?? '—', icon: ShieldCheck, href: '/su-co' },
    {
      label: 'GMV tháng này',
      value: data ? vnd.format(data.monthlyGmvVnd) : '—',
      icon: Wallet,
      href: '/dat-lich',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tổng quan</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isLoading ? 'Đang tải số liệu…' : 'Tóm tắt hoạt động của bạn trên Bonded Care.'}
          </p>
        </div>
        <Link href="/dat-lich">
          <Button>Đặt lịch mới</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}>
              <Card className="transition hover:border-brand-400 hover:shadow-md">
                <CardContent className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{c.label}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{c.value}</p>
                  </div>
                  <div className="rounded-md bg-brand-50 p-2 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardContent>
          <h2 className="text-lg font-semibold text-slate-900">Bắt đầu nhanh</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              ▸ <Link className="text-brand-700 hover:underline" href="/nguoi-giup-viec">Tìm người giúp việc</Link> theo
              kỹ năng & khu vực.
            </li>
            <li>
              ▸ <Link className="text-brand-700 hover:underline" href="/camera">Đăng ký camera</Link> để bật giám sát
              cho ca làm việc.
            </li>
            <li>
              ▸ <Link className="text-brand-700 hover:underline" href="/su-co">Báo cáo sự cố</Link> nếu có vấn đề; đội
              hỗ trợ xử lý 24/7.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
