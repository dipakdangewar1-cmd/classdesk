interface BrandMarkProps {
  className?: string;
  size?: 'sm' | 'md';
  dark?: boolean;
}

export function BrandMark({ className = '', size = 'md', dark = false }: BrandMarkProps) {
  const boxClass = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textClass = size === 'sm' ? 'text-base' : 'text-lg';
  const textColor = dark ? 'text-white' : 'text-slate-900';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        className={`${boxClass} shrink-0`}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" fill={dark ? '#2563EB' : '#0F172A'} />
        <rect x="10" y="10" width="20" height="20" rx="4.5" stroke="#FFFFFF" strokeWidth="2.5" />
        <path
          d="M15.5 20.5L18.5 23.5L24.8 16.8"
          stroke={dark ? '#FFFFFF' : '#60A5FA'}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-display font-bold tracking-tight ${textClass} ${textColor}`}>
        ClassDesk
      </span>
    </span>
  );
}
