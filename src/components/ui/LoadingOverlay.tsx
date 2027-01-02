import React from 'react';

interface LoadingOverlayProps {
  message?: string;
  submessage?: string;
}

export function LoadingOverlay({
  message = 'Loading…',
  submessage = 'Please wait a moment',
}: LoadingOverlayProps) {
  return (
    <div className="fixed inset-0 z-[9999] bg-[#faf6ee]/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center select-none">
      <div className="w-10 h-10 rounded-full border-[3px] border-[#e8dfd1] border-t-[#e24a21] animate-spin mb-4" />
      <span className="text-sm font-medium text-[#241712]">{message}</span>
      {submessage && (
        <span className="text-xs text-[#6b5b51] mt-1">{submessage}</span>
      )}
    </div>
  );
}
