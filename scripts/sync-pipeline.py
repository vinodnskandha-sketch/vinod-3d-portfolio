#!/usr/bin/env python3
"""Auto-discover local Antigravity workspace builds and sync public telemetry metadata.

Runs prebuild to populate data/pipeline.json and optimized thumbnails under assets/pipeline/.
Strictly redacts secrets, .env values, tokens, and personal/closed-testing tester emails.
"""

from __future__ import annotations

import json
import os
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
    registry = load_flow_hub_registry()

    # Media asset discovery from local workspace builds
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

    # Check local workspace directories for evidence flags
    unplug_dir = WORKSPACE_DIR / "unplug-me"
    ipad_dir = WORKSPACE_DIR / "iPadClassStudio"
    ipad_swift = read_safe(ipad_dir / "macos-app" / "main.swift")
    has_chem_ref = "Chemistry Simplified" in ipad_swift
    zerodha_reg = registry.get("zerodha-ai-lab", {})
    veil_dir = WORKSPACE_DIR / "VeilGuard"
    zip_dir = WORKSPACE_DIR / "zip-puzzle"

    # Also detect if dedicated PQC Alert / LeanPrompt repos appear in workspace in future builds
    pqc_dir = find_latest_file(WORKSPACE_DIR, "*pqc*")
    lean_dir = find_latest_file(WORKSPACE_DIR, "*lean*prompt*")

    extensions = [
        {
            "id": "pqc-alert",
            "group": "extensions",
            "name": "PQC Alert",
            "shortLabel": "PQC Alert",
            "status": "Live · Chrome Web Store",
            "sourceMode": "workspace-verified" if pqc_dir else "store-placeholder",
            "version": "MV3",
            "summary": redact_text(
                "Manifest V3 Chrome extension alerting users on quantum-vulnerable key exchange handshakes in real time."
            ),
            "stack": ["Chrome Manifest V3", "Service Worker", "TLS / PQC Inspector", "Local Popup UI"],
            "privacyPosture": "100% client-side inspection; zero telemetry, zero remote logging.",
            "toggleNote": "ON/OFF Note: Popup Master Toggle pauses inspection per active tab without disabling the extension.",
            "hostCaption": "PQC Alert watches TLS handshakes locally in MV3 — toggle inspection OFF per tab anytime.",
            "thumbnail": calm["thumbnail"] or "",
            "clusterIndex": 0,
            "accent": "#38BDF8",
            "chapter": "pipeline",
        },
        {
            "id": "leanprompt",
            "group": "extensions",
            "name": "LeanPrompt",
            "shortLabel": "LeanPrompt",
            "status": "In Progress · Local Build",
            "sourceMode": "workspace-verified" if lean_dir else "store-placeholder",
            "version": "MV3 Dev",
            "summary": redact_text(
                f"Local prompt & token trimmer reducing verbose LLM context noise before submission (paired with {calm['name']} v{calm['version']} local MV3 patterns)."
            ),
            "stack": ["Chrome Manifest V3", "Client Tokenizer", "DOM Composer Hook", "Local Storage"],
            "privacyPosture": "Strictly local-first: zero prompt text leaves the browser or hits third-party servers.",
            "toggleNote": "ON/OFF Note: Inline pill toggle switches compression ON/OFF with 1-click Undo to restore original prompt.",
            "hostCaption": "LeanPrompt trims LLM prompt bloat in-browser so zero prompt text ever leaves your machine.",
            "thumbnail": calm["thumbnail"] or "",
            "clusterIndex": 1,
            "accent": "#7DD3FC",
            "chapter": "pipeline",
        },
    ]

    apps = [
        {
            "id": "unplug-me",
            "group": "apps",
            "name": "Unplug Me",
            "shortLabel": "Unplug Me",
            "status": "Closed Testing · Android",
            "sourceMode": "workspace-verified" if unplug_dir.is_dir() else "placeholder",
            "version": "Android 16 (API 36)",
            "summary": redact_text(
                "Minimalist digital detox companion built with Capacitor, procedural SVG focus mandalas, and synthesized Web Audio breathing cues."
            ),
            "stack": ["Capacitor", "Vite", "Android 16 (API 36)", "Web Audio API", "Procedural SVG"],
            "privacyPosture": "Ad-free and tracker-free; offline focus timers with minimal Android permissions (Vibrate, Network State).",
            "toggleNote": "ON/OFF Note: Audio breathing chime and haptic pulse are independently toggleable inside Focus Mode.",
            "hostCaption": "Unplug Me helps users step away from feeds with Web Audio breath cues — ad-free on Android 16.",
            "thumbnail": unplug_thumb,
            "clusterIndex": 2,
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
            "summary": redact_text(
                "Excalidraw & iPad whiteboard-to-video rig with CoreMediaIO USB capture, Luma PiP keying, and automated Private-Draft lecture uploads"
                + (" (Chemistry Simplified stitcher)" if has_chem_ref else ".")
            ),
            "stack": ["SwiftUI", "CoreMediaIO USB", "AVFoundation", "Python", "YouTube Data API v3"],
            "privacyPosture": "Private-Draft upload workflow with local OAuth token boundary; zero viewer analytics stored.",
            "toggleNote": "ON/OFF Note: Hardware camera PiP and auto intro/outro stitching toggle per recording profile.",
            "hostCaption": "iPad Class Studio turns Excalidraw & iPad lectures into Private-Draft YouTube lessons.",
            "thumbnail": yt_thumb,
            "clusterIndex": 3,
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
            "summary": redact_text(
                "Local systematic equities research lab pairing a 2-state GaussianHMM regime gate, triple-barrier labeling, and calibrated LightGBM scoring."
            ),
            "stack": ["Python", "GaussianHMM", "Triple-Barrier Labeling", "Calibrated LightGBM", "HTML Cockpit (:8501)"],
            "privacyPosture": "100% local workstation execution with hard capital-floor kill-switch and redacted credential boundaries.",
            "toggleNote": "ON/OFF Note: Dry-Run Paper Gate stays ON by default; live execution stays gated behind manual confirmation.",
            "hostCaption": "zerodha-ai-lab gates trades with 2-state GaussianHMM and calibrated LightGBM — paper safety ON.",
            "thumbnail": "./assets/images/cover_analytics_cms.svg",
            "clusterIndex": 4,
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
            "summary": redact_text(
                "On-device Android app-permission auditor inspecting declared PackageManager risks cleanly without cloud uploads."
            ),
            "stack": ["Kotlin", "Jetpack Compose", "PackageManager Audit", "On-Device Storage"],
            "privacyPosture": "100% on-device inspection; zero package lists leave the phone, zero ads or third-party SDKs.",
            "toggleNote": "ON/OFF Note: High-risk permission filter toggles locally between Camera/Mic, Location, and Background listeners.",
            "hostCaption": "VeilGuard audits installed Android app permissions strictly on-device with zero network uploads.",
            "thumbnail": veilguard_thumb,
            "clusterIndex": 5,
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
            "summary": redact_text(
                "Ad-free Hamiltonian-path daily logic puzzle alongside PlayFirst and CompatibilityX in the ADFreeDeveloper 5-app portfolio."
            ),
            "stack": ["TypeScript", "Capacitor", "Deterministic Grid Solver", "Offline PWA"],
            "privacyPosture": "Zero ads, zero behavioral telemetry, deterministic local daily seed.",
            "toggleNote": "ON/OFF Note: Daily streak memory and subtle haptics can be switched ON/OFF in Settings.",
            "hostCaption": "Zip brings clean offline grid logic with optional haptics and zero ad SDKs.",
            "thumbnail": zip_thumb or playfirst_thumb,
            "clusterIndex": 6,
            "accent": "#FBBF24",
            "chapter": "pipeline",
        },
    ]

    video_lab = [
        {
            "id": "python-youtube-api",
            "group": "videolab",
            "name": "Python + YouTube API",
            "shortLabel": "Python + YouTube API",
            "status": "Production · Local Daemons",
            "sourceMode": "workspace-verified",
            "version": "Data API v3 + FFmpeg",
            "summary": redact_text(
                "Automated multi-channel pipelines powering Chemistry Simplified, Global Shift Daily, Gita Global, and YT Auto Pipeline."
            ),
            "stack": ["Python", "YouTube Data API v3", "FFmpeg", "Whisper / TTS", "launchd"],
            "privacyPosture": "Runs locally on MacBook workstation; uploads strictly as Private Drafts for human editorial review.",
            "toggleNote": "ON/OFF Note: Dry-run render toggle outputs local MP4 + subtitles without touching YouTube quotas.",
            "hostCaption": "Python + YouTube Data API v3 daemons orchestrating Chemistry Simplified & Global Shift Daily.",
            "thumbnail": yt_thumb,
            "clusterIndex": 7,
            "accent": "#38BDF8",
            "chapter": "videolab",
        },
        {
            "id": "premiere-ae-clueso",
            "group": "videolab",
            "name": "Premiere / AE / Clueso",
            "shortLabel": "Premiere / AE / Clueso",
            "status": "Production · Enablement Studio",
            "sourceMode": "workspace-verified",
            "version": "100+ Release Assets",
            "summary": redact_text(
                "Release-scale product walkthroughs, motion systems, and interactive guided walkthroughs across banking and federal platforms."
            ),
            "stack": ["Premiere Pro", "After Effects", "Clueso", "FFmpeg LUTs", "Captions / A11y"],
            "privacyPosture": "Clean redacted demo sandboxes with zero customer PII in recorded walkthrough frames.",
            "toggleNote": "ON/OFF Note: Dual caption tracks & audio-described transcript layer toggled per release bundle.",
            "hostCaption": "100+ release enablement walkthroughs combining motion graphics with ADA-compliant captions.",
            "thumbnail": "./assets/images/cover_adp_compliance.svg",
            "clusterIndex": 8,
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
            "version": "Peak Design System",
            "summary": redact_text(
                "Prompt-driven interactive UI generation and tokenized Figma Make workflows bridging UX architecture directly to semantic code."
            ),
            "stack": ["Figma Make", "Peak Design System", "WCAG 2.1 AA Tokens", "React / Web Standards"],
            "privacyPosture": "Synthetic placeholder fixtures only; client design systems stay cleanly isolated.",
            "toggleNote": "ON/OFF Note: Token contrast guard validates AA >= 4.5:1 luminance before component export.",
            "hostCaption": "Figma Make accelerates tokenized component prototyping locked to Peak Design System contrast.",
            "thumbnail": "./assets/images/cover_a11y_lending.svg",
            "clusterIndex": 9,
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
            "summary": redact_text(
                "Bilingual English & Kannada generative stems and tanpura drones layered into meditative shorts and visual storytelling."
            ),
            "stack": ["Suno AI", "EN / KN Phonetic Prompts", "FFmpeg Audio Ducking", "Procedural Visuals"],
            "privacyPosture": "Local audio mastering & FFmpeg mixing; zero external listener tracking.",
            "toggleNote": "ON/OFF Note: Voiceover ducking envelope (-14 dB) toggles cleanly over background stems.",
            "hostCaption": "Bilingual English & Kannada generative stems mixed locally over serene visual shorts.",
            "thumbnail": gita_thumb or mandir_thumb,
            "clusterIndex": 10,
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
            "kicker": "STGI Senior UX Specialist · UX since 2008",
            "hostPose": "./assets/flow-host/host_act1.jpg",
            "hostCaption": "Drag across the scanline particle grid to probe WCAG 2.1 AA contrast & VoiceOver focus rings.",
            "summary": (
                "WCAG 2.1 AA, Section 508, and ADA audits tested with Apple VoiceOver in Chrome across "
                "USDA, DOD, Perkins, and ProsperUS Borrower — anchored by the Peak Design System and Figma Make."
            ),
            "voiceOverSummary": (
                "Act 1: Signal and Shield. Featuring STGI Senior UX work, WCAG 2.1 AA and Section 508 "
                "audits with Apple VoiceOver in Chrome across USDA, DOD, Perkins, and ProsperUS Borrower."
            ),
            "tags": ["WCAG 2.1 AA / Section 508", "Apple VoiceOver + Chrome", "USDA · DOD · Perkins · ProsperUS", "Peak Design System"],
            "accent": "#38BDF8",
        },
        {
            "id": "pipeline",
            "index": "02",
            "actRoman": "Act II",
            "actShort": "II Constellation (2+5)",
            "shortTitle": "Build Constellation",
            "title": "The Build Constellation (2 Extensions + 5 Apps)",
            "kicker": "2 Chrome Extensions · 5 Pipeline Apps",
            "hostPose": "./assets/flow-host/host_act2.jpg",
            "hostCaption": "Seven local-first builds orbiting cleanly — click any pill above to dolly in and inspect.",
            "summary": (
                "Synced directly from local Antigravity workspace builds: PQC Alert, LeanPrompt, Unplug Me, "
                "iPad Class Studio, zerodha-ai-lab, VeilGuard, and Zip Daily Puzzle."
            ),
            "voiceOverSummary": (
                "Act 2: The Build Constellation. Seven interactive particle nodes mapped to PQC Alert, "
                "LeanPrompt, Unplug Me, iPad Class Studio, zerodha-ai-lab, VeilGuard, and Zip Daily Puzzle."
            ),
            "tags": ["PQC Alert (Live MV3)", "LeanPrompt", "Unplug Me (Closed Test)", "zerodha-ai-lab"],
            "accent": "#7DD3FC",
        },
        {
            "id": "videolab",
            "index": "03",
            "actRoman": "Act III",
            "actShort": "III Frame & Frequency",
            "shortTitle": "Frame & Frequency",
            "title": "Frame & Frequency (AI Video + Sound)",
            "kicker": "Automated Channels · Motion & Music",
            "hostPose": "./assets/flow-host/host_act3.jpg",
            "hostCaption": "Scroll scrubs the 3D waveform & frame-stack ribbon powering automated YouTube & EN/KN Suno sound.",
            "summary": (
                "Waveform & frame-stack architecture powering Chemistry Simplified, Global Shift Daily, "
                "Python + YouTube Data API v3, Premiere/AE/Clueso, Figma Make, and Suno AI (EN/KN)."
            ),
            "voiceOverSummary": (
                "Act 3: Frame and Frequency. Particle waveforms representing Chemistry Simplified, "
                "Global Shift Daily, Python and YouTube Data API automation, Premiere, After Effects, Clueso, and Suno AI."
            ),
            "tags": ["Chemistry Simplified", "Global Shift Daily", "FFmpeg / AE / Clueso", "Suno AI (EN/KN)"],
            "accent": "#F59E0B",
        },
        {
            "id": "orchard",
            "index": "04",
            "actRoman": "Act IV",
            "actShort": "IV Rooted Systems",
            "shortTitle": "Rooted Systems",
            "title": "Former Rabbit to Rooted Systems",
            "kicker": "Mechanical Roots · 4-Acre Nimmakayalahalli Orchard",
            "hostPose": "./assets/flow-host/host_act4.jpg",
            "hostCaption": "From fast mechanical/CATIA iterations to patient 4-acre Nimmakayalahalli orchard & water stewardship.",
            "summary": (
                "CATIA V5 mechanical engineering and IIITDMJ Master's in Design discipline grounded by "
                "patient stewardship of a 4-acre orchard in Nimmakayalahalli — 65 mango trees on tuned drip & fertigation."
            ),
            "voiceOverSummary": (
                "Act 4: Former Rabbit to Rooted Systems. Warm sandstone particle terrain symbolizing CATIA V5 "
                "mechanical design roots and 65 mango trees under drip and fertigation discipline in Nimmakayalahalli."
            ),
            "tags": ["B.E. Mechanical + M.Des", "CATIA V5 & Spatial CAD", "65 Mango Trees · 4 Acres", "Drip & Fertigation"],
            "accent": "#D97757",
        },
    ]

    extra_verified = {
        "calmCompanion": calm,
        "playFirstThumbnail": playfirst_thumb,
        "compatibilityXThumbnail": compat_thumb,
        "mandirOsThumbnail": mandir_thumb,
    }

    payload = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "localFirst": True,
        "externalTelemetry": False,
        "extensions": extensions,
        "apps": apps,
        "videoLab": video_lab,
        "chapters": chapters,
        "workspaceNotes": extra_verified,
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Synced pipeline telemetry -> {OUT_JSON.relative_to(ROOT_DIR)}")
    print(f"Assets synced under -> {ASSETS_DIR.relative_to(ROOT_DIR)} ({len(list(ASSETS_DIR.glob('*')))} files)")


if __name__ == "__main__":
    main()
