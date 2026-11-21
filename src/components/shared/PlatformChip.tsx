"use client";

import { useState } from "react";
import { Apple, Check, ChevronDown, Monitor, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useSetPlatform, useToastError } from "@/hooks/use-data";
import { PLATFORMS, platformLabel, type PlayerPlatform } from "@/lib/platform";
import { cn } from "@/lib/utils";

const PLATFORM_ICONS = {
  android: Smartphone,
  ios: Apple,
  emulator: Monitor,
} as const;

export function PlatformIcon({
  platform,
  className,
}: {
  platform: string | null | undefined;
  className?: string;
}) {
  const Icon = platform ? PLATFORM_ICONS[platform as PlayerPlatform] : Smartphone;
  return <Icon aria-hidden="true" className={className} />;
}

const CHIP_BASE =
  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider transition-colors";

/**
 * Device platform chip (Android / iOS / Эмулятор).
 * Read-only for other players; opens a picker popover on the own card.
 */
export function PlatformChip({
  platform,
  editable = false,
  className,
}: {
  platform: string | null;
  editable?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const setPlatform = useSetPlatform();
  const onErr = useToastError();
  const label = platformLabel(platform);

  // Read-only chip is hidden when the player never picked a platform.
  if (!editable && !label) return null;

  if (!editable) {
    return (
      <span
        className={cn(CHIP_BASE, "border-border bg-accent text-muted-foreground", className)}
        title={`Платформа: ${label}`}
      >
        <PlatformIcon platform={platform} className="h-3 w-3 text-white" />
        {label}
      </span>
    );
  }

  async function pick(value: string | null) {
    setOpen(false);
    if (value === platform) return;
    try {
      await setPlatform.mutateAsync({ platform: value });
      toast.success(value ? "Платформа обновлена" : "Платформа скрыта");
    } catch (e) {
      onErr(e, "Не удалось сохранить платформу");
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Выбрать платформу"
          aria-expanded={open}
          className={cn(
            CHIP_BASE,
            label
              ? "border-border bg-accent text-muted-foreground hover:border-border-strong hover:text-foreground"
              : "border-dashed border-border-strong bg-transparent text-muted-foreground hover:text-foreground",
            className
          )}
        >
          <PlatformIcon platform={platform} className="h-3 w-3 text-white" />
          {label ?? "Платформа"}
          <ChevronDown aria-hidden="true" className="h-3 w-3 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-1.5">
        <div className="section-title px-2.5 py-1.5 text-[10px]">Платформа</div>
        {PLATFORMS.map((p) => {
          const Icon = PLATFORM_ICONS[p.id];
          const active = platform === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => pick(p.id)}
              aria-pressed={active}
              className="flex min-h-11 w-full items-center gap-2.5 rounded px-2.5 text-left transition-colors hover:bg-accent"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border bg-accent">
                <Icon aria-hidden="true" className="h-4 w-4 text-white" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-tight">
                  {p.label}
                </span>
                <span className="block text-[10px] text-muted-foreground">
                  {p.hint}
                </span>
              </span>
              {active && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-win" />}
            </button>
          );
        })}
        {platform && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => pick(null)}
            className="mt-1 h-9 w-full text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
          >
            Не указывать
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
