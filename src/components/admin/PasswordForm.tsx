'use client';

import React, { useState } from 'react';
import { changePasswordAction } from '@/actions/auth';
import { useToast } from '@/components/ui/Toast';

export function PasswordForm() {
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      toast('New passwords do not match', 'error');
      return;
    }
    if (newPass.length < 4) {
      toast('Password must be at least 4 characters', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await changePasswordAction(currentPass, newPass);
      if (res.success) {
        toast('Password updated', 'success');
        setCurrentPass('');
        setNewPass('');
        setConfirmPass('');
      } else {
        toast(res.error || 'Failed to change password', 'error');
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
        <h1 className="ts-title text-2xl sm:text-3xl text-[#241712]">Security</h1>
        <p className="text-sm text-[#6b5b51] mt-1">
          Change the password used to sign in to the Admin Center.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card max-w-lg p-6 sm:p-8 rounded-3xl flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="currentPass" className="text-sm font-medium text-[#241712]">
            Current password
          </label>
          <input
            id="currentPass"
            type="password"
            required
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            placeholder="••••••••"
            className="input"
          />
        </div>

        <div className="flex flex-col gap-1.5 pt-3 border-t border-[#efe7db]">
          <label htmlFor="newPass" className="text-sm font-medium text-[#241712]">
            New password
          </label>
          <input
            id="newPass"
            type="password"
            required
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="At least 4 characters"
            className="input"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirmPass" className="text-sm font-medium text-[#241712]">
            Confirm new password
          </label>
          <input
            id="confirmPass"
            type="password"
            required
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="Repeat new password"
            className="input"
          />
        </div>

        <div className="flex justify-end pt-4 border-t border-[#efe7db]">
          <button type="submit" disabled={saving} className="btn btn-primary px-6 py-2.5">
            {saving ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </div>
  );
}
