import { site } from "@/lib/site";

export function Logo({ className = "" }: { className?: string; mark?: boolean }) {
  return (
    <img
      src="/logo.png"
      alt={site.name}
      width={180}
      height={32}
      className={`block h-[21.6px] w-auto sm:h-[25.2px] ${className}`}
    />
  );
}
