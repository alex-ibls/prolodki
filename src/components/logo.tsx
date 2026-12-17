export function Logo({ className = "" }: { className?: string; mark?: boolean }) {
  return (
    <img
      src="/logo.png"
      alt="КАТЕР ЦЕНТР.РФ"
      className={`block h-[21.6px] w-auto sm:h-[25.2px] ${className}`}
    />
  );
}
