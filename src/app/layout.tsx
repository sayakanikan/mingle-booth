import type { Metadata, Viewport } from 'next';
import { Fredoka } from 'next/font/google';
import './font.css';
import './globals.css';
import React from 'react';
import { ToastProvider } from '@/components/ui/Toast';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-fun',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Mingle Booth by Kala Kini — Admin & Guest Gallery',
  description: 'Admin dashboard and guest photo gallery for Mingle Booth by Kala Kini.',
  icons: {
    icon: [
      { url: '/mingle-booth-logo.png', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#faf6ee',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={fredoka.variable}>
      <body className="antialiased min-h-screen bg-[#faf6ee] text-[#241712] selection:bg-[#e24a21]/15 selection:text-[#241712]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
