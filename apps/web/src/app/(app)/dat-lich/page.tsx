'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { formatVnd } from '@bonded-care/shared/vnd';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api } from '@/lib/api-client';

interface BookingRow {
  id: string;
  serviceType: string;
  startAt: string;
  endAt: string | null;
  status: string;
  totalPriceVnd: number;
  helperName: string | null;
}

const STATUS_TONE: Record<string, 'neutral' | 'brand' | 'success' | 'warning' | 'danger'> = {
  DRAFT: 'neutral',
  REQUESTED: 'warning',
  MATCHING: 'warning',
  CONFIRMED: 'brand',
  IN_PROGRESS: 'brand',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
  DISPUTED: 'danger',
};

export default function BookingsListPage() {
  const { data = [], isLoading } = useQuery({
    queryKey: ['bookings'],
    queryFn: async () => {
      const rows = await api<(BookingRow & { helper?: { user?: { fullName?: string } } | null })[]>('/bookings');
      return rows.map((b): BookingRow => ({ ...b, helperName: b.helper?.user?.fullName ?? null }));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Đặt lịch</h1>
          <p className="mt-1 text-sm text-slate-500">Quản lý các ca giúp việc, bảo mẫu, hậu sản, chăm người cao tuổi.</p>
        </div>
        <Link href="/dat-lich/moi">
          <Button>
            <CalendarPlus className="mr-2 h-4 w-4" /> Đặt lịch mới
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-sm text-slate-500">Đang tải…</p>
          ) : data.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Chưa có lịch nào. Tạo lịch đầu tiên ở góc phải.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Dịch vụ</TH>
                  <TH>Bắt đầu</TH>
                  <TH>Người giúp việc</TH>
                  <TH>Tổng</TH>
                  <TH>Trạng thái</TH>
                  <TH className="text-right">Thao tác</TH>
                </TR>
              </THead>
              <TBody>
                {data.map((b) => (
                  <TR key={b.id}>
                    <TD className="font-medium">{b.serviceType}</TD>
                    <TD>{new Date(b.startAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</TD>
                    <TD>{b.helperName ?? '—'}</TD>
                    <TD>{formatVnd(b.totalPriceVnd)}</TD>
                    <TD>
                      <Badge tone={STATUS_TONE[b.status] ?? 'neutral'}>{b.status}</Badge>
                    </TD>
                    <TD className="text-right">
                      <Link href={`/dat-lich/${b.id}`} className="text-sm text-brand-700 hover:underline">
                        Xem
                      </Link>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
