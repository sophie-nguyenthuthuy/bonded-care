'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api } from '@/lib/api-client';

interface IncidentRow {
  id: string;
  bookingId: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: string;
  status: string;
  openedAt: string;
  reportedByName: string;
}

const TONE: Record<string, 'neutral' | 'brand' | 'warning' | 'danger'> = {
  LOW: 'neutral',
  MEDIUM: 'brand',
  HIGH: 'warning',
  CRITICAL: 'danger',
};

export default function IncidentsTriagePage() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['admin-incidents'],
    queryFn: async () => {
      const rows = await api<(IncidentRow & { reportedBy?: { fullName?: string } | null })[]>('/incidents');
      return rows
        .filter((i) => ['OPEN', 'INVESTIGATING', 'ESCALATED_POLICE'].includes(i.status))
        .map((i): IncidentRow => ({ ...i, reportedByName: i.reportedBy?.fullName ?? '—' }));
    },
  });

  const advance = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'investigate' | 'resolve' | 'escalate' }) =>
      api(`/incidents/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-incidents'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Triage sự cố</h1>
        <p className="mt-1 text-sm text-slate-500">
          Báo cáo CRITICAL được ưu tiên tự động. Helper liên quan đã bị tạm khoá đến khi xử lý xong.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {list.isLoading ? (
            <p className="p-6 text-sm text-slate-500">Đang tải…</p>
          ) : (list.data ?? []).length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Không có sự cố mở.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Mức độ</TH>
                  <TH>Loại</TH>
                  <TH>Người báo</TH>
                  <TH>Mở</TH>
                  <TH>Trạng thái</TH>
                  <TH className="text-right">Hành động</TH>
                </TR>
              </THead>
              <TBody>
                {list.data!.map((i) => (
                  <TR key={i.id}>
                    <TD><Badge tone={TONE[i.severity] ?? 'neutral'}>{i.severity}</Badge></TD>
                    <TD>{i.category}</TD>
                    <TD>{i.reportedByName}</TD>
                    <TD>{new Date(i.openedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</TD>
                    <TD>{i.status}</TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-2">
                        {i.status === 'OPEN' && (
                          <Button size="sm" variant="secondary" onClick={() => advance.mutate({ id: i.id, action: 'investigate' })}>
                            Điều tra
                          </Button>
                        )}
                        <Button size="sm" onClick={() => advance.mutate({ id: i.id, action: 'resolve' })}>
                          <CheckCircle2 className="mr-1 h-4 w-4" /> Đóng
                        </Button>
                        {i.severity === 'CRITICAL' && (
                          <Button size="sm" variant="secondary" onClick={() => advance.mutate({ id: i.id, action: 'escalate' })}>
                            <ArrowUpRight className="mr-1 h-4 w-4" /> Báo công an
                          </Button>
                        )}
                      </div>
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
