export function ProfileBanner({
  src,
  className = "",
  asBackground = false,
}: {
  src: string;
  className?: string;
  asBackground?: boolean;
}) {
  return (
    <div
      className={`${asBackground ? "relative w-full" : "relative border-b border-border"} isolate overflow-hidden bg-[#090B0E] ${className}`}
      style={{
        background:
          "radial-gradient(ellipse at center, #1a1d22 0%, #090b0e 74%)",
      }}
    >
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className={
          asBackground
            ? "relative z-10 block h-auto w-full object-contain object-center"
            : "relative z-10 h-full w-full object-contain object-center"
        }
      />
      {asBackground && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/80 via-black/15 to-black/65"
        />
      )}
    </div>
  );
}
