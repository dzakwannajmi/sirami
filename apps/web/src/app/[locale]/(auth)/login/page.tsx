"use client"

import { SproutIcon } from "lucide-react"

import { LoginForm } from "@/components/login-form"
import { LanguageSwitcher } from "@/components/layout/languageSwitcher"
import { Link } from "@/lib/i18n/navigation"

export default function LoginPage() {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="absolute right-4 top-4 md:right-6 md:top-6">
        <LanguageSwitcher />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 self-center font-medium">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <SproutIcon className="size-4" />
          </div>
          Sirami
        </Link>
        <LoginForm />
      </div>
    </div>
  )
}
