/**
 * Local-First Internal Virtual Assistant & Q&A Navigator for Vinod's 3D VR Studio.
 * Answers questions directly from verified portfolio & synced pipeline metadata
 * without any external LLM or analytics calls.
 */

const QUICK_PROMPTS = [
  { id: 'summary', label: 'About Vinod' },
  { id: 'a11y', label: 'STGI & Accessibility' },
  { id: 'builds', label: 'AI Apps & Extensions' },
  { id: 'cad', label: 'CAD, VR & Education' },
  { id: 'contact', label: 'Contact & Resume' }
];

export class VRAssistantBot {
  constructor({ profile, projects, pipeline, callbacks = {} }) {
    this.profile = profile || {};
    this.projects = projects || [];
    this.pipeline = pipeline || {};
    this.callbacks = callbacks;
    this.voiceEnabled = false;
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = Boolean(enabled);
    if (!this.voiceEnabled && typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel();
    }
  }

  speak(text) {
    if (!this.voiceEnabled || typeof window.speechSynthesis === 'undefined' || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }

  stopSpeech() {
    if (typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel();
    }
  }

  getQuickPrompts() {
    return QUICK_PROMPTS;
  }

  answer(query) {
    const q = String(query || '').trim().toLowerCase();
    const extCount = (this.pipeline.extensions || []).length;
    const appCount = (this.pipeline.apps || []).length;

    if (!q || q.includes('about') || q.includes('who') || q.includes('summary') || q.includes('hire') || q.includes('farm')) {
      return {
        roomId: 'aboutme',
        gesture: 'celebrate',
        reply:
          'Vinod N Nagabhushana is a Senior UX Specialist & AI Experience Architect with 8+ years across Enterprise Fintech, Healthcare, GovTech, and Spatial CAD/VR—holding an M.Des from IIITDMJ, B.E. Mechanical from VTU, and grounded systems focus from managing a farm.'
      };
    }

    if (q.includes('a11y') || q.includes('stgi') || q.includes('wcag') || q.includes('508') || q.includes('usda') || q.includes('access')) {
      return {
        roomId: 'enterprise',
        gesture: 'pointLeft',
        reply:
          'At STGI, Vinod leads release-scale accessibility (WCAG 2.1 AA, Section 508, VoiceOver in Chrome across USDA, DOD, Perkins & ProsperUS Borrower), built 100+ AI-assisted enablement assets, and partners closely with Figma Make and Peak Design System.'
      };
    }

    if (q.includes('adp') || q.includes('temenos') || q.includes('kony') || q.includes('bank') || q.includes('tax')) {
      return {
        roomId: 'enterprise',
        gesture: 'pointRight',
        reply:
          'At ADP he streamlined payroll tax (W2/W2C) and wage garnishment workflows via live testing; at Temenos (Kony) he architected Customer 360 Admin Console banking modules, omnichannel Campaign Management, and Loan flows.'
      };
    }

    if (q.includes('app') || q.includes('build') || q.includes('extension') || q.includes('pqc') || q.includes('unplug') || q.includes('zerodha') || q.includes('veilguard')) {
      return {
        roomId: 'pipeline',
        gesture: 'walk',
        reply:
          `Corridor II houses ${extCount} privacy-first Chrome extensions (PQC Alert, LeanPrompt) and ${appCount} pipeline apps including Unplug Me, iPad Class Studio, zerodha-ai-lab (HMM + LightGBM), VeilGuard, and Zip Daily Puzzle.`
      };
    }

    if (q.includes('video') || q.includes('youtube') || q.includes('suno') || q.includes('chemistry') || q.includes('audio') || q.includes('clueso')) {
      return {
        roomId: 'spatial',
        gesture: 'pointLeft',
        reply:
          'Corridor III showcases his AI media pipelines—Python + YouTube Data API v3 daemons for Chemistry Simplified and Global Shift Daily, Premiere/After Effects/Clueso guides, and EN/KN Suno AI audio stems.'
      };
    }

    if (q.includes('cad') || q.includes('vr') || q.includes('unity') || q.includes('kpit') || q.includes('grabcad') || q.includes('edu') || q.includes('degree')) {
      return {
        roomId: 'spatial',
        gesture: 'pointRight',
        reply:
          'Vinod holds an M.Des (IIITDM Jabalpur) and B.E. Mechanical (VTU), ranked Top 5 of 157 teams in KPIT’s Electric Bus contest, published 41 CAD models on GrabCAD (5,976+ downloads), and builds Unity VR/AR spatial prototypes.'
      };
    }

    if (q.includes('contact') || q.includes('email') || q.includes('resume') || q.includes('linkedin') || q.includes('reach')) {
      return {
        roomId: 'atrium',
        gesture: 'welcome',
        reply:
          'You can connect directly via LinkedIn Messenger (/in/vinodnskandha), email vinodnskandha@gmail.com, or grab his Resume PDF right from the top navigation bar.'
      };
    }

    return {
      roomId: null,
      gesture: 'welcome',
      reply:
        'Great question! Vinod bridges 8+ years of Enterprise UX & WCAG AA leadership (STGI, ADP, Temenos) with local-first AI tools, Python media pipelines, and 3D CAD/VR prototyping. Pick a quick room chip or try “STGI & Accessibility”!'
    };
  }
}
