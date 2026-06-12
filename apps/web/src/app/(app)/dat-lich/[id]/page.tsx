'use client';

import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileSignature, ShieldCheck, XCircle } from 'lucide-react';
import { formatVnd } from '@bonded-care/shared/vnd';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';

interface BookingDetail {
  id: string;
  status: string;
  serviceType: string;
  startAt: string;
  endAt: string | null;
  totalPriceVnd: number;
  notesFromCustomer: string | null;
  helper: { id: string; fullName: string; trustScore: number } | null;
  contract: { id: string; status: string; pdfUrl: string | null } | null;
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['booking', id],
    queryFn: async () => {
      const b = await api<
        Omit<BookingDetail, 'helper'> & { helper?: ({ id: string; trustScore: number; user?: { fullName?: string } }) | null }
      >(`/bookings/${id}`);
      return {
        ...b,
        helper: b.helper
          ? { id: b.helper.id, fullName: b.helper.user?.fullName ?? '—', trustScore: b.helper.trustScore }
          : null,
      } as BookingDetail;
    },
    enabled: Boolean(id),
  });

  const transition = useMutation({
    mutationFn: (action: 'request' | 'cancel' | 'accept' | 'start' | 'complete') =>
      api(`/bookings/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booking', id] }),
  });

  const sign = useMutation({
    mutationFn: () =>
      api(`/contracts/${data?.contract?.id}/sign`, {
        method: 'POST',
        body: JSON.stringify({ signatureSvgBase64: '' }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['booking', id] }),
  });

  if (isLoading) return <p className="text-sm text-slate-500">Đang tải…</p>;
  if (!data) return <p className="text-sm text-red-600">Không tìm thấy lịch.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lịch #{data.id.slice(0, 8)}</h1>
          <p className="mt-1 text-sm text-slate-500">{data.serviceType}</p>
        </div>
        <Badge tone={data.status === 'COMPLETED' ? 'success' : data.status === 'DISPUTED' ? 'danger' : 'brand'}>
          {data.status}
        </Badge>
      </div>

      <Card>
        <CardContent className="space-y-3 text-sm">
          <Row label="Bắt đầu" value={new Date(data.startAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} />
          <Row
            label="Kết thúc"
            value={data.endAt ? new Date(data.endAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Mở (ở lại)'}
          />
          <Row label="Tổng" value={formatVnd(data.totalPriceVnd)} />
          <Row label="Người giúp việc" value={data.helper ? `${data.helper.fullName} (Trust ${data.helper.trustScore})` : 'Đang ghép cặp…'} />
          {data.notesFromCustomer && <Row label="Ghi chú" value={data.notesFromCustomer} />}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <FileSignature className="h-5 w-5 text-brand-600" /> Hợp đồng ba bên
          </h2>
          {!data.contract ? (
            <p className="mt-2 text-sm text-slate-500">
              Hợp đồng sẽ được sinh khi đã ghép cặp với người giúp việc.
            </p>
          ) : (
            <div className="mt-3 flex items-center justify-between rounded border border-slate-200 p-3 text-sm">
              <div>
                <p className="font-medium text-slate-900">Trạng thái: {data.contract.status}</p>
                {data.contract.pdfUrl && (
                  <a href={data.contract.pdfUrl} className="text-xs text-brand-700 hover:underline" target="_blank" rel="noreferrer">
                    Xem bản PDF
                  </a>
                )}
              </div>
              {['DRAFT', 'SIGNED'].includes(data.contract.status) && (
                <Button size="sm" onClick={() => sign.mutate()} disabled={sign.isPending}>
                  Ký điện tử
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2">
          {data.status === 'DRAFT' && (
            <Button onClick={() => transition.mutate('request')} disabled={transition.isPending}>
              <ShieldCheck className="mr-2 h-4 w-4" /> Gửi yêu cầu ghép cặp
            </Button>
          )}
          {['DRAFT', 'REQUESTED', 'MATCHING', 'CONFIRMED'].includes(data.status) && (
            <Button variant="secondary" onClick={() => transition.mutate('cancel')} disabled={transition.isPending}>
              <XCircle className="mr-2 h-4 w-4" /> Huỷ lịch
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{value}</span>
    </div>
  );
}
