'use client';

import React, { useState } from 'react';
import { BoothSettings, Frame, Slot } from '@/types';
import { generateDefaultFrame } from '@/lib/booth/defaultFrames';
import { detectSlots } from '@/lib/booth/slotDetector';
import { createSlotEditor } from '@/lib/booth/slotEditor';
import { isCloudinaryConfigured, uploadDataUrl } from '@/lib/booth/cloudinary';
import {
  addFrameAction,
  activateFrameAction,
  clearActiveFrameAction,
  removeFrameAction,
  updateFrameSlotsAction,
} from '@/actions/frames';
import { useToast } from '@/components/ui/Toast';
import { CheckIcon, CloseIcon, EditIcon, PlusIcon, UploadIcon } from '@/components/ui/Icons';

interface FrameManagerProps {
  settings: BoothSettings;
}

export function FrameManager({ settings }: FrameManagerProps) {
  const [frames, setFrames] = useState<Frame[]>(settings.frames);
  const [activeFrameId, setActiveFrameId] = useState<string | null>(settings.activeFrame?.id || null);
  const [uploading, setUploading] = useState(false);
  const [loadingTemplate, setLoadingTemplate] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { toast } = useToast();

  const handleTemplateAdd = async (type: '3-strip-dark' | '3-strip-white' | '4-strip-dark' | '2x2-dark') => {
    setLoadingTemplate(type);
    try {
      const tpl = generateDefaultFrame(type, settings.eventTitle || 'Mingle Booth');
      let dataUrlOrCloud = tpl.dataUrl;

      if (isCloudinaryConfigured()) {
        try {
          const res = await uploadDataUrl(tpl.dataUrl, {
            subfolder: 'frames',
            publicIdHint: `template_${type}_${Date.now()}`,
          });
          dataUrlOrCloud = res.secure_url;
        } catch (e) {
          console.warn('Cloudinary frame upload fallback:', e);
        }
      }

      const res = await addFrameAction({
        name: tpl.name,
        dataUrl: dataUrlOrCloud,
        width: tpl.width,
        height: tpl.height,
        slots: tpl.slots,
      });

      if (res.success && res.frameId) {
        const newFrame: Frame = {
          id: res.frameId,
          name: tpl.name,
          dataUrl: dataUrlOrCloud,
          width: tpl.width,
          height: tpl.height,
          slots: tpl.slots,
          isActive: true,
        };
        setFrames((prev) => [...prev.map((f) => ({ ...f, isActive: false })), newFrame]);
        setActiveFrameId(res.frameId);
        toast(`Added and activated "${tpl.name}"`, 'success');
      } else {
        toast('Error: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast('Failed to create template: ' + (err as Error).message, 'error');
    } finally {
      setLoadingTemplate(null);
    }
  };

  const [pendingUpload, setPendingUpload] = useState<{
    fileName: string;
    dataUrl: string;
    width: number;
    height: number;
    format: '2R' | '4R';
  } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const fileName = file.name;
    const reader = new FileReader();

    reader.onload = async () => {
      const dataUrl = reader.result as string;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const width = img.naturalWidth;
        const height = img.naturalHeight;
        const ratio = width / height;
        const detectedFormat: '2R' | '4R' = ratio < 0.5 ? '2R' : '4R';

        setPendingUpload({
          fileName,
          dataUrl,
          width,
          height,
          format: detectedFormat,
        });
        setUploading(false);
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmUpload = async () => {
    if (!pendingUpload) return;
    const { fileName, dataUrl, width, height, format } = pendingUpload;
    setPendingUpload(null);
    setUploading(true);

    let detectedSlots: Slot[] = [];
    try {
      detectedSlots = await detectSlots(dataUrl);
      toast(
        detectedSlots.length
          ? `Detected ${detectedSlots.length} slot(s) for ${format} frame`
          : 'No transparent areas found — draw slots manually',
        'info'
      );
    } catch (err) {
      console.warn('detectSlots failed:', err);
    }

    const editor = createSlotEditor({
      frameName: `${fileName} (${format})`,
      frameDataUrl: dataUrl,
      frameWidth: width,
      frameHeight: height,
      initialSlots: detectedSlots,
      onSave: async (finalSlots) => {
        let finalUrl = dataUrl;
        if (isCloudinaryConfigured()) {
          try {
            const res = await uploadDataUrl(dataUrl, {
              subfolder: 'frames',
              publicIdHint: `frame_${Date.now()}`,
            });
            finalUrl = res.secure_url;
          } catch (e) {
            console.warn('Cloudinary upload fallback:', e);
          }
        }

        const res = await addFrameAction({
          name: `${fileName} (${format})`,
          dataUrl: finalUrl,
          width,
          height,
          slots: finalSlots,
        });

        if (res.success && res.frameId) {
          const newFrame: Frame = {
            id: res.frameId,
            name: `${fileName} (${format})`,
            dataUrl: finalUrl,
            width,
            height,
            slots: finalSlots,
            isActive: true,
          };
          setFrames((prev) => [...prev.map((f) => ({ ...f, isActive: false })), newFrame]);
          setActiveFrameId(res.frameId);
          toast('Frame saved and activated', 'success');
        } else {
          toast('Failed to save frame: ' + res.error, 'error');
        }
      },
    });

    document.body.appendChild(editor.el);
    editor.open();
    setUploading(false);
  };

  const handleActivate = async (frameId: string) => {
    setActivatingId(frameId);
    try {
      const res = await activateFrameAction(frameId);
      if (res.success) {
        setActiveFrameId(frameId);
        setFrames((prev) => prev.map((f) => ({ ...f, isActive: f.id === frameId })));
        toast('Frame activated', 'success');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setActivatingId(null);
    }
  };

  const handleClearActive = async () => {
    try {
      const res = await clearActiveFrameAction();
      if (res.success) {
        setActiveFrameId(null);
        setFrames((prev) => prev.map((f) => ({ ...f, isActive: false })));
        toast('Active frame cleared', 'info');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    }
  };

  const handleRemove = async (frameId: string) => {
    if (!confirm('Delete this frame?')) return;
    setDeletingId(frameId);
    try {
      const res = await removeFrameAction(frameId);
      if (res.success) {
        setFrames((prev) => prev.filter((f) => f.id !== frameId));
        if (activeFrameId === frameId) setActiveFrameId(null);
        toast('Frame deleted', 'info');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleEditSlots = (frame: Frame) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const width = frame.width || img.naturalWidth || 1200;
      const height = frame.height || img.naturalHeight || 3600;
      const editor = createSlotEditor({
        frameName: frame.name,
        frameDataUrl: frame.dataUrl,
        frameWidth: width,
        frameHeight: height,
        initialSlots: frame.slots,
        onSave: async (finalSlots) => {
          try {
            const res = await updateFrameSlotsAction(frame.id, {
              slots: finalSlots,
              width,
              height,
            });
            if (res.success) {
              setFrames((prev) =>
                prev.map((f) =>
                  f.id === frame.id ? { ...f, slots: finalSlots, width, height } : f
                )
              );
              toast('Slots updated', 'success');
            }
          } catch (err: unknown) {
            toast((err as Error).message, 'error');
          }
        },
      });

      document.body.appendChild(editor.el);
      editor.open();
    };
    img.src = frame.dataUrl;
  };

  return (
    <div className="flex flex-col gap-7 pb-10">
      <div>
        <h1 className="ts-title text-2xl sm:text-3xl text-[#241712]">Frames</h1>
        <p className="text-sm text-[#6b5b51] mt-1">
          Upload transparent PNG overlays and set the photo slot boundaries.
        </p>
      </div>

      {/* Quick Start Templates */}
      <div className="surface-card p-5 sm:p-6 flex flex-col gap-3.5">
        <div className="text-sm font-medium text-[#241712]">Quick templates</div>
        <div className="flex flex-wrap gap-2.5">
          {[
            { id: '3-strip-dark' as const, label: 'Classic 3-strip (dark)' },
            { id: '3-strip-white' as const, label: 'Wedding 3-strip (white)' },
            { id: '4-strip-dark' as const, label: 'Neon 4-strip' },
            { id: '2x2-dark' as const, label: 'Retro 2×2 grid' },
          ].map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              disabled={loadingTemplate !== null}
              onClick={() => handleTemplateAdd(tpl.id)}
              className="btn btn-secondary btn-sm"
            >
              <PlusIcon className="w-3.5 h-3.5 text-[#e24a21]" />
              <span>{loadingTemplate === tpl.id ? 'Adding…' : tpl.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Upload Dropzone */}
      <label className="rounded-3xl border-2 border-dashed border-[#d9ccb9] hover:border-[#e24a21] bg-[#f3ece0]/55 hover:bg-[#fdeee8]/40 p-8 sm:p-10 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-colors text-center">
        <span className="w-11 h-11 rounded-2xl bg-white border border-[#e8dfd1] text-[#e24a21] flex items-center justify-center">
          <UploadIcon className="w-5 h-5" />
        </span>
        <span className="text-sm sm:text-base font-medium text-[#241712]">
          {uploading ? 'Analyzing frame…' : 'Upload transparent PNG frame'}
        </span>
        <span className="text-xs text-[#6b5b51] max-w-sm">
          Transparent cutouts are detected automatically and can be adjusted in the slot editor.
        </span>
        <input
          type="file"
          accept="image/png,image/*"
          disabled={uploading}
          onChange={handleFileUpload}
          className="hidden"
        />
      </label>

      {/* Uploaded Frames */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2.5 border-b border-[#e8dfd1]">
          <div className="flex items-center gap-2">
            <h2 className="ts-title text-lg text-[#241712]">Library</h2>
            <span className="px-2 py-0.5 rounded-full bg-[#f3ece0] text-xs font-medium text-[#6b5b51]">
              {frames.length}
            </span>
          </div>
          {activeFrameId && (
            <button
              type="button"
              onClick={handleClearActive}
              className="btn btn-danger btn-sm py-1.5 px-3 text-xs"
            >
              Clear active
            </button>
          )}
        </div>

        {frames.length === 0 ? (
          <div className="surface-card p-12 text-center text-sm text-[#6b5b51] rounded-3xl">
            No frames yet. Add a template above or upload a custom PNG.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {frames.map((frame) => {
              const isActive = frame.id === activeFrameId;
              const slotCount = frame.slots?.length || 0;
              const isDeleting = deletingId === frame.id;
              const isActivating = activatingId === frame.id;

              return (
                <div
                  key={frame.id}
                  className={`relative surface-card p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    isActive ? 'border-[#e24a21] bg-[#fffdf9]' : 'hover:border-[#d2c2aa]'
                  } ${isDeleting ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <button
                    type="button"
                    disabled={isDeleting || isActivating}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemove(frame.id);
                    }}
                    className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white border border-[#e8dfd1] hover:bg-[#fdecec] hover:border-[#f7c6c2] hover:text-[#b92c22] text-[#6b5b51] flex items-center justify-center transition-colors z-10"
                    title="Delete frame"
                    aria-label="Delete frame"
                  >
                    <CloseIcon className="w-3.5 h-3.5" />
                  </button>

                  <div className="w-full h-48 rounded-xl overflow-hidden bg-[#1b1613] flex items-center justify-center p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={frame.dataUrl}
                      alt={frame.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>

                  <div className="text-center px-1">
                    <div className="text-sm font-medium text-[#241712] truncate" title={frame.name}>
                      {frame.name}
                    </div>
                    <div className="text-xs text-[#6b5b51] mt-0.5">
                      {slotCount ? `${slotCount} photo ${slotCount === 1 ? 'slot' : 'slots'}` : 'No slots set'}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={isDeleting || isActivating}
                      onClick={() => handleEditSlots(frame)}
                      className="btn btn-secondary btn-sm w-full"
                    >
                      <EditIcon className="w-3.5 h-3.5" />
                      <span>Edit slots</span>
                    </button>

                    {isActive ? (
                      <div className="w-full py-1.5 text-center rounded-full bg-[#e7f5ee] border border-[#b9e2ce] text-xs font-medium text-[#146542] inline-flex items-center justify-center gap-1.5">
                        <CheckIcon className="w-3.5 h-3.5" />
                        <span>Active in booth</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isDeleting || isActivating}
                        onClick={() => handleActivate(frame.id)}
                        className="btn btn-primary btn-sm w-full"
                      >
                        {isActivating ? 'Activating…' : 'Set active'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Frame Size Modal */}
      {pendingUpload && (
        <div className="fixed inset-0 z-50 bg-[#241712]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="surface-card max-w-md w-full p-6 rounded-3xl flex flex-col gap-5 shadow-[0_24px_64px_-12px_rgba(36,23,18,0.28)]"
          >
            <div>
              <h2 className="ts-title text-xl text-[#241712]">Confirm frame size</h2>
              <p className="text-sm text-[#6b5b51] mt-1">
                Choose print format for &quot;{pendingUpload.fileName}&quot;.
              </p>
            </div>

            <div className="flex items-center justify-center p-2.5 rounded-2xl bg-[#1b1613] max-h-40 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingUpload.dataUrl}
                alt="Uploaded frame preview"
                className="max-h-36 max-w-full object-contain"
              />
            </div>

            <div className="text-xs text-[#6b5b51]">
              Resolution: <span className="font-medium text-[#241712]">{pendingUpload.width} × {pendingUpload.height} px</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPendingUpload((prev) => (prev ? { ...prev, format: '2R' } : null))}
                className={`p-3.5 rounded-2xl border text-left flex flex-col gap-0.5 transition-colors ${
                  pendingUpload.format === '2R'
                    ? 'border-[#e24a21] bg-[#fdeee8]'
                    : 'border-[#e8dfd1] bg-[#faf6ee] hover:border-[#d2c2aa]'
                }`}
              >
                <span className="font-medium text-sm text-[#241712]">2R photostrip</span>
                <span className="text-xs text-[#6b5b51]">2&quot; × 6&quot; vertical strip</span>
              </button>

              <button
                type="button"
                onClick={() => setPendingUpload((prev) => (prev ? { ...prev, format: '4R' } : null))}
                className={`p-3.5 rounded-2xl border text-left flex flex-col gap-0.5 transition-colors ${
                  pendingUpload.format === '4R'
                    ? 'border-[#e24a21] bg-[#fdeee8]'
                    : 'border-[#e8dfd1] bg-[#faf6ee] hover:border-[#d2c2aa]'
                }`}
              >
                <span className="font-medium text-sm text-[#241712]">4R postcard</span>
                <span className="text-xs text-[#6b5b51]">4&quot; × 6&quot; photo card</span>
              </button>
            </div>

            <div className="flex gap-2.5 justify-end pt-2 border-t border-[#efe7db]">
              <button
                type="button"
                onClick={() => setPendingUpload(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmUpload}
                className="btn btn-primary btn-sm px-5"
              >
                Open slot editor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
