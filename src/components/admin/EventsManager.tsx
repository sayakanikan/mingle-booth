'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { EventData } from '@/types';
import {
  createEventAction,
  activateEventAction,
  updateEventAction,
  deleteEventAction,
} from '@/actions/events';
import { useToast } from '@/components/ui/Toast';
import {
  CalendarIcon,
  EditIcon,
  ExternalLinkIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon,
} from '@/components/ui/Icons';

interface EventsManagerProps {
  initialEvents: EventData[];
}

export function EventsManager({ initialEvents }: EventsManagerProps) {
  const [events, setEvents] = useState<EventData[]>(initialEvents);
  const [isCreating, setIsCreating] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventData | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [setActiveNow, setSetActiveNow] = useState(true);
  const [saveToLocalGallery, setSaveToLocalGallery] = useState(false);
  const [printLimitInput, setPrintLimitInput] = useState('');
  const [printEnabled, setPrintEnabled] = useState(true);

  const [creatingLoading, setCreatingLoading] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingLoading, setUpdatingLoading] = useState(false);

  const { toast } = useToast();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast('Enter an event title', 'error');
      return;
    }

    const parsedLimit = printLimitInput.trim() === '' ? null : Number(printLimitInput.trim());

    setCreatingLoading(true);
    try {
      const res = await createEventAction({
        title,
        subtitle,
        setActive: setActiveNow,
        saveToLocalGallery,
        printLimit: parsedLimit,
        printEnabled,
      });

      if (res.success && res.eventId) {
        toast('Event created', 'success');
        const newEvent: EventData = {
          id: res.eventId,
          title,
          subtitle: subtitle || 'by Kala Kini',
          isActive: setActiveNow,
          createdAt: new Date().toISOString(),
          sessionCount: 0,
          saveToLocalGallery,
          printLimit: parsedLimit,
          printEnabled,
        };

        setEvents((prev) => {
          if (setActiveNow) {
            return [newEvent, ...prev.map((ev) => ({ ...ev, isActive: false }))];
          }
          return [newEvent, ...prev];
        });

        setTitle('');
        setSubtitle('');
        setSaveToLocalGallery(false);
        setPrintLimitInput('');
        setPrintEnabled(true);
        setIsCreating(false);
      } else {
        toast('Error creating event: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setCreatingLoading(false);
    }
  };

  const handleActivate = async (eventId: string) => {
    setActivatingId(eventId);
    try {
      const res = await activateEventAction(eventId);
      if (res.success) {
        setEvents((prev) =>
          prev.map((ev) => ({
            ...ev,
            isActive: ev.id === eventId,
          }))
        );
        toast('Event set as active', 'success');
      } else {
        toast('Error activating event: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setActivatingId(null);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;

    setUpdatingLoading(true);
    try {
      const res = await updateEventAction(editingEvent.id, {
        title: editingEvent.title,
        subtitle: editingEvent.subtitle,
        saveToLocalGallery: editingEvent.saveToLocalGallery,
        printLimit: editingEvent.printLimit ?? null,
        printEnabled: editingEvent.printEnabled ?? true,
      });

      if (res.success) {
        toast('Event updated', 'success');
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingEvent.id ? { ...editingEvent } : ev))
        );
        setEditingEvent(null);
      } else {
        toast('Error updating event: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setUpdatingLoading(false);
    }
  };

  const handleDelete = async (eventId: string, eventTitle: string, sessionCount = 0) => {
    const confirmMsg =
      sessionCount > 0
        ? `Delete "${eventTitle}" and all ${sessionCount} photo sessions? This also removes photos from cloud storage and cannot be undone.`
        : `Delete "${eventTitle}"?`;

    if (!confirm(confirmMsg)) return;

    setDeletingId(eventId);
    try {
      const res = await deleteEventAction(eventId);
      if (res.success) {
        toast('Event deleted', 'info');
        setEvents((prev) => {
          const filtered = prev.filter((ev) => ev.id !== eventId);
          if (filtered.length > 0 && !filtered.some((e) => e.isActive)) {
            filtered[0].isActive = true;
          }
          return filtered;
        });
      } else {
        toast('Error deleting event: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-7 pb-10">
      {/* Header */}
      <div className="ts-switchboard-head">
        <div>
          <h1 className="ts-title text-2xl sm:text-3xl text-[#241712]">Events</h1>
          <p className="text-sm text-[#6b5b51] mt-1">
            Create events, set the active event, and open photo galleries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className="btn btn-primary btn-sm px-4 py-2.5"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New event</span>
        </button>
      </div>

      {/* Events Grid */}
      {events.length === 0 ? (
        <div className="surface-card p-14 text-center flex flex-col items-center gap-3 rounded-3xl">
          <span className="w-12 h-12 rounded-2xl bg-[#f3ece0] text-[#6b5b51] flex items-center justify-center">
            <CalendarIcon className="w-6 h-6" />
          </span>
          <p className="text-sm text-[#6b5b51]">No events yet. Create your first event to start.</p>
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="btn btn-primary btn-sm mt-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Create event</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => {
            const formattedDate = ev.createdAt
              ? new Date(ev.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'Recent';

            return (
              <div
                key={ev.id}
                className={`relative surface-card p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-hidden transition-colors ${
                  ev.isActive ? 'border-[#e24a21]/60 bg-[#fffdf9]' : 'hover:border-[#d2c2aa]'
                } ${deletingId === ev.id ? 'opacity-60 pointer-events-none' : ''}`}
              >
                {deletingId === ev.id && (
                  <div className="absolute inset-0 z-20 bg-[#faf6ee]/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center gap-2">
                    <div className="w-7 h-7 rounded-full border-2 border-[#e8dfd1] border-t-[#d63d32] animate-spin" />
                    <span className="text-sm font-medium text-[#241712]">Deleting event…</span>
                  </div>
                )}

                {/* Status & Actions */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {ev.isActive ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#e7f5ee] text-[#146542] border border-[#b9e2ce]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1e8758]" />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={activatingId !== null || deletingId !== null}
                        onClick={() => handleActivate(ev.id)}
                        className="btn btn-secondary btn-sm py-1 px-3 text-xs"
                      >
                        {activatingId === ev.id ? 'Activating…' : 'Set active'}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={activatingId !== null || deletingId !== null}
                      onClick={() => setEditingEvent(ev)}
                      className="btn btn-secondary btn-icon border-transparent bg-transparent hover:bg-[#f3ece0] hover:border-transparent"
                      title="Edit event"
                      aria-label="Edit event"
                    >
                      <EditIcon className="w-4 h-4 text-[#6b5b51]" />
                    </button>
                    <button
                      type="button"
                      disabled={activatingId !== null || deletingId !== null}
                      onClick={() => handleDelete(ev.id, ev.title, ev.sessionCount)}
                      className="btn btn-icon border-transparent bg-transparent hover:bg-[#fdecec] hover:text-[#b92c22] text-[#6b5b51]"
                      title="Delete event"
                      aria-label="Delete event"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Title & Subtitle */}
                <div>
                  <h2 className="font-fun font-semibold text-xl text-[#241712] line-clamp-1">
                    {ev.title}
                  </h2>
                  <p className="font-fun text-sm text-[#6b5b51] mt-0.5 line-clamp-1">
                    {ev.subtitle || 'by Kala Kini'}
                  </p>

                  {/* Quiet Event Settings Summary */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-3">
                    {ev.printEnabled === false ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#f3ece0] text-[#6b5b51]">
                        Printing off
                      </span>
                    ) : ev.printLimit != null ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#fdeee8] text-[#c93b15]">
                        Max {ev.printLimit} {ev.printLimit === 1 ? 'print' : 'prints'}
                      </span>
                    ) : null}
                    {ev.saveToLocalGallery && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#f3ece0] text-[#6b5b51]">
                        Local backup
                      </span>
                    )}
                  </div>
                </div>

                {/* Meta Row */}
                <div className="flex items-center justify-between pt-3 border-t border-[#efe7db] text-xs text-[#6b5b51]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#241712]">
                    <ImageIcon className="w-3.5 h-3.5 text-[#e24a21]" />
                    <span>
                      {ev.sessionCount ?? 0} {ev.sessionCount === 1 ? 'session' : 'sessions'}
                    </span>
                  </span>
                  <span>{formattedDate}</span>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/events/${ev.id}`}
                    className="btn btn-secondary btn-sm flex-1 py-2"
                  >
                    Open gallery
                  </Link>
                  <a
                    href={`/e/${ev.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-icon"
                    title="Open public gallery"
                    aria-label="Open public gallery"
                  >
                    <ExternalLinkIcon className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Event Modal */}
      {isCreating && (
        <div
          onClick={() => !creatingLoading && setIsCreating(false)}
          className="fixed inset-0 z-50 bg-[#241712]/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="surface-card max-w-md w-full p-6 sm:p-7 rounded-3xl flex flex-col gap-5 shadow-[0_24px_64px_-12px_rgba(36,23,18,0.28)]"
          >
            <div>
              <h2 className="ts-title text-xl text-[#241712]">New event</h2>
              <p className="text-sm text-[#6b5b51] mt-1">
                Enter details for your event.
              </p>
            </div>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-medium text-[#241712] block mb-1.5">
                  Event title
                </label>
                <input
                  type="text"
                  required
                  placeholder="Wedding of Sarah & Alex"
                  value={title}
                  disabled={creatingLoading}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input disabled:opacity-50"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#241712] block mb-1.5">
                  Subtitle or date
                </label>
                <input
                  type="text"
                  placeholder="October 24, 2026"
                  value={subtitle}
                  disabled={creatingLoading}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="input disabled:opacity-50"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={printEnabled}
                  disabled={creatingLoading}
                  onChange={(e) => setPrintEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#e24a21]"
                />
                <span className="text-sm text-[#241712]">Enable printing for this event</span>
              </label>

              <div>
                <label className="text-xs font-medium text-[#241712] block mb-1.5">
                  Max prints per session (empty = unlimited)
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  step={1}
                  placeholder="Unlimited"
                  value={printLimitInput}
                  disabled={creatingLoading || !printEnabled}
                  onChange={(e) => setPrintLimitInput(e.target.value)}
                  className="input disabled:opacity-50"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={setActiveNow}
                  disabled={creatingLoading}
                  onChange={(e) => setSetActiveNow(e.target.checked)}
                  className="w-4 h-4 accent-[#e24a21]"
                />
                <span className="text-sm text-[#241712]">Set as active event immediately</span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveToLocalGallery}
                  disabled={creatingLoading}
                  onChange={(e) => setSaveToLocalGallery(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#e24a21]"
                />
                <span className="text-sm text-[#241712]">
                  Auto-save to local gallery
                  <span className="block text-xs text-[#6b5b51] mt-0.5">
                    Saves strips, GIF, and raw photos to ./gallery/
                  </span>
                </span>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#efe7db]">
                <button
                  type="button"
                  disabled={creatingLoading}
                  onClick={() => setIsCreating(false)}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingLoading}
                  className="btn btn-primary btn-sm px-5"
                >
                  {creatingLoading ? 'Creating…' : 'Create event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Event Modal */}
      {editingEvent && (
        <div
          onClick={() => !updatingLoading && setEditingEvent(null)}
          className="fixed inset-0 z-50 bg-[#241712]/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="surface-card max-w-md w-full p-6 sm:p-7 rounded-3xl flex flex-col gap-5 shadow-[0_24px_64px_-12px_rgba(36,23,18,0.28)]"
          >
            <div>
              <h2 className="ts-title text-xl text-[#241712]">Edit event</h2>
              <p className="text-sm text-[#6b5b51] mt-1">
                Update event title, printing, and backup settings.
              </p>
            </div>

            <form onSubmit={handleUpdate} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-medium text-[#241712] block mb-1.5">
                  Event title
                </label>
                <input
                  type="text"
                  required
                  value={editingEvent.title}
                  disabled={updatingLoading}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, title: e.target.value })
                  }
                  className="input disabled:opacity-50"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#241712] block mb-1.5">
                  Subtitle or date
                </label>
                <input
                  type="text"
                  value={editingEvent.subtitle}
                  disabled={updatingLoading}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, subtitle: e.target.value })
                  }
                  className="input disabled:opacity-50"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editingEvent.printEnabled ?? true}
                  disabled={updatingLoading}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      printEnabled: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#e24a21]"
                />
                <span className="text-sm text-[#241712]">Enable printing for this event</span>
              </label>

              <div>
                <label className="text-xs font-medium text-[#241712] block mb-1.5">
                  Max prints per session (empty = unlimited)
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  step={1}
                  placeholder="Unlimited"
                  value={editingEvent.printLimit ?? ''}
                  disabled={updatingLoading || editingEvent.printEnabled === false}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      printLimit: e.target.value.trim() === '' ? null : Number(e.target.value),
                    })
                  }
                  className="input disabled:opacity-50"
                />
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(editingEvent.saveToLocalGallery)}
                  disabled={updatingLoading}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, saveToLocalGallery: e.target.checked })
                  }
                  className="w-4 h-4 mt-0.5 accent-[#e24a21]"
                />
                <span className="text-sm text-[#241712]">
                  Auto-save to local gallery
                  <span className="block text-xs text-[#6b5b51] mt-0.5">
                    Saves strips, GIF, and raw photos to ./gallery/
                  </span>
                </span>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#efe7db]">
                <button
                  type="button"
                  disabled={updatingLoading}
                  onClick={() => setEditingEvent(null)}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingLoading}
                  className="btn btn-primary btn-sm px-5"
                >
                  {updatingLoading ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
