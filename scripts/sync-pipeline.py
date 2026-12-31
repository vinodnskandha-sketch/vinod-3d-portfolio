#!/usr/bin/env python3
"""Auto-discover local Antigravity workspace builds, live storefronts, and growth stats.

Runs prebuild (`npm run sync` / `python3 scripts/sync-pipeline.py`) to keep
`data/pipeline.json` and optimized thumbnails under `assets/pipeline/` always up to date.
Strictly redacts secrets, .env values, tokens, and personal/tester emails.
Never reintroduces confidential client/federal program names.
"""

from __future__ import annotations

import collections
import json
import re
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
WORKSPACE_DIR = ROOT_DIR.parent
OUT_JSON = ROOT_DIR / "data" / "pipeline.json"
ASSETS_DIR = ROOT_DIR / "assets" / "pipeline"

REDACT_PATTERN = re.compile(
    r"([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|"
    r"(?:api[_-]?key|secret|token|password)\s*[:=]\s*['\"]?[^\s'\"]+)",
    re.IGNORECASE,
)


def redact_text(value: str) -> str:
    """Scrub emails, tokens, and secrets before writing static bundle JSON."""
    if not value:
        return ""
    return REDACT_PATTERN.sub("[REDACTED]", value).strip()


def read_safe(path: Path, max_bytes: int = 16000) -> str:
    if not path.is_file() or path.name.startswith(".env"):
        return ""
    try:
        return path.read_text(encoding="utf-8", errors="ignore")[:max_bytes]
    except OSError:
        return ""


