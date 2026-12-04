import React, { useEffect, useState } from 'react';

export const OrientationLock: React.FC = () => {
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortrait) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#09090B] px-6 text-center"
      role="dialog"
      aria-modal="true"
      aria-label="توجيه الشاشة"
    >
      <div className="mb-8 flex items-center justify-center">
        <svg
          viewBox="0 0 120 120"
          className="h-28 w-28 animate-rotate-phone text-[#00B87C]"
          aria-hidden="true"
        >
          <rect
            x="36"
            y="14"
            width="48"
            height="92"
            rx="10"
            fill="#18181B"
            stroke="#00B87C"
            strokeWidth="4"
          />
          <rect x="44" y="24" width="32" height="64" rx="4" fill="#09090B" />
          <circle cx="60" cy="96" r="3" fill="#FFFFFF" />
          <rect x="53" y="48" width="14" height="14" rx="3" fill="#00B87C" />
        </svg>
      </div>
      <h2 className="text-2xl font-extrabold text-white">أدر الجهاز للوضع الأفقي للعب</h2>
      <p className="mt-2 text-sm text-zinc-400">
        صُمّمت MIVRA Quest لتجربة لعب كاملة بالشاشة الأفقية
      </p>
    </div>
  );
};
