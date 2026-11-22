"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, type Variants } from "framer-motion";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/shared/Logo";
import { useMe, useStats } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

/**
 * Кинематографичное интро для гостей.
 * Хореография: реплика слева -> ответ чуть ниже справа -> всё исчезает ->
 * плавные счётчики реальных игроков и матчей -> исчезает -> квадрат с лого
 * подъезжает вверх -> кнопка «Начать» + предложение регистрации.
 * Проигрывается ВСЕГДА, пока не выполнен вход в аккаунт.
 */

/** Удержание сцен 0–2 (мс); сцена 3 — CTA, сама не переключается. */
const SCENE_HOLD = [1150, 1850, 2650] as const;

const blur = (px: number) => `blur(${px}px)`;

/* Реплики: въезд сбоку с блюром, выход — растворение вверх-в сторону. */
const slide: Variants = {
  out: (dir: number) => ({
    opacity: 0,
    x: dir * 26,
    y: -12,
    filter: blur(10),
    transition: { duration: 0.4, ease: "easeOut" },
  }),
  in: {
    opacity: 1,
    x: 0,
    y: 0,
    filter: blur(0),
    transition: { duration: 0.75, ease: "easeOut" },
  },
};

/* Сцена счётчиков: появляется чуть позже, чтобы реплики успели уйти. */
const countersV: Variants = {
  out: {
    opacity: 0,
    y: 16,
    filter: blur(10),
    transition: { duration: 0.4, ease: "easeOut" },
  },
  in: {
    opacity: 1,
    y: 0,
    filter: blur(0),
    transition: { duration: 0.6, ease: "easeOut", delay: 0.45 },
  },
};

/* Финал: родитель открывает слой, дети — стэггером (лого -> кнопка -> оффер). */
const ctaParent: Variants = {
  out: { opacity: 0, transition: { duration: 0.35, ease: "easeOut" } },
  in: {
    opacity: 1,
    transition: {
      duration: 0.4,
      ease: "easeOut",
      delay: 0.25,
      staggerChildren: 0.18,
      delayChildren: 0.3,
    },
  },
};

/* Квадрат с авой: возникает снизу и «чуть вверх двигается». */
const ctaLogo: Variants = {
  out: { opacity: 0, y: 34, scale: 0.92, transition: { duration: 0.25 } },
  in: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.9, ease: "easeOut" } },
};

