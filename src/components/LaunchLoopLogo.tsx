import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function LaunchLoopLogo({
  size = "md",
  showWordmark = true,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}) {
  const iconBox =
    size === "sm"
      ? "h-7 w-7"
      : size === "lg"
        ? "h-10 w-10"
        : "h-8 w-8";

  const iconSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-green-400 text-[#03140d] shadow-sm shadow-emerald-500/30",
          iconBox
        )}
      >
        <Sparkles size={iconSize} strokeWidth={2.4} />
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-tight text-[var(--text-primary)]",
            size === "lg" ? "text-xl" : size === "sm" ? "text-base" : "text-lg"
          )}
        >
          LaunchLoop
        </span>
      )}
    </span>
  );
}
