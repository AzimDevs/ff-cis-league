-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'PLAYER',
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "elo" INTEGER NOT NULL DEFAULT 800,
    "winStreak" INTEGER NOT NULL DEFAULT 0,
    "headshots" INTEGER NOT NULL DEFAULT 0,
    "platform" TEXT,
    "avatarUrl" TEXT,
    "hasAvatar" BOOLEAN NOT NULL DEFAULT false,
    "avatarUpdatedAt" TIMESTAMP(3),
    "bannerUrl" TEXT,
    "bannerUpdatedAt" TIMESTAMP(3),
    "widgetToken" TEXT,
    "widgetCfg" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "guildId" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Guild" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Guild_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Zaruba" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'live',
    "format" INTEGER NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 1,
    "scoreA" INTEGER NOT NULL DEFAULT 0,
    "scoreB" INTEGER NOT NULL DEFAULT 0,
    "guildAId" TEXT NOT NULL,
    "guildBId" TEXT NOT NULL,
    "winnerGuildId" TEXT,
    "roomStage" INTEGER NOT NULL DEFAULT 1,
    "roomPlayerAId" TEXT,
    "roomPlayerBId" TEXT,
    "roomScoreA" INTEGER NOT NULL DEFAULT 0,
    "roomScoreB" INTEGER NOT NULL DEFAULT 0,
    "roomHsA" INTEGER NOT NULL DEFAULT 0,
    "roomHsB" INTEGER NOT NULL DEFAULT 0,
    "roomOpenedAt" TIMESTAMP(3),
    "widgetAccent" TEXT NOT NULL DEFAULT '#FFDD00',
    "widgetBg" TEXT NOT NULL DEFAULT '#000000',
    "widgetScale" DOUBLE PRECISION NOT NULL DEFAULT 1.25,
    "widgetLayout" TEXT,
    "streamUrl" TEXT,
    "streamerId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Zaruba_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZarubaRoom" (
    "id" TEXT NOT NULL,
    "zarubaId" TEXT NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 1,
    "playerAId" TEXT NOT NULL,
    "playerBId" TEXT NOT NULL,
    "scoreA" INTEGER NOT NULL DEFAULT 0,
    "scoreB" INTEGER NOT NULL DEFAULT 0,
    "hsA" INTEGER NOT NULL DEFAULT 0,
    "hsB" INTEGER NOT NULL DEFAULT 0,
    "winnerSide" TEXT NOT NULL,
    "tpPlayerId" TEXT,
    "tpReason" TEXT,
    "matchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ZarubaRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZarubaPlayer" (
    "id" TEXT NOT NULL,
    "zarubaId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "side" TEXT NOT NULL,
    "playedStage" INTEGER NOT NULL DEFAULT 0,
    "roomsWon" INTEGER NOT NULL DEFAULT 0,
    "roomsLost" INTEGER NOT NULL DEFAULT 0,
    "tpCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ZarubaPlayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Streamer" (
    "id" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "youtubeUrl" TEXT NOT NULL,
    "channelId" TEXT,
    "channelTitle" TEXT,
    "subscriberCount" INTEGER,
    "isLive" BOOLEAN NOT NULL DEFAULT false,
    "liveTitle" TEXT,
    "thumbnailUrl" TEXT,
    "liveVideoId" TEXT,
    "latestStreamTitle" TEXT,
    "latestStreamVideoId" TEXT,
    "contactType" TEXT,
    "contactValue" TEXT,
    "effect" TEXT,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT,

    CONSTRAINT "Streamer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "News" (
    "id" TEXT NOT NULL,
    "tag" TEXT NOT NULL DEFAULT 'NEWS',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "News_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL,
    "winnerId" TEXT NOT NULL,
    "loserId" TEXT NOT NULL,
    "winnerScore" INTEGER NOT NULL,
    "loserScore" INTEGER NOT NULL,
    "eloDelta" INTEGER NOT NULL,
    "map" TEXT,
    "mode" TEXT,
    "winnerStreakBefore" INTEGER NOT NULL DEFAULT 0,
    "loserStreakBefore" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_nickname_key" ON "User"("nickname");

-- CreateIndex
CREATE UNIQUE INDEX "User_widgetToken_key" ON "User"("widgetToken");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Guild_name_key" ON "Guild"("name");

-- CreateIndex
CREATE INDEX "Zaruba_status_idx" ON "Zaruba"("status");

-- CreateIndex
CREATE INDEX "ZarubaRoom_zarubaId_createdAt_idx" ON "ZarubaRoom"("zarubaId", "createdAt");

-- CreateIndex
CREATE INDEX "ZarubaPlayer_zarubaId_idx" ON "ZarubaPlayer"("zarubaId");

-- CreateIndex
CREATE UNIQUE INDEX "ZarubaPlayer_zarubaId_userId_key" ON "ZarubaPlayer"("zarubaId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Streamer_userId_key" ON "Streamer"("userId");

-- CreateIndex
CREATE INDEX "Match_createdAt_idx" ON "Match"("createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zaruba" ADD CONSTRAINT "Zaruba_guildAId_fkey" FOREIGN KEY ("guildAId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zaruba" ADD CONSTRAINT "Zaruba_guildBId_fkey" FOREIGN KEY ("guildBId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Zaruba" ADD CONSTRAINT "Zaruba_streamerId_fkey" FOREIGN KEY ("streamerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZarubaRoom" ADD CONSTRAINT "ZarubaRoom_zarubaId_fkey" FOREIGN KEY ("zarubaId") REFERENCES "Zaruba"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZarubaRoom" ADD CONSTRAINT "ZarubaRoom_playerAId_fkey" FOREIGN KEY ("playerAId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZarubaRoom" ADD CONSTRAINT "ZarubaRoom_playerBId_fkey" FOREIGN KEY ("playerBId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZarubaPlayer" ADD CONSTRAINT "ZarubaPlayer_zarubaId_fkey" FOREIGN KEY ("zarubaId") REFERENCES "Zaruba"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZarubaPlayer" ADD CONSTRAINT "ZarubaPlayer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Streamer" ADD CONSTRAINT "Streamer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_loserId_fkey" FOREIGN KEY ("loserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
