"use client"

import { useTranslations } from "next-intl"

import { ProfileCard } from "@/components/profile-card/ProfileCard"

export default function TeamPage() {
  const t = useTranslations("team")

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="px-4 lg:px-6">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-muted-foreground text-sm">{t("note")}</p>
      </div>
      <div className="flex justify-center px-4 lg:px-6">
        <div className="w-full max-w-xs">
          <ProfileCard name="Muhammad Dzakwan Najmi" showUserInfo={false} />
        </div>
      </div>
    </div>
  )
}
