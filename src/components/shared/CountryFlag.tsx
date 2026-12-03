import { cn } from "@/lib/utils";
import { getCountry } from "@/lib/countries";

/**
 * Флаг страны игрока: emoji с тултипом-названием.
 * Если страна не указана — нейтральный «без флага» знак (как в FACEIT-топе).
 */
export function CountryFlag({
  code,
  withName = false,
  className,
}: {
  code: string | null | undefined;
  /** Показать название рядом с флагом (для карточек профиля). */
  withName?: boolean;
  className?: string;
}) {
  const country = getCountry(code);
  if (!country) {
    return (
      <span
        aria-label="Страна не указана"
        title="Страна не указана"
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center text-[13px] leading-none",
          className
        )}
      >
        🌐
      </span>
    );
  }
  return (
    <span
      aria-label={`Страна: ${country.name}`}
      title={country.name}
      className={cn(
        "inline-flex shrink-0 select-none items-center gap-1.5 text-[13px] leading-none",
        className
      )}
    >
      <span className="text-[15px] leading-none">{country.flag}</span>
      {withName && (
        <span className="text-[12px] text-secondary">{country.name}</span>
      )}
    </span>
  );
}
