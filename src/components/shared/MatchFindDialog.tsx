"use client";

import { Contact, Info, Radio, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUiStore } from "@/store/ui-store";

const STEPS = [
  {
    icon: Swords,
    title: "Вступи в гильдию",
    text: "Заруба — гильдия против гильдии: 4×4, 6×6, 8×8, 10×10, 12×12 или 16×16. Найди команду в разделе «Гильдии» или создай свою.",
  },
  {
    icon: Radio,
    title: "Дождись зарубы",
    text: "Стримеры и администраторы создают зарубы и открывают комнаты. Следи за блоком «Стримеры в эфире» и заходи на трансляцию.",
  },
  {
    icon: Contact,
    title: "Сыграй комнату",
    text: "В комнате ты играешь 1-на-1 с соперником из другой гильдии до 4 побед раундов. Победа приносит гильдии очко и поднимает твой ЭЛО.",
  },
];

export function MatchFindDialog() {
  const open = useUiStore((s) => s.findMatchOpen);
  const close = useUiStore((s) => s.closeFindMatch);
  const setSection = useUiStore((s) => s.setSection);

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? close() : null)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-wide">
            Как играть
          </DialogTitle>
          <DialogDescription>
            Путь на платформе один — ЗАРУБА: как попасть в состав и начать набирать ЭЛО
          </DialogDescription>
        </DialogHeader>

        <ol className="space-y-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="flex items-start gap-3 rounded-md border border-border bg-accent/50 p-3"
            >
              <step.icon aria-hidden="true" className="h-5 w-5 shrink-0 text-white" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-brand tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-sm font-bold uppercase tracking-wide">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {step.text}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Результаты комнат пишутся в БД и мгновенно влияют на ЭЛО.
          </p>
          <Button
            onClick={() => {
              close();
              setSection("contacts");
            }}
            className="h-9 bg-brand text-[12px] font-bold uppercase tracking-wider text-black hover:bg-brand-strong"
          >
            Контакты
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
