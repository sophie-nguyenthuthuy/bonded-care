'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api } from '@/lib/api-client';

interface KycRow {
  id: string;
  helperId: string;
  helperName: string;
  idType: string;
  status: string;
  livenessScore: number;
  submittedAt: string;
}

export default function KycQueuePage() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ['admin-kyc-queue'],
    queryFn: () => api<KycRow[]>('/kyc?status=PENDING'),
  });

  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'approve' | 'reject' }) =>
      api(`/kyc/${id}/${decision}`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-kyc-queue'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hàng đợi KYC</h1>
        <p className="mt-1 text-sm text-slate-500">
          Hồ sơ chờ duyệt. Liveness score &lt; 0.85 cần xem xét kỹ trước khi PASS.
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {list.isLoading ? (
            <p className="p-6 text-sm text-slate-500">Đang tải…</p>
          ) : (list.data ?? []).length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Không có hồ sơ chờ duyệt.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Helper</TH>
                  <TH>Loại</TH>
                  <TH>Liveness</TH>
                  <TH>Nộp lúc</TH>
                  <TH>Trạng thái</TH>
                  <TH className="text-right">Quyết định</TH>
                </TR>
              </THead>
              <TBody>
                {list.data!.map((row) => (
                  <TR key={row.id}>
                    <TD className="font-medium">{row.helperName}</TD>
                    <TD>{row.idType}</TD>
                    <TD>
                      <Badge tone={row.livenessScore >= 0.85 ? 'success' : 'warning'}>
                        {row.livenessScore.toFixed(2)}
                      </Badge>
                    </TD>
                    <TD>{new Date(row.submittedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</TD>
                    <TD>{row.status}</TD>
                    <TD className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => decide.mutate({ id: row.id, decision: 'approve' })}
                          disabled={decide.isPending}
                        >
                          <CheckCircle2 className="mr-1 h-4 w-4" /> Pass
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => decide.mutate({ id: row.id, decision: 'reject' })}
                          disabled={decide.isPending}
                        >
                          <XCircle className="mr-1 h-4 w-4" /> Fail
                        </Button>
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
