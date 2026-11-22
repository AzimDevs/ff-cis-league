"use client";

import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { Footer } from "@/components/layout/Footer";
import { HomeSection } from "@/components/sections/HomeSection";
import { AuthModal } from "@/components/shared/AuthModal";
import { IntroOverlay } from "@/components/shared/IntroOverlay";
import { InitialPageLoading } from "@/components/shared/InitialPageLoading";
import { PageLoading } from "@/components/shared/PageLoading";
import { useUiStore } from "@/store/ui-store";

function SectionLoading() {
  return <PageLoading fullScreen={false} label="Открываем раздел" />;
}

const MatchesSection = dynamic(
  () => import("@/components/sections/MatchesSection").then((m) => m.MatchesSection),
  { loading: SectionLoading },
);
const NewsSection = dynamic(
  () => import("@/components/sections/NewsSection").then((m) => m.NewsSection),
  { loading: SectionLoading },
);
const ZarubaManageSection = dynamic(
  () =>
    import("@/components/sections/ZarubaManageSection").then(
      (m) => m.ZarubaManageSection,
    ),
  { loading: SectionLoading },
);
const LeaderboardSection = dynamic(
  () =>
    import("@/components/sections/LeaderboardSection").then(
      (m) => m.LeaderboardSection,
    ),
  { loading: SectionLoading },
);
const GuildsSection = dynamic(
  () => import("@/components/sections/GuildsSection").then((m) => m.GuildsSection),
  { loading: SectionLoading },
);
const StreamersSection = dynamic(
  () =>
    import("@/components/sections/StreamersSection").then(
      (m) => m.StreamersSection,
    ),
  { loading: SectionLoading },
);
const ShopSection = dynamic(
  () => import("@/components/sections/ShopSection").then((m) => m.ShopSection),
  { loading: SectionLoading },
);
const ProfileSettingsSection = dynamic(
  () =>
    import("@/components/sections/ProfileSettingsSection").then(
      (m) => m.ProfileSettingsSection,
    ),
  { loading: SectionLoading },
);
const ProfileSection = dynamic(
  () => import("@/components/sections/ProfileSection").then((m) => m.ProfileSection),
  { loading: SectionLoading },
);
const ContactsSection = dynamic(
  () => import("@/components/sections/ContactsSection").then((m) => m.ContactsSection),
  { loading: SectionLoading },
);
const AdminPanel = dynamic(
  () => import("@/components/shared/AdminPanel").then((m) => m.AdminPanel),
  { loading: () => null },
);

export default function Page() {
  const section = useUiStore((s) => s.section);
  const setSection = useUiStore((s) => s.setSection);
  const adminOpen = useUiStore((s) => s.adminOpen);

  return (
    <div className="min-h-screen bg-background lg:h-dvh lg:overflow-hidden">
      <Sidebar />

      <div className="flex min-h-screen flex-col lg:h-full lg:min-h-0 lg:pl-60">
        <Topbar />

        <main
          id="main"
          className={`mx-auto w-full max-w-[1600px] flex-1 px-3 py-3 md:px-4 lg:min-h-0 ${
            section === "home" ? "lg:overflow-hidden" : "lg:overflow-y-auto"
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={section}
              className={section === "home" ? "h-full min-h-0" : undefined}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {section === "home" && <HomeSection onNavigate={setSection} />}
              {section === "news" && <NewsSection />}
              {section === "matches" && <MatchesSection />}
              {section === "zarubaAdmin" && <ZarubaManageSection />}
              {section === "leaderboard" && <LeaderboardSection />}
              {section === "guilds" && <GuildsSection />}
              {section === "streamers" && <StreamersSection />}
              {section === "shop" && <ShopSection />}
              {section === "profileSettings" && <ProfileSettingsSection />}
              {section === "profile" && <ProfileSection />}
              {section === "contacts" && <ContactsSection />}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer />
      </div>

      <IntroOverlay />
      <AuthModal />
      {adminOpen && <AdminPanel />}
      <InitialPageLoading />
    </div>
  );
}
