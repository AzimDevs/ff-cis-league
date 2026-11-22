"use client";

import { ArrowRight, Newspaper } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewsTagBadge, TimeAgo } from "@/components/shared/NewsTagBadge";
import { Widget } from "@/components/shared/Widget";
import { Button } from "@/components/ui/button";
import { useNews } from "@/hooks/use-data";
import type { NewsCard } from "@/lib/types";

function NewsRow({ item }: { item: NewsCard }) {
  return (
    <article className="row-hover flex items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0">
      <NewsTagBadge tag={item.tag} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-[13px] font-bold uppercase tracking-wide">
          {item.title}
        </h3>
        <p className="truncate text-xs text-muted-foreground">{item.body}</p>
      </div>
      <TimeAgo iso={item.createdAt} className="shrink-0" />
    </article>
  );
}

export function NewsFeed({
  className,
  limit = 5,
  onViewAll,
}: {
  className?: string;
  limit?: number;
  onViewAll?: () => void;
}) {
  const { data, isLoading } = useNews(limit);
  const news = data?.news.slice(0, limit) ?? [];

  return (
    <Widget
      title="Новости платформы"
      className={className}
      action={
        onViewAll ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onViewAll}
            className="h-7 px-2 text-[10px] uppercase tracking-wider"
          >
            Все новости
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Button>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="space-y-0" role="status" aria-live="polite">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-14 items-center gap-3 px-4">
              <div className="h-5 w-16 animate-pulse rounded bg-accent" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-accent" />
            </div>
          ))}
        </div>
      ) : news.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="Лента пуста"
          description="Стримеры и администраторы публикуют здесь новости и анонсы."
          className="border-0"
        />
      ) : (
        news.map((item) => <NewsRow key={item.id} item={item} />)
      )}
    </Widget>
  );
}