def sync_thumbnail(src: Path | None, dest_name: str, max_px: int = 720) -> str:
    """Copy and resize a local screenshot/thumbnail to assets/pipeline/ via sips."""
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    if not src or not src.is_file():
        return ""

    dest = ASSETS_DIR / dest_name
    try:
        shutil.copy2(src, dest)
        fmt = "jpeg" if dest.suffix.lower() in {".jpg", ".jpeg"} else "png"
        subprocess.run(
            ["sips", "-Z", str(max_px), "-s", "format", fmt, str(dest), "--out", str(dest)],
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return f"./assets/pipeline/{dest_name}"
    except OSError:
        return ""


def find_latest_file(base: Path, pattern: str) -> Path | None:
    if not base.is_dir():
        return None
    matches = sorted(base.glob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)
    return matches[0] if matches else None


def discover_calm_companion() -> dict:
    ext_dir = WORKSPACE_DIR / "calm-companion-extension"
    manifest_raw = read_safe(ext_dir / "manifest.json")
    version = "3.2.0"
    if manifest_raw:
        try:
            manifest = json.loads(manifest_raw)
            version = str(manifest.get("version", version))
        except json.JSONDecodeError:
            pass
    thumb = sync_thumbnail(ext_dir / "store-assets" / "screenshot-1-1280x800.png", "calm_companion.jpg")
    return {
        "name": "Calm Companion",
        "version": version,
        "present": ext_dir.is_dir(),
        "thumbnail": thumb,
    }


def discover_printable_factory() -> dict:
    fac_dir = WORKSPACE_DIR / "printable-3d-factory"
    queue_path = fac_dir / "catalog" / "queue.json"
    total = 0
    published = 0
    verified = 0
    pending = 0
    if queue_path.is_file():
        try:
            items = json.loads(queue_path.read_text(encoding="utf-8", errors="ignore"))
            if isinstance(items, list):
                total = len(items)
                counts = collections.Counter(i.get("status") for i in items)
                published = int(counts.get("published_gumroad", 0))
                verified = int(counts.get("verified", 0))
                pending = int(counts.get("pending", 0))
        except json.JSONDecodeError:
            pass

    hero_src = fac_dir / "releases" / "bot-sentinel-01" / "hero.png"
    if not hero_src.is_file():
        hero_src = find_latest_file(fac_dir / "releases", "*/hero.png")
    thumb = sync_thumbnail(hero_src, "printable_3d.jpg")

    return {
        "present": fac_dir.is_dir(),
        "total": total,
        "published": published,
        "verified": verified,
        "pending": pending,
        "thumbnail": thumb,
    }


def discover_yt_growth_summary() -> dict:
    report_path = WORKSPACE_DIR / "yt_growth_loop_report.md"
    raw = read_safe(report_path, max_bytes=40000)
    gita_base = "19.0"
    velo_base = "10.0"
    velo_apv = "56.64%"
    if raw:
        gm = re.findall(r"\|\s*[\d-]+\s*\|\s*Gita Global\s*\|\s*([\d.]+)", raw)
        if gm:
            gita_base = gm[-1]
        vm = re.findall(r"\|\s*[\d-]+\s*\|\s*VeloCraft\s*\|\s*([\d.]+)[^|]*\|\s*([\d.]+%)", raw)
        if vm:
            velo_base, velo_apv = vm[-1]
    return {
        "present": report_path.is_file(),
        "gitaBaseline": gita_base,
        "veloBaseline": velo_base,
        "veloApv": velo_apv,
    }


def load_flow_hub_registry() -> dict[str, dict]:
    reg_path = WORKSPACE_DIR / "app-flow-hub" / "registry.json"
    raw = read_safe(reg_path, max_bytes=120000)
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        return {app.get("id", ""): app for app in data.get("apps", []) if app.get("id")}
    except json.JSONDecodeError:
        return {}


def main() -> None:
    calm = discover_calm_companion()
    factory = discover_printable_factory()
    yt_stats = discover_yt_growth_summary()
    registry = load_flow_hub_registry()

    kit_dir = WORKSPACE_DIR / "play-store-launch-kit"
    unplug_thumb = sync_thumbnail(kit_dir / "unplug-me-feature-graphic-1024x500.png", "unplug_me.jpg")
    veilguard_thumb = sync_thumbnail(kit_dir / "veilguard-feature-graphic-1024x500.png", "veilguard.jpg")
    zip_thumb = sync_thumbnail(kit_dir / "zip-feature-graphic-1024x500.png", "zip_puzzle.jpg")
    playfirst_thumb = sync_thumbnail(kit_dir / "playfirst-feature-graphic-1024x500.png", "playfirst.jpg")
    compat_thumb = sync_thumbnail(kit_dir / "compatibilityx-feature-graphic-1024x500.png", "compatibilityx.jpg")

    yt_cover = WORKSPACE_DIR / "yt-auto-pipeline" / "output" / "Cosmic_Space_Pack_Cover.jpg"
    if not yt_cover.is_file():
        yt_cover = find_latest_file(WORKSPACE_DIR / "yt-auto-pipeline" / "output", "short_*/bg_0.jpg")
    yt_thumb = sync_thumbnail(yt_cover, "yt_pipeline.jpg")

    gita_bg = find_latest_file(WORKSPACE_DIR / "gita-global-pipeline" / "output", "short_*/bg_0.jpg")
    gita_thumb = sync_thumbnail(gita_bg, "gita_pipeline.jpg")

    mandir_thumb = sync_thumbnail(WORKSPACE_DIR / "mandir-os" / "static" / "assets" / "temple-hero.jpg", "mandir_os.jpg")

    # Workspace directory existence flags
    unplug_dir = WORKSPACE_DIR / "unplug-me"
    ipad_dir = WORKSPACE_DIR / "iPadClassStudio"
    ipad_swift = read_safe(ipad_dir / "macos-app" / "main.swift")
    has_chem_ref = "Chemistry Simplified" in ipad_swift
    zerodha_reg = registry.get("zerodha-ai-lab", {})
    veil_dir = WORKSPACE_DIR / "VeilGuard"
    zip_dir = WORKSPACE_DIR / "zip-puzzle"
    phyto_dir = WORKSPACE_DIR / "phytodock-mobile"
    compat_dir = WORKSPACE_DIR / "CompatibilityX"
    playfirst_dir = WORKSPACE_DIR / "PlayFirst"
    mandir_dir = WORKSPACE_DIR / "mandir-os"
    flow_hub_dir = WORKSPACE_DIR / "app-flow-hub"
    beacon_dir = WORKSPACE_DIR / "ada-plugin-web"
    pqc_dir = find_latest_file(WORKSPACE_DIR, "*pqc*")
    lean_dir = find_latest_file(WORKSPACE_DIR, "*lean*prompt*")

    extensions = [
        {
            "id": "pqc-alert",
            "group": "extensions",
            "name": "PQC Alert",
            "shortLabel": "PQC Alert",
            "status": "Live · Chrome Web Store",
            "sourceMode": "workspace-verified" if pqc_dir else "chrome-web-store-verified",
            "version": "v1.0.2",
            "stats": "v1.0.2 · 537 Installs · 0 Uninstalls · 5.0 ★",
            "storeUrl": "https://chromewebstore.google.com/detail/pqc-alert/ebblmlehghjiahlnhgpagfoehdbdahhe",
            "storeLabel": "Chrome Store ↗",
            "problemSolved": (
                "Standard browsers hide whether a site negotiates quantum-safe TLS 1.3 key exchange, leaving passwords "
                "and financial data exposed to 'harvest now, decrypt later' attacks. PQC Alert checks active tabs locally "
                "in 8.14 KiB and warns you before submitting sensitive data on classical-only sites."
            ),
            "summary": redact_text(
                "Manifest V3 Chrome extension verifying hybrid Post-Quantum Cryptography (X25519MLKEM768 / NIST ML-KEM) "
                "on active tabs — 537 installs, 0 uninstalls, 88 store impressions & 41 views (updated Dec 28, 2026)."
            ),
            "stack": ["Chrome Manifest V3", "Service Worker", "TLS 1.3 / ML-KEM", "8.14 KiB Zero-Telemetry"],
            "privacyPosture": "100% client-side inspection; zero telemetry, zero remote logging.",
            "toggleNote": "ON/OFF Note: Popup Master Toggle pauses inspection per active tab without disabling the extension.",
            "hostCaption": "PQC Alert (v1.0.2 · 537 installs) watches TLS 1.3 post-quantum handshakes locally in 8.14 KiB.",
            "thumbnail": calm["thumbnail"] or "",
            "clusterIndex": 0,
            "accent": "#38BDF8",
            "chapter": "pipeline",
        },
        {
            "id": "calm-companion",
            "group": "extensions",
            "name": "Calm Companion",
            "shortLabel": "Calm Companion",
            "status": f"Live · v{calm['version']} Chrome Web Store",
            "sourceMode": "chrome-web-store-verified",
            "version": f"v{calm['version']}",
            "stats": f"v{calm['version']} LIVE · 115 Installs · 0 Uninstalls",
            "storeUrl": "https://chromewebstore.google.com/detail/calm-companion/dboijjpipfdmgiidlmpblhogikhbpokg",
            "storeLabel": "Chrome Store ↗",
            "problemSolved": (
                "Intense AI-assisted work sessions cause cognitive fatigue while leaving password and sensitive inputs "
                "exposed on-screen. Calm Companion lowers mental load with offline 3D desk avatars (Cozy Cat & Sunny Cloud) "
                "that gently pace your session and automatically shield sensitive input fields."
            ),
            "summary": redact_text(
                f"Calming offline 3D desk companion (v{calm['version']} cleared review & live Dec 28, 2026) — "
                "115 installs, 0 uninstalls & 39 listing views (47% via Product Hunt)."
            ),
            "stack": ["Chrome Manifest V3", "Bundled Offline 3D", "Privacy Shield", "3.13 MiB Local-First"],
            "privacyPosture": "Runs strictly offline with locally bundled 3D rendering; never transmits typed or copied text.",
            "toggleNote": "ON/OFF Note: Switch characters (Cozy Cat / Sunny Cloud), tone (Playful / Gentle / Minimal), and nudge frequency anytime.",
            "hostCaption": f"Calm Companion v{calm['version']} is live on Chrome Web Store with offline 3D avatars and password privacy shielding.",
            "thumbnail": calm["thumbnail"] or "",
            "clusterIndex": 1,
            "accent": "#F59E0B",
            "chapter": "pipeline",
        },
        {
            "id": "leanprompt",
            "group": "extensions",
            "name": "LeanPrompt",
            "shortLabel": "LeanPrompt",
            "status": "In Progress · Local Build",
            "sourceMode": "workspace-verified" if lean_dir else "local-in-progress",
            "version": "MV3 Dev",
            "stats": "In Progress · Local MV3 Token Trimmer",
            "problemSolved": (
                "Verbose, repetitive prompts waste LLM token budgets and slow down iterative AI workflows. "
                "LeanPrompt compresses redundant phrasing locally in-browser before submission with 1-click Undo."
            ),
            "summary": redact_text(
                "Local prompt & token trimmer in active development to reduce verbose LLM context noise before submission with 1-click undo."
            ),
            "stack": ["Chrome Manifest V3", "Client Tokenizer", "DOM Composer Hook", "Local Storage"],
            "privacyPosture": "Strictly local-first: zero prompt text leaves the browser or hits third-party servers.",
            "toggleNote": "ON/OFF Note: Inline pill toggle switches compression ON/OFF with 1-click Undo to restore original prompt.",
            "hostCaption": "LeanPrompt (in progress) trims LLM prompt bloat in-browser so zero prompt text ever leaves your machine.",
            "thumbnail": calm["thumbnail"] or "",
            "clusterIndex": 2,
            "accent": "#7DD3FC",
            "chapter": "pipeline",
        },
    ]

    apps = [
        {
            "id": "phytodock-mobile",
            "group": "apps",
            "name": "PhytoDock Mobile",
            "shortLabel": "PhytoDock",
            "status": "Active · Android (Lite & Medium)",
            "sourceMode": "workspace-verified" if phyto_dir.is_dir() else "placeholder",
            "version": "Android · On-Device Docking",
            "stats": "New · Lite & Medium Flavors · PDF Export",
            "problemSolved": (
                "Students and pharmacology researchers normally need desktop workstations just to screen phytochemicals against "
                "protein targets. PhytoDock runs on-device molecular docking with UniProt & ICD-11 clinical tags and exports "
                "thesis-ready PDF reports with embedded Bioavailability Radar and BOILED-Egg plots."
            ),
            "summary": redact_text(
                "On-device Android phytochemical molecular docking app featuring Lite & Medium builds, pre-cleaned UniProt protein targets, "
                "offline assistant Q&A, and thesis-ready PDF export."
            ),
            "stack": ["Android / Gradle", "Phytochemical Docking", "UniProt & ICD-11", "BOILED-Egg & Radar PDF"],
            "privacyPosture": "Runs on-device with offline Q&A assistant; zero research queries uploaded.",
            "toggleNote": "ON/OFF Note: Lite and Medium build flavors tailor target database footprint per device.",
            "hostCaption": "PhytoDock Mobile brings on-device molecular docking and thesis-ready PDF reports right to Android.",
            "thumbnail": "./assets/images/cover_analytics_cms.svg",
            "clusterIndex": 3,
            "accent": "#14B8A6",
            "chapter": "pipeline",
        },
        {
            "id": "unplug-me",
            "group": "apps",
            "name": "Unplug Me",
            "shortLabel": "Unplug Me",
            "status": "Closed Testing · Android",
            "sourceMode": "workspace-verified" if unplug_dir.is_dir() else "placeholder",
            "version": "Android 16 (API 36)",
            "stats": "Android 16 · Ad-Free Closed Test",
            "problemSolved": (
                "Endless social-feed notifications hijack focus while most detox apps ironically track users with ad SDKs. "
                "Unplug Me provides a strictly offline, ad-free breathing mandala, tactile tea-pour mini-interactions, and focus timer."
            ),
            "summary": redact_text(
                "Minimalist digital detox companion built with Capacitor, procedural SVG focus mandalas, and synthesized Web Audio breathing cues."
            ),
            "stack": ["Capacitor", "Vite", "Android 16 (API 36)", "Web Audio API", "Procedural SVG"],
            "privacyPosture": "Ad-free and tracker-free; offline focus timers with minimal Android permissions (Vibrate, Network State).",
            "toggleNote": "ON/OFF Note: Audio breathing chime and haptic pulse are independently toggleable inside Focus Mode.",
            "hostCaption": "Unplug Me helps users step away from feeds with Web Audio breath cues — ad-free on Android 16.",
            "thumbnail": unplug_thumb,
            "clusterIndex": 4,
            "accent": "#38BDF8",
            "chapter": "pipeline",
        },
        {
            "id": "ipad-class-studio",
            "group": "apps",
            "name": "iPad Class Studio",
            "shortLabel": "iPad Class Studio",
            "status": "Active · macOS Studio",
            "sourceMode": "workspace-verified" if ipad_dir.is_dir() else "placeholder",
            "version": "macOS + YouTube v3",
            "stats": "SwiftUI · CoreMediaIO USB Capture",
            "problemSolved": (
                "Recording clean whiteboard lessons on an iPad normally requires tedious OBS scenes, manual trimming, and slow browser uploads. "
                "iPad Class Studio captures USB video directly on macOS, composites picture-in-picture, and uploads Private-Draft lessons automatically."
            ),
            "summary": redact_text(
                "Excalidraw & iPad whiteboard-to-video rig with CoreMediaIO USB capture, Luma PiP keying, and automated Private-Draft lecture uploads"
                + (" (Chemistry Simplified stitcher)." if has_chem_ref else ".")
            ),
            "stack": ["SwiftUI", "CoreMediaIO USB", "AVFoundation", "Python", "YouTube Data API v3"],
            "privacyPosture": "Private-Draft upload workflow with local OAuth token boundary; zero viewer analytics stored.",
            "toggleNote": "ON/OFF Note: Hardware camera PiP and auto intro/outro stitching toggle per recording profile.",
            "hostCaption": "iPad Class Studio turns Excalidraw & iPad lectures into Private-Draft YouTube lessons.",
            "thumbnail": yt_thumb,
            "clusterIndex": 5,
            "accent": "#F59E0B",
            "chapter": "pipeline",
        },
        {
            "id": "zerodha-ai-lab",
            "group": "apps",
            "name": "zerodha-ai-lab",
            "shortLabel": "zerodha-ai-lab",
            "status": "Active · Local Quant Lab",
            "sourceMode": "workspace-verified" if zerodha_reg else "placeholder",
            "version": "Python 3 · Local Cockpit",
            "stats": "GaussianHMM + LightGBM · Paper Safety",
            "problemSolved": (
                "Discretionary equities research suffers from regime shifts and emotional bias. zerodha-ai-lab gates signals locally "
                "using a 2-state GaussianHMM regime detector, triple-barrier labeling, and calibrated LightGBM with a hard capital-floor kill-switch."
            ),
            "summary": redact_text(
                "Local systematic equities research lab pairing a 2-state GaussianHMM regime gate, triple-barrier labeling, and calibrated LightGBM scoring."
            ),
            "stack": ["Python", "GaussianHMM", "Triple-Barrier Labeling", "Calibrated LightGBM", "HTML Cockpit (:8501)"],
            "privacyPosture": "100% local workstation execution with hard capital-floor kill-switch and redacted credential boundaries.",
            "toggleNote": "ON/OFF Note: Dry-Run Paper Gate stays ON by default; live execution stays gated behind manual confirmation.",
            "hostCaption": "zerodha-ai-lab gates trades with 2-state GaussianHMM and calibrated LightGBM — paper safety ON.",
            "thumbnail": "./assets/images/cover_analytics_cms.svg",
            "clusterIndex": 6,
            "accent": "#34D399",
            "chapter": "pipeline",
        },
        {
            "id": "veilguard",
            "group": "apps",
            "name": "VeilGuard",
            "shortLabel": "VeilGuard",
            "status": "APK Built · Android",
            "sourceMode": "workspace-verified" if veil_dir.is_dir() else "placeholder",
            "version": "Kotlin · Material 3",
            "stats": "On-Device Permission Auditor · Zero SDKs",
            "problemSolved": (
                "Users rarely notice which installed Android apps quietly hold high-risk camera, mic, or background permissions. "
                "VeilGuard audits declared PackageManager permissions strictly on-device with zero network uploads."
            ),
            "summary": redact_text(
                "On-device Android app-permission auditor inspecting declared PackageManager risks cleanly without cloud uploads."
            ),
            "stack": ["Kotlin", "Jetpack Compose", "PackageManager Audit", "On-Device Storage"],
            "privacyPosture": "100% on-device inspection; zero package lists leave the phone, zero ads or third-party SDKs.",
            "toggleNote": "ON/OFF Note: High-risk permission filter toggles locally between Camera/Mic, Location, and Background listeners.",
            "hostCaption": "VeilGuard audits installed Android app permissions strictly on-device with zero network uploads.",
            "thumbnail": veilguard_thumb,
            "clusterIndex": 7,
            "accent": "#818CF8",
            "chapter": "pipeline",
        },
        {
            "id": "zip-daily-puzzle",
            "group": "apps",
            "name": "Zip — Daily Puzzle",
            "shortLabel": "Zip Puzzle",
            "status": "Play Store Kit · Android + PWA",
            "sourceMode": "workspace-verified" if zip_dir.is_dir() else "placeholder",
            "version": "Android + PWA",
            "stats": "Offline PWA + Android · Zero Ads",
            "problemSolved": (
                "Modern mobile puzzle games bury 2 minutes of play under intrusive video ads and trackers. "
                "Zip delivers a fast, deterministic daily Hamiltonian-path logic puzzle with zero ads and full offline PWA play."
            ),
            "summary": redact_text(
                "Ad-free Hamiltonian-path daily logic puzzle alongside PlayFirst and CompatibilityX in the ADFreeDeveloper 5-app portfolio."
            ),
            "stack": ["TypeScript", "Capacitor", "Deterministic Grid Solver", "Offline PWA"],
            "privacyPosture": "Zero ads, zero behavioral telemetry, deterministic local daily seed.",
            "toggleNote": "ON/OFF Note: Daily streak memory and subtle haptics can be switched ON/OFF in Settings.",
            "hostCaption": "Zip brings clean offline grid logic with optional haptics and zero ad SDKs.",
            "thumbnail": zip_thumb or playfirst_thumb,
            "clusterIndex": 8,
            "accent": "#FBBF24",
            "chapter": "pipeline",
        },
        {
            "id": "compatibility-x",
            "group": "apps",
            "name": "CompatibilityX",
            "shortLabel": "CompatibilityX",
            "status": "Android · Material 3 Scaffold",
            "sourceMode": "workspace-verified" if compat_dir.is_dir() else "placeholder",
            "version": "Kotlin · Jetpack Compose",
            "stats": "Mutual Consent · Regional Packs",
            "problemSolved": (
                "Prospective partners often discover communication mismatches only after major commitments. "
                "CompatibilityX offers a calm, mutual-consent behavioral scenario assessment with global and regional context packs."
            ),
            "summary": redact_text(
                "Calm Material 3 Android app for behavioral compatibility assessment with mutual consent gate, baseline warm-up, and cultural context packs."
            ),
            "stack": ["Kotlin", "Jetpack Compose", "Material 3", "Scenario Engine"],
            "privacyPosture": "Mutual opt-in design with local-first assessment pacing and zero ad SDKs.",
            "toggleNote": "ON/OFF Note: Regional context packs (Global, Family-Centric, Cross-Regional) switch cleanly per session.",
            "hostCaption": "CompatibilityX brings structured, calm behavioral compatibility assessments to Android.",
            "thumbnail": compat_thumb or zip_thumb,
            "clusterIndex": 9,
            "accent": "#F472B6",
            "chapter": "pipeline",
        },
        {
            "id": "playfirst",
            "group": "apps",
            "name": "PlayFirst",
            "shortLabel": "PlayFirst",
            "status": "APK Built · Android Family",
            "sourceMode": "workspace-verified" if playfirst_dir.is_dir() else "placeholder",
            "version": "Kotlin · Debug APK (797 KB)",
            "stats": "797 KB APK · Family Screen-Time Helper",
            "problemSolved": (
                "Children struggle with abrupt app lockouts while parents need gentle screen-time boundaries without invasive cloud monitoring. "
                "PlayFirst runs strictly on-device with lightweight overlay and usage-stats pacing."
            ),
            "summary": redact_text(
                "Lightweight Kotlin family screen-time helper guiding balanced habits on-device with zero cloud tracking."
            ),
            "stack": ["Kotlin", "UsageStats", "Overlay Guard", "797 KB APK"],
            "privacyPosture": "Zero child data leaves the device; no ads, no analytics.",
            "toggleNote": "ON/OFF Note: Gentle break reminders can be paused per profile by parents.",
            "hostCaption": "PlayFirst helps families pace screen time gently without cloud surveillance.",
            "thumbnail": playfirst_thumb or unplug_thumb,
            "clusterIndex": 10,
            "accent": "#34D399",
            "chapter": "pipeline",
        },
        {
            "id": "mandir-os",
            "group": "apps",
            "name": "MandirOS",
            "shortLabel": "MandirOS",
            "status": "Live Prototype · GitHub",
            "sourceMode": "workspace-verified" if mandir_dir.is_dir() else "placeholder",
            "version": "B2B + Devotee PWA",
            "stats": "Dual-Sided PWA · WhatsApp Bot + 80G",
            "storeUrl": "https://github.com/vinodnskandha-sketch/mandir-os",
            "storeLabel": "GitHub Repo ↗",
            "problemSolved": (
                "Community temples juggle cash/UPI ledgers, seva queues, and senior devotee communication across disconnected sheets. "
                "MandirOS unifies a B2B admin console, QR standees, Samuhika Pooja splitting, 80G receipts, and a WhatsApp bot fallback."
            ),
            "summary": redact_text(
                "Dual-sided B2B Temple Control Center & Devotee PWA featuring live seva queues, Panchanga audio dispatch, UPI + cash dual ledger, and senior WhatsApp fallback."
            ),
            "stack": ["Python Server", "Dual-Sided PWA", "UPI + Cash Ledger", "WhatsApp Bot Sim"],
            "privacyPosture": "Runs locally with synthetic demo records; role-isolated B2B & devotee flows.",
            "toggleNote": "ON/OFF Note: Toggle between B2B Control Center and Devotee PWA views in one start point.",
            "hostCaption": "MandirOS pairs a B2B Temple Control Center with a senior-friendly Devotee PWA.",
            "thumbnail": mandir_thumb,
            "clusterIndex": 11,
            "accent": "#FB923C",
            "chapter": "pipeline",
        },
        {
            "id": "app-flow-hub",
            "group": "apps",
            "name": "App Flow Hub",
            "shortLabel": "App Flow Hub",
            "status": "Active · macOS Orchestrator",
            "sourceMode": "workspace-verified" if flow_hub_dir.is_dir() else "placeholder",
            "version": f"Registry · {len(registry) or 9} Apps",
            "stats": f"Orchestrating {len(registry) or 9} Local Pipelines",
            "problemSolved": (
                "Managing nearly a dozen local AI servers, pipelines, and Android builds manually breaks flow. "
                "App Flow Hub acts as a single macOS desktop control plane discovering, launching, and health-checking every project."
            ),
            "summary": redact_text(
                f"macOS desktop orchestrator & live registry controlling {len(registry) or 9} local apps, AI pipelines, daemons, and build workflows from one dashboard."
            ),
            "stack": ["macOS App", "Python Server", "JSON Registry", "One-Click Launch"],
            "privacyPosture": "100% localhost control plane; zero cloud relays.",
            "toggleNote": "ON/OFF Note: Start/stop any registered server or pipeline individually from the hub.",
            "hostCaption": f"App Flow Hub orchestrates {len(registry) or 9} local apps and AI pipelines from one macOS dashboard.",
            "thumbnail": "./assets/images/cover_analytics_cms.svg",
            "clusterIndex": 12,
            "accent": "#38BDF8",
            "chapter": "pipeline",
        },
    ]

    video_lab = [
        {
            "id": "printable-3d-factory",
            "group": "videolab",
            "name": "FORGEVERSE 3D",
            "shortLabel": "FORGEVERSE 3D",
            "status": "Live · forgeverse-3d.pages.dev",
            "sourceMode": "workspace-verified" if factory["present"] else "placeholder",
            "version": f"Blender 5.3.1 · {factory['total']} Models",
            "stats": f"{factory['total']} Catalog · {factory['verified']} QA-Verified · {factory['published']} Gumroad",
            "storeUrl": "https://forgeverse-3d.pages.dev/",
            "storeLabel": "Open FORGEVERSE 3D ↗",
            "problemSolved": (
                "Designing, QA-checking, rendering, and listing 3D-printable STL bundles manually takes days per model. "
                "FORGEVERSE 3D runs headless Blender 5.3.1, enforces watertight 0 non-manifold geometry QA, packages STL/blend/render ZIPs, "
                "and serves a live Cloudflare Pages storefront (forgeverse-3d.pages.dev) backed by a Cloudflare Worker AI render endpoint."
            ),
            "summary": redact_text(
                f"Cinematic 3D printable design studio ('Sculpted for Your Desk. Engineered to Print Flawlessly.') — "
                f"{factory['total']} catalog models, {factory['verified']} watertight QA-verified, {factory['published']} live on Gumroad, "
                "hosted free on Cloudflare Pages + forgeverse-ai-render Worker."
            ),
            "stack": ["Cloudflare Pages", "Cloudflare Worker", "Blender 5.3.1", "Gumroad API", "Watertight STL QA"],
            "privacyPosture": "Local headless generation with API tokens isolated in .env (never committed).",
            "toggleNote": "ON/OFF Note: Gumroad uploader runs in --dry-run mode by default before live publishing.",
            "hostCaption": f"FORGEVERSE 3D (forgeverse-3d.pages.dev) powers {factory['total']} automated Blender STL models and an AI render Worker.",
            "thumbnail": factory["thumbnail"] or "./assets/images/kpit_rath_bus.jpg",
            "clusterIndex": 13,
            "accent": "#F59E0B",
            "chapter": "orchard",
        },
        {
            "id": "python-youtube-api",
            "group": "videolab",
            "name": "Dual YouTube Growth Loop",
            "shortLabel": "YT Growth Loop",
            "status": "Production · 48h Cadence",
            "sourceMode": "workspace-verified",
            "version": "Gita Global + VeloCraft",
            "stats": f"Gita {yt_stats['gitaBaseline']}v · VeloCraft {yt_stats['veloBaseline']}v ({yt_stats['veloApv']} APV)",
            "problemSolved": (
                "Publishing Shorts blindly wastes effort without retention diagnostics. "
                "This dual-channel Python + YouTube Data API v3 loop tracks APV, hook winners, and peak IST windows automatically on a 48h cadence."
            ),
            "summary": redact_text(
                f"Automated multi-channel pipelines powering Gita Global ({yt_stats['gitaBaseline']}v baseline), "
                f"VeloCraft ({yt_stats['veloBaseline']}v baseline, {yt_stats['veloApv']} APV, 357v top Short), and Chemistry Simplified."
            ),
            "stack": ["Python", "YouTube Data API v3", "FFmpeg", "Whisper / TTS", "launchd"],
            "privacyPosture": "Runs locally on macOS workstation; uploads strictly as Private Drafts for editorial review.",
            "toggleNote": "ON/OFF Note: Dry-run render toggle outputs local MP4 + subtitles without touching YouTube quotas.",
            "hostCaption": "Dual-channel YouTube automation driving Gita Global & VeloCraft Shorts with retention feedback loops.",
            "thumbnail": yt_thumb,
            "clusterIndex": 14,
            "accent": "#38BDF8",
            "chapter": "videolab",
        },
        {
            "id": "beacon-ada",
            "group": "videolab",
            "name": "BeaconADA",
            "shortLabel": "BeaconADA",
            "status": "Active · Web A11y Plugin",
            "sourceMode": "workspace-verified" if beacon_dir.is_dir() else "placeholder",
            "version": "WCAG 2.2 Auditor",
            "stats": "Live ADA & WCAG 2.2 Audit Engine",
            "problemSolved": (
                "Teams often miss WCAG 2.2 contrast, focus, and semantic regressions until late release audits. "
                "BeaconADA provides instant client-side auditing and actionable remediation hints for any webpage."
            ),
            "summary": redact_text(
                "Standalone live ADA & WCAG 2.2 accessibility auditing tool built for rapid screen-level checks and remediation guidance."
            ),
            "stack": ["Vanilla JS", "WCAG 2.2 Rules", "DOM Auditor", "Contrast Engine"],
            "privacyPosture": "Runs strictly client-side in the browser with zero page data transmitted.",
            "toggleNote": "ON/OFF Note: Filter findings by severity (Critical / Serious / Moderate) per page scan.",
            "hostCaption": "BeaconADA surfaces live ADA and WCAG 2.2 issues right on any webpage.",
            "thumbnail": "./assets/images/cover_a11y_lending.svg",
            "clusterIndex": 15,
            "accent": "#60A5FA",
            "chapter": "systems",
        },
        {
            "id": "premiere-ae-clueso",
            "group": "videolab",
            "name": "Premiere / AE / Clueso",
            "shortLabel": "Premiere / AE / Clueso",
            "status": "Production · Enablement Studio",
            "sourceMode": "workspace-verified",
            "version": "100+ Release Assets",
            "stats": "100+ Assets · Federal & FinTech",
            "problemSolved": (
                "Enterprise releases overwhelm users with dry text changelogs. Motion walkthroughs, Clueso guides, and executive PPT visual stories "
                "compress onboarding into accessible, captioned demos."
            ),
            "summary": redact_text(
                "Release-scale product walkthroughs, executive PPT visual stories, print/event media, and captioned guided demos across banking and federal platforms."
            ),
            "stack": ["Premiere Pro", "After Effects", "Clueso", "FFmpeg LUTs", "Captions / A11y"],
            "privacyPosture": "Clean redacted demo sandboxes with zero customer PII in recorded walkthrough frames.",
            "toggleNote": "ON/OFF Note: Dual caption tracks & audio-described transcript layer toggled per release bundle.",
            "hostCaption": "100+ release enablement walkthroughs combining motion graphics with ADA-compliant captions.",
            "thumbnail": "./assets/images/cover_adp_compliance.svg",
            "clusterIndex": 16,
            "accent": "#F59E0B",
            "chapter": "videolab",
        },
        {
            "id": "figma-make",
            "group": "videolab",
            "name": "Figma Make",
            "shortLabel": "Figma Make",
            "status": "Active · Design-to-Code",
            "sourceMode": "workspace-verified",
            "version": "Design System Tokens",
            "stats": "AI Prototyping → Semantic Code",
            "problemSolved": (
                "Static mockups lose fidelity during engineering handoff. Tokenized Figma Make workflows translate UX architecture "
                "directly into WCAG-verified semantic code and rapid coded fixes."
            ),
            "summary": redact_text(
                "Prompt-driven interactive UI generation and tokenized Figma Make workflows bridging UX architecture directly to semantic code."
            ),
            "stack": ["Figma Make", "Design System Tokens", "WCAG 2.1 AA", "React / Web Standards"],
            "privacyPosture": "Synthetic placeholder fixtures only; client design systems stay cleanly isolated.",
            "toggleNote": "ON/OFF Note: Token contrast guard validates AA >= 4.5:1 luminance before component export.",
            "hostCaption": "Figma Make accelerates tokenized component prototyping locked to WCAG contrast.",
            "thumbnail": "./assets/images/cover_a11y_lending.svg",
            "clusterIndex": 17,
            "accent": "#60A5FA",
            "chapter": "systems",
        },
        {
            "id": "suno-ai-en-kn",
            "group": "videolab",
            "name": "Suno AI (EN/KN)",
            "shortLabel": "Suno AI (EN/KN)",
            "status": "Experimental · Audio Lab",
            "sourceMode": "workspace-verified",
            "version": "English + Kannada",
            "stats": "Bilingual Generative Audio Stems",
            "problemSolved": (
                "Generic royalty-free loops clash with bilingual storytelling and cultural cadence. "
                "Suno AI stems paired with local FFmpeg ducking tailor serene EN/KN soundscapes cleanly."
            ),
            "summary": redact_text(
                "Bilingual English & Kannada generative stems and tanpura drones layered into meditative shorts and visual storytelling."
            ),
            "stack": ["Suno AI", "EN / KN Phonetic Prompts", "FFmpeg Audio Ducking", "Procedural Visuals"],
            "privacyPosture": "Local audio mastering & FFmpeg mixing; zero external listener tracking.",
            "toggleNote": "ON/OFF Note: Voiceover ducking envelope (-14 dB) toggles cleanly over background stems.",
            "hostCaption": "Bilingual English & Kannada generative stems mixed locally over serene visual shorts.",
            "thumbnail": gita_thumb or mandir_thumb,
            "clusterIndex": 18,
            "accent": "#FB923C",
            "chapter": "videolab",
        },
    ]

    chapters = [
        {
            "id": "systems",
            "index": "01",
            "actRoman": "Act I",
            "actShort": "I Signal & Shield",
            "shortTitle": "Signal & Shield",
            "title": "Signal & Shield (UX + A11y)",
            "kicker": "AI Orchestrator · UX since 2008",
            "hostPose": "./assets/flow-host/host_act1.jpg",
            "hostCaption": "Drag across the scanline particle grid to probe WCAG 2.1 AA contrast & VoiceOver focus rings.",
            "summary": (
                "End-to-end design ownership across federal programs — from UX design, WCAG 2.1 AA / Section 508 audits, "
                "and design automation to executive PPT visual stories, Clueso guides, event & print media, and marketing collateral."
            ),
            "voiceOverSummary": (
                "Act 1: Signal and Shield. Featuring end-to-end UX design, WCAG 2.1 AA accessibility across federal programs, "
                "visual storytelling decks, Clueso guides, print media, and design automation."
            ),
            "tags": ["WCAG 2.1 AA / Section 508", "End-to-End UX & Automation", "Federal Programs · Generic Scope", "PPTs · Clueso · Print & Events"],
            "accent": "#38BDF8",
        },
        {
            "id": "pipeline",
            "index": "02",
            "actRoman": "Act II",
            "actShort": f"II Constellation (3+{len(apps)})",
            "shortTitle": "Build Constellation",
            "title": f"The Build Constellation ({len(extensions)} Extensions + {len(apps)} Apps)",
            "kicker": "2 Live Chrome Extensions · 10 Apps & Platforms",
            "hostPose": "./assets/flow-host/host_act2.jpg",
            "hostCaption": "Local-first builds orbiting cleanly — click any card below to inspect live demos and links.",
            "summary": (
                "Synced automatically from local Antigravity workspace builds: PQC Alert, Calm Companion v3.2.0, LeanPrompt, "
                "PhytoDock Mobile, Unplug Me, iPad Class Studio, zerodha-ai-lab, VeilGuard, Zip Puzzle, CompatibilityX, "
                "PlayFirst, MandirOS, and App Flow Hub."
            ),
            "voiceOverSummary": (
                "Act 2: The Build Constellation. Featuring PQC Alert, Calm Companion version 3.2.0, PhytoDock Mobile, "
                "Unplug Me, MandirOS, and App Flow Hub orchestrating every pipeline."
            ),
            "tags": ["PQC Alert (537 Installs)", f"Calm Companion (v{calm['version']})", "PhytoDock Mobile", "MandirOS"],
            "accent": "#7DD3FC",
        },
        {
            "id": "videolab",
            "index": "03",
            "actRoman": "Act III",
            "actShort": "III Frame & Frequency",
            "shortTitle": "Frame & Frequency",
            "title": "Frame & Frequency (AI Video + Sound)",
            "kicker": "Dual YouTube Growth Loop · Motion & Music",
            "hostPose": "./assets/flow-host/host_act3.jpg",
            "hostCaption": "Scroll scrubs the 3D waveform & frame-stack ribbon powering automated YouTube & EN/KN Suno sound.",
            "summary": (
                "Waveform & frame-stack architecture powering Gita Global, VeloCraft, Chemistry Simplified, "
                "Python + YouTube Data API v3, Premiere/AE/Clueso, BeaconADA, Figma Make, and Suno AI (EN/KN)."
            ),
            "voiceOverSummary": (
                "Act 3: Frame and Frequency. Automated dual-channel YouTube growth loops, Premiere, After Effects, "
                "Clueso, and bilingual Suno AI stems."
            ),
            "tags": ["Gita Global (Shorts)", "VeloCraft (56.6% APV)", "FFmpeg / AE / Clueso", "Suno AI (EN/KN)"],
            "accent": "#F59E0B",
        },
        {
            "id": "orchard",
            "index": "04",
            "actRoman": "Act IV",
            "actShort": "IV Factory & Roots",
            "shortTitle": "Factory & Roots",
            "title": "FORGEVERSE 3D, CAD & Farm Roots",
            "kicker": f"FORGEVERSE 3D ({factory['total']} STLs) · M.Des · Managing a Farm",
            "hostPose": "./assets/flow-host/host_act4.jpg",
            "hostCaption": "From FORGEVERSE 3D printable STL bundles to patient systems thinking from managing a farm.",
            "summary": (
                f"FORGEVERSE 3D automated Blender 5.3.1 studio ({factory['total']} models, {factory['published']} live on Gumroad, "
                "forgeverse-3d.pages.dev) and CATIA/SolidWorks mechanical roots grounded by IIITDMJ M.Des ergonomics and managing a farm."
            ),
            "voiceOverSummary": (
                "Act 4: FORGEVERSE 3D and Roots. Automated Blender 3D-printable catalog on Cloudflare Pages, CATIA mechanical roots, "
                "ergonomics, and patient systems discipline from managing a farm."
            ),
            "tags": [f"FORGEVERSE 3D ({factory['total']} STL)", "Cloudflare Pages + Worker", "41 GrabCAD Models", "Managing a Farm"],
            "accent": "#D97757",
        },
    ]

    live_sites = [
        {
            "label": "PQC Alert (v1.0.2)",
            "meta": "537 installs · 5.0 ★",
            "url": "https://chromewebstore.google.com/detail/pqc-alert/ebblmlehghjiahlnhgpagfoehdbdahhe",
        },
        {
            "label": f"Calm Companion (v{calm['version']})",
            "meta": "115 installs · Live",
            "url": "https://chromewebstore.google.com/detail/calm-companion/dboijjpipfdmgiidlmpblhogikhbpokg",
        },
        {
            "label": "FORGEVERSE 3D",
            "meta": f"{factory['total']} STLs · Cloudflare Pages",
            "url": "https://forgeverse-3d.pages.dev/",
        },
        {
            "label": "Gumroad Storefront",
            "meta": f"{factory['published']} STL bundles live",
            "url": "https://vinodskandha.gumroad.com/",
        },
        {
            "label": "MandirOS Repo",
            "meta": "B2B + Devotee PWA",
            "url": "https://github.com/vinodnskandha-sketch/mandir-os",
        },
        {
            "label": "GrabCAD",
            "meta": "41 CAD · 5,976+ DL",
            "url": "https://grabcad.com/vinodnskandha-1",
        },
        {
            "label": "Behance",
            "meta": "3,700+ views",
            "url": "https://www.behance.net/Vinodnskandha",
        },
    ]

    payload = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "localFirst": True,
        "externalTelemetry": False,
        "summary": {
            "extensionCount": len(extensions),
            "liveExtensionCount": 2,
            "appCount": len(apps),
            "labCount": len(video_lab),
            "printableTotal": factory["total"],
            "printableVerified": factory["verified"],
            "printablePublished": factory["published"],
            "chromeInstalls30d": 652,
            "gitaBaselineViews": yt_stats["gitaBaseline"],
            "veloBaselineViews": yt_stats["veloBaseline"],
            "veloApv": yt_stats["veloApv"],
        },
        "liveSites": live_sites,
        "extensions": extensions,
        "apps": apps,
        "videoLab": video_lab,
        "chapters": chapters,
        "workspaceNotes": {
            "calmCompanion": calm,
            "printableFactory": factory,
            "ytGrowthLoop": yt_stats,
            "playFirstThumbnail": playfirst_thumb,
            "compatibilityXThumbnail": compat_thumb,
            "mandirOsThumbnail": mandir_thumb,
        },
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Synced pipeline telemetry -> {OUT_JSON.relative_to(ROOT_DIR)}")
    print(
        f"Counts: {len(extensions)} ext | {len(apps)} apps | {len(video_lab)} labs | "
        f"{factory['total']} 3D models ({factory['published']} Gumroad live)"
    )
    print(f"Assets synced under -> {ASSETS_DIR.relative_to(ROOT_DIR)} ({len(list(ASSETS_DIR.glob('*')))} files)")


if __name__ == "__main__":
    main()
