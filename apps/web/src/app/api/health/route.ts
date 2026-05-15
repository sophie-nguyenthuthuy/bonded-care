export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return Response.json({
    status: 'ok',
    service: 'bonded-care-web',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}
