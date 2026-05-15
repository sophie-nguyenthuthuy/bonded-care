'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api-client';

const SEVERITY = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
const CATEGORIES = ['THEFT', 'CHILD_HARM', 'NEGLECT', 'PROPERTY_DAMAGE', 'HEALTH_EMERGENCY', 'HARASSMENT', 'OTHER'] as const;

const reportSchema = z.object({
  bookingId: z.string().min(1),
  severity: z.enum(SEVERITY),
  category: z.enum(CATEGORIES),
  description: z.string().min(20, 'Mô tả tối thiểu 20 ký tự'),
});

type ReportValues = z.infer<typeof reportSchema>;

interface IncidentRow {
  id: string;
  severity: string;
  category: string;
  status: string;
  description: string;
  openedAt: string;
}

const TONE: Record<string, 'neutral' | 'brand' | 'warning' | 'danger'> = {
  LOW: 'neutral',
  MEDIUM: 'brand',
  HIGH: 'warning',
  CRITICAL: 'danger',
};

export default function IncidentsPage() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['incidents'], queryFn: () => api<IncidentRow[]>('/incidents') });

  const form = useForm<ReportValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { severity: 'MEDIUM', category: 'OTHER' },
  });

  const create = useMutation({
    mutationFn: (v: ReportValues) => api('/incidents', { method: 'POST', body: JSON.stringify(v) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incidents'] });
      form.reset();
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Báo cáo sự cố</h1>
        <p className="mt-1 text-sm text-slate-500">
          Báo cáo CRITICAL sẽ tự động cảnh báo OPS và tạm dừng người giúp việc liên quan đến khi xử lý xong.
        </p>
      </div>

      <Card>
        <CardContent>
          <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={form.handleSubmit((v) => create.mutate(v))}>
            <div className="md:col-span-2">
              <Label htmlFor="bookingId">Mã booking</Label>
              <Input id="bookingId" {...form.register('bookingId')} placeholder="bkg_..." />
            </div>
            <div>
              <Label htmlFor="severity">Mức độ</Label>
              <select id="severity" {...form.register('severity')} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {SEVERITY.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="category">Loại</Label>
              <select id="category" {...form.register('category')} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="description">Mô tả</Label>
              <textarea
                id="description"
                rows={5}
                {...form.register('description')}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                placeholder="Thời điểm, nội dung, bằng chứng…"
              />
              {form.formState.errors.description && (
                <p className="mt-1 text-xs text-red-600">{form.formState.errors.description.message}</p>
              )}
            </div>
            {create.error instanceof ApiError && (
              <p className="md:col-span-2 text-sm text-red-600">Lỗi: {String(create.error.message)}</p>
            )}
            <div className="md:col-span-2">
              <Button type="submit" disabled={create.isPending}>
                <AlertTriangle className="mr-2 h-4 w-4" /> {create.isPending ? 'Đang gửi…' : 'Gửi báo cáo'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h2 className="text-lg font-semibold text-slate-900">Lịch sử báo cáo</h2>
          {list.isLoading ? (
            <p className="mt-2 text-sm text-slate-500">Đang tải…</p>
          ) : (list.data ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Bạn chưa có báo cáo nào.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {list.data!.map((i) => (
                <li key={i.id} className="rounded border border-slate-200 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge tone={TONE[i.severity] ?? 'neutral'}>{i.severity}</Badge>
                      <span className="font-medium text-slate-900">{i.category}</span>
                    </div>
                    <Badge tone={i.status === 'RESOLVED' ? 'success' : 'warning'}>{i.status}</Badge>
                  </div>
                  <p className="mt-2 text-slate-600">{i.description}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(i.openedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
