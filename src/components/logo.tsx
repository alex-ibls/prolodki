export function Logo({ className = "", mark = false }: { className?: string; mark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap ${className}`}>
      {mark ? (
        <svg viewBox="0 0 36 36" className="h-8 w-8 text-navy" aria-hidden>
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            d="M4 22c2.6-3 4.4-3 7 0s4.4 3 7 0 4.4-3 7 0 4.4 3 7 0"
          />
          <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" d="M7 16.5C10 11 14 8.5 18 8.5s8 2.4 11 8" />
        </svg>
      ) : null}
      <span className="text-[15px] font-extrabold tracking-tight text-deep sm:text-[17px]">
        {mark ? "КАТЕР ЦЕНТР" : "КАТЕРЦЕНТР"}
        <span className="text-navy">.РФ</span>
      </span>
    </span>
  );
}
