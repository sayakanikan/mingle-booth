'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BoothSettings } from '@/types';
import { updateSettingsAction } from '@/actions/settings';
import { useToast } from '@/components/ui/Toast';
import { CalendarIcon, CloseIcon, UploadIcon } from '@/components/ui/Icons';

interface BrandingFormProps {
  settings: BoothSettings;
}

export function BrandingForm({ settings }: BrandingFormProps) {
  const [logo, setLogo] = useState<string | null>(settings.brandLogoDataUrl);
  const [bgColor, setBgColor] = useState(settings.stripBgColor || '#1a1a28');
  const [textColor, setTextColor] = useState(settings.stripTextColor || '#ffffff');
  const [showTitle, setShowTitle] = useState(settings.stripShowTitle !== false);
  const [showDate, setShowDate] = useState(settings.stripShowDate !== false);
  const [saveToLocalGallery, setSaveToLocalGallery] = useState(Boolean(settings.saveToLocalGallery));
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setLogo(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateSettingsAction({
        brandLogoDataUrl: logo,
        stripBgColor: bgColor,
        stripTextColor: textColor,
        stripShowTitle: showTitle,
        stripShowDate: showDate,
        saveToLocalGallery,
      });

      if (res.success) {
        toast('Branding saved', 'success');
      } else {
        toast('Error: ' + res.error, 'error');
      }
    } catch (err: unknown) {
      toast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-7 pb-10">
      <div>
        <h1 className="ts-title text-2xl sm:text-3xl text-[#241712]">Branding</h1>
        <p className="text-sm text-[#6b5b51] mt-1">
          Set photo strip colors, logo, and footer options for the active event.
        </p>
      </div>

      <form onSubmit={handleSave} className="surface-card p-6 sm:p-8 rounded-3xl flex flex-col gap-7 max-w-3xl">
        {/* Active Event Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-[#fdeee8]/70 border border-[#f5c7b6] gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-white border border-[#f5c7b6] text-[#e24a21] flex items-center justify-center shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#c93b15]">Active event</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#1e8758]" />
              </div>
              <div className="font-fun text-lg font-semibold text-[#241712] truncate">
                {settings.eventTitle || 'Mingle Booth'}
              </div>
              <div className="font-fun text-sm text-[#6b5b51] truncate">
                {settings.eventSubtitle || 'by Kala Kini'}
              </div>
            </div>
          </div>
          <Link href="/admin/events" className="btn btn-secondary btn-sm self-start sm:self-auto whitespace-nowrap">
            Manage events
          </Link>
        </div>

        {/* Brand Logo */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-[#efe7db]">
          <label className="text-sm font-medium text-[#241712]">Brand logo</label>
          <p className="text-xs text-[#6b5b51]">Shown on the booth screensaver and guest gallery.</p>
          <div className="flex items-center gap-4 mt-1">
            {logo ? (
              <div className="relative p-3 rounded-2xl bg-[#faf6ee] border border-[#e8dfd1] w-44 h-24 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo} alt="Logo preview" className="max-h-full max-w-full object-contain" />
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#d63d32] text-white flex items-center justify-center hover:bg-[#b92c22] shadow-sm"
                  title="Remove logo"
                  aria-label="Remove logo"
                >
                  <CloseIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="btn btn-secondary btn-sm px-5 py-3 border-dashed border-[#d2c2aa] bg-[#faf6ee] hover:border-[#e24a21] cursor-pointer">
                <UploadIcon className="w-4 h-4 text-[#e24a21]" />
                <span>Upload logo (PNG or JPG)</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            )}
          </div>
        </div>

        {/* Strip Colors */}
        <div className="flex flex-col gap-3 pt-2 border-t border-[#efe7db]">
          <label className="text-sm font-medium text-[#241712]">Strip colors</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#faf6ee] border border-[#e8dfd1] cursor-pointer">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 shrink-0"
              />
              <div>
                <div className="text-sm font-medium text-[#241712]">Background</div>
                <div className="text-xs text-[#6b5b51] font-mono">{bgColor}</div>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#faf6ee] border border-[#e8dfd1] cursor-pointer">
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 shrink-0"
              />
              <div>
                <div className="text-sm font-medium text-[#241712]">Text and border</div>
                <div className="text-xs text-[#6b5b51] font-mono">{textColor}</div>
              </div>
            </label>
          </div>
        </div>

        {/* Footer Toggles */}
        <div className="flex flex-col gap-3 pt-2 border-t border-[#efe7db]">
          <label className="text-sm font-medium text-[#241712]">Strip footer</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#faf6ee] border border-[#e8dfd1] hover:border-[#d2c2aa] cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={showTitle}
                onChange={(e) => setShowTitle(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#e24a21]"
              />
              <div>
                <div className="text-sm font-medium text-[#241712]">Show event title</div>
                <div className="text-xs text-[#6b5b51]">Print the title below the photos.</div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#faf6ee] border border-[#e8dfd1] hover:border-[#d2c2aa] cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={showDate}
                onChange={(e) => setShowDate(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#e24a21]"
              />
              <div>
                <div className="text-sm font-medium text-[#241712]">Show capture date</div>
                <div className="text-xs text-[#6b5b51]">Print the event date below the photos.</div>
              </div>
            </label>
          </div>
        </div>

        {/* Local Backup */}
        <div className="flex flex-col gap-3 pt-2 border-t border-[#efe7db]">
          <label className="text-sm font-medium text-[#241712]">Local backup</label>
          <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#faf6ee] border border-[#e8dfd1] hover:border-[#d2c2aa] cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={saveToLocalGallery}
              onChange={(e) => setSaveToLocalGallery(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#e24a21]"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#241712]">Auto-save to local gallery</span>
                {saveToLocalGallery && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#e7f5ee] text-[#146542] border border-[#b9e2ce]">
                    On
                  </span>
                )}
              </div>
              <div className="text-xs text-[#6b5b51] mt-0.5">
                Saves strip, animated GIF, and raw photos to <code className="font-mono text-[#241712]">./gallery/</code>.
              </div>
            </div>
          </label>
        </div>

        <div className="flex justify-end pt-4 border-t border-[#efe7db]">
          <button type="submit" disabled={saving} className="btn btn-primary px-7 py-2.5">
            {saving ? 'Saving…' : 'Save branding'}
          </button>
        </div>
      </form>
    </div>
  );
}
