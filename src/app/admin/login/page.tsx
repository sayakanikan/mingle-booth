'use client';

import React, { useState } from 'react';
import { loginAction } from '@/actions/auth';
import { EyeIcon, EyeOffIcon } from '@/components/ui/Icons';

export default function AdminLoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const res = await loginAction(password);
      if (res.success) {
        window.location.href = '/admin/events';
      } else {
        setError(res.error || 'Incorrect password');
        setLoading(false);
      }
    } catch (err: unknown) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf6ee] text-[#241712] flex items-center justify-center p-4">
      <div className="surface-card max-w-sm w-full p-8 rounded-3xl flex flex-col items-center gap-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/mingle-booth-logo.png"
          alt="Mingle Booth by Kala Kini"
          className="w-32 h-auto object-contain"
        />

        <div>
          <h1 className="ts-title text-2xl text-[#241712]">Admin sign in</h1>
          <p className="text-sm text-[#6b5b51] mt-1">
            Enter your password to manage events and frames.
          </p>
        </div>

        {error && (
          <div className="w-full p-3 rounded-xl bg-[#fdecec] border border-[#f7c6c2] text-[#b92c22] text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="w-full flex flex-col gap-4">
          <div className="relative w-full">
            <input
              type={showPassword ? 'text' : 'password'}
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Admin password"
              className="input px-11 py-3 text-center"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b5b51] hover:text-[#241712] p-1.5 rounded-lg"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="btn btn-primary w-full py-3"
          >
            {loading ? 'Checking…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
