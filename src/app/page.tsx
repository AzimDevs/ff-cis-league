"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { Footer } from "@/components/layout/Footer";
import { HomeSection } from "@/components/sections/HomeSection";
import { MatchesSection } from "@/components/sections/MatchesSection";
import { ZarubaManageSection } from "@/components/sections/ZarubaManageSection";
import { LeaderboardSection } from "@/components/sections/LeaderboardSection";
import { GuildsSection } from "@/components/sections/GuildsSection";
import { StreamersSection } from "@/components/sections/StreamersSection";
import { ShopSection } from "@/components/sections/ShopSection";
import { ProfileSettingsSection } from "@/components/sections/ProfileSettingsSection";
import { ProfileSection } from "@/components/sections/ProfileSection";
import { ContactsSection } from "@/components/sections/ContactsSection";
import { AuthModal } from "@/components/shared/AuthModal";
import { AdminPanel } from "@/components/shared/AdminPanel";
import { IntroOverlay } from "@/components/shared/IntroOverlay";
import { useUiStore } from "@/store/ui-store";

export default function Page() {
  const section = useUiStore((s) => s.section);
  const setSection = useUiStore((s) => s.setSection);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <div className="flex min-h-screen flex-col lg:pl-60">
        <Topbar />

        <main id="main" className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-3 md:px-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {section === "home" && <HomeSection onNavigate={setSection} />}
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
      <AdminPanel />
    </div>
  );
}
