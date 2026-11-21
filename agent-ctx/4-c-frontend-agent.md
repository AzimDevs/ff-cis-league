# Task 4-c — StreamersSection (frontend)

- Agent: frontend-agent (task ID 4-c)
- Date: 2026-02-14
- Status: DONE

## Summary

Created `/home/z/my-project/src/components/sections/StreamersSection.tsx` (only file modified).

- Client component consuming `useStreamers()` (45s auto-refetch) with typed `StreamerCard` data; loading renders 3 `CardSkeleton`s, error renders `EmptyState` (AlertTriangle) + one-shot `useToastError` toast via ref guard, empty renders `EmptyState` (Youtube).
- Cards: 1/2/3-col responsive grid with framer-motion staggered `whileInView` reveal (viewport once, margin -60px), `whileHover={{ y: -3 }}`; live cards get `border-faceit/40`, others `border-white/10 hover:border-white/20`.
- Card anatomy per spec: `PlayerAvatar` + display name / channel title / optional "Игрок:" chip with User icon; status badges LIVE (pulse dot, #e5484d), OFFLINE (muted), UNKNOWN (dashed, wrapped in local `TooltipProvider` + shadcn Tooltip); live-title strip with Radio icon and line-clamp-2.
- Stats row: two `StatTile` — "Подписчики" (orange accent, `formatSubscribers` or "—") and "Статус проверки" (ru-RU HH:MM or "—"); CTA row: live → filled `Button asChild` linking `{youtubeUrl}/live` "Смотреть трансляцию" with ExternalLink, else outline Button "Открыть канал".
- All text Russian, no emojis, section root `<section aria-label="Стримеры" className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">`; `SectionHeader` with title "Стримеры", badge "YouTube", subtitle per spec.

## Notes for next agents

- Export name: `StreamersSection` (named export). Import: `import { StreamersSection } from "@/components/sections/StreamersSection"`.
- Self-contained: expects no external providers (TooltipProvider mounted locally); relies on global `.pulse-live` CSS already present in globals.css.
- Assumes TanStack Query `QueryClientProvider` + Sonner `Toaster` are mounted at app root (used by all hooks/toasts).
