import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import { SessionViewer } from '@/components/SessionViewer';
import { createPrintCode } from '@/lib/printCode';

interface ViewerPageProps {
  params: Promise<{ id: string }>;
}

export default async function ViewerPage({ params }: ViewerPageProps) {
  const { id } = await params;

  const session = await prisma.photoSession.findUnique({
    where: { id },
    include: {
      photos: {
        orderBy: { slotIndex: 'asc' },
      },
      event: {
        select: { id: true, title: true, printLimit: true, printEnabled: true },
      },
    },
  });

  if (!session) {
    notFound();
  }

  const isCloud = session.stripUrl.startsWith('http');
  const printEnabled = session.event.printEnabled ?? true;
  const printLimit = session.event.printLimit ?? null;
  const printCode = isCloud && printEnabled ? createPrintCode(session.id) : undefined;
  const printsUsed =
    isCloud && printEnabled && printLimit != null
      ? await prisma.printJob.count({
          where: {
            sessionId: session.id,
            source: 'qr_scan',
            status: { not: 'failed' },
          },
        })
      : 0;

  return (
    <SessionViewer
      title={session.event.title}
      stripUrl={session.stripUrl}
      gifUrl={session.gifUrl}
      originalUrls={session.photos.map((p) => p.url)}
      isCloud={isCloud}
      eventId={session.event.id}
      printCode={printCode}
      printLimit={printLimit}
      printsUsed={printsUsed}
    />
  );
}
