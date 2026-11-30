import React, { useState } from 'react';
import { LOGO_ASSET_PATH } from '../services/demoService';

interface BrandLogoProps {
  variant?: 'mark' | 'full';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'mark',
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-28 h-28 sm:w-32 sm:h-32 rounded-3xl'
        : 'w-11 h-11 rounded-2xl';

  if (variant === 'full') {
    return (
      <div className={`inline-flex flex-col items-center ${className}`}>
        {!imgFailed ? (
          <img
            src={LOGO_ASSET_PATH}
            alt="PAUZO Logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-44 sm:w-52 h-auto rounded-3xl shadow-md object-contain bg-white p-2"
          />
        ) : (
          <div className="w-32 h-32 rounded-3xl bg-[#4B1F91] text-white flex items-center justify-center shadow-lg">
            <div className="flex items-center gap-2 bg-white px-4 py-3 rounded-2xl">
              <span className="w-2.5 h-7 rounded-full bg-[#4B1F91]" />
              <span className="w-2.5 h-7 rounded-full bg-[#FF704D]" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`shrink-0 overflow-hidden bg-white shadow-sm ${dims} ${className}`}>
      {!imgFailed ? (
        <img
          src={LOGO_ASSET_PATH}
          alt="PAUZO"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top scale-110"
        />
      ) : (
        <div className="w-full h-full bg-[#4B1F91] flex items-center justify-center">
          <div className="flex items-center gap-1 bg-white px-1.5 py-1 rounded-lg">
            <span className="w-1 h-3 rounded-full bg-[#4B1F91]" />
            <span className="w-1 h-3 rounded-full bg-[#FF704D]" />
          </div>
        </div>
      )}
    </div>
  );
};
