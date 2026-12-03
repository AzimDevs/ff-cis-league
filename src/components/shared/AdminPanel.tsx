"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  Swords,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatSubscribers } from "@/components/shared/AnimatedNumber";
import { EmptyState } from "@/components/shared/EmptyState";
import { LevelChip } from "@/components/shared/LevelChip";
import { NEWS_TAG_OPTIONS, NewsTagBadge, TimeAgo } from "@/components/shared/NewsTagBadge";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { StreamerAvatar } from "@/components/shared/StreamerAvatar";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { RowSkeleton } from "@/components/shared/Skeletons";
import {
  useAdminNews,
  useAdminSettings,
  useAdminStreamers,
  useAdminUsers,
  useAdminZarubaHistory,
  useChangePassword,
  useGuilds,
  useMe,
  useToastError,
} from "@/hooks/use-data";
import { fetchJson } from "@/lib/api-client";
import { fileToBannerDataUrl } from "@/lib/avatar-client";
import { CONTACT_LABELS } from "@/lib/defaults";
import { isPlayerPlatform, PLATFORMS, platformLabel, type PlayerPlatform } from "@/lib/platform";
import { COUNTRIES } from "@/lib/countries";
import { CountryFlag } from "@/components/shared/CountryFlag";
import { Switch } from "@/components/ui/switch";
import type {
  AdminStreamerRow,
  AdminUserRow,
  DeveloperContacts,
  GuildCard,
  NewsCard,
  NewsTag,
  PublicUser,
  Role,
  ZarubaHistoryEntry,
} from "@/lib/types";
import { cn, streamerContactHref } from "@/lib/utils";
import { validateNickname, validatePassword, validateYoutubeUrl } from "@/lib/validation";
import { useUiStore } from "@/store/ui-store";

const TAB_CONTENT_CLASS = "mt-4 min-h-0 flex-1 overflow-y-auto pr-1";

const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25, ease: "easeOut" as const },
};

function toInt(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function adminPlatformValue(value: unknown): PlayerPlatform | "none" {
  return isPlayerPlatform(value) ? value : "none";
}

/* ============================== Shell ============================== */

export function AdminPanel() {
  const open = useUiStore((s) => s.adminOpen);
  const closeAdmin = useUiStore((s) => s.closeAdmin);
  const { data: me, isLoading } = useMe();

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) closeAdmin();
      }}
    >
      <DialogContent className="flex max-h-[92vh] w-[95vw] max-w-[calc(100%-2rem)] sm:max-w-5xl flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-display text-xl uppercase">
            Панель администратора
          </DialogTitle>
          <DialogDescription>
            Управление зарубами, новостями, игроками, стримерами, гильдиями и настройками платформы
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-10 w-full rounded-md" />
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        ) : !me || me.role !== "ADMIN" ? (
          <div className="rounded-md border border-loss/40 bg-loss/10 p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold text-loss">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Доступ только для администратора.
            </div>
            <p className="mt-1 text-muted-foreground">
              Панель управления доступна лишь пользователям с ролью «Администратор».
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={closeAdmin}>
              Закрыть
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="matches" className="flex min-h-0 flex-1 flex-col">
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
              <TabsTrigger value="matches">
                <Swords className="h-4 w-4" aria-hidden="true" />
                Зарубы
              </TabsTrigger>
              <TabsTrigger value="news">
                <Newspaper className="h-4 w-4" aria-hidden="true" />
                Новости
              </TabsTrigger>
              <TabsTrigger value="users">
                <Users className="h-4 w-4" aria-hidden="true" />
                Игроки
              </TabsTrigger>
              <TabsTrigger value="streamers">
                <Youtube className="h-4 w-4" aria-hidden="true" />
                Стримеры
              </TabsTrigger>
              <TabsTrigger value="guilds">
                <Shield className="h-4 w-4" aria-hidden="true" />
                Гильдии
              </TabsTrigger>
              <TabsTrigger value="settings">
                <Settings className="h-4 w-4" aria-hidden="true" />
                Настройки
              </TabsTrigger>
            </TabsList>

            <TabsContent value="matches" className={TAB_CONTENT_CLASS}>
              <ZarubasTab />
            </TabsContent>
            <TabsContent value="news" className={TAB_CONTENT_CLASS}>
              <NewsTab />
            </TabsContent>
            <TabsContent value="users" className={TAB_CONTENT_CLASS}>
              <UsersTab me={me} />
            </TabsContent>
            <TabsContent value="streamers" className={TAB_CONTENT_CLASS}>
              <StreamersTab />
            </TabsContent>
            <TabsContent value="guilds" className={TAB_CONTENT_CLASS}>
              <GuildsTab />
            </TabsContent>
            <TabsContent value="settings" className={TAB_CONTENT_CLASS}>
              <SettingsTab />
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ============================== Игроки ============================== */

function UsersTab({ me }: { me: PublicUser }) {
  const { data, isLoading } = useAdminUsers(true);
  const { data: guildsData } = useGuilds();
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const users = useMemo(() => {
    const list = data?.users ?? [];
    const q = search.trim().toLowerCase();
    return q ? list.filter((u) => u.nickname.toLowerCase().includes(q)) : list;
  }, [data, search]);

  return (
    <motion.div {...fadeUp} className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по нику..."
            aria-label="Поиск игроков по нику"
            className="pl-9"
          />
        </div>
        <Button onClick={() => setCreateOpen(true)} className="shrink-0 bg-brand text-black hover:bg-brand-strong">
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Создать аккаунт
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Игроки не найдены"
          description="Попробуй изменить поисковый запрос и обновить список."
        />
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {users.map((u) => (
            <UserRow key={u.id} user={u} me={me} onEdit={() => setEditingUser(u)} />
          ))}
        </div>
      )}

      <EditUserDialog
        user={editingUser}
        isSelf={editingUser?.id === me.id}
        guilds={guildsData?.guilds ?? []}
        onClose={() => setEditingUser(null)}
      />
      <CreateUserDialog
        open={createOpen}
        guilds={guildsData?.guilds ?? []}
        onClose={() => setCreateOpen(false)}
      />
    </motion.div>
  );
}

