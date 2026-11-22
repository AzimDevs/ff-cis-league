"use client";

import { useState, type FormEvent } from "react";
import { Newspaper, Send } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewsTagBadge, NEWS_TAG_OPTIONS, TimeAgo } from "@/components/shared/NewsTagBadge";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCreateNews, useMe, useNews, useToastError } from "@/hooks/use-data";
import type { NewsCard, NewsTag } from "@/lib/types";

function NewsPost({ item }: { item: NewsCard }) {
  return (
    <article className="rounded-md border border-border bg-card p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <NewsTagBadge tag={item.tag} />
        <TimeAgo iso={item.createdAt} />
      </header>
      <h2 className="mt-3 font-display text-base font-bold uppercase tracking-wide">
        {item.title}
      </h2>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
        {item.body}
      </p>
    </article>
  );
}

export function NewsSection() {
  const { data: user } = useMe();
  const { data, isLoading, isError, error } = useNews(100);
  const createNews = useCreateNews();
  const toastError = useToastError();
  const [tag, setTag] = useState<NewsTag>("NEWS");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const canPublish = user?.role === "ADMIN" || user?.role === "STREAMER";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createNews.mutate(
      { tag, title: title.trim(), body: body.trim() },
      {
        onSuccess: () => {
          setTitle("");
          setBody("");
          setTag("NEWS");
          toast.success("Публикация добавлена");
        },
        onError: (e) => toastError(e, "Не удалось опубликовать новость"),
      },
    );
  }

  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <SectionHeader title="Новости" badge="Лента" />

      {canPublish && (
        <form
          onSubmit={submit}
          className="space-y-4 rounded-md border border-border bg-card p-4"
        >
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Newspaper className="h-4 w-4 text-white" aria-hidden="true" />
            <h2 className="section-title">Новая публикация</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <div className="space-y-1.5">
              <Label htmlFor="news-title">Заголовок</Label>
              <Input
                id="news-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Заголовок публикации"
                minLength={3}
                maxLength={80}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="news-tag">Категория</Label>
              <Select value={tag} onValueChange={(value) => setTag(value as NewsTag)}>
                <SelectTrigger id="news-tag" aria-label="Категория публикации" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NEWS_TAG_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="news-body">Текст</Label>
            <Textarea
              id="news-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Расскажи о событии"
              minLength={3}
              maxLength={300}
              rows={4}
              required
            />
            <p className="text-right text-[10px] text-muted-foreground">
              {body.length}/300
            </p>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={
                createNews.isPending ||
                title.trim().length < 3 ||
                body.trim().length < 3
              }
              className="font-display text-xs font-bold uppercase tracking-wider"
            >
              <Send aria-hidden="true" />
              {createNews.isPending ? "Публикуем…" : "Опубликовать"}
            </Button>
          </div>
        </form>
      )}

      {isError ? (
        <EmptyState
          icon={Newspaper}
          title="Не удалось загрузить новости"
          description={error instanceof Error ? error.message : "Попробуйте обновить страницу."}
        />
      ) : isLoading ? (
        <div className="space-y-3" role="status" aria-label="Загрузка новостей">
          {[0, 1, 2].map((item) => (
            <div key={item} className="space-y-3 rounded-md border border-border bg-card p-4">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ))}
        </div>
      ) : data?.news.length ? (
        <div className="space-y-3">
          {data.news.map((item) => (
            <NewsPost key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Newspaper}
          title="Публикаций пока нет"
          description="Новые новости и анонсы появятся здесь."
        />
      )}
    </section>
  );
}
