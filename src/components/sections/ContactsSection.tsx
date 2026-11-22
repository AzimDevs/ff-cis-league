"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Check, Copy, Globe, Info, Mail, MessagesSquare, Send } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useContacts, useToastError } from "@/hooks/use-data";
import { CONTACT_LABELS } from "@/lib/defaults";
import type { DeveloperContacts } from "@/lib/types";

type ContactKey = keyof DeveloperContacts;

const CONTACT_ICONS: Record<ContactKey, LucideIcon> = {
  telegram: Send,
  discord: MessagesSquare,
  email: Mail,
  vk: Globe,
  note: Info,
};

function buildContactLink(key: ContactKey, raw: string): string | null {
  const value = raw.trim();
  switch (key) {
    case "telegram":
      return `https://t.me/${value.replace(/^@+/, "")}`;
    case "email":
      return `mailto:${value}`;
    case "vk":
      return /^https?:\/\//i.test(value) ? value : `https://${value}`;
    case "discord":
    case "note":
      return null;
  }
}

const VIEWPORT = { once: true, margin: "-60px" } as const;

export function ContactsSection() {
  const query = useContacts();
  const toastError = useToastError();
  const [copied, setCopied] = useState<ContactKey | null>(null);

  const contacts = query.data?.contacts;

  const entries = contacts
    ? CONTACT_LABELS.map((c) => ({ ...c, value: contacts[c.key].trim() })).filter(
        (c) => c.value.length > 0
      )
    : [];

  const note = contacts?.note.trim() ?? "";

  const handleCopy = async (key: ContactKey, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Скопировано");
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1600);
    } catch (error) {
      toastError(error, "Не удалось скопировать");
    }
  };

  return (
    <section
      aria-label="Контакты"
      className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10"
    >
      <SectionHeader
        title="Контакты"
        badge="Поддержка"
        subtitle="Контакт разработчика платформы. По вопросам сотрудничества, назначения стримеров и добавления гильдий — пиши напрямую."
      />

      {query.isError ? (
        <EmptyState
          icon={Mail}
          title="Не удалось загрузить контакты"
          description={(query.error as Error).message}
        />
      ) : query.isLoading || !contacts ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_LABELS.map((c) => (
            <div key={c.key} className="rounded-md border border-border bg-card p-4">
              <Skeleton className="h-10 w-10 rounded-md" />
              <Skeleton className="mt-4 h-3 w-16" />
              <Skeleton className="mt-2 h-4 w-32" />
              <Skeleton className="mt-4 h-8 w-28" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="mb-8 flex items-start gap-3 rounded-md border border-border bg-accent/50 p-4"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-white" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Все контакты задаются разработчиком в панели администратора и
              обновляются в реальном времени.
            </p>
          </motion.div>

          {entries.length === 0 ? (
            <EmptyState
              icon={Mail}
              title="Контакты ещё не настроены"
              description="Администратор ещё не добавил контактные данные. Загляни позже."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {entries.map((entry, i) => {
                const Icon = CONTACT_ICONS[entry.key];
                const link = buildContactLink(entry.key, entry.value);
                const isCopied = copied === entry.key;
                return (
                  <motion.div
                    key={entry.key}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT}
                    transition={{ duration: 0.3, delay: i * 0.06, ease: "easeOut" }}
                    whileHover={{ y: -2 }}
                    className="flex flex-col rounded-md border border-border bg-card p-4 transition-colors hover:border-border-strong hover:bg-accent"
                  >
                    <div className="flex items-center gap-3">
                      <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-white" />
                      <span className="section-title text-[10px]">{entry.label}</span>
                    </div>
                    <p className="mt-4 break-all text-sm font-semibold">{entry.value}</p>
                    <div className="mt-auto flex gap-2 pt-4">
                      {link && (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="border-border bg-transparent"
                        >
                          <a href={link} target="_blank" rel="noreferrer">
                            Открыть
                          </a>
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleCopy(entry.key, entry.value)}
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-white" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        {isCopied ? "Готово" : "Копировать"}
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {note && (
            <motion.blockquote
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="mt-6 rounded-md border-l-2 border-brand bg-brand/5 px-4 py-3 text-sm leading-relaxed text-muted-foreground"
            >
              {note}
            </motion.blockquote>
          )}
        </>
      )}
    </section>
  );
}
