---
version: 2.0
name: Viễn Thông 88 (VT88)
description: Mobile-first telecom & IoT hardware Zalo Mini App design system aligned with Figma file "Viên Thông 88". Built on clean slate-tinted canvas (#F4F7FB), pure white elevated cards (#FFFFFF), VT88 Blue (#0754BF / #073775) as primary trust color, Accent Orange (#F97916) for key quick-action callouts, and Be Vietnam Pro typography.

colors:
  brand: "#0754BF"
  brand-strong: "#073775"
  brand-soft: "#E7F2FF"
  sky: "#08A9ED"
  accent: "#F97916"
  accent-soft: "#FFF1E4"
  accent-dark: "#8C3707"
  ink: "#102747"
  body: "#344860"
  muted: "#53647C"
  muted-soft: "#7B8CA3"
  hairline: "#CBD8E7"
  hairline-soft: "#E2EAF4"
  border-strong: "#9EB3CC"
  canvas: "#F4F7FB"
  surface: "#FFFFFF"
  surface-subtle: "#E9EFF6"
  success-bg: "#E4F5EB"
  success-text: "#15613C"
  warning-bg: "#FFF1E4"
  warning-text: "#8C3707"
  error-bg: "#FDEBEA"
  error-text: "#A6262F"
  info-bg: "#E7F2FF"
  info-text: "#073775"

typography:
  fontFamily: "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  display: "46px / 54px / 700 / -1.4px"
  h1: "28px / 36px / 700 / -0.45px"
  h2: "20px / 28px / 700 / -0.2px"
  title: "16px / 24px / 600"
  body: "14px / 22px / 400"
  label: "14px / 20px / 600"
  small: "12px / 18px / 400"
  micro: "11px / 16px / 600"
  price: "20px / 28px / 700 / -0.2px"

rounded:
  none: 0px
  xs: 4px
  sm: 8px
  card: 16px
  sheet-inner: 20px
  sheet-top: 24px
  full: 9999px

spacing:
  base-scale: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64]

elevation:
  card: "0 1px 2px rgba(16, 39, 71, 0.04)"
  float: "0 6px 20px rgba(16, 39, 71, 0.08), 0 1px 3px rgba(16, 39, 71, 0.04)"
---

## Architecture & Visual Rules

- **Canvas & Cards:** Pages render on `#F4F7FB` (`bg-canvas`) while cards, sticky bars, bottom navigation, and default headers use `#FFFFFF` (`bg-surface`) with `1px` borders (`#E2EAF4` `border-hairline-soft` or `#CBD8E7` `border-hairline`) and soft corners (`16px`–`20px`).
- **Zalo Native Action Clearance:** Top headers (`AppHeader`, `PageHero`) reserve `96px` on the right for Zalo's native `"..." ×` capsule and use `max(env(safe-area-inset-top), 32px)` top padding. Default header stays light `#FFFFFF` on light pages; `/account` uses `#073775` (`variant: "brand"`) matching Figma frame `29:789`.
- **Single-line Tabular Prices & Metrics:** Prices use `tabular-nums`, primary brand `#0754BF` or ink `#102747`, and `Be Vietnam Pro` Bold (`20px`/`28px`).
- **Semantic Badges:** Active/Success (`#15613C` on `#E4F5EB`), Warning/Expiring (`#8C3707` on `#FFF1E4`), Danger/Expired (`#A6262F` on `#FDEBEA`), Info/Pending (`#073775` on `#E7F2FF`), Neutral (`#53647C` on `#E9EFF6`).
