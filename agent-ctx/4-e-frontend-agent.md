# Task 4-e — Frontend UI components (ProfileSection + AdminPanel)

## Status: DONE

## Files created (only these two, nothing else modified)
- `src/components/sections/ProfileSection.tsx` — FACEIT-style player card for the profile section.
- `src/components/shared/AdminPanel.tsx` — big admin modal with 4 tabs (Игроки / Стримеры / Гильдии / Настройки).

## What was built
1. ProfileSection: `useMe()` driven card with loading skeleton, logged-out EmptyState (openAuth register/login), orange accent strip, PlayerAvatar lg + nickname h1 + RoleBadge + clickable guild chip (setSection('guilds')), level block (LevelBadge xl withProgress + AnimatedNumber ELO + getLevelProgress caption computed once into `lp`), rank block (Trophy variant with AnimatedNumber / dashed "Вне топ-100" with NO number), 4 StatTiles, footer with Обновить (useInvalidateAll) and Выйти (useLogout + toast + setSection('home')).
2. AdminPanel: controlled by `useUiStore` (adminOpen/closeAdmin), access check (non-ADMIN → destructive alert + close), 4-tab layout with `TabsList grid grid-cols-4`, each TabsContent scrollable (`min-h-0 flex-1 overflow-y-auto pr-1`) and wrapped in subtle framer-motion fade-up.
3. Users tab: nickname search filter, rows (avatar, RoleBadge, "Это твой аккаунт" guard hides delete for self, LevelBadge sm, gold #rank chip), edit dialog (nickname with validateNickname inline error, optional password, role Select hidden for self, numeric wins/losses/elo/streak, guild Select with "none" sentinel) → PATCH /api/admin/users; delete via AlertDialog → DELETE ?id=.
4. Streamers tab: add form (optional display name, validateYoutubeUrl pre-check, user link Select) → POST /api/admin/streamers; rows with status badge derived from isLive/lastCheckedAt (AdminStreamerRow has NO `status` field — derived: LIVE/OFFLINE/UNKNOWN), formatSubscribers, lastCheckedAt time, refresh (per-row pending, POST /api/admin/streamers/refresh), edit dialog → PATCH, delete AlertDialog → DELETE.
5. Guilds tab: create form (grid sm:grid-cols-[1fr_120px_auto], client validation name/tag >= 2) → POST /api/admin/guilds; rows with octagon crest tag + "N игроков · место #rank"; edit dialog keyed by guild.id (live member list updates after invalidate), fields Название/Тег/Описание textarea → PATCH, member management (remove via removeUserId, add via Select of users with guildId !== guild.id + addUserId), delete AlertDialog warns состав отвяжется.
6. Settings tab: contacts card (CONTACT_LABELS inputs + note Textarea, local state initialized via useEffect on query data, PUT /api/admin/settings {contacts}, invalidates ['contacts'] + ['admin','settings']), YouTube API key card (save/clear key PUT {youtubeApiKey}, hint + Google Cloud Console link), admin password card (validatePassword pre-check, useChangePassword().mutateAsync).

## API contract notes (verified against backend routes)
- PATCH /api/admin/users accepts partial body; nickname only sent when changed; role always sent (existing role for self).
- POST /api/admin/streamers displayName optional (server derives from URL if empty).
- AdminStreamerRow has no `status` property (unlike StreamerCard) — status derived client-side.
- PUT /api/admin/settings accepts {contacts} and/or {youtubeApiKey}.

## Verification performed
- `bun run lint` — clean, no errors.
- `bunx tsc --noEmit` filtered for these two files — no errors (fixed two initial issues: TanStack v5 onError signature lambda, and missing `status` on AdminStreamerRow).
- Re-read both files: imports all used, JSX balanced, all Radix SelectItem values non-empty ("none" sentinel used).

## Handoff notes for next agents
- `AdminPanel` is a controlled Dialog: render it once globally; it opens via `useUiStore.openAdmin()` and is inert when closed.
- `ProfileSection` root is `<section aria-label="Моя карточка" className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">` — place directly into the profile section of page.tsx.
- No files outside the two listed were touched; no packages installed.
