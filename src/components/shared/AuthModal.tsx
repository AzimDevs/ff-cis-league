"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogoMark } from "@/components/shared/Logo";
import { CountryFlag } from "@/components/shared/CountryFlag";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COUNTRIES } from "@/lib/countries";
import { useLogin, useMe, useRegister, useToastError } from "@/hooks/use-data";
import { validateNickname, validatePassword } from "@/lib/validation";
import { useUiStore } from "@/store/ui-store";

export function AuthModal() {
  const open = useUiStore((s) => s.authOpen);
  const mode = useUiStore((s) => s.authMode);
  const closeAuth = useUiStore((s) => s.closeAuth);
  const setSection = useUiStore((s) => s.setSection);
  const openAuth = useUiStore((s) => s.openAuth);

  const { data: me } = useMe();
  const login = useLogin();
  const register = useRegister();
  const toastError = useToastError();

  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [country, setCountry] = useState("none");
  const [show, setShow] = useState(false);
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const pending = login.isPending || register.isPending;

  function resetErrors() {
    setNicknameError(null);
    setPasswordError(null);
    setConfirmError(null);
  }

  function handleClose() {
    resetErrors();
    closeAuth();
  }

  function switchMode(next: "login" | "register") {
    resetErrors();
    openAuth(next);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nickname.trim()) {
      setNicknameError("Введите никнейм");
      return;
    }
    setNicknameError(null);
    try {
      await login.mutateAsync({ nickname: nickname.trim(), password });
      toast.success(`С возвращением, ${nickname.trim()}!`);
      resetErrors();
      closeAuth();
      setSection("home");
    } catch (error) {
      toastError(error, "Не удалось войти");
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nicknameErr = validateNickname(nickname.trim());
    const passwordErr = validatePassword(password);
    const confirmErr = confirm !== password ? "Пароли не совпадают" : null;
    setNicknameError(nicknameErr);
    setPasswordError(passwordErr);
    setConfirmError(confirmErr);
    if (nicknameErr || passwordErr || confirmErr) return;
    try {
      await register.mutateAsync({
        nickname: nickname.trim(),
        password,
        country: country === "none" ? null : country,
      });
      toast.success("Карточка игрока создана!");
      resetErrors();
      closeAuth();
      setSection("home");
    } catch (error) {
      toastError(error, "Не удалось создать аккаунт");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) handleClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <div className="flex flex-col items-center gap-3 text-center">
          <LogoMark className="mx-auto h-12 w-12" />
          <DialogTitle className="text-center font-display text-2xl uppercase tracking-wide">
            {mode === "login" ? "Вход в FF CIS LEAGUE" : "Создание аккаунта"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {mode === "login"
              ? "Введи ник и пароль, чтобы открыть свою карточку"
              : "Только ник и пароль — карточка игрока создаётся мгновенно"}
          </DialogDescription>
        </div>

        {me ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-sm text-muted-foreground">
              Вы уже вошли как{" "}
              <span className="font-semibold text-foreground">{me.nickname}</span>
            </p>
            <div className="w-full space-y-2">
              <Button
                onClick={() => {
                  closeAuth();
                  setSection("profile");
                }}
                className="h-11 w-full font-display text-base uppercase tracking-wider"
              >
                Открыть карточку
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  closeAuth();
                }}
                className="w-full"
              >
                Остаться здесь
              </Button>
            </div>
          </div>
        ) : mode === "login" ? (
          <div className="space-y-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="auth-nickname">Никнейм</Label>
                <Input
                  id="auth-nickname"
                  placeholder="Твой ник"
                  autoComplete="username"
                  className="h-11"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  aria-invalid={Boolean(nicknameError)}
                />
                {nicknameError && (
                  <p className="mt-1 text-xs text-loss">{nicknameError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="auth-password">Пароль</Label>
                <div className="relative">
                  <Input
                    id="auth-password"
                    type={show ? "text" : "password"}
                    autoComplete="current-password"
                    className="h-11 pr-10"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShow((v) => !v)}
                    className="absolute right-2 top-1/2 size-7 -translate-y-1/2"
                    aria-label={show ? "Скрыть пароль" : "Показать пароль"}
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={pending}
                className="h-11 w-full font-display text-base uppercase tracking-wider"
              >
                {pending ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Входим...
                  </>
                ) : (
                  "Войти"
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Нет аккаунта?{" "}
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="font-semibold text-brand hover:underline"
              >
                Создать
              </button>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="auth-nickname">Никнейм</Label>
                <Input
                  id="auth-nickname"
                  placeholder="Твой ник"
                  autoComplete="username"
                  className="h-11"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  aria-invalid={Boolean(nicknameError)}
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  3-16 символов: латиница, цифры и _
                </p>
                {nicknameError && (
                  <p className="mt-1 text-xs text-loss">{nicknameError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="auth-password">Пароль</Label>
                <div className="relative">
                  <Input
                    id="auth-password"
                    type={show ? "text" : "password"}
                    autoComplete="new-password"
                    className="h-11 pr-10"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={Boolean(passwordError)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShow((v) => !v)}
                    className="absolute right-2 top-1/2 size-7 -translate-y-1/2"
                    aria-label={show ? "Скрыть пароль" : "Показать пароль"}
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {passwordError && (
                  <p className="mt-1 text-xs text-loss">{passwordError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="auth-confirm">Повтори пароль</Label>
                <Input
                  id="auth-confirm"
                  type="password"
                  autoComplete="new-password"
                  className="h-11"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  aria-invalid={Boolean(confirmError)}
                />
                {confirmError && (
                  <p className="mt-1 text-xs text-loss">{confirmError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="auth-country">Страна</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger id="auth-country" className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не указана (можно выбрать позже)</SelectItem>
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

              <Button
                type="submit"
                disabled={pending}
                className="h-11 w-full font-display text-base uppercase tracking-wider"
              >
                {pending ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Создаём...
                  </>
                ) : (
                  "Создать аккаунт"
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Уже есть аккаунт?{" "}
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="font-semibold text-brand hover:underline"
              >
                Войти
              </button>
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
