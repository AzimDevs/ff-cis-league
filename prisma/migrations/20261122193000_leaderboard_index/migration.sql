-- CreateIndex
CREATE INDEX "User_elo_wins_winStreak_nickname_idx"
ON "User"("elo" DESC, "wins" DESC, "winStreak" DESC, "nickname" ASC);
