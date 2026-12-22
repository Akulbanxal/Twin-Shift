export function TwinShiftMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Primary Agent Frame */}
      <rect x="3" y="5" width="16" height="16" stroke="#242522" strokeWidth="1.5" />
      {/* Shifted Digital Twin Frame */}
      <rect
        x="13"
        y="11"
        width="16"
        height="16"
        fill="#FBFAF7"
        stroke="#DF6545"
        strokeWidth="1.5"
      />
      {/* Deterministic Axis Crosshair */}
      <path d="M17 19H25M21 15V23" stroke="#242522" strokeWidth="1.5" strokeLinecap="square" />
      {/* Anchor Node */}
      <circle cx="11" cy="13" r="2" fill="#DF6545" />
    </svg>
  );
}

export function TwinShiftLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <TwinShiftMark size={compact ? 24 : 30} />
      {!compact ? (
        <div className="leading-none">
          <span className="font-serif text-2xl tracking-tight text-graphite block">
            TWIN-SHIFT
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-graphite/60 block mt-0.5">
            Atelier Lab
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function EmptyLabIllustration() {
  return (
    <svg
      width="136"
      height="88"
      viewBox="0 0 136 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="14" y="14" width="64" height="48" stroke="#D9D3C8" strokeWidth="1.25" />
      <rect
        x="58"
        y="26"
        width="64"
        height="48"
        fill="#FBFAF7"
        stroke="#242522"
        strokeWidth="1.25"
      />
      <path d="M32 38H104" stroke="#DF6545" strokeWidth="1.25" strokeDasharray="3 3" />
      <circle cx="32" cy="38" r="3.5" fill="#F4F0E8" stroke="#242522" strokeWidth="1.25" />
      <circle cx="104" cy="38" r="3.5" fill="#DF6545" />
      <rect x="70" y="52" width="24" height="6" fill="#D9D3C8" />
    </svg>
  );
}
