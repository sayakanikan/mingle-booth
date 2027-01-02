import React from 'react';
import Link from 'next/link';
import { logoutAction } from '@/actions/auth';
import { isAdminAuthenticated } from '@/lib/auth';
import { AdminNav } from '@/components/admin/AdminNav';
import { LogoutIcon } from '@/components/ui/Icons';
import { redirect } from 'next/navigation';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isAuthed = await isAdminAuthenticated();

  if (!isAuthed) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    'use server';
    await logoutAction();
    redirect('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#faf6ee] text-[#241712] flex flex-col">
      {/* Switchboard Header */}
      <header className="sticky top-0 z-30 bg-[#faf6ee]/95 backdrop-blur-md border-b border-[#e8dfd1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/admin/events" className="flex items-center gap-2.5 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/mingle-booth-logo.png"
              alt="Mingle Booth"
              className="h-9 w-auto object-contain"
            />
            <span className="text-sm font-medium text-[#6b5b51] hidden sm:inline">
              Admin
            </span>
          </Link>

          <div className="hidden md:flex items-center">
            <AdminNav />
          </div>

          <form action={handleLogout} className="shrink-0">
            <button type="submit" className="btn btn-secondary btn-sm">
              <LogoutIcon className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </form>
        </div>

        {/* Mobile Switchboard Tabs */}
        <div className="md:hidden border-t border-[#e8dfd1]/80 px-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <AdminNav />
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        {children}
      </main>
    </div>
  );
}
