import React from 'react';

interface StatusBannerProps {
  tone?: 'info' | 'demo' | 'error' | 'success';
  children: React.ReactNode;
}

const tones = {
  info: 'border-indigo-100 bg-indigo-50 text-indigo-900',
  demo: 'border-amber-200 bg-amber-50 text-amber-900',
  error: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
};

const StatusBanner: React.FC<StatusBannerProps> = ({ tone = 'info', children }) => {
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm font-semibold ${tones[tone]}`}>
      {children}
    </div>
  );
};

export default StatusBanner;