function CreateUserDialog({
  open,
  guilds,
  onClose,
}: {
  open: boolean;
  guilds: GuildCard[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("PLAYER");
  const [wins, setWins] = useState("0");
  const [losses, setLosses] = useState("0");
  const [elo, setElo] = useState("800");
  const [streak, setStreak] = useState("0");
  const [platform, setPlatform] = useState<PlayerPlatform | "none">("none");
  const [guildId, setGuildId] = useState("none");
  const [country, setCountry] = useState("none");
  const [verified, setVerified] = useState(false);
  const [nickError, setNickError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (open) {
      setNickname("");
      setPassword("");
      setRole("PLAYER");
      setWins("0");
      setLosses("0");
      setElo("800");
      setStreak("0");
      setPlatform("none");
      setGuildId("none");
      setCountry("none");
      setVerified(false);
      setNickError(null);
    }
  }, [open]);

  const handleCreate = async () => {
    const nick = nickname.trim();
    const nickErr = validateNickname(nick);
    if (nickErr) {
      setNickError(nickErr);
      return;
    }
    const passErr = validatePassword(password);
    if (passErr) {
      toast.error(passErr);
      return;
    }
    setCreating(true);
    try {
      const competitiveFields =
        role === "ADMIN"
          ? {}
          : {
              wins: toInt(wins),
              losses: toInt(losses),
              elo: toInt(elo),
              winStreak: toInt(streak),
              platform: platform === "none" ? null : platform,
              guildId: guildId === "none" ? null : guildId,
              country: country === "none" ? null : country,
              verified,
            };
      await fetchJson("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          nickname: nick,
          password,
          role,
          ...competitiveFields,
        }),
      });
      qc.invalidateQueries();
      toast.success(`Аккаунт ${nick} создан`);
      onClose();
    } catch (e) {
      onErr(e);
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display uppercase">Создание аккаунта</DialogTitle>
          <DialogDescription>
            Создай игрока, стримера или администратора: ник и пароль отдаются ему для входа.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-create-nickname">Никнейм</Label>
            <Input
              id="admin-create-nickname"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setNickError(null);
              }}
              placeholder="3-16 символов: латиница, цифры и _"
              aria-invalid={!!nickError}
            />
            {nickError && <p className="text-xs text-loss">{nickError}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-create-password">Пароль</Label>
            <Input
              id="admin-create-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-create-role">Роль</Label>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger id="admin-create-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PLAYER">Игрок</SelectItem>
                <SelectItem value="STREAMER">Стример</SelectItem>
                <SelectItem value="ADMIN">Администратор</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {role !== "ADMIN" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="admin-create-platform">Игровая платформа</Label>
                <Select value={platform} onValueChange={(v) => setPlatform(adminPlatformValue(v))}>
                  <SelectTrigger id="admin-create-platform" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не указана</SelectItem>
                    {PLATFORMS.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-create-country">Страна</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger id="admin-create-country" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не указана</SelectItem>
                    {COUNTRIES.map((item) => (
                      <SelectItem key={item.code} value={item.code}>
                        <span className="flex items-center gap-2">
                          <CountryFlag code={item.code} />
                          <span>{item.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-create-wins">Победы</Label>
              <Input
                id="admin-create-wins"
                type="number"
                min={0}
                value={wins}
                onChange={(e) => setWins(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-create-losses">Поражения</Label>
              <Input
                id="admin-create-losses"
                type="number"
                min={0}
                value={losses}
                onChange={(e) => setLosses(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-create-elo">ЭЛО</Label>
              <Input
                id="admin-create-elo"
                type="number"
                min={0}
                max={10000}
                value={elo}
                onChange={(e) => setElo(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-create-streak">Винстрик</Label>
              <Input
                id="admin-create-streak"
                type="number"
                min={0}
                value={streak}
                onChange={(e) => setStreak(e.target.value)}
              />
            </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-create-guild">Гильдия</Label>
                <Select value={guildId} onValueChange={setGuildId}>
                  <SelectTrigger id="admin-create-guild" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Без гильдии</SelectItem>
                    {guilds.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-1 px-3 py-2.5">
                <div className="min-w-0">
                  <Label htmlFor="admin-create-verified" className="text-[13px]">
                    Верификация (оригинал, не фейк)
                  </Label>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Подтверждает: за этим ником играет настоящий игрок
                  </p>
                </div>
                <Switch id="admin-create-verified" checked={verified} onCheckedChange={setVerified} />
              </div>
            </>
          )}
          <Button
            className="w-full bg-brand text-black hover:bg-brand-strong"
            onClick={handleCreate}
            disabled={creating}
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Создать аккаунт
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function UserRow({
  user,
  me,
  onEdit,
}: {
  user: AdminUserRow;
  me: PublicUser;
  onEdit: () => void;
}) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [deleting, setDeleting] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [bannerBusy, setBannerBusy] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetchJson(`/api/admin/users?id=${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      qc.invalidateQueries();
      toast.success("Игрок удалён");
    } catch (e) {
      onErr(e);
    } finally {
      setDeleting(false);
    }
  };

  const handleBannerFile = async (file: File | undefined) => {
    if (!file || bannerBusy) return;
    setBannerBusy(true);
    try {
      const dataUrl = await fileToBannerDataUrl(file);
      await fetchJson(`/api/admin/users/${encodeURIComponent(user.id)}/banner`, {
        method: "POST",
        body: JSON.stringify({ image: dataUrl }),
      });
      qc.invalidateQueries();
      toast.success(`Баннер загружен: ${user.nickname}`);
    } catch (e) {
      onErr(e, "Не удалось загрузить баннер");
    } finally {
      setBannerBusy(false);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    }
  };

  const handleBannerClear = async () => {
    setBannerBusy(true);
    try {
      await fetchJson(`/api/admin/users/${encodeURIComponent(user.id)}/banner`, {
        method: "POST",
        body: JSON.stringify({ image: null }),
      });
      qc.invalidateQueries();
      toast.success(`Баннер убран: ${user.nickname}`);
    } catch (e) {
      onErr(e, "Не удалось убрать баннер");
    } finally {
      setBannerBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent">
      <PlayerAvatar
        nickname={user.nickname}
        size="sm"
        playerId={user.id}
        hasAvatar={user.hasAvatar}
        version={user.avatarVersion}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-semibold">{user.nickname}</span>
          <RoleBadge role={user.role} />
          {user.bannerUrl && (
            <span className="inline-flex items-center rounded border border-brand/40 bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
              баннер
            </span>
          )}
          {user.id === me.id && (
            <span className="text-[10px] italic text-muted-foreground">Это твой аккаунт</span>
          )}
        </div>
        {user.role === "ADMIN" ? (
          <div className="mt-0.5 text-xs text-muted-foreground">Игровая статистика отключена</div>
        ) : (
          <div className="mt-0.5 hidden gap-3 text-xs text-muted-foreground tabular-nums md:flex">
            <span>ЭЛО {user.elo}</span>
            <span>Побед {user.wins}</span>
            <span>Стрик {user.winStreak}</span>
            <span>Платформа {platformLabel(user.platform) ?? "не указана"}</span>
          </div>
        )}
      </div>
      {user.role !== "ADMIN" && <LevelChip level={user.level} size="sm" />}
      {user.role !== "ADMIN" && user.rank !== null && (
        <RankBadge rank={user.rank} size="sm" className="hidden sm:inline-flex" />
      )}
      <Button
        variant="outline"
        size="icon"
        aria-label={`Загрузить баннер ${user.nickname}`}
        title="Загрузить баннер"
        disabled={bannerBusy}
        onClick={() => bannerInputRef.current?.click()}
      >
        {bannerBusy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>
      {user.bannerUrl && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Убрать баннер ${user.nickname}`}
          title="Убрать баннер"
          disabled={bannerBusy}
          onClick={handleBannerClear}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
      <input
        ref={bannerInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleBannerFile(e.target.files?.[0])}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label={`Редактировать игрока ${user.nickname}`}
        onClick={onEdit}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>
      {user.id !== me.id && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-loss hover:text-loss"
              aria-label={`Удалить игрока ${user.nickname}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить игрока {user.nickname}?</AlertDialogTitle>
              <AlertDialogDescription>Профиль будет удалён безвозвратно.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                className="bg-loss text-white hover:bg-loss/90"
                onClick={handleDelete}
                disabled={deleting}
              >
                Удалить
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function EditUserDialog({
  user,
  isSelf,
  guilds,
  onClose,
}: {
  user: AdminUserRow | null;
  isSelf: boolean;
  guilds: GuildCard[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("PLAYER");
  const [wins, setWins] = useState("0");
  const [losses, setLosses] = useState("0");
  const [elo, setElo] = useState("800");
  const [streak, setStreak] = useState("0");
  const [platform, setPlatform] = useState<PlayerPlatform | "none">("none");
  const [guildId, setGuildId] = useState("none");
  const [country, setCountry] = useState("none");
  const [verified, setVerified] = useState(false);
  const [nickError, setNickError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setNickname(user.nickname);
      setPassword("");
      setRole(user.role);
      setWins(user.role === "ADMIN" ? "0" : String(user.wins));
      setLosses(user.role === "ADMIN" ? "0" : String(user.losses));
      setElo(user.role === "ADMIN" ? "800" : String(user.elo));
      setStreak(user.role === "ADMIN" ? "0" : String(user.winStreak));
      setPlatform(user.role === "ADMIN" ? "none" : adminPlatformValue(user.platform));
      setGuildId(user.role === "ADMIN" ? "none" : user.guildId ?? "none");
      setCountry(user.role === "ADMIN" ? "none" : user.country ?? "none");
      setVerified(user.role !== "ADMIN" && user.verified);
      setNickError(null);
    }
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    const nick = nickname.trim();
    const nickChanged = nick !== user.nickname;
    if (nickChanged) {
      const err = validateNickname(nick);
      if (err) {
        setNickError(err);
        return;
      }
    }
    if (password) {
      const passErr = validatePassword(password);
      if (passErr) {
        toast.error(passErr);
        return;
      }
    }
    setSaving(true);
    try {
      const nextRole = isSelf ? user.role : role;
      const competitiveFields =
        nextRole === "ADMIN"
          ? {}
          : {
              wins: toInt(wins),
              losses: toInt(losses),
              elo: toInt(elo),
              winStreak: toInt(streak),
              platform: platform === "none" ? null : platform,
              guildId: guildId === "none" ? null : guildId,
              country: country === "none" ? null : country,
              verified,
            };
      await fetchJson("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({
          id: user.id,
          nickname: nickChanged ? nick : undefined,
          password: password || undefined,
          role: nextRole,
          ...competitiveFields,
        }),
      });
      qc.invalidateQueries();
      toast.success("Сохранено");
      onClose();
    } catch (e) {
      onErr(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={!!user}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display uppercase">
            Редактирование {user?.nickname}
          </DialogTitle>
          <DialogDescription>Изменения применяются мгновенно.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-user-nickname">Никнейм</Label>
            <Input
              id="admin-user-nickname"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setNickError(null);
              }}
              aria-invalid={!!nickError}
            />
            {nickError && <p className="text-xs text-loss">{nickError}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-user-password">Новый пароль</Label>
            <Input
              id="admin-user-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Оставь пустым, чтобы не менять"
            />
          </div>
          {!isSelf && (
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-role">Роль</Label>
              <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                <SelectTrigger id="admin-user-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Администратор</SelectItem>
                  <SelectItem value="PLAYER">Игрок</SelectItem>
                  <SelectItem value="STREAMER">Стример</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {role !== "ADMIN" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="admin-user-platform">Игровая платформа</Label>
                <Select value={platform} onValueChange={(v) => setPlatform(adminPlatformValue(v))}>
                  <SelectTrigger id="admin-user-platform" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не указана</SelectItem>
                    {PLATFORMS.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-wins">Победы</Label>
              <Input
                id="admin-user-wins"
                type="number"
                min={0}
                value={wins}
                onChange={(e) => setWins(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-losses">Поражения</Label>
              <Input
                id="admin-user-losses"
                type="number"
                min={0}
                value={losses}
                onChange={(e) => setLosses(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-elo">ЭЛО</Label>
              <Input
                id="admin-user-elo"
                type="number"
                min={0}
                max={10000}
                value={elo}
                onChange={(e) => setElo(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-user-streak">Винстрик</Label>
              <Input
                id="admin-user-streak"
                type="number"
                min={0}
                value={streak}
                onChange={(e) => setStreak(e.target.value)}
              />
            </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-user-guild">Гильдия</Label>
                <Select value={guildId} onValueChange={setGuildId}>
                  <SelectTrigger id="admin-user-guild" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Без гильдии</SelectItem>
                    {guilds.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-1 px-3 py-2.5">
                <div className="min-w-0">
                  <Label htmlFor="admin-user-verified" className="text-[13px]">
                    Верификация (оригинал, не фейк)
                  </Label>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Подтверждает: за этим ником играет настоящий игрок
                  </p>
                </div>
                <Switch id="admin-user-verified" checked={verified} onCheckedChange={setVerified} />
              </div>
            </>
          )}
          <Button className="w-full bg-brand text-black hover:bg-brand-strong" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Сохранить
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== Стримеры ============================== */

function StreamersTab() {
  const qc = useQueryClient();
  const onErr = useToastError();
  const { data, isLoading } = useAdminStreamers(true);
  const { data: usersData } = useAdminUsers(true);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [userId, setUserId] = useState("none");
  const [contactType, setContactType] = useState("none");
  const [contactValue, setContactValue] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AdminStreamerRow | null>(null);

  const streamers = useMemo(() => data?.streamers ?? [], [data]);
  const users = useMemo(() => usersData?.users ?? [], [usersData]);

  const handleAdd = async () => {
    const trimmedUrl = url.trim();
    const urlErr = validateYoutubeUrl(trimmedUrl);
    if (urlErr) {
      toast.error(urlErr);
      return;
    }
    setAdding(true);
    try {
      await fetchJson("/api/admin/streamers", {
        method: "POST",
        body: JSON.stringify({
          displayName: name.trim() || undefined,
          youtubeUrl: trimmedUrl,
          userId: userId === "none" ? null : userId,
          contactType: contactType === "none" ? "" : contactType,
          contactValue: contactType === "none" ? "" : contactValue.trim(),
        }),
      });
      qc.invalidateQueries();
      toast.success("Стример добавлен и проверен");
      setName("");
      setUrl("");
      setUserId("none");
      setContactType("none");
      setContactValue("");
    } catch (e) {
      onErr(e);
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.div {...fadeUp} className="space-y-4">
      <div className="space-y-3 rounded-md border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-name">Имя стримера</Label>
            <Input
              id="admin-streamer-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: NeRoTV — если пусто, возьмётся из ссылки"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-url">Ссылка на YouTube канал</Label>
            <Input
              id="admin-streamer-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/@channel или UC..."
            />
          </div>
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-user">Привязать к игроку</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger id="admin-streamer-user" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Не привязывать</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.nickname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-contact-type">Связь (для зрителей)</Label>
            <Select value={contactType} onValueChange={setContactType}>
              <SelectTrigger id="admin-streamer-contact-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Нет связи</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="telegram">Telegram</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-contact-value">
              {contactType === "whatsapp"
                ? "Номер (цифры, с кодом страны)"
                : contactType === "telegram"
                  ? "Ник (@username)"
                  : "Контакт"}
            </Label>
            <Input
              id="admin-streamer-contact-value"
              value={contactValue}
              onChange={(e) => setContactValue(e.target.value)}
              disabled={contactType === "none"}
              placeholder={
                contactType === "whatsapp"
                  ? "996700123456"
                  : contactType === "telegram"
                    ? "username"
                    : "Сначала выбери тип связи"
              }
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button className="bg-brand text-black hover:bg-brand-strong" onClick={handleAdd} disabled={adding}>
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            )}
            Добавить
          </Button>
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Добавление занимает несколько секунд — сервис сразу проверяет канал через YouTube.
          </p>
          <p className="text-xs text-muted-foreground">
            Поддерживаются: youtube.com/@канал, youtube.com/channel/UC..., @ник
          </p>
          <p className="text-xs text-muted-foreground">
            Связь покажется зрителям кнопкой «Написать» на карточке стримера.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : streamers.length === 0 ? (
        <EmptyState
          icon={Youtube}
          title="Стримеров пока нет"
          description="Добавь первый YouTube-канал через форму выше."
        />
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {streamers.map((s) => (
            <StreamerRow key={s.id} row={s} onEdit={() => setEditing(s)} />
          ))}
        </div>
      )}

      <EditStreamerDialog row={editing} users={users} onClose={() => setEditing(null)} />
    </motion.div>
  );
}

type LiveStatus = "LIVE" | "OFFLINE" | "UNKNOWN";

function streamerStatus(row: AdminStreamerRow): LiveStatus {
  if (row.isLive) return "LIVE";
  const hasChannelData = Boolean(row.channelTitle || row.subscriberCount !== null);
  return row.lastCheckedAt && hasChannelData ? "OFFLINE" : "UNKNOWN";
}

function StreamerStatusBadge({ status }: { status: LiveStatus }) {
  if (status === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-loss/40 bg-loss/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-loss">
        <span className="h-1.5 w-1.5 rounded-full bg-loss pulse-live" aria-hidden="true" />
        В эфире
      </span>
    );
  }
  if (status === "OFFLINE") {
    return (
      <span className="inline-flex items-center rounded border border-border bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Оффлайн
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-dashed border-border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
      Нет данных
    </span>
  );
}

function StreamerRow({ row, onEdit }: { row: AdminStreamerRow; onEdit: () => void }) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchJson("/api/admin/streamers/refresh", {
        method: "POST",
        body: JSON.stringify({ id: row.id }),
      });
      qc.invalidateQueries();
    } catch (e) {
      onErr(e);
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetchJson(`/api/admin/streamers?id=${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      qc.invalidateQueries();
      toast.success("Стример удалён");
    } catch (e) {
      onErr(e);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-3 transition-colors hover:bg-accent md:flex-row md:items-center">
      <StreamerAvatar
        nickname={row.displayName}
        avatarUrl={row.thumbnailUrl}
        size="md"
        isLive={row.isLive}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{row.displayName}</span>
          <StreamerStatusBadge status={streamerStatus(row)} />
          {row.contactType && row.contactValue && (
            <a
              href={streamerContactHref(row.contactType, row.contactValue)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded border border-border bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
            >
              {row.contactType === "whatsapp" ? (
                <MessageCircle className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Send className="h-3 w-3" aria-hidden="true" />
              )}
              {row.contactType === "whatsapp" ? "WhatsApp" : "Telegram"}
            </a>
          )}
        </div>
        {row.channelTitle && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{row.channelTitle}</p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {row.subscriberCount === null
            ? "—"
            : `${formatSubscribers(row.subscriberCount)} подписчиков`}
          {row.lastCheckedAt
            ? ` · обновлено ${new Date(row.lastCheckedAt).toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : ""}
        </p>
        <a
          href={row.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block max-w-[220px] truncate text-xs text-brand hover:underline"
        >
          {row.youtubeUrl}
        </a>
      </div>
      <div className="flex items-center gap-2 md:ml-auto">
        <Button
          variant="outline"
          size="icon"
          aria-label="Обновить данные"
          onClick={handleRefresh}
          disabled={refreshing || deleting}
        >
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Редактировать стримера ${row.displayName}`}
          onClick={onEdit}
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-loss hover:text-loss"
              aria-label={`Удалить стримера ${row.displayName}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить стримера {row.displayName}?</AlertDialogTitle>
              <AlertDialogDescription>
                Канал исчезнет из ленты стримеров на платформе.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                className="bg-loss text-white hover:bg-loss/90"
                onClick={handleDelete}
                disabled={deleting}
              >
                Удалить
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function EditStreamerDialog({
  row,
  users,
  onClose,
}: {
  row: AdminStreamerRow | null;
  users: AdminUserRow[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [displayName, setDisplayName] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [userId, setUserId] = useState("none");
  const [contactType, setContactType] = useState("none");
  const [contactValue, setContactValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (row) {
      setDisplayName(row.displayName);
      setYoutubeUrl(row.youtubeUrl);
      setUserId(row.userId ?? "none");
      setContactType(row.contactType ?? "none");
      setContactValue(row.contactValue ?? "");
    }
  }, [row]);

  const handleSave = async () => {
    if (!row) return;
    if (!displayName.trim()) {
      toast.error("Имя не может быть пустым");
      return;
    }
    const urlErr = validateYoutubeUrl(youtubeUrl.trim());
    if (urlErr) {
      toast.error(urlErr);
      return;
    }
    setSaving(true);
    try {
      await fetchJson("/api/admin/streamers", {
        method: "PATCH",
        body: JSON.stringify({
          id: row.id,
          displayName: displayName.trim(),
          youtubeUrl: youtubeUrl.trim(),
          userId: userId === "none" ? null : userId,
          contactType: contactType === "none" ? "" : contactType,
          contactValue: contactType === "none" ? "" : contactValue.trim(),
        }),
      });
      qc.invalidateQueries();
      toast.success("Сохранено");
      onClose();
    } catch (e) {
      onErr(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={!!row}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display uppercase">
            Редактирование {row?.displayName}
          </DialogTitle>
          <DialogDescription>Обнови имя, ссылку или привязку к игроку.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-edit-name">Имя</Label>
            <Input
              id="admin-streamer-edit-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-edit-url">Ссылка на YouTube канал</Label>
            <Input
              id="admin-streamer-edit-url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/@channel или UC..."
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-streamer-edit-user">Привязка к игроку</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger id="admin-streamer-edit-user" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Не привязывать</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.nickname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-streamer-edit-contact-type">Связь (для зрителей)</Label>
              <Select value={contactType} onValueChange={setContactType}>
                <SelectTrigger id="admin-streamer-edit-contact-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Нет связи</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="telegram">Telegram</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-streamer-edit-contact-value">
                {contactType === "whatsapp"
                  ? "Номер (цифры)"
                  : contactType === "telegram"
                    ? "Ник (@username)"
                    : "Контакт"}
              </Label>
              <Input
                id="admin-streamer-edit-contact-value"
                value={contactValue}
                onChange={(e) => setContactValue(e.target.value)}
                disabled={contactType === "none"}
                placeholder={
                  contactType === "whatsapp"
                    ? "996700123456"
                    : contactType === "telegram"
                      ? "username"
                      : "Сначала выбери тип"
                }
              />
            </div>
          </div>
          <Button className="w-full bg-brand text-black hover:bg-brand-strong" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Сохранить
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== Гильдии ============================== */

function GuildsTab() {
  const qc = useQueryClient();
  const onErr = useToastError();
  const { data, isLoading } = useGuilds();
  const { data: usersData } = useAdminUsers(true);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const guilds = useMemo(() => data?.guilds ?? [], [data]);
  const users = useMemo(
    () => (usersData?.users ?? []).filter((user) => user.role !== "ADMIN"),
    [usersData],
  );
  const editingGuild = useMemo(
    () => guilds.find((g) => g.id === editingId) ?? null,
    [guilds, editingId]
  );

  const handleCreate = async () => {
    const n = name.trim();
    if (n.length < 2) {
      toast.error("Название гильдии: минимум 2 символа");
      return;
    }
    setCreating(true);
    try {
      await fetchJson("/api/admin/guilds", {
        method: "POST",
        body: JSON.stringify({ name: n, description: "" }),
      });
      qc.invalidateQueries();
      toast.success("Гильдия создана");
      setName("");
    } catch (e) {
      onErr(e);
    } finally {
      setCreating(false);
    }
  };

  return (
    <motion.div {...fadeUp} className="space-y-4">
      <div className="grid items-end gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          <Label htmlFor="admin-guild-name">Название</Label>
          <Input
            id="admin-guild-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Название гильдии"
          />
        </div>
        <Button className="bg-brand text-black hover:bg-brand-strong" onClick={handleCreate} disabled={creating}>
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          Создать
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : guilds.length === 0 ? (
        <EmptyState
          icon={Swords}
          title="Гильдий пока нет"
          description="Создай первую гильдию через форму выше."
        />
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {guilds.map((g) => (
            <GuildRow key={g.id} guild={g} onEdit={() => setEditingId(g.id)} />
          ))}
        </div>
      )}

      <EditGuildDialog guild={editingGuild} users={users} onClose={() => setEditingId(null)} />
    </motion.div>
  );
}

function GuildRow({ guild, onEdit }: { guild: GuildCard; onEdit: () => void }) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetchJson(`/api/admin/guilds?id=${encodeURIComponent(guild.id)}`, {
        method: "DELETE",
      });
      qc.invalidateQueries();
      toast.success("Гильдия удалена");
    } catch (e) {
      onErr(e);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-3 p-3 transition-colors hover:bg-accent">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold">{guild.name}</div>
        <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {guild.membersCount} игроков · место #{guild.rank}
        </div>
        {guild.description && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{guild.description}</p>
        )}
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label={`Редактировать гильдию ${guild.name}`}
        onClick={onEdit}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="text-loss hover:text-loss"
            aria-label={`Удалить гильдию ${guild.name}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить гильдию {guild.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Гильдия будет удалена безвозвратно, состав отвяжется автоматически.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-loss text-white hover:bg-loss/90"
              onClick={handleDelete}
              disabled={deleting}
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EditGuildDialog({
  guild,
  users,
  onClose,
}: {
  guild: GuildCard | null;
  users: AdminUserRow[];
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!guild}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {guild ? <EditGuildForm key={guild.id} guild={guild} users={users} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EditGuildForm({
  guild,
  users,
  onClose,
}: {
  guild: GuildCard;
  users: AdminUserRow[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [name, setName] = useState(guild.name);
  const [description, setDescription] = useState(guild.description ?? "");
  const [addUserId, setAddUserId] = useState("none");
  const [saving, setSaving] = useState(false);
  const [memberBusy, setMemberBusy] = useState(false);

  const availableUsers = useMemo(
    () => users.filter((u) => u.guildId !== guild.id),
    [users, guild.id]
  );

  const handleSave = async () => {
    const n = name.trim();
    if (n.length < 2) {
      toast.error("Название гильдии: минимум 2 символа");
      return;
    }
    setSaving(true);
    try {
      await fetchJson("/api/admin/guilds", {
        method: "PATCH",
        body: JSON.stringify({ id: guild.id, name: n, description: description.trim() }),
      });
      qc.invalidateQueries();
      toast.success("Сохранено");
      onClose();
    } catch (e) {
      onErr(e);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async () => {
    if (addUserId === "none") return;
    setMemberBusy(true);
    try {
      await fetchJson("/api/admin/guilds", {
        method: "PATCH",
        body: JSON.stringify({ id: guild.id, addUserId }),
      });
      qc.invalidateQueries();
      toast.success("Игрок добавлен в гильдию");
      setAddUserId("none");
    } catch (e) {
      onErr(e);
    } finally {
      setMemberBusy(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setMemberBusy(true);
    try {
      await fetchJson("/api/admin/guilds", {
        method: "PATCH",
        body: JSON.stringify({ id: guild.id, removeUserId: memberId }),
      });
      qc.invalidateQueries();
      toast.success("Игрок покинул гильдию");
    } catch (e) {
      onErr(e);
    } finally {
      setMemberBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle className="font-display uppercase">Редактирование {guild.name}</DialogTitle>
        <DialogDescription>Основные данные и состав гильдии.</DialogDescription>
      </DialogHeader>

      <div className="space-y-1.5">
        <Label htmlFor="admin-guild-edit-name">Название</Label>
        <Input
          id="admin-guild-edit-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="admin-guild-edit-desc">Описание</Label>
        <Textarea
          id="admin-guild-edit-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Пара слов о гильдии"
        />
      </div>
      <Button className="w-full bg-brand text-black hover:bg-brand-strong" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Сохранить
      </Button>

      <Separator className="bg-border" />

      <div className="space-y-2">
        <p className="section-title">Состав ({guild.members.length})</p>
        <div className="max-h-40 divide-y divide-border overflow-y-auto rounded-md border border-border bg-card">
          {guild.members.length === 0 ? (
            <p className="text-xs text-muted-foreground">В гильдии пока нет игроков.</p>
          ) : (
            guild.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-2 px-2.5 py-1.5 transition-colors hover:bg-accent"
              >
                <PlayerAvatar
                  nickname={m.nickname}
                  size="sm"
                  playerId={m.id}
                  hasAvatar={m.hasAvatar}
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.nickname}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">ЭЛО {m.elo}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-loss hover:text-loss"
                  aria-label={`Убрать ${m.nickname} из гильдии`}
                  onClick={() => handleRemoveMember(m.id)}
                  disabled={memberBusy}
                >
                  <UserMinus className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ))
          )}
        </div>
        <div className="flex gap-2">
          <Select value={addUserId} onValueChange={setAddUserId}>
            <SelectTrigger className="flex-1" aria-label="Добавить игрока в гильдию">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Выбери игрока</SelectItem>
              {availableUsers.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.nickname}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button className="bg-brand text-black hover:bg-brand-strong" onClick={handleAddMember} disabled={memberBusy || addUserId === "none"}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Добавить
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ============================== Зарубы ============================== */

function ZarubasTab() {
  const qc = useQueryClient();
  const onErr = useToastError();
  const { data, isLoading, isError, error } = useAdminZarubaHistory(true);
  const [draft, setDraft] = useState<ZarubaHistoryEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const zarubas = useMemo(() => data?.zarubas ?? [], [data]);

  const updateRoom = (
    roomId: string,
    patch: Partial<ZarubaHistoryEntry["rooms"][number]>,
  ) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            rooms: current.rooms.map((room) =>
              room.id === roomId ? { ...room, ...patch } : room,
            ),
          }
        : current,
    );
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await fetchJson("/api/admin/zarubas", {
        method: "PATCH",
        body: JSON.stringify({
          id: draft.id,
          guildAName: draft.guildAName,
          guildBName: draft.guildBName,
          scoreA: draft.scoreA,
          scoreB: draft.scoreB,
          rooms: draft.rooms.map((room) => ({
            id: room.id,
            playerANickname: room.playerANickname,
            playerBNickname: room.playerBNickname,
            scoreA: room.scoreA,
            scoreB: room.scoreB,
          })),
        }),
      });
      await qc.invalidateQueries({ queryKey: ["zaruba"] });
      await qc.invalidateQueries({ queryKey: ["admin", "zarubas"] });
      toast.success("История зарубы обновлена");
      setDraft(null);
    } catch (error) {
      onErr(error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (zarubaId: string, roomId?: string) => {
    const query = new URLSearchParams({ id: zarubaId });
    if (roomId) query.set("roomId", roomId);
    try {
      await fetchJson(`/api/admin/zarubas?${query}`, { method: "DELETE" });
      await qc.invalidateQueries({ queryKey: ["zaruba"] });
      await qc.invalidateQueries({ queryKey: ["admin", "zarubas"] });
      toast.success(roomId ? "Комната удалена, статистика откатана" : "Заруба удалена, статистика откатана");
      setDraft(null);
    } catch (error) {
      onErr(error);
    }
  };

  return (
    <motion.div {...fadeUp} className="space-y-3">
      <div className="section-title">История гильдейских заруб</div>
      {isError ? (
        <div role="alert" className="rounded-md border border-loss/40 bg-loss/10 p-4 text-sm text-loss">
          Не удалось загрузить историю заруб:{" "}
          {error instanceof Error ? error.message : "неизвестная ошибка"}
        </div>
      ) : isLoading ? (
        <div className="space-y-2">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : zarubas.length === 0 ? (
        <EmptyState
          icon={Swords}
          title="История пока пуста"
          description="Завершённые зарубы гильдий появятся здесь."
        />
      ) : (
        <div className="space-y-2">
          {zarubas.map((zaruba) => (
            <button
              key={zaruba.id}
              type="button"
              onClick={() =>
                setDraft({ ...zaruba, rooms: zaruba.rooms.map((room) => ({ ...room })) })
              }
              className="flex w-full flex-wrap items-center gap-3 rounded-md border border-border bg-card px-4 py-3 text-left transition-colors hover:border-brand/50 hover:bg-accent"
            >
              <span className="min-w-0 flex-1 truncate font-display font-bold uppercase">
                {zaruba.guildAName}
              </span>
              <span className="font-display text-lg font-bold tabular-nums text-brand">
                {zaruba.scoreA} : {zaruba.scoreB}
              </span>
              <span className="min-w-0 flex-1 truncate text-right font-display font-bold uppercase">
                {zaruba.guildBName}
              </span>
              <span className="w-full text-center text-[10px] uppercase tracking-wider text-muted-foreground">
                {zaruba.rooms.length} матчей · формат {zaruba.format} · нажми для редактирования
              </span>
            </button>
          ))}
        </div>
      )}

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-display uppercase">Редактирование зарубы</DialogTitle>
            <DialogDescription>
              Названия и ники меняются только в этой истории. Счёт раундов нельзя изменить так,
              чтобы поменялся победитель матча.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="zaruba-history-guild-a">Гильдия A</Label>
                  <Input
                    id="zaruba-history-guild-a"
                    value={draft.guildAName}
                    onChange={(e) => setDraft({ ...draft, guildAName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="zaruba-history-guild-b">Гильдия B</Label>
                  <Input
                    id="zaruba-history-guild-b"
                    value={draft.guildBName}
                    onChange={(e) => setDraft({ ...draft, guildBName: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex items-end gap-3">
                <div className="w-24 space-y-1.5">
                  <Label htmlFor="zaruba-history-score-a">Счёт A</Label>
                  <Input
                    id="zaruba-history-score-a"
                    type="number"
                    min={0}
                    max={16}
                    value={draft.scoreA}
                    onChange={(e) => setDraft({ ...draft, scoreA: toInt(e.target.value) })}
                  />
                </div>
                <div className="w-24 space-y-1.5">
                  <Label htmlFor="zaruba-history-score-b">Счёт B</Label>
                  <Input
                    id="zaruba-history-score-b"
                    type="number"
                    min={0}
                    max={16}
                    value={draft.scoreB}
                    onChange={(e) => setDraft({ ...draft, scoreB: toInt(e.target.value) })}
                  />
                </div>
                <span className="pb-2 text-xs text-muted-foreground">
                  Цель {draft.format} · {draft.rooms.length} матчей
                </span>
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto rounded-md border border-border p-3">
                {draft.rooms.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">Матчей нет</p>
                ) : (
                  draft.rooms.map((room) => (
                    <div key={room.id} className="grid grid-cols-1 gap-2 rounded border border-border/70 p-3 sm:grid-cols-[1fr_1fr_auto_auto_auto] sm:items-end">
                      <div className="space-y-1">
                        <Label className="text-[10px]">Игрок A</Label>
                        <Input
                          value={room.playerANickname}
                          onChange={(e) => updateRoom(room.id, { playerANickname: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px]">Игрок B</Label>
                        <Input
                          value={room.playerBNickname}
                          onChange={(e) => updateRoom(room.id, { playerBNickname: e.target.value })}
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <Input
                          aria-label="Раунды игрока A"
                          type="number"
                          min={0}
                          max={4}
                          value={room.scoreA}
                          onChange={(e) => updateRoom(room.id, { scoreA: toInt(e.target.value) })}
                          className="w-16"
                        />
                        <span className="text-xs text-muted-foreground">:</span>
                        <Input
                          aria-label="Раунды игрока B"
                          type="number"
                          min={0}
                          max={4}
                          value={room.scoreB}
                          onChange={(e) => updateRoom(room.id, { scoreB: toInt(e.target.value) })}
                          className="w-16"
                        />
                      </div>
                      <span className="pb-2 text-xs text-muted-foreground">{room.stage} этап</span>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-loss hover:text-loss" aria-label="Удалить матч">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Удалить этот матч?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Связанный матч 1×1 будет удалён, а статистика игроков и счёт гильдий откатятся.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Отмена</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-loss text-white hover:bg-loss/90"
                              onClick={() => handleDelete(draft.id, room.id)}
                            >
                              Удалить матч
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))
                )}
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="border-loss/40 text-loss hover:bg-loss/10 hover:text-loss">
                      <Trash2 className="h-4 w-4" />
                      Удалить зарубу
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Удалить зарубу целиком?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Все связанные матчи 1×1 будут удалены, игровая статистика участников откатится.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Отмена</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-loss text-white hover:bg-loss/90"
                        onClick={() => handleDelete(draft.id)}
                      >
                        Удалить зарубу
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setDraft(null)}>Отмена</Button>
                  <Button className="bg-brand text-black hover:bg-brand-strong" onClick={handleSave} disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Сохранить
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

/* ============================== Новости ============================== */

function NewsTab() {
  const qc = useQueryClient();
  const onErr = useToastError();
  const { data, isLoading } = useAdminNews(true);
  const [tag, setTag] = useState<NewsTag>("NEWS");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<NewsCard | null>(null);

  const news = useMemo(() => data?.news ?? [], [data]);

  const handleCreate = async () => {
    const t = title.trim();
    const b = body.trim();
    if (t.length < 3) {
      toast.error("Заголовок: минимум 3 символа");
      return;
    }
    if (b.length < 3) {
      toast.error("Текст новости: минимум 3 символа");
      return;
    }
    setCreating(true);
    try {
      await fetchJson("/api/admin/news", {
        method: "POST",
        body: JSON.stringify({ tag, title: t, body: b }),
      });
      qc.invalidateQueries();
      toast.success("Новость опубликована");
      setTitle("");
      setBody("");
      setTag("NEWS");
    } catch (e) {
      onErr(e);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetchJson(`/api/admin/news?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      qc.invalidateQueries();
      toast.success("Новость удалена");
    } catch (e) {
      onErr(e);
    }
  };

  return (
    <motion.div {...fadeUp} className="space-y-4">
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex h-11 items-center gap-2 border-b border-border px-4">
          <Newspaper className="h-4 w-4 text-white" aria-hidden="true" />
          <h3 className="section-title">Опубликовать новость</h3>
        </div>
        <div className="p-4">
          <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
            Новость появится в ленте на главной: серии побед, сенсации, турниры и анонсы.
          </p>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-news-tag">Категория</Label>
              <Select value={tag} onValueChange={(v) => setTag(v as NewsTag)}>
                <SelectTrigger id="admin-news-tag" aria-label="Категория новости">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NEWS_TAG_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-news-title">Заголовок</Label>
              <Input
                id="admin-news-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Например: дракен — 26 побед подряд"
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-news-body">Текст</Label>
              <Textarea
                id="admin-news-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Коротко о событии..."
                rows={3}
                maxLength={300}
              />
            </div>
            <Button
              className="bg-brand text-black hover:bg-brand-strong"
              onClick={handleCreate}
              disabled={creating}
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              Опубликовать
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : news.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="Новостей пока нет"
          description="Опубликуй первую новость — она сразу появится на главной странице."
        />
      ) : (
        <div className="space-y-2">
          {news.map((n) => (
            <NewsRow key={n.id} item={n} onEdit={() => setEditing(n)} onDelete={() => handleDelete(n.id)} />
          ))}
        </div>
      )}

      <EditNewsDialog item={editing} onClose={() => setEditing(null)} />
    </motion.div>
  );
}

function NewsRow({
  item,
  onEdit,
  onDelete,
}: {
  item: NewsCard;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-start gap-3 p-3 transition-colors hover:bg-accent">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <NewsTagBadge tag={item.tag} />
          <span className="min-w-0 truncate font-display text-sm font-bold uppercase tracking-wide">
            {item.title}
          </span>
        </div>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {item.body}
        </p>
        <TimeAgo iso={item.createdAt} className="mt-1.5" />
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label={`Редактировать новость ${item.title}`}
        onClick={onEdit}
        className="shrink-0"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 text-loss hover:text-loss"
            aria-label={`Удалить новость ${item.title}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить новость «{item.title}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Новость исчезнет из ленты на главной странице.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-loss text-white hover:bg-loss/90"
              onClick={onDelete}
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EditNewsDialog({ item, onClose }: { item: NewsCard | null; onClose: () => void }) {
  const qc = useQueryClient();
  const onErr = useToastError();
  const [tag, setTag] = useState<NewsTag>("NEWS");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setTag(item.tag);
      setTitle(item.title);
      setBody(item.body);
    }
  }, [item]);

  const handleSave = async () => {
    if (!item) return;
    const t = title.trim();
    const b = body.trim();
    if (t.length < 3 || b.length < 3) {
      toast.error("Заголовок и текст: минимум 3 символа");
      return;
    }
    setSaving(true);
    try {
      await fetchJson("/api/admin/news", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, tag, title: t, body: b }),
      });
      qc.invalidateQueries();
      toast.success("Новость обновлена");
      onClose();
    } catch (e) {
      onErr(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!item} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display uppercase">Редактирование новости</DialogTitle>
          <DialogDescription>Обнови категорию, заголовок или текст.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="admin-news-edit-tag">Категория</Label>
            <Select value={tag} onValueChange={(v) => setTag(v as NewsTag)}>
              <SelectTrigger id="admin-news-edit-tag" aria-label="Категория новости">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NEWS_TAG_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-news-edit-title">Заголовок</Label>
            <Input
              id="admin-news-edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-news-edit-body">Текст</Label>
            <Textarea
              id="admin-news-edit-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              maxLength={300}
            />
          </div>
          <Button className="bg-brand text-black hover:bg-brand-strong" onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Сохранить
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ============================== Настройки ============================== */

function SettingsTab() {
  const qc = useQueryClient();
  const onErr = useToastError();
  const { data } = useAdminSettings(true);
  const changePassword = useChangePassword();

  const [contacts, setContacts] = useState<DeveloperContacts>({
    telegram: "",
    discord: "",
    email: "",
    vk: "",
    note: "",
  });
  const [apiKey, setApiKey] = useState("");
  const [savingContacts, setSavingContacts] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [currentPass, setCurrentPass] = useState("");
  const [nextPass, setNextPass] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (data) {
      setContacts(data.contacts);
      setApiKey(data.youtubeApiKey);
    }
  }, [data]);

  const invalidateSettings = () => {
    qc.invalidateQueries({ queryKey: ["contacts"] });
    qc.invalidateQueries({ queryKey: ["admin", "settings"] });
  };

  const handleSaveContacts = async () => {
    setSavingContacts(true);
    try {
      await fetchJson("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ contacts }),
      });
      invalidateSettings();
      toast.success("Контакты обновлены");
    } catch (e) {
      onErr(e);
    } finally {
      setSavingContacts(false);
    }
  };

  const handleSaveKey = async (key: string) => {
    setSavingKey(true);
    try {
      await fetchJson("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ youtubeApiKey: key }),
      });
      invalidateSettings();
      toast.success(key ? "Ключ сохранён" : "Ключ удалён");
    } catch (e) {
      onErr(e);
    } finally {
      setSavingKey(false);
    }
  };

  const handleChangePassword = async () => {
    const err = validatePassword(nextPass);
    if (err) {
      toast.error(err);
      return;
    }
    setSavingPass(true);
    try {
      await changePassword.mutateAsync({ current: currentPass, next: nextPass });
      toast.success("Пароль изменён");
      setCurrentPass("");
      setNextPass("");
    } catch (e) {
      onErr(e);
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <motion.div {...fadeUp} className="space-y-4">
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex h-11 items-center border-b border-border px-4">
          <h3 className="section-title">Контакты разработчика</h3>
        </div>
        <div className="space-y-4 p-4">
          <p className="text-xs text-muted-foreground">
            Отображаются на вкладке «Контакты».
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {CONTACT_LABELS.map(({ key, label, placeholder }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`admin-contact-${key}`}>{label}</Label>
                <Input
                  id={`admin-contact-${key}`}
                  value={contacts[key]}
                  onChange={(e) => setContacts((c) => ({ ...c, [key]: e.target.value }))}
                  placeholder={placeholder}
                />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-contact-note">Заметка</Label>
            <Textarea
              id="admin-contact-note"
              rows={3}
              value={contacts.note}
              onChange={(e) => setContacts((c) => ({ ...c, note: e.target.value }))}
            />
          </div>
          <Button
            className="bg-brand text-black hover:bg-brand-strong"
            onClick={handleSaveContacts}
            disabled={savingContacts}
          >
            {savingContacts ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            Сохранить контакты
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex h-11 items-center border-b border-border px-4">
          <h3 className="section-title">YouTube Data API v3</h3>
        </div>
        <div className="space-y-4 p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              aria-label="YouTube API ключ"
              className="sm:flex-1"
            />
            <div className="flex gap-2">
              <Button
                className="bg-brand text-black hover:bg-brand-strong"
                onClick={() => handleSaveKey(apiKey.trim())}
                disabled={savingKey}
              >
                {savingKey ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                Сохранить ключ
              </Button>
              {apiKey.trim() !== "" && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setApiKey("");
                    void handleSaveKey("");
                  }}
                  disabled={savingKey}
                >
                  Удалить ключ
                </Button>
              )}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Ключ повышает точность данных о подписчиках и эфирах. Без ключа платформа использует
            открытые данные со страницы канала YouTube. Получить ключ: console.cloud.google.com →
            APIs → YouTube Data API v3 → Credentials.
          </p>
          <a
            href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
            target="_blank"
            rel="noreferrer"
            className="inline-block text-xs text-brand hover:underline"
          >
            Открыть Google Cloud Console
          </a>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex h-11 items-center border-b border-border px-4">
          <h3 className="section-title">Смена пароля администратора</h3>
        </div>
        <div className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-pass-current">Текущий пароль</Label>
              <Input
                id="admin-pass-current"
                type="password"
                value={currentPass}
                onChange={(e) => setCurrentPass(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admin-pass-next">Новый пароль (мин. 6)</Label>
              <Input
                id="admin-pass-next"
                type="password"
                value={nextPass}
                onChange={(e) => setNextPass(e.target.value)}
              />
            </div>
          </div>
          <Button
            className="bg-brand text-black hover:bg-brand-strong"
            onClick={handleChangePassword}
            disabled={savingPass}
          >
            {savingPass && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Сменить пароль
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
