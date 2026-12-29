export function TitleCrestLockup() {
  return (
    <div className="flex flex-col items-start gap-2">
      <svg
        viewBox="0 0 420 128"
        className="h-auto w-full max-w-[390px] drop-shadow-[0_6px_14px_rgba(16,12,28,0.65)]"
        role="img"
        aria-label="As Aventuras de Santiago e Mara"
      >
        {/* Warm wooden storybook ribbon crest */}
        <path
          d="M12 22 C12 12 20 6 30 6 L192 6 C202 6 208 12 208 22 C208 32 202 38 192 38 L30 38 C20 38 12 32 12 22 Z"
          fill="#F59E0B"
          stroke="#2A1B12"
          strokeWidth="3.5"
        />
        <text
          x="110"
          y="27"
          textAnchor="middle"
          fill="#1F130B"
          fontFamily="Fredoka, sans-serif"
          fontWeight="700"
          fontSize="16"
          letterSpacing="1.2"
        >
          AS AVENTURAS DE
        </text>

        {/* Golden Mask & Gear Emblem Accent */}
        <g transform="translate(226, 6)">
          <circle cx="16" cy="16" r="14" fill="#3B82F6" stroke="#1B1826" strokeWidth="3" />
          <path d="M10 15 L16 8 L22 15 L16 23 Z" fill="#FDE047" />
        </g>
        <g transform="translate(262, 6)">
          <circle cx="16" cy="16" r="14" fill="#EC4899" stroke="#1B1826" strokeWidth="3" />
          <rect x="7" y="12" width="8" height="7" rx="2" fill="#1E1B4B" stroke="#F9A8D4" strokeWidth="1.5" />
          <rect x="17" y="12" width="8" height="7" rx="2" fill="#1E1B4B" stroke="#F9A8D4" strokeWidth="1.5" />
        </g>

        {/* Main Display Title with Dark Outer Silhouette */}
        <text
          x="12"
          y="92"
          fill="#FFFDF7"
          stroke="#1E1730"
          strokeWidth="10"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          fontFamily="Fredoka, sans-serif"
          fontWeight="700"
          fontSize="50"
        >
          Santiago
        </text>
        <text
          x="228"
          y="92"
          fill="#FBBF24"
          stroke="#1E1730"
          strokeWidth="10"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          fontFamily="Fredoka, sans-serif"
          fontWeight="700"
          fontSize="44"
        >
          e
        </text>
        <text
          x="266"
          y="92"
          fill="#FF7EB3"
          stroke="#1E1730"
          strokeWidth="10"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          fontFamily="Fredoka, sans-serif"
          fontWeight="700"
          fontSize="50"
        >
          Mara
        </text>

        {/* Decorative Underline Flourish */}
        <path
          d="M14 109 Q140 120 390 105"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function ToyPartIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#1F160E" />
      <path
        d="M12 2.5 L14 5.2 L17.4 4.4 L17.6 7.8 L20.6 9.5 L18.8 12.5 L20.6 15.5 L17.6 17.2 L17.4 20.6 L14 19.8 L12 22.5 L10 19.8 L6.6 20.6 L6.4 17.2 L3.4 15.5 L5.2 12.5 L3.4 9.5 L6.4 7.8 L6.6 4.4 L10 5.2 Z"
        fill="#FBBF24"
        stroke="#2A1B12"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3.6" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.4" />
      <circle cx="11" cy="11" r="1.2" fill="#E0F2FE" />
    </svg>
  );
}

export function ImaginationMaskIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M2.5 11 C4 6.5 8 6.5 12 8.2 C16 6.5 20 6.5 21.5 11 C21.8 15 18.8 18 15.2 17.4 C13.5 17.1 12.7 15.8 12 15.8 C11.3 15.8 10.5 17.1 8.8 17.4 C5.2 18 2.2 15 2.5 11 Z"
        fill="#FACC15"
        stroke="#1E1730"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <ellipse cx="8" cy="12.2" rx="2.2" ry="1.4" fill="#1E1730" />
      <ellipse cx="16" cy="12.2" rx="2.2" ry="1.4" fill="#1E1730" />
      <path d="M12 4.5 L14.2 8 L12 10.5 L9.8 8 Z" fill="#E040FB" stroke="#1E1730" strokeWidth="1.2" />
    </svg>
  );
}

export function SiblingEmblem({
  character,
  shadesOn,
  className = 'w-10 h-10',
}: {
  character: 'SANTIAGO' | 'MARA';
  shadesOn?: boolean;
  className?: string;
}) {
  if (character === 'SANTIAGO') {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#1D70D8" stroke="#FFFDF7" strokeWidth="2.5" />
        {/* Face */}
        <circle cx="20" cy="23" r="9.5" fill="#F4C29F" stroke="#1E1730" strokeWidth="1.6" />
        {/* Sporty Red Cap */}
        <path d="M10 19 C11 11 29 11 30 19 Z" fill="#E63946" stroke="#1E1730" strokeWidth="1.6" />
        <path d="M18 18 L32 19 L30 21.5 L18 20.5 Z" fill="#1D4ED8" stroke="#1E1730" strokeWidth="1.2" />
        {/* Eyes & Smile */}
        <circle cx="16.5" cy="23.5" r="1.4" fill="#1E1730" />
        <circle cx="23.5" cy="23.5" r="1.4" fill="#1E1730" />
        <path d="M17 27.5 Q20 29.8 23 27.5" fill="none" stroke="#1E1730" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle
        cx="20"
        cy="20"
        r="18"
        fill={shadesOn ? '#9333EA' : '#E6397A'}
        stroke="#FFFDF7"
        strokeWidth="2.5"
      />
      {/* Twin Pigtails */}
      <circle cx="9.5" cy="20" r="4.5" fill="#3B2217" stroke="#1E1730" strokeWidth="1.4" />
      <circle cx="30.5" cy="20" r="4.5" fill="#3B2217" stroke="#1E1730" strokeWidth="1.4" />
      {/* Face */}
      <circle cx="20" cy="22.5" r="9" fill="#F7CBB0" stroke="#1E1730" strokeWidth="1.6" />
      <path d="M11 20 C12 12 28 12 29 20 C26 16 14 16 11 20 Z" fill="#3B2217" />
      {shadesOn ? (
        <g>
          <rect x="11.5" y="19.5" width="7.5" height="5.2" rx="1.5" fill="#140A29" stroke="#FF4081" strokeWidth="1.6" />
          <rect x="21" y="19.5" width="7.5" height="5.2" rx="1.5" fill="#140A29" stroke="#FF4081" strokeWidth="1.6" />
          <line x1="19" y1="21.5" x2="21" y2="21.5" stroke="#FF4081" strokeWidth="1.6" />
        </g>
      ) : (
        <g>
          <circle cx="16.5" cy="22.5" r="1.4" fill="#1E1730" />
          <circle cx="23.5" cy="22.5" r="1.4" fill="#1E1730" />
        </g>
      )}
      <path d="M17.2 26.8 Q20 29 22.8 26.8" fill="none" stroke="#1E1730" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
