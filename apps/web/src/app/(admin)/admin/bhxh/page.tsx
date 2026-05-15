'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FileCheck2, RefreshCw } from 'lucide-react';
import { formatVnd } from '@bonded-care/shared/vnd';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { api } from '@/lib/api-client';

interface ContributionRow {
  id: string;
  helperName: string;
  bhxhNumber: string;
  periodYear: number;
  periodMonth: number;
  salaryVnd: number;
  employeeContribVnd: number;
  employerContribVnd: number;
  status: 'PENDING' | 'PAID';
  paidAt: string | null;
}

export default function BhxhCompliancePage() {
  const qc = useQueryClient();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const list = useQuery({
    queryKey: ['admin-bhxh', year, month],
    queryFn: () => api<ContributionRow[]>(`/bhxh/contributions?year=${year}&month=${month}`),
  });

  const regenerate = useMutation({
    mutationFn: () => api(`/bhxh/contributions/regenerate?year=${year}&month=${month}`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-bhxh'] }),
  });

  const markPaid = useMutation({
    mutationFn: (id: string) => api(`/bhxh/contributions/${id}/mark-paid`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-bhxh'] }),
  });

  const totalEmployee = (list.data ?? []).reduce((s, r) => s + r.employeeContribVnd, 0);
  const totalEmployer = (list.data ?? []).reduce((s, r) => s + r.employerContribVnd, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">BHXH — Kỳ đóng</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tỷ lệ 2025: NLĐ 10.5% (BHXH 8% + BHYT 1.5% + BHTN 1%) — NSDLĐ 21.5%.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="rounded-md border border-slate-300 px-2 py-1 text-sm">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>Tháng {m}</option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-md border border-slate-300 px-2 py-1 text-sm">
            {Array.from({ length: 5 }, (_, i) => now.getFullYear() - i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <Button variant="secondary" size="sm" onClick={() => regenerate.mutate()} disabled={regenerate.isPending}>
            <RefreshCw className="mr-1 h-4 w-4" /> Sinh lại
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card><CardContent>
          <p className="text-sm text-slate-500">Tổng NLĐ đóng</p>
          <p className="mt-2 text-xl font-bold text-slate-900">{formatVnd(totalEmployee)}</p>
        </CardContent></Card>
        <Card><CardContent>
          <p className="text-sm text-slate-500">Tổng NSDLĐ đóng</p>
          <p className="mt-2 text-xl font-bold text-slate-900">{formatVnd(totalEmployer)}</p>
        </CardContent></Card>
        <Card><CardContent>
          <p className="text-sm text-slate-500">Tổng phải nộp</p>
          <p className="mt-2 text-xl font-bold text-slate-900">{formatVnd(totalEmployee + totalEmployer)}</p>
        </CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {list.isLoading ? (
            <p className="p-6 text-sm text-slate-500">Đang tải…</p>
          ) : (list.data ?? []).length === 0 ? (
            <p className="p-6 text-sm text-slate-500">Chưa có kỳ đóng nào. Nhấn “Sinh lại” để tổng hợp.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Helper</TH>
                  <TH>Mã BHXH</TH>
                  <TH>Lương</TH>
                  <TH>NLĐ 10.5%</TH>
                  <TH>NSDLĐ 21.5%</TH>
                  <TH>Trạng thái</TH>
                  <TH className="text-right">Thao tác</TH>
                </TR>
              </THead>
              <TBody>
                {list.data!.map((r) => (
                  <TR key={r.id}>
                    <TD className="font-medium">{r.helperName}</TD>
                    <TD className="font-mono text-xs">{r.bhxhNumber}</TD>
                    <TD>{formatVnd(r.salaryVnd)}</TD>
                    <TD>{formatVnd(r.employeeContribVnd)}</TD>
                    <TD>{formatVnd(r.employerContribVnd)}</TD>
                    <TD><Badge tone={r.status === 'PAID' ? 'success' : 'warning'}>{r.status}</Badge></TD>
                    <TD className="text-right">
                      {r.status === 'PENDING' && (
                        <Button size="sm" onClick={() => markPaid.mutate(r.id)} disabled={markPaid.isPending}>
                          <FileCheck2 className="mr-1 h-4 w-4" /> Đã nộp
                        </Button>
                      )}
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
