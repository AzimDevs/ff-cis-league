import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Значок верификации (как у FACEIT): админ подтвердил, что за этим ником
 * играет оригинальный игрок, а не фейк-подражатель.
 */
export function VerifiedBadge({
  className,
  size = "sm",
}: {
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <BadgeCheck
      aria-label="Верифицированный оригинальный игрок"
      role="img"
      className={cn(
        "shrink-0 fill-brand/25 text-brand",
        size === "sm" ? "h-3.5 w-3.5" : "h-4.5 w-4.5",
        className
      )}
    />
  );
}
