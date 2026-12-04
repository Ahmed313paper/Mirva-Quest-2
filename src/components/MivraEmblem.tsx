import React from 'react';

interface MivraEmblemProps {
  className?: string;
}

export const MivraEmblem: React.FC<MivraEmblemProps> = ({ className = 'w-16 h-16' }) => {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      {/* Stem + Left White Leaf Half */}
      <path
        d="M84 14 C56 26, 30 48, 34 76 C36 86, 40 92, 46 95 L26 112 C22 115, 17 110, 21 106 L84 14 Z"
        fill="#FFFFFF"
      />
      {/* Right Emerald Leaf Half with Pixel Cutout */}
      <path
        d="M84 14 L50 96 C66 98, 86 88, 92 68 L80 68 L80 56 L92 56 L92 48 L84 48 L84 36 C88 26, 86 18, 84 14 Z"
        fill="#00B87C"
      />
      {/* 5 Floating Emerald Square Pixels */}
      <rect x="89" y="59" width="7" height="7" fill="#00B87C" />
      <rect x="98" y="47" width="5" height="5" fill="#00B87C" />
      <rect x="103" y="59" width="6" height="6" fill="#00B87C" />
      <rect x="96" y="70" width="6" height="6" fill="#00B87C" />
      <rect x="107" y="49" width="4" height="4" fill="#00B87C" />
    </svg>
  );
};
