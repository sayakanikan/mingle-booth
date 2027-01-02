'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { drawQRCode } from '@/lib/booth/qr';
import { DownloadIcon, ShareIcon, PrinterIcon, ImageIcon, FilmIcon } from '@/components/ui/Icons';

interface SessionViewerProps {
  title?: string;
  stripUrl?: string | null;
  gifUrl?: string | null;
  originalUrls?: string[];
  isCloud?: boolean;
  eventId?: string;
  printCode?: string;
  printLimit?: number | null;
  printsUsed?: number;
}

export function SessionViewer({
  title = 'Mingle Booth by Kala Kini',
  stripUrl,
  gifUrl,
  originalUrls = [],
  printCode,
  printLimit = null,
  printsUsed = 0,
}: SessionViewerProps) {
  const { toast } = useToast();
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const printQrRef = useRef<HTMLCanvasElement | null>(null);

  const limitReached = printLimit != null && printsUsed >= printLimit;
  const printsLeft = printLimit != null ? Math.max(0, printLimit - printsUsed) : null;

  useEffect(() => {
    if (printCode && !limitReached && printQrRef.current) {
      drawQRCode(printQrRef.current, printCode, {
        width: 240,
        darkColor: '#000000',
        lightColor: '#ffffff',
        margin: 2,
      }).catch(console.warn);
    }
  }, [printCode, limitReached]);

  const downloadAsset = async (url: string, filename: string) => {
    try {
      setDownloadingUrl(url);
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      toast('Download started', 'success');
    } catch {
      window.open(url, '_blank');
    } finally {
      setDownloadingUrl(null);
    }
  };

  const handleShare = async (urlToShare?: string) => {
    const url = urlToShare || stripUrl;
    if (!url) return;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Our photos from ${title}`,
          url,
        });
      } catch {
        // Share dismissed
      }
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      toast('Link copied', 'success');
    }
  };

  const hasPhotos = !!stripUrl || !!gifUrl || originalUrls.length > 0;

  return (
    <div className="min-h-screen public-dark-bg text-[#faf6ee] flex flex-col items-center py-8 sm:py-12 px-4 sm:px-6 overflow-x-hidden">
      {/* Header */}
      <header className="flex flex-col items-center text-center max-w-lg w-full mb-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/mingle-booth-logo.png"
          alt="Mingle Booth by Kala Kini"
          className="w-32 sm:w-36 h-auto object-contain mb-3"
        />
        <h1 className="font-fun font-semibold tracking-tight text-3xl sm:text-4xl text-[#faf6ee]">
          {title}
        </h1>
        <p className="font-fun font-normal text-sm sm:text-base text-[#cbbdb3] mt-1">
          Your photo session
        </p>
      </header>

      {/* Print Ticket Card */}
      {printCode && (
        <section className="w-full max-w-sm bg-[#fffdf9] text-[#241712] border border-[#e8dfd1] rounded-3xl overflow-hidden mb-8 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)]">
          <div className="px-6 pt-5 pb-4 flex items-center justify-center gap-2">
            <span className="w-8 h-8 rounded-full bg-[#fdeee8] text-[#e24a21] flex items-center justify-center">
              <PrinterIcon className="w-4 h-4" />
            </span>
            <h2 className="ts-title text-lg text-[#241712]">Get your print</h2>
          </div>

          <div className="border-t border-dashed border-[#dfd3c0] mx-5" />

          <div className="p-6 flex flex-col items-center text-center gap-3">
            {limitReached ? (
              <p className="text-sm text-[#6b5b51] leading-relaxed">
                Print limit reached for this session. Ask staff for help.
              </p>
            ) : (
              <>
                <div className="bg-white p-2.5 rounded-2xl border border-[#e8dfd1]">
                  <canvas
                    ref={printQrRef}
                    width={240}
                    height={240}
                    className="w-48 h-48 sm:w-52 sm:h-52 block"
                  />
                </div>
                <p className="text-sm text-[#241712] font-medium leading-snug max-w-[240px]">
                  Show this code to the Printing Station camera
                </p>
                <p className="text-xs text-[#6b5b51]">
                  Turn screen brightness up
                </p>
                {printsLeft != null && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#fdeee8] text-[#c93b15] border border-[#f5c7b6]">
                    {printsLeft} {printsLeft === 1 ? 'print' : 'prints'} left
                  </span>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {!hasPhotos && (
        <div className="my-auto text-center p-10 public-card rounded-3xl max-w-sm mt-4 flex flex-col items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#faf6ee]/10 text-[#cbbdb3] flex items-center justify-center">
            <ImageIcon className="w-5 h-5" />
          </span>
          <p className="text-sm text-[#cbbdb3]">
            No photos found in this session yet.
          </p>
        </div>
      )}

      {hasPhotos && (
        <main className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 items-start gap-6 sm:gap-8">
          {/* Photo Strip */}
          {stripUrl && (
            <section className="md:col-span-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-[#faf6ee] px-1">
                <ImageIcon className="w-4 h-4 text-[#f17b54]" />
                <span>Photo strip</span>
              </div>
              <div className="public-card p-3 rounded-3xl">
                <div className="w-full rounded-2xl overflow-hidden bg-[#110c0a] flex items-center justify-center p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={stripUrl}
                    alt="Photo strip"
                    className="w-full h-auto max-h-[68vh] object-contain rounded-xl block"
                  />
                </div>
              </div>
              <div className="flex gap-2.5 w-full">
                <button
                  type="button"
                  disabled={downloadingUrl === stripUrl}
                  onClick={() => downloadAsset(stripUrl, 'photo-strip.jpg')}
                  className="btn btn-primary btn-sm flex-1 py-2.5"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>{downloadingUrl === stripUrl ? 'Downloading…' : 'Download strip'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShare(stripUrl)}
                  className="btn public-btn-secondary btn-sm px-4"
                >
                  <ShareIcon className="w-4 h-4" />
                  <span>Share</span>
                </button>
              </div>
            </section>
          )}

          {/* GIF & Individual Photos */}
          <div className={`${stripUrl ? 'md:col-span-7' : 'md:col-span-12 max-w-xl mx-auto w-full'} flex flex-col gap-8`}>
            {gifUrl && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[#faf6ee] px-1">
                  <FilmIcon className="w-4 h-4 text-[#f17b54]" />
                  <span>Animated GIF</span>
                </div>
                <div className="public-card p-3 rounded-3xl">
                  <div className="w-full rounded-2xl overflow-hidden bg-[#110c0a] flex items-center justify-center p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={gifUrl}
                      alt="Animated GIF"
                      className="w-full h-auto max-h-[42vh] object-contain rounded-xl block"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={downloadingUrl === gifUrl}
                  onClick={() => downloadAsset(gifUrl, 'animated-photo.gif')}
                  className="btn btn-primary btn-sm self-start px-5 py-2.5"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>{downloadingUrl === gifUrl ? 'Downloading…' : 'Download GIF'}</span>
                </button>
              </section>
            )}

            {originalUrls.length > 0 && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[#faf6ee] px-1">
                  <ImageIcon className="w-4 h-4 text-[#f17b54]" />
                  <span>Individual photos ({originalUrls.length})</span>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                  {originalUrls.map((url, i) => (
                    <div
                      key={i}
                      className="public-card p-2.5 rounded-2xl flex flex-col gap-2.5"
                    >
                      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#110c0a]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Photo ${i + 1}`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={downloadingUrl === url}
                        onClick={() => downloadAsset(url, `photo-${i + 1}.jpg`)}
                        className="btn public-btn-secondary btn-sm w-full py-2"
                      >
                        <DownloadIcon className="w-3.5 h-3.5" />
                        <span>{downloadingUrl === url ? 'Saving…' : `Save photo ${i + 1}`}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      )}

      <footer className="mt-14 pb-4 text-xs text-[#9c8c80] text-center">
        Mingle Booth by Kala Kini
      </footer>
    </div>
  );
}
