-- CreateTable
CREATE TABLE "User" (
    "chatId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("chatId")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "userChatId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priceMin" INTEGER,
    "priceMax" INTEGER,
    "district" TEXT,
    "roomsMin" DOUBLE PRECISION,
    "roomsMax" DOUBLE PRECISION,
    "areaMin" INTEGER,
    "areaMax" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "priceValue" INTEGER,
    "district" TEXT,
    "rooms" DOUBLE PRECISION,
    "area" INTEGER,
    "category" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pricePerM2" INTEGER,
    "floor" TEXT,
    "pubDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SentListing" (
    "id" TEXT NOT NULL,
    "userChatId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SentListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FailedListing" (
    "id" TEXT NOT NULL,
    "listingId" TEXT,
    "title" TEXT,
    "link" TEXT NOT NULL,
    "error" TEXT NOT NULL,
    "rawData" TEXT,
    "failureType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "additionalInfo" JSONB,

    CONSTRAINT "FailedListing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Subscription_userChatId_idx" ON "Subscription"("userChatId");

-- CreateIndex
CREATE UNIQUE INDEX "Listing_link_key" ON "Listing"("link");

-- CreateIndex
CREATE UNIQUE INDEX "SentListing_userChatId_listingId_key" ON "SentListing"("userChatId", "listingId");

-- CreateIndex
CREATE UNIQUE INDEX "FailedListing_link_key" ON "FailedListing"("link");

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userChatId_fkey" FOREIGN KEY ("userChatId") REFERENCES "User"("chatId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SentListing" ADD CONSTRAINT "SentListing_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SentListing" ADD CONSTRAINT "SentListing_userChatId_fkey" FOREIGN KEY ("userChatId") REFERENCES "User"("chatId") ON DELETE CASCADE ON UPDATE CASCADE;
