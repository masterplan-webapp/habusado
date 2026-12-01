import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  compact?: boolean;
}

export function Logo({ className, compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="Homem Abusado, página inicial"
      className={cn(
        "group inline-flex shrink-0 flex-col items-center text-center leading-none focus-visible:rounded-md",
        className
      )}
    >
      <span
        className={cn(
          "font-bold leading-[0.92] tracking-[-0.04em] text-white transition-colors group-hover:text-[#2DD4BF]",
          compact ? "text-2xl" : "text-[28px]"
        )}
      >
        h<span className="mx-[0.015em] inline-block text-[#2DD4BF]">/</span>a
      </span>
      <span
        className={cn(
          "mt-1 whitespace-nowrap font-semibold leading-none tracking-[0.03em] text-[#F1F5F9]",
          compact ? "text-[10px]" : "text-[11px]"
        )}
      >
        homem abusado
      </span>
    </Link>
  );
}
