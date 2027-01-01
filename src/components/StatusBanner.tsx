import React from 'react';

interface StatusBannerProps {
  tone?: 'info' | 'demo' | 'error' | 'success';
  children: React.ReactNode;
}

const tones = {
  info: 'border-stone-300 bg-stone-50 text-stone-800',
  demo: 'border-stone-300 bg-stone-100 text-stone-800',
  error: 'border-red-300 bg-red-50 text-red-900',
  success: 'border-stone-400 bg-white text-stone-900',
};

const StatusBanner: React.FC<StatusBannerProps> = ({ tone = 'info', children }) => {
  return (
    <div className={`border px-3 py-2 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
};

export default StatusBanner;
