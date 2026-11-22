export const PROFILE_BANNERS = [
  { src: "/profile-banners/3752-anime.gif", label: "Аниме · ночь" },
  { src: "/profile-banners/4742-grass.gif", label: "Зелёный горизонт" },
  { src: "/profile-banners/8549-junichi-x-deusa.png", label: "Аниме · дуэт" },
  { src: "/profile-banners/dotted-hands-projects-folder-2.webp", label: "Цифровой мир" },
  { src: "/profile-banners/horseback-duo.webp", label: "Дуэль всадников" },
  { src: "/profile-banners/monochrome-anime-male-suit-x-background.webp", label: "Монохром" },
  { src: "/profile-banners/pink-cherry-blossoms-sakura-pastel.webp", label: "Сакура" },
  { src: "/profile-banners/green-leaves.webp", label: "Зелёные листья" },
  { src: "/profile-banners/blue-sakura.webp", label: "Сакура · ночь" },
  { src: "/profile-banners/anime-night.webp", label: "Аниме · ночь" },
  { src: "/profile-banners/moonlit-sky.webp", label: "Лунная ночь" },
  { src: "/profile-banners/gothic-castle.webp", label: "Готический замок" },
  { src: "/profile-banners/minecraft-grove.webp", label: "Minecraft" },
  { src: "/profile-banners/black-cat.webp", label: "Чёрный кот" },
  { src: "/profile-banners/night-drift.webp", label: "Дрифт · ночь" },
  { src: "/profile-banners/purple-field.webp", label: "Лиловое поле" },
  { src: "/profile-banners/black-stars.webp", label: "Звёзды" },
  { src: "/profile-banners/eren-ocean.webp", label: "Океан · аниме" },
  { src: "/profile-banners/underwater-anime.webp", label: "Под водой" },
  { src: "/profile-banners/desert-drive.webp", label: "Дорога · закат" },
  { src: "/profile-banners/deep-dive.webp", label: "Глубина" },
  { src: "/profile-banners/pink-sakura.webp", label: "Розовая сакура" },
  { src: "/profile-banners/white-tree.webp", label: "Белое дерево" },
  { src: "/profile-banners/purple-anime.webp", label: "Фиолетовый стиль" },
  { src: "/profile-banners/surprised-reaction.webp", label: "Реакция" },
  { src: "/profile-banners/anime-gaze.webp", label: "Аниме · взгляд" },
  { src: "/profile-banners/night-smoke-drift.webp", label: "Дрифт · дым" },
  { src: "/profile-banners/anime-sakura.webp", label: "Сакура · аниме" },
  { src: "/profile-banners/city-cars-night.webp", label: "Город · ночь" },
  { src: "/profile-banners/night-street-drift.webp", label: "Ночной заезд" },
] as const;

export function isProfileBanner(value: unknown): value is string {
  return (
    typeof value === "string" &&
    PROFILE_BANNERS.some((banner) => banner.src === value)
  );
}
