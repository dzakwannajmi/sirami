"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"

import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { supabase } from "@/lib/supabase/client"
import { useRouter } from "@/lib/i18n/navigation"

// Supabase Auth's password provider requires an email, but this is a
// single-admin dashboard (see CLAUDE.md section 2: one login "if
// needed at all", no multi-user roles), so the form asks for a plain
// "username" instead. A bare username like "admin" is mapped to
// "admin@sirami.local" here; a value that already looks like an email
// is passed through unchanged. This keeps the UI simple without a
// custom accounts table, per the "use Supabase Auth as-is" guardrail.
function toAdminEmail(usernameOrEmail: string): string {
  const trimmed = usernameOrEmail.trim().toLowerCase()
  return trimmed.includes("@") ? trimmed : `${trimmed}@sirami.local`
}

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const t = useTranslations("login")
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const username = String(formData.get("username") ?? "")
    const password = String(formData.get("password") ?? "")

    setIsSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: toAdminEmail(username),
      password,
    })
    setIsSubmitting(false)

    if (error) {
      toast.error(t("error"))
      return
    }

    router.replace("/")
    router.refresh()
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="username">{t("username")}</FieldLabel>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  disabled={isSubmitting}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                />
              </Field>
              <Field>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? t("submitting") : t("submit")}
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
