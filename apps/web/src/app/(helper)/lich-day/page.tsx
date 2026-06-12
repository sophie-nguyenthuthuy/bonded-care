'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';

interface HelperBooking {
  id: string;
  serviceType: string;
  startAt: string;
  endAt: string | null;
  status: string;
  customerName: string;
  district: string | null;
}

export default function HelperScheduleAndPage() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ['helper-bookings'],
    queryFn: async () => {
      // The API returns full booking objects scoped to the caller's org;
      // flatten customer + address for the schedule card here.
      const rows = await api<
        (HelperBooking & {
          customer?: { user?: { fullName?: string } } | null;
          address?: { district?: string | null } | null;
        })[]
      >('/bookings');
      return rows.map(
        (b): HelperBooking => ({
          ...b,
          customerName: b.customer?.user?.fullName ?? '—',
          district: b.address?.district ?? null,
        }),
      );
    },
  });

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'decline' }) =>
      api(`/bookings/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['helper-bookings'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Lịch ca làm</h1>
        <p className="mt-1 text-sm text-slate-500">
          Các đề xuất ghép cặp đang chờ bạn xác nhận, và các ca sắp tới.
        </p>
      </div>

      <Card>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-slate-500">Đang tải…</p>
          ) : data.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có ca nào.</p>
          ) : (
            <ul className="space-y-3">
              {data.map((b) => (
                <li key={b.id} className="rounded border border-slate-200 p-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{b.serviceType}</p>
                      <p className="text-sm text-slate-600">
                        {new Date(b.startAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                        {b.endAt && ` — ${new Date(b.endAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`}
                      </p>
                      <p className="text-xs text-slate-500">
                        Khách: {b.customerName} · {b.district ?? '—'}
                      </p>
                    </div>
                    <Badge tone={b.status === 'CONFIRMED' ? 'success' : b.status === 'MATCHING' ? 'warning' : 'brand'}>
                      {b.status}
                    </Badge>
                  </div>
                  {b.status === 'MATCHING' && (
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => respond.mutate({ id: b.id, action: 'accept' })}
                        disabled={respond.isPending}
                      >
                        <CheckCircle2 className="mr-1 h-4 w-4" /> Nhận
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => respond.mutate({ id: b.id, action: 'decline' })}
                        disabled={respond.isPending}
                      >
                        <X className="mr-1 h-4 w-4" /> Từ chối
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
