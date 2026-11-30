import React, { useState } from 'react';
import { Sprout, Droplets, Tractor, Scale } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (src.startsWith('svg:') || failed || !src) {
    let Icon = Sprout;
    const subtitle = fallbackLabel || alt;
    if (src === 'svg:irrigation') {
      Icon = Droplets;
    } else if (src === 'svg:tillage') {
      Icon = Tractor;
    } else if (src === 'svg:harvesting') {
      Icon = Scale;
    }

    return (
      <div className="w-full h-full bg-gradient-to-br from-[#efe9d6] to-[#e3dac0] dark:from-[#1b291d] dark:to-[#132016] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="w-12 h-12 rounded-2xl bg-[#fffef9] dark:bg-[#18231a] border border-[#e3dac0] dark:border-[#2b3a2c] flex items-center justify-center text-[#16452d] dark:text-[#6cc08a] mb-3 shadow-sm">
          <Icon className="w-6 h-6" />
        </div>
        <span className="text-xs font-medium text-[#1c2b1f] dark:text-[#efe9d6] max-w-[18ch] leading-snug">
          {subtitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
