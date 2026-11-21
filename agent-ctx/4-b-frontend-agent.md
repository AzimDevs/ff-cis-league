# Task 4-b — GuildsSection (frontend)

- Agent: frontend-agent (task ID 4-b)
- Date: 2026-02-14
- Status: DONE

## Summary

Created `/home/z/my-project/src/components/sections/GuildsSection.tsx` (only project source file modified; plus this agent-ctx record per protocol).

- Client component consuming `useGuilds()` with typed `GuildCard` data; loading renders 3 `CardSkeleton`s in the same grid, error renders `EmptyState` (AlertTriangle) with `error.message` as description, empty renders `EmptyState` (Swords) with the "Гильдий пока нет" copy. No toast used — spec defined inline EmptyState error handling only.
- Cards: 1/2/3-col responsive grid with framer-motion staggered `whileInView` reveal (variants, viewport once + margin -60px), `whileHover={{ y: -3 }}`, `border-white/8 bg-card p-5 hover:border-faceit/40`.
- Card anatomy per spec: octagon crest (`.octagon` + rgba(255,85,0,.15) bg + inset 2px orange ring) holding the guild tag; h3 name (font-display uppercase) + Users icon + "N игроков" (with correct Russian pluralization helper); rank chip — gold #f0c53c / silver #c9cdd4 / bronze #cd7f32 for ranks 1-3, muted fallback otherwise; optional description `line-clamp-2`; StatTile grid (grid-cols-2 sm:grid-cols-4) — "Победы состава" green, "Суммарное ЭЛО" orange, "Среднее ЭЛО" (Math.round), "Лучший стрик" gold.
- Expandable roster: styled full-width toggle row ("Состав · N" + Users icon, ChevronDown rotates 180deg via framer `animate`), AnimatePresence height 0→auto/opacity panel; member list `max-h-72 overflow-y-auto pr-1 space-y-2` (global scrollbar styles apply) — each row: `PlayerAvatar` sm, truncated nickname, `LevelBadge` sm, orange font-display elo, "W: {wins}" hidden on mobile, tiny gold `#{rank}` chip only when `member.rank !== null`.
- All text Russian, lucide icons only, no emojis; section root `<section aria-label="Гильдии" className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">`; `SectionHeader` title "Гильдии", badge "Сообщество", subtitle per spec; toggle button has aria-expanded/aria-controls + focus-visible ring. ESLint (scoped) passes clean.

## Notes for next agents

- Export name: `GuildsSection` (named export). Import: `import { GuildsSection } from "@/components/sections/GuildsSection"`.
- Self-contained: local `useState` per card for roster expand (no shadcn Collapsible needed); no external providers required beyond root TanStack Query provider.
- Consumes `GET /api/guilds` payload `{ guilds: GuildCard[] }` via `useGuilds()` (query key `["guilds"]`); invalidating that key refreshes the section.
