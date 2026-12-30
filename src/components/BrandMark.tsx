export interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 34, className }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M18 2.5L31 7.2V17.4C31 25.1 25.4 30.8 18 33.5C10.6 30.8 5 25.1 5 17.4V7.2L18 2.5Z"
        fill="#0F172A"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M18 5.2L28.5 9V17.3C28.5 23.4 24.1 28 18 30.5C11.9 28 7.5 23.4 7.5 17.3V9L18 5.2Z"
        stroke="rgba(16,185,129,0.22)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <line x1="7.5" y1="18" x2="28.5" y2="18" stroke="rgba(248,250,252,0.18)" strokeWidth="1" />
      <circle cx="18" cy="18" r="4.2" stroke="rgba(248,250,252,0.22)" strokeWidth="1" />
      <path
        d="M10.5 22.8L15 18.2L18.4 20.6L24.8 12.2"
        stroke="#10B981"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21.2 12.2H24.8V15.8"
        stroke="#10B981"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.8" cy="12.2" r="1.5" fill="#F8FAFC" />
    </svg>
  );
}
