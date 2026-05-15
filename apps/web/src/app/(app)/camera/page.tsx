'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, ShieldOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api-client';

const cameraSchema = z.object({
  label: z.string().min(2, 'Tên camera quá ngắn'),
  brand: z.enum(['TPLINK', 'EZVIZ', 'HIKVISION', 'IMOU', 'GOOGLE_NEST', 'OTHER']),
  streamProtocol: z.enum(['RTSP', 'HLS', 'PROPRIETARY']),
  streamUrl: z.string().url('URL stream không hợp lệ'),
  recordRetentionDays: z.coerce.number().int().min(1).max(30),
});

type CameraValues = z.infer<typeof cameraSchema>;

interface CameraRow {
  id: string;
  label: string;
  brand: string;
  streamProtocol: string;
  status: string;
  recordRetentionDays: number;
}

export default function CameraPage() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['cameras'], queryFn: () => api<CameraRow[]>('/cameras') });

  const form = useForm<CameraValues>({
    resolver: zodResolver(cameraSchema),
    defaultValues: { brand: 'EZVIZ', streamProtocol: 'RTSP', recordRetentionDays: 7 },
  });

  const create = useMutation({
    mutationFn: (v: CameraValues) =>
      api<CameraRow>('/cameras', { method: 'POST', body: JSON.stringify(v) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cameras'] });
      form.reset();
    },
  });

  const revoke = useMutation({
    mutationFn: (id: string) => api(`/cameras/${id}/revoke`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cameras'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Camera giám sát</h1>
        <p className="mt-1 text-sm text-slate-500">
          URL stream được mã hoá AES-GCM trước khi lưu. Bạn có thể thu hồi quyền bất kỳ lúc nào.
        </p>
      </div>

      <Card>
        <CardContent>
          <h2 className="text-lg font-semibold text-slate-900">Đăng ký camera</h2>
          <form className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={form.handleSubmit((v) => create.mutate(v))}>
            <div>
              <Label htmlFor="label">Tên</Label>
              <Input id="label" {...form.register('label')} placeholder="Phòng khách" />
            </div>
            <div>
              <Label htmlFor="brand">Hãng</Label>
              <select id="brand" {...form.register('brand')} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                {['TPLINK', 'EZVIZ', 'HIKVISION', 'IMOU', 'GOOGLE_NEST', 'OTHER'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="streamProtocol">Giao thức</Label>
              <select id="streamProtocol" {...form.register('streamProtocol')} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="RTSP">RTSP</option>
                <option value="HLS">HLS</option>
                <option value="PROPRIETARY">Khác</option>
              </select>
            </div>
            <div>
              <Label htmlFor="retention">Số ngày lưu (1-30)</Label>
              <Input id="retention" type="number" min={1} max={30} {...form.register('recordRetentionDays')} />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="streamUrl">URL stream</Label>
              <Input id="streamUrl" {...form.register('streamUrl')} placeholder="rtsp://192.168.1.10:554/Streaming/Channels/101" />
              {form.formState.errors.streamUrl && (
                <p className="mt-1 text-xs text-red-600">{form.formState.errors.streamUrl.message}</p>
              )}
            </div>
            {create.error instanceof ApiError && (
              <p className="md:col-span-2 text-sm text-red-600">Lỗi: {String(create.error.message)}</p>
            )}
            <div className="md:col-span-2">
              <Button type="submit" disabled={create.isPending}>
                <Camera className="mr-2 h-4 w-4" /> {create.isPending ? 'Đang lưu…' : 'Lưu camera'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h2 className="text-lg font-semibold text-slate-900">Camera đã đăng ký</h2>
          {list.isLoading ? (
            <p className="mt-2 text-sm text-slate-500">Đang tải…</p>
          ) : (list.data ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Chưa có camera nào.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {list.data!.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded border border-slate-200 p-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">
                      {c.label} <Badge tone={c.status === 'ACTIVE' ? 'success' : 'neutral'}>{c.status}</Badge>
                    </p>
                    <p className="text-xs text-slate-500">{c.brand} · {c.streamProtocol} · lưu {c.recordRetentionDays} ngày</p>
                  </div>
                  {c.status === 'ACTIVE' && (
                    <Button size="sm" variant="secondary" onClick={() => revoke.mutate(c.id)} disabled={revoke.isPending}>
                      <ShieldOff className="mr-1 h-4 w-4" /> Thu hồi
                    </Button>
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
