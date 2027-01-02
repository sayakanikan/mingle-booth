'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CloseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FilmIcon,
  ImageIcon,
  ShareIcon,
} from '@/components/ui/Icons';

export interface GallerySessionPhoto {
  slotIndex: number;
  url: string;
}

export interface GallerySessionItem {
  id: string;
  layout: string;
  photoCount: number;
  stripUrl: string;
  gifUrl: string | null;
  viewerUrl: string | null;
  stripW: number;
  stripH: number;
  createdAt: string;
  photos: GallerySessionPhoto[];
}

export interface EventGalleryProps {
  event: {
    id: string;
    title: string;
    subtitle: string;
    brandLogoUrl?: string | null;
  };
  sessions: GallerySessionItem[];
}

export function EventGallery({ event, sessions }: EventGalleryProps) {
  const { toast } = useToast();
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'strip' | 'gif' | 'photos'>('all');

  const selectedIndex = useMemo(() => {
    if (!selectedSessionId) return -1;
    return sessions.findIndex((s) => s.id === selectedSessionId);
  }, [selectedSessionId, sessions]);

  const selectedSession = selectedIndex >= 0 ? sessions[selectedIndex] : null;

  const goToNext = useCallback(() => {
    if (selectedIndex < sessions.length - 1) {
      setSelectedSessionId(sessions[selectedIndex + 1].id);
    }
  }, [selectedIndex, sessions]);

  const goToPrev = useCallback(() => {
    if (selectedIndex > 0) {
      setSelectedSessionId(sessions[selectedIndex - 1].id);
    }
  }, [selectedIndex, sessions]);

  useEffect(() => {
    if (!selectedSession) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSessionId(null);
      } else if (e.key === 'ArrowRight') {
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSession, goToNext, goToPrev]);

  useEffect(() => {
    if (selectedSession) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedSession]);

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

  const handleShare = async (url: string, title: string) => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Photos from ${title}`,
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

  return (
    <div className="min-h-screen public-dark-bg text-[#faf6ee] flex flex-col items-center py-8 sm:py-12 px-4 sm:px-6 md:px-8">
      {/* Header */}
      <header className="flex flex-col items-center text-center max-w-2xl w-full mb-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.brandLogoUrl || '/mingle-booth-logo.png'}
          alt={event.title}
          className="w-32 sm:w-36 h-auto object-contain mb-3"
        />
        <h1 className="font-fun font-semibold tracking-tight text-3xl sm:text-4xl text-[#faf6ee]">
          {event.title}
        </h1>
        <p className="font-fun font-normal text-sm sm:text-base text-[#cbbdb3] mt-1.5">
          {event.subtitle || 'Event photo gallery'}
        </p>

        <span className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium bg-[#faf6ee]/10 border border-[#faf6ee]/15 text-[#faf6ee]">
          <ImageIcon className="w-3.5 h-3.5 text-[#f17b54]" />
          <span>
            {sessions.length} {sessions.length === 1 ? 'photo strip' : 'photo strips'}
          </span>
        </span>
      </header>

      {/* Empty State */}
      {sessions.length === 0 ? (
        <div className="my-auto text-center p-10 public-card rounded-3xl max-w-md w-full flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-[#faf6ee]/10 text-[#cbbdb3] flex items-center justify-center">
            <ImageIcon className="w-6 h-6" />
          </span>
          <h2 className="font-fun font-semibold text-xl text-[#faf6ee]">No photos yet</h2>
          <p className="text-sm text-[#cbbdb3] leading-relaxed">
            Photo strips from this event will appear here once captured.
          </p>
        </div>
      ) : (
        <main className="w-full max-w-6xl grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {sessions.map((session) => {
            const formattedTime = session.createdAt
              ? new Date(session.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';

            return (
              <button
                type="button"
                key={session.id}
                onClick={() => {
                  setSelectedSessionId(session.id);
                  setActiveTab('all');
                }}
                className="group text-left public-card strip-tilt rounded-2xl p-2 sm:p-2.5 flex flex-col gap-2.5 cursor-pointer"
              >
                <div className="relative w-full aspect-[1/2] sm:aspect-[9/16] rounded-xl overflow-hidden bg-[#110c0a] flex items-center justify-center p-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={session.stripUrl}
                    alt="Photo strip"
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />

                  {session.gifUrl && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#fef5e1] text-[#8a5711]">
                      GIF
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between px-1 text-xs text-[#cbbdb3]">
                  <span className="font-medium text-[#faf6ee]">{formattedTime}</span>
                  <span>{session.photoCount} shots</span>
                </div>
              </button>
            );
          })}
        </main>
      )}

      {/* Lightbox Modal */}
      {selectedSession && (
        <div
          onClick={() => setSelectedSessionId(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-[92vh] bg-[#1a1310] border border-[#faf6ee]/15 rounded-3xl shadow-[0_24px_64px_-12px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden text-[#faf6ee]"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#faf6ee]/10 bg-[#140e0c] shrink-0 gap-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3 min-w-0">
                <span className="text-sm font-medium text-[#faf6ee] whitespace-nowrap">
                  Session {selectedIndex + 1} of {sessions.length}
                </span>
                <span className="text-xs text-[#cbbdb3] truncate">
                  {selectedSession.createdAt
                    ? new Date(selectedSession.createdAt).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : ''}
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  disabled={selectedIndex <= 0}
                  onClick={goToPrev}
                  className="btn public-btn-secondary btn-sm px-2.5"
                  aria-label="Previous session"
                >
                  <ArrowLeftIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Prev</span>
                </button>
                <button
                  type="button"
                  disabled={selectedIndex >= sessions.length - 1}
                  onClick={goToNext}
                  className="btn public-btn-secondary btn-sm px-2.5"
                  aria-label="Next session"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </button>

                <Link
                  href={`/s/${selectedSession.id}`}
                  target="_blank"
                  className="btn public-btn-secondary btn-sm hidden md:inline-flex"
                  title="Open standalone page"
                >
                  <ExternalLinkIcon className="w-3.5 h-3.5" />
                  <span>Open page</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setSelectedSessionId(null)}
                  className="btn public-btn-secondary btn-icon"
                  aria-label="Close"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Switchboard Tabs */}
            <div className="flex items-center gap-5 px-4 sm:px-6 bg-[#140e0c] border-b border-[#faf6ee]/10 shrink-0 overflow-x-auto text-sm">
              {[
                { id: 'all', label: 'All' },
                { id: 'strip', label: 'Photo strip' },
                ...(selectedSession.gifUrl ? [{ id: 'gif', label: 'GIF' }] : []),
                ...(selectedSession.photos.length > 0
                  ? [{ id: 'photos', label: `Photos (${selectedSession.photos.length})` }]
                  : []),
              ].map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`py-3 border-b-2 whitespace-nowrap transition-colors ${
                      active
                        ? 'border-[#e24a21] text-[#faf6ee] font-medium'
                        : 'border-transparent text-[#cbbdb3] hover:text-[#faf6ee]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 min-h-0">
              <div
                className={`w-full ${
                  activeTab === 'all'
                    ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
                    : 'flex flex-col items-center gap-6 max-w-2xl mx-auto'
                }`}
              >
                {(activeTab === 'all' || activeTab === 'strip') && (
                  <div
                    className={`flex flex-col gap-3 w-full ${
                      activeTab === 'all' ? 'lg:col-span-5' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-[#faf6ee]">
                      <ImageIcon className="w-4 h-4 text-[#f17b54]" />
                      <span>Photo strip</span>
                    </div>

                    <div className="public-card p-2.5 rounded-3xl">
                      <div className="w-full rounded-2xl overflow-hidden bg-[#110c0a] p-2 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedSession.stripUrl}
                          alt="Full photo strip"
                          className="max-h-[58vh] w-auto max-w-full object-contain rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2 w-full">
                      <button
                        type="button"
                        disabled={downloadingUrl === selectedSession.stripUrl}
                        onClick={() =>
                          downloadAsset(
                            selectedSession.stripUrl,
                            `photostrip-${selectedSession.id}.jpg`
                          )
                        }
                        className="btn btn-primary btn-sm flex-1 py-2.5"
                      >
                        <DownloadIcon className="w-4 h-4" />
                        <span>
                          {downloadingUrl === selectedSession.stripUrl
                            ? 'Downloading…'
                            : 'Download strip'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleShare(
                            selectedSession.stripUrl,
                            `${event.title} photo strip`
                          )
                        }
                        className="btn public-btn-secondary btn-sm px-4"
                      >
                        <ShareIcon className="w-4 h-4" />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>
                )}

                {(activeTab === 'all' || activeTab === 'gif' || activeTab === 'photos') && (
                  <div
                    className={`flex flex-col gap-6 w-full ${
                      activeTab === 'all' ? 'lg:col-span-7' : ''
                    }`}
                  >
                    {(activeTab === 'all' || activeTab === 'gif') && selectedSession.gifUrl && (
                      <div className="flex flex-col gap-3 w-full">
                        <div className="flex items-center gap-2 text-sm font-medium text-[#faf6ee]">
                          <FilmIcon className="w-4 h-4 text-[#f17b54]" />
                          <span>Animated GIF</span>
                        </div>
                        <div className="public-card p-2.5 rounded-3xl">
                          <div className="w-full rounded-2xl overflow-hidden bg-[#110c0a] p-2 flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={selectedSession.gifUrl}
                              alt="Animated GIF"
                              className="max-h-[36vh] w-auto max-w-full object-contain rounded-xl"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={downloadingUrl === selectedSession.gifUrl}
                          onClick={() =>
                            downloadAsset(
                              selectedSession.gifUrl!,
                              `animated-gif-${selectedSession.id}.gif`
                            )
                          }
                          className="btn btn-primary btn-sm self-start px-5 py-2.5"
                        >
                          <DownloadIcon className="w-4 h-4" />
                          <span>
                            {downloadingUrl === selectedSession.gifUrl
                              ? 'Downloading…'
                              : 'Download GIF'}
                          </span>
                        </button>
                      </div>
                    )}

                    {(activeTab === 'all' || activeTab === 'photos') &&
                      selectedSession.photos.length > 0 && (
                        <div className="flex flex-col gap-3 w-full">
                          <div className="flex items-center gap-2 text-sm font-medium text-[#faf6ee]">
                            <ImageIcon className="w-4 h-4 text-[#f17b54]" />
                            <span>Raw photos ({selectedSession.photos.length})</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full">
                            {selectedSession.photos.map((photo, i) => (
                              <div
                                key={photo.slotIndex ?? i}
                                className="public-card p-2 rounded-2xl flex flex-col gap-2"
                              >
                                <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#110c0a]">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={photo.url}
                                    alt={`Raw photo ${i + 1}`}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <button
                                  type="button"
                                  disabled={downloadingUrl === photo.url}
                                  onClick={() =>
                                    downloadAsset(
                                      photo.url,
                                      `photo-${selectedSession.id}-${i + 1}.jpg`
                                    )
                                  }
                                  className="btn public-btn-secondary btn-sm w-full py-1.5 text-xs"
                                >
                                  <DownloadIcon className="w-3.5 h-3.5" />
                                  <span>
                                    {downloadingUrl === photo.url
                                      ? 'Saving…'
                                      : `Save photo ${i + 1}`}
                                  </span>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 border-t border-[#faf6ee]/10 bg-[#140e0c] flex items-center justify-between text-xs text-[#cbbdb3]">
              <span>Use arrow keys to switch sessions</span>
              <button
                type="button"
                onClick={() => setSelectedSessionId(null)}
                className="text-xs font-medium text-[#faf6ee] hover:text-[#f17b54]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-14 pb-4 text-xs text-[#9c8c80] text-center">
        Mingle Booth by Kala Kini
      </footer>
    </div>
  );
}
