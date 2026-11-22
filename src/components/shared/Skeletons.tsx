"use client";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-md border border-border bg-card p-4", className)}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Skeleton className="h-12 rounded" />
        <Skeleton className="h-12 rounded" />
        <Skeleton className="h-12 rounded" />
      </div>
    </div>
  );
}

export function RowSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-11 items-center gap-3 border-b border-border px-4 last:border-b-0",
        className
      )}
    >
      <Skeleton className="h-4 w-5" />
      <Skeleton className="h-7 w-7 rounded" />
      <Skeleton className="h-8 w-8 rounded-full" />
      <Skeleton className="h-3.5 w-32" />
      <div className="ml-auto flex gap-3">
        <Skeleton className="h-3.5 w-10" />
        <Skeleton className="h-3.5 w-10" />
        <Skeleton className="h-3.5 w-10" />
      </div>
    </div>
  );
}
