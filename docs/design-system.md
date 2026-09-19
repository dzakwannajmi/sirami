---
version: alpha
name: Sirami (Supabase-inspired)
description: "Sirami's dashboard design language, adapted from supabase.com's product/marketing site. Replaces the earlier Anthropic-inspired monochrome system in Fase 5, per the project owner's request to move to a more 'modern software product' look."
sourceUrl: "https://supabase.com"
supersedes: "Anthropic-inspired system (see git history for the previous version of this file)"

colors:
  brand: "#3ecf8e"
  brand-deep: "#24b47e"
  ink: "#171717"
  ink-secondary: "#212121"
  ink-mute: "#707070"
  ink-mute-2: "#9a9a9a"
  ink-faint: "#b2b2b2"
  on-brand: "#171717"
  canvas: "#ffffff"
  canvas-soft: "#fafafa"
  hairline: "#dfdfdf"
  hairline-strong: "#c7c7c7"
  hairline-cool: "#ededed"

typography:
  heading-lg:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 1.2
  heading-md:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.4
  body-md:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  button-md:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.0
  caption:
    fontFamily: "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  code:
    fontFamily: "ui-monospace, Menlo, Monaco, Consolas, 'Liberation Mono', monospace"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5

rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  huge: 64px
---

## Overview

This is an adapted, dashboard-scoped interpretation of supabase.com's design language, not a full copy of the marketing site's system. Supabase's actual site defines a lot that has no equivalent in a small IoT dashboard (hero display type up to 64px, pricing tiers, a public footer, composited product screenshots). This document only keeps what Sirami actually implements, so it does not go stale the way the previous Anthropic-derived doc did (that one described tokens that were never wired into the code at all -- see the Fase 5 notes in docs/progress/project-status.md).

The core idea carried over from Supabase: a near-white canvas (`canvas-soft` `#fafafa` for the page, `canvas` `#ffffff` for cards), near-black `ink` (`#171717`) for text, light "hairline" borders (`#dfdfdf`) instead of heavy near-black outlines, and exactly ONE accent color, emerald (`#3ecf8e`), used sparingly.

## Colors

- **Brand** (`#3ecf8e`): the only accent color in the system. Scoped to the primary button variant only (see `apps/web/src/components/ui/button.tsx`), not the shared `primary` token, so it never leaks into the sidebar's active-item highlight, focus rings, or status badges. Text on top of it stays near-black (`on-brand` `#171717`), matching Supabase's own quirk of reading the green button as "lit" rather than as a colored chip.
- **Brand Deep** (`#24b47e`): hover/pressed state for the brand button.
- **Ink** (`#171717`) / **Ink Secondary** (`#212121`) / **Ink Mute** (`#707070`) / **Ink Mute 2** (`#9a9a9a`) / **Ink Faint** (`#b2b2b2`): text hierarchy, darkest to lightest.
- **Canvas** (`#ffffff`): card and popover surfaces.
- **Canvas Soft** (`#fafafa`): page background, sidebar background.
- **Hairline** (`#dfdfdf`) / **Hairline Strong** (`#c7c7c7`) / **Hairline Cool** (`#ededed`): border and subtle-fill grays.

Status colors (soil dry, device offline) keep the muted red `--destructive` token from the previous Fase 5 decision, unchanged by this redesign. The project owner explicitly chose NOT to extend the emerald accent to "good"/"online" status badges, even though it would fit thematically (healthy plant = green), specifically to keep emerald rare per Supabase's own principle ("one filled green button per view").

## Typography

Supabase's actual typeface is Circular, a proprietary font by Lineto. Sirami uses **Inter** (open-source, via `next/font/google`) as the closest geometric humanist substitute, per Supabase's own documented fallback recommendation. Headings and buttons render at weight 500 (never uppercase, unlike the previous system's console-style tracked-out caps). Code uses the system monospace stack, unchanged from before.

Supabase's display tier (28-64px, tight negative letter-spacing, for marketing hero copy) is not implemented here: Sirami has no marketing/hero page, only dashboard card and page headings, which use `heading-lg` (22px) and `heading-md` (18px).

## Shape

Buttons: 6px radius (`rounded-sm` in Tailwind, via `--radius-sm`). Badges/status pills: fully rounded (`rounded-full`), matching Supabase's pill-tag pattern, since they are point-in-time status indicators. Cards: 12px radius (`rounded-lg`). Inputs and select triggers: 6-8px, boxed with a full hairline border (not the previous underline-only input style).

## Elevation

| Level | Treatment | Use |
|---|---|---|
| 0 | Hairline border only | Default cards |
| 1 | `box-shadow: 0 1px 3px rgba(0,0,0,0.06)` | Subtle card lift (current default, `shadow-sm` in Tailwind) |
| 2 | `box-shadow: 0 8px 24px rgba(0,0,0,0.08)` | Not currently used (no floating/overlay surfaces beyond dropdowns) |

## Components actually wired in Sirami

- **Button** (`ui/button.tsx`): default variant uses the emerald brand fill with near-black text; outline/secondary/ghost/destructive/link variants keep their previous logic, just picking up the new hairline border color and non-uppercase text.
- **Badge** (`ui/badge.tsx`): now a filled pill (background + padding), not bare text. `outline` variant (used for "good"/"online" states) is a neutral gray pill, `destructive` (used for "dry"/"offline") is a light red pill, matching the CTA-only green scope above.
- **Card** (`ui/card.tsx`): `rounded-lg`, title dropped the uppercase serif treatment in favor of Inter at weight 500.
- **Input / Select** (`ui/input.tsx`, `ui/select.tsx`): boxed style (border on all sides) instead of the previous bottom-border-only underline look.
- **Toggle / ToggleGroup** (`ui/toggle.tsx`, `ui/toggle-group.tsx`): used for the sensor-history chart's time range picker, same radius/casing treatment as buttons.
- **Sidebar** (`ui/sidebar.tsx`): nav item hover/active highlight is now `rounded-md` instead of square; the desktop "inset" content panel is `rounded-xl` for a floating-card feel.
- **Tooltip** (`ui/tooltip.tsx`): collapsed-sidebar icon tooltips are `rounded-md` instead of square.

## Components NOT touched by this redesign

`checkbox.tsx`, `dropdown-menu.tsx`, and `drawer.tsx` are used only by `DataTable`, which is still mock/dummy data and not part of any phase's Fitur Wajib (see docs/progress/project-status.md). Restyling components that only serve a component whose fate is undecided would be wasted effort, so they were deliberately left on the old square/uppercase styling. If `DataTable` becomes a real feature later, these should get the same treatment then.

## Do's and Don'ts

### Do
- Reserve emerald for the primary button fill. It should appear at most once or twice per screen.
- Use hairline borders (`#dfdfdf`), not near-black, for card and input outlines.
- Keep button and label text in normal case at weight 500.

### Don't
- Don't use emerald for status badges, even semantically-fitting ones ("good", "online"). That was an explicit, discussed decision, not an oversight.
- Don't reintroduce uppercase/tracked-out text on new components without checking this file first, since it was a deliberate system-wide change, not a per-component style.
- Don't assume every `ui/*.tsx` file was migrated. Check the "not touched" list above before assuming a component follows this system.
