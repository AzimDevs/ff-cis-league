"use client";

export function Footer() {
  return (
    <footer className="site-footer mt-auto border-t border-border px-3 py-3 md:px-5 lg:px-7">
      <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          © 2026 FF CIS LEAGUE. Независимая платформа сообщества Free Fire. Не
          аффилирована с Garena.
        </p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/60">
          FFCL
        </p>
      </div>
    </footer>
  );
}
