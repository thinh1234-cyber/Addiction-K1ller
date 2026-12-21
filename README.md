<div align="center">

<img src="icons/logo.svg" alt="Addiction K1ller Logo" width="84" height="84" />

# Addiction K1ller

**Minimal, local-first Chrome Extension (Manifest V3) for cutting web distractions and building daily focus discipline.**

[![Version](https://img.shields.io/badge/Version-2.2.0-2b6e56)](manifest.json)
[![Platform](https://img.shields.io/badge/Platform-Chrome%20%7C%20Brave%20%7C%20Edge-1f2937)](#install)
[![Manifest](https://img.shields.io/badge/Manifest-V3-4ea885)](manifest.json)
[![Website](https://img.shields.io/badge/Website-github.io-2b6e56)](https://thinh1234-cyber.github.io/Addiction-K1ller/)

[Website](https://thinh1234-cyber.github.io/Addiction-K1ller/) ·
[Install](#install) ·
[Highlights](#highlights) ·
[Workflow](#daily-workflow) ·
[Privacy](#privacy)

</div>

---

## Overview

Addiction K1ller helps you block distracting sites, paths, and embedded iframes at the network layer while keeping the specific subdomains and pages you need for work. Everything runs locally in your browser with no accounts, no cloud sync, and no tracking servers.

## Highlights

- **Network-level URL & pattern blocking** — blocks plain domains, wildcard subdomains (`*.example.com`), path rules (`youtube.com/shorts*`, `facebook.com/reel*`), SPA route changes, and embedded iframes via `declarativeNetRequest`.
- **Rule profiles & optional redirect** — scope each rule to `Always`, `Work Schedule`, or `Strict Focus`, with optional loop-safe redirect URLs.
- **Whitelist exceptions** — keep work-critical subdomains or paths reachable (e.g., `facebook.com/messages`, `studio.tiktok.com`) directly from Settings or the scrollable Popup list.
- **Daily Quota** — set daily time limits per domain (with quick presets for Facebook, YouTube, TikTok, Instagram, Threads, and X). Lock deletions and increases until `00:00` while still allowing new limits or tighter reductions.
- **Emergency Pass** — spend a limited daily pass (e.g., 3 passes × 5 min) right from the blocked page for urgent access; configuration locks for 7 days.
- **Strict Focus & Work Schedule** — lock rule edits during deep work sessions (25 / 45 / 60 min) and toggle work-hour blocking directly from the Popup.
- **Digital Wellbeing & Subdomain Tree** — chronological **Week / Month** bar chart with expandable parent domains showing per-subdomain time breakdown.
- **Collapse-only Zapper (`Alt+Z`)** — manually hide distracting page elements per domain without breaking surrounding layout.
- **Privacy mask & clean UI** — hide sensitive blocked domains in Settings with one click, switch **Dark / Light** themes, and read contextual help via inline `?` toggles.

## Install

1. Clone or download this repository:
   ```bash
   git clone https://github.com/thinh1234-cyber/Addiction-K1ller.git
   ```
2. Open Chrome, Brave, or Edge and go to `chrome://extensions/`.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the cloned folder.
5. Pin **Addiction K1ller** to your toolbar and optionally enable **Allow in Incognito** under **Details**.

## Daily Workflow

1. **Popup** — check your focus status and remaining Emergency Passes, start **Strict Focus**, toggle **Work Schedule**, jump straight to **Whitelist** links, or launch **Zapper (`Alt+Z`)**.
2. **Settings → Statistics (default)** — inspect your daily total, browse the **Week / Month** bar chart, and expand any root domain to see subdomain usage.
3. **Settings → Blocking & Discipline** — configure blocked patterns, whitelist exceptions, Daily Quotas, Emergency Pass limits, and hide sensitive blocked domains whenever sharing your screen.
4. **Friction delay (15s)** — removing an existing block rule or quota requires a 15-second pause to discourage impulsive disabling.

## Privacy

- **100% local storage** — all rules, quotas, zapped selectors, and time-tracking history stay inside `chrome.storage.local` on your device.
- **Zero telemetry** — no external analytics, no ads, no third-party API requests, and no remote code execution.
- **Shoulder-surfing protection** — toggle **Hide** inside the blocked domains section to keep sensitive rules out of sight when opening Settings.

---

<div align="center">
  Built by <b>Kyle</b>
</div>