const ctaChild: Variants = {
  out: { opacity: 0, y: 20, transition: { duration: 0.25, ease: "easeOut" } },
  in: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

/** Плавный счётчик от нуля; стартует только когда сцена видима. */
function CountUp({
  value,
  active,
  duration = 1.8,
}: {
  value: number;
  active: boolean;
  duration?: number;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active) return;
    const controls = animate(0, value, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [active, value, duration]);

  return <span className="tabular-nums">{display.toLocaleString("ru-RU")}</span>;
}

export function IntroOverlay() {
  const { data: user, isLoading } = useMe();
  const { data: stats } = useStats();
  const [dismissed, setDismissed] = useState(false);
  const [scene, setScene] = useState(0); // 0..3
  const openAuth = useUiStore((s) => s.openAuth);
  const finishing = useRef(false);

  // Гость? -> интро проигрывается всегда (никаких «уже видел»).
  const show = !isLoading && !user && !dismissed;

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    setDismissed(true); // event-handler setState — safe
  }, []);

  // Автопереключение сцен 0 -> 1 -> 2 -> 3.
  useEffect(() => {
    if (!show || scene >= SCENE_HOLD.length) return;
    const t = setTimeout(() => setScene((s) => s + 1), SCENE_HOLD[scene]);
    return () => clearTimeout(t);
  }, [show, scene]);

  // Блокируем скролл, пока интро открыто.
  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show]);

  // Escape — пропустить.
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show, finish]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-black"
          role="dialog"
          aria-modal="true"
          aria-label="Знакомство с FF CIS LEAGUE"
        >
          {/* Едва заметная HUD-сетка */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #F0F2F5 1px, transparent 1px), linear-gradient(to bottom, #F0F2F5 1px, transparent 1px)",
              backgroundSize: "72px 72px",
            }}
          />
          {/* Уголки — вещательный HUD */}
          <span aria-hidden="true" className="pointer-events-none absolute left-5 top-5 h-4 w-4 border-l border-t border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute right-5 top-5 h-4 w-4 border-r border-t border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-5 left-5 h-4 w-4 border-b border-l border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-5 right-5 h-4 w-4 border-b border-r border-white/25" />

          {/* Пропустить */}
          <button
            type="button"
            onClick={finish}
            className="absolute right-4 top-5 z-10 flex h-10 items-center rounded px-3 font-display text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Пропустить
          </button>

          {/* Сцена 1 — реплика слева */}
          <motion.div
            aria-hidden={scene > 1}
            custom={-1}
            initial="out"
            animate={scene <= 1 ? "in" : "out"}
            variants={slide}
            className="pointer-events-none absolute inset-0 z-[1]"
          >
            <div className="absolute left-5 top-[36%] max-w-[86vw] sm:left-[9%] sm:top-[40%] sm:max-w-xl">
              <h2 className="font-display text-[27px] font-bold uppercase leading-[1.08] tracking-wide sm:text-5xl sm:leading-[1.05]">
                Хочешь показать <span className="text-brand">себя?</span>
              </h2>
            </div>
          </motion.div>

          {/* Сцена 2 — ответ справа, чуть ниже */}
          <motion.div
            aria-hidden={scene !== 1}
            custom={1}
            initial="out"
            animate={scene === 1 ? "in" : "out"}
            variants={slide}
            className="pointer-events-none absolute inset-0 z-[1]"
          >
            <div className="absolute right-5 top-[54%] max-w-[86vw] text-right sm:right-[9%] sm:top-[56%] sm:max-w-xl">
              <h2 className="font-display text-[27px] font-bold uppercase leading-[1.08] tracking-wide text-white/75 sm:text-5xl sm:leading-[1.05]">
                Путь к славе начинается отсюда
              </h2>
            </div>
          </motion.div>

          {/* Сцена 3 — счётчики реальных игроков и матчей */}
          <motion.div
            aria-hidden={scene !== 2}
            initial="out"
            animate={scene === 2 ? "in" : "out"}
            variants={countersV}
            className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center px-6 text-center"
          >
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.4em] text-muted-foreground">
              Сейчас на платформе
            </p>
            <div className="mt-7 flex items-center gap-8 sm:gap-16">
              <div>
                <div className="font-display text-5xl font-bold leading-none tracking-tight sm:text-7xl md:text-8xl">
                  <CountUp value={stats?.players ?? 0} active={scene === 2} />
                </div>
                <div className="mt-3 font-display text-[10px] font-bold uppercase tracking-[0.35em] text-muted-foreground">
                  игроков
                </div>
              </div>
              <span aria-hidden="true" className="h-14 w-px bg-white/15 sm:h-20" />
              <div>
                <div className="font-display text-5xl font-bold leading-none tracking-tight sm:text-7xl md:text-8xl">
                  <CountUp value={stats?.matches ?? 0} active={scene === 2} />
                </div>
                <div className="mt-3 font-display text-[10px] font-bold uppercase tracking-[0.35em] text-muted-foreground">
                  матчей
                </div>
              </div>
            </div>
          </motion.div>

          {/* Сцена 4 — лого подъезжает вверх и появляется «Начать» */}
          <motion.div
            aria-hidden={scene !== 3}
            initial="out"
            animate={scene === 3 ? "in" : "out"}
            variants={ctaParent}
            className={cn(
              "absolute inset-0 z-[2] flex flex-col items-center justify-center px-6 text-center",
              scene !== 3 && "pointer-events-none"
            )}
          >
            <motion.div variants={ctaLogo} className="relative">
              <span
                aria-hidden="true"
                className="absolute -inset-3 rounded-2xl border border-white/20"
              />
              <LogoMark className="h-20 w-20 rounded-xl sm:h-24 sm:w-24" />
            </motion.div>

            <motion.p
              variants={ctaChild}
              className="mt-6 font-display text-xl font-bold uppercase tracking-[0.2em] sm:text-2xl"
            >
              FF CIS <span className="text-brand">LEAGUE</span>
            </motion.p>

            <motion.div variants={ctaChild} className="mt-8 w-full max-w-xs">
              <Button
                onClick={() => {
                  finish();
                  openAuth("register");
                }}
                className="h-12 w-full bg-white font-display text-base font-bold uppercase tracking-wider text-black hover:bg-brand hover:text-black"
              >
                Начать
              </Button>
            </motion.div>

            <motion.p
              variants={ctaChild}
              className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground"
            >
              Регистрация за 10 секунд — только ник и пароль. ЭЛО, уровень и
              место в Топ-100 появятся сразу.
            </motion.p>

            <motion.button
              variants={ctaChild}
              type="button"
              onClick={() => {
                finish();
                openAuth("login");
              }}
              className="mt-5 flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              У меня уже есть аккаунт
            </motion.button>
          </motion.div>

          {/* Точки прогресса */}
          <div className="relative z-[1] mt-auto flex items-center justify-center gap-2 pb-8">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                aria-hidden="true"
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === scene
                    ? "w-6 bg-white"
                    : i < scene
                      ? "w-1.5 bg-white/60"
                      : "w-1.5 border border-white/30"
                )}
              />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
