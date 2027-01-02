'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SessionData } from '@/types';
import { deleteSessionAction, clearSessionsAction, enqueuePrintJobAction } from '@/actions/sessions';
import { updateEventAction } from '@/actions/events';
import { regenerateSessionMedia, RegenerateEventConfig } from '@/lib/booth/regenerate';
import { useToast } from '@/components/ui/Toast';
import {
  ArrowLeftIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  ImageIcon,
  PrinterIcon,
  RefreshIcon,
  TrashIcon,
} from '@/components/ui/Icons';

interface GalleryGridProps {
  initialSessions: SessionData[];
  eventId?: string;
  eventName?: string;
  eventSubtitle?: string;
  initialSaveToLocalGallery?: boolean;
  printEnabled?: boolean;
  eventConfig?: RegenerateEventConfig;
}

export function GalleryGrid({
  initialSessions,
  eventId,
  eventName,
  eventSubtitle,
  initialSaveToLocalGallery = false,
  printEnabled = true,
  eventConfig,
}: GalleryGridProps) {
  const [sessions, setSessions] = useState<SessionData[]>(initialSessions);
  const [saveToLocalGallery, setSaveToLocalGallery] = useState(Boolean(initialSaveToLocalGallery));
  const [updatingSaveSetting, setUpdatingSaveSetting] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<SessionData | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [regenerateProgress, setRegenerateProgress] = useState<string>('');
  const [regeneratingAll, setRegeneratingAll] = useState(false);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const { toast } = useToast();

  const executePrintSession = async (session: SessionData) => {
    setPrintingId(session.id);
    try {
      const res = await enqueuePrintJobAction({ sessionId: session.id, copies: 1 });
      if (res.success) {
        toast(`Print job queued (${res.paperFormat ?? '4R'} on 4R paper)`, 'success');
      } else {
        toast('Failed to queue print: ' + (res.error || 'Unknown error'), 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setPrintingId(null);
    }
  };

  const executeRegenerateSession = async (session: SessionData) => {
    setRegeneratingId(session.id);
    try {
      const res = await regenerateSessionMedia(
        session,
        eventName || 'Mingle Booth',
        eventConfig,
        saveToLocalGallery,
        (progress) => setRegenerateProgress(progress)
      );

      if (res.success && res.stripUrl) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === session.id
              ? {
                  ...s,
                  stripUrl: res.stripUrl!,
                  gifUrl: res.gifUrl !== undefined ? res.gifUrl : s.gifUrl,
                }
              : s
          )
        );
        toast('Strip and GIF regenerated', 'success');
      } else {
        toast('Failed to regenerate: ' + (res.error || 'Unknown error'), 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setRegeneratingId(null);
      setRegenerateProgress('');
    }
  };

  const executeRegenerateAll = async () => {
    if (!sessions.length || regeneratingAll) return;
    setRegeneratingAll(true);
    let successCount = 0;

    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      setRegeneratingId(s.id);
      setRegenerateProgress(`[${i + 1}/${sessions.length}] Regenerating…`);
      try {
        const res = await regenerateSessionMedia(
          s,
          eventName || 'Mingle Booth',
          eventConfig,
          saveToLocalGallery,
          (msg) => setRegenerateProgress(`[${i + 1}/${sessions.length}] ${msg}`)
        );
        if (res.success && res.stripUrl) {
          setSessions((prev) =>
            prev.map((item) =>
              item.id === s.id
                ? {
                    ...item,
                    stripUrl: res.stripUrl!,
                    gifUrl: res.gifUrl !== undefined ? res.gifUrl : item.gifUrl,
                  }
                : item
            )
          );
          successCount++;
        }
      } catch (err) {
        console.warn(`Failed regenerating session ${s.id}:`, err);
      }
    }

    setRegeneratingId(null);
    setRegenerateProgress('');
    setRegeneratingAll(false);
    toast(
      `Regenerated ${successCount} of ${sessions.length} sessions`,
      successCount === sessions.length ? 'success' : 'info'
    );
  };

  const executeDelete = async (sessionId: string) => {
    setDeletingId(sessionId);
    try {
      const res = await deleteSessionAction(sessionId);
      if (res.success) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setSessionToDelete(null);
        toast('Session deleted', 'success');
      } else {
        toast('Error deleting session: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const executeClearAll = async () => {
    setClearingAll(true);
    try {
      const res = await clearSessionsAction(eventId);
      if (res.success) {
        setSessions([]);
        setShowClearConfirm(false);
        toast('All sessions cleared', 'info');
      } else {
        toast('Error: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setClearingAll(false);
    }
  };

  const handleToggleSaveToLocal = async () => {
    if (!eventId || updatingSaveSetting) return;
    const nextVal = !saveToLocalGallery;
    setUpdatingSaveSetting(true);
    try {
      const res = await updateEventAction(eventId, { saveToLocalGallery: nextVal });
      if (res.success) {
        setSaveToLocalGallery(nextVal);
        toast(
          nextVal ? 'Local gallery backup enabled' : 'Local gallery backup disabled',
          'success'
        );
      } else {
        toast('Failed to update setting: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setUpdatingSaveSetting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      {eventId && (
        <div>
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1.5 text-sm text-[#6b5b51] hover:text-[#241712] transition-colors"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>All events</span>
          </Link>
        </div>
      )}

      <div className="ts-switchboard-head">
        <div>
          <h1 className="font-fun font-semibold text-3xl sm:text-4xl text-[#241712] tracking-tight">
            {eventName || 'Gallery'}
          </h1>
          <p className="font-fun text-sm sm:text-base text-[#6b5b51] mt-1">
            {eventSubtitle
              ? `${eventSubtitle} · ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`
              : `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {eventId && (
            <a
              href={`/e/${eventId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLinkIcon className="w-4 h-4" />
              <span>Public gallery</span>
            </a>
          )}

          {sessions.length > 0 && (
            <>
              <button
                type="button"
                disabled={regeneratingId !== null || regeneratingAll || clearingAll || deletingId !== null}
                onClick={executeRegenerateAll}
                className="btn btn-secondary btn-sm"
                title="Regenerate all strips and GIFs from raw photos"
              >
                <RefreshIcon className="w-4 h-4" />
                <span>{regeneratingAll ? 'Working…' : 'Regenerate all'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                disabled={clearingAll || deletingId !== null || regeneratingId !== null || regeneratingAll}
                className="btn btn-danger btn-icon"
                title={`Clear all ${sessions.length} sessions`}
                aria-label="Clear all sessions"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Auto-save Toggle */}
      {eventId && (
        <div className="surface-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-[#241712]">Auto-save to local gallery</span>
              {saveToLocalGallery && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#e7f5ee] text-[#146542] border border-[#b9e2ce]">
                  On
                </span>
              )}
            </div>
            <p className="text-xs text-[#6b5b51] mt-0.5">
              Saves photo strip, animated GIF, and raw photos to <code className="font-mono text-[#241712]">./gallery/</code>.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={saveToLocalGallery}
            disabled={updatingSaveSetting}
            onClick={handleToggleSaveToLocal}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 ${
              saveToLocalGallery ? 'bg-[#e24a21]' : 'bg-[#d9ccb9]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                saveToLocalGallery ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="surface-card p-14 text-center flex flex-col items-center gap-3 rounded-3xl">
          <span className="w-12 h-12 rounded-2xl bg-[#f3ece0] text-[#6b5b51] flex items-center justify-center">
            <ImageIcon className="w-6 h-6" />
          </span>
          <span className="text-sm text-[#6b5b51]">No photo sessions captured yet for this event.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {sessions.map((s) => {
            const isDeleting = deletingId === s.id;
            const isRegenerating = regeneratingId === s.id;
            const formattedDate = s.createdAt
              ? new Date(s.createdAt).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
              : 'Recent';

            return (
              <div
                key={s.id}
                className={`relative surface-card p-3.5 flex flex-col justify-between gap-3 overflow-hidden transition-colors ${
                  isDeleting
                    ? 'border-[#f7c6c2]'
                    : isRegenerating
                    ? 'border-[#e24a21]'
                    : 'hover:border-[#d2c2aa]'
                }`}
              >
                {isDeleting && (
                  <div className="absolute inset-0 z-20 bg-[#faf6ee]/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center gap-2">
                    <div className="w-7 h-7 rounded-full border-2 border-[#e8dfd1] border-t-[#d63d32] animate-spin" />
                    <span className="text-xs font-medium text-[#241712]">Deleting…</span>
                  </div>
                )}

                {isRegenerating && (
                  <div className="absolute inset-0 z-20 bg-[#faf6ee]/92 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center gap-2">
                    <div className="w-7 h-7 rounded-full border-2 border-[#e8dfd1] border-t-[#e24a21] animate-spin" />
                    <span className="text-xs font-medium text-[#241712]">Regenerating…</span>
                    <span className="text-[11px] text-[#6b5b51] max-w-[180px] leading-tight">
                      {regenerateProgress || 'Recomposing strip and GIF'}
                    </span>
                  </div>
                )}

                <a
                  href={`/s/${s.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-48 rounded-xl overflow-hidden bg-[#1b1613] flex items-center justify-center p-2"
                  title="Open guest viewer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.stripUrl}
                    alt="Session strip"
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                </a>

                <div className="text-center px-1">
                  <div className="text-xs font-medium text-[#241712]">{formattedDate}</div>
                  <div className="text-[11px] text-[#6b5b51] mt-0.5">
                    {s.photoCount} shots · {s.layout}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[#efe7db]">
                  <a
                    href={`/s/${s.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-icon flex-1"
                    title="Open guest viewer"
                    aria-label="Open guest viewer"
                  >
                    <EyeIcon className="w-4 h-4" />
                  </a>
                  <a
                    href={s.stripUrl}
                    download={`session-${s.id}.jpg`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-icon"
                    title="Download strip"
                    aria-label="Download strip"
                  >
                    <DownloadIcon className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    disabled={!printEnabled || isDeleting || isRegenerating || printingId === s.id || deletingId !== null}
                    onClick={() => executePrintSession(s)}
                    className="btn btn-secondary btn-icon"
                    title={!printEnabled ? 'Printing is disabled for this event' : 'Print strip (4R)'}
                    aria-label={!printEnabled ? 'Printing is disabled for this event' : 'Print strip'}
                  >
                    <PrinterIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting || isRegenerating || regeneratingAll || deletingId !== null}
                    onClick={() => executeRegenerateSession(s)}
                    className="btn btn-secondary btn-icon"
                    title="Regenerate strip and GIF"
                    aria-label="Regenerate strip and GIF"
                  >
                    <RefreshIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting || isRegenerating || deletingId !== null}
                    onClick={() => setSessionToDelete(s)}
                    className="btn btn-danger btn-icon"
                    title="Delete session"
                    aria-label="Delete session"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Single Delete */}
      {sessionToDelete && (
        <div
          onClick={() => !deletingId && setSessionToDelete(null)}
          className="fixed inset-0 z-50 bg-[#241712]/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="surface-card max-w-sm w-full p-6 sm:p-7 rounded-3xl flex flex-col gap-4 text-center shadow-[0_24px_64px_-12px_rgba(36,23,18,0.28)]"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#fdecec] text-[#b92c22] flex items-center justify-center mx-auto">
              <TrashIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="ts-title text-lg text-[#241712]">Delete this session?</h2>
              <p className="text-sm text-[#6b5b51] mt-1.5 leading-relaxed">
                This removes the strip, GIF, and raw photos from cloud storage.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setSessionToDelete(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => executeDelete(sessionToDelete.id)}
                className="btn btn-danger btn-sm px-5"
              >
                {deletingId === sessionToDelete.id ? 'Deleting…' : 'Delete session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear All */}
      {showClearConfirm && (
        <div
          onClick={() => !clearingAll && setShowClearConfirm(false)}
          className="fixed inset-0 z-50 bg-[#241712]/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="surface-card max-w-md w-full p-6 sm:p-7 rounded-3xl flex flex-col gap-4 text-center shadow-[0_24px_64px_-12px_rgba(36,23,18,0.28)]"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#fdecec] text-[#b92c22] flex items-center justify-center mx-auto">
              <TrashIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="ts-title text-lg text-[#241712]">Clear all event photos?</h2>
              <p className="text-sm text-[#6b5b51] mt-1.5 leading-relaxed">
                This permanently removes all {sessions.length} photo sessions for this event.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={clearingAll}
                onClick={() => setShowClearConfirm(false)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingAll}
                onClick={executeClearAll}
                className="btn btn-danger btn-sm px-5"
              >
                {clearingAll ? 'Clearing…' : 'Clear all'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
