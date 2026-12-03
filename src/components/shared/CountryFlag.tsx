import { Globe2, UsersRound } from "lucide-react";
import {
  AM,
  AZ,
  BR,
  BY,
  CA,
  DE,
  EE,
  EG,
  GE,
  ID,
  IN,
  KG,
  KZ,
  LT,
  LV,
  MA,
  MD,
  PH,
  PK,
  PL,
  RU,
  TH,
  TJ,
  TM,
  TR,
  UA,
  US,
  UZ,
  VN,
} from "country-flag-icons/react/3x2";
import { cn } from "@/lib/utils";
import { getCountry } from "@/lib/countries";

const FLAG_COMPONENTS: Partial<Record<string, typeof RU>> = {
  ru: RU,
  ua: UA,
  by: BY,
  kz: KZ,
  uz: UZ,
  kg: KG,
  tj: TJ,
  tm: TM,
  az: AZ,
  am: AM,
  ge: GE,
  md: MD,
  id: ID,
  br: BR,
  tr: TR,
  th: TH,
  vn: VN,
  ph: PH,
  in: IN,
  pk: PK,
  eg: EG,
  ma: MA,
  us: US,
  ca: CA,
  de: DE,
  pl: PL,
  lv: LV,
  lt: LT,
  ee: EE,
};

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
  const Flag = country ? FLAG_COMPONENTS[country.code] : undefined;

  if (!country || !Flag) {
    const EmptyIcon = country?.code === "other" ? Globe2 : UsersRound;
    return (
      <span
        role="img"
        aria-label={country ? `Страна: ${country.name}` : "Страна не указана"}
        title={country?.name ?? "Страна не указана"}
        className={cn(
          "inline-flex shrink-0 select-none items-center gap-1.5 text-[13px] leading-none",
          className
        )}
      >
        <EmptyIcon aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
        {withName && country && (
          <span className="text-[12px] text-muted-foreground">{country.name}</span>
        )}
      </span>
    );
  }
  return (
    <span
      aria-label={`Страна: ${country.name}`}
      title={country.name}
      className={cn(
        "inline-flex shrink-0 select-none items-center gap-1.5 leading-none",
        className
      )}
    >
      <Flag aria-hidden="true" focusable="false" className="h-[11px] w-4 rounded-[2px]" />
      {withName && (
        <span className="text-[12px] text-muted-foreground">{country.name}</span>
      )}
    </span>
  );
}
