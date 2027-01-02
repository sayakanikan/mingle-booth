'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarIcon, FrameIcon, LockIcon, PaletteIcon } from '@/components/ui/Icons';

export function AdminNav() {
  const pathname = usePathname();

  const navItems = [
    { href: '/admin/events', label: 'Events', Icon: CalendarIcon },
    { href: '/admin/branding', label: 'Branding', Icon: PaletteIcon },
    { href: '/admin/frames', label: 'Frames', Icon: FrameIcon },
    { href: '/admin/security', label: 'Security', Icon: LockIcon },
  ];

  return (
    <nav className="flex items-center gap-1 sm:gap-2" aria-label="Admin sections">
      {navItems.map(({ href, label, Icon }) => {
        const isActive =
          pathname === href ||
          (href === '/admin/events' && pathname.startsWith('/admin/events'));
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex items-center gap-2 px-3.5 py-2 md:py-2 rounded-full text-sm font-[470] whitespace-nowrap transition-colors ${
              isActive
                ? 'bg-[#fdeee8] text-[#c93b15] font-medium'
                : 'text-[#6b5b51] hover:text-[#241712] hover:bg-[#f3ece0]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
