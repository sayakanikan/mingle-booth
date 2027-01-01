import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { parsePrintCode } from '@/lib/printCode';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const sessionId = parsePrintCode(code);

  if (!sessionId) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 400 });
  }

  const session = await prisma.photoSession.findUnique({
    where: { id: sessionId },
    include: {
      event: {
        select: { printLimit: true, printEnabled: true },
      },
    },
  });

  if (!session || !session.stripUrl || !session.stripUrl.startsWith('http')) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  if (!session.event.printEnabled) {
    return NextResponse.json({ error: 'printing_disabled' }, { status: 403 });
  }

  const limit = session.event.printLimit ?? null;
  const used = await prisma.printJob.count({
    where: {
      sessionId: session.id,
      source: 'qr_scan',
      status: { not: 'failed' },
    },
  });

  if (limit != null && used >= limit) {
    return NextResponse.json({ error: 'limit_reached', used, limit }, { status: 409 });
  }

  const ratio = session.stripH > 0 ? session.stripW / session.stripH : 0.66;
  const paperFormat = ratio < 0.5 ? '2R' : '4R';

  const job = await prisma.printJob.create({
    data: {
      sessionId: session.id,
      eventId: session.eventId,
      stripUrl: session.stripUrl,
      paperFormat,
      copies: 1,
      status: 'printing',
      source: 'qr_scan',
    },
  });

  revalidatePath(`/s/${session.id}`);

  return NextResponse.json({
    jobId: job.id,
    sessionId: session.id,
    stripUrl: session.stripUrl,
    paperFormat,
    copies: 1,
    used: used + 1,
    limit,
  });
}
