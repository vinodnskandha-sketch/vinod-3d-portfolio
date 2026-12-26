/**
 * Local-First Internal Virtual Assistant, Expressive System Voiceover & Guided Walkthrough Controller.
 * Fixes Chrome cancel-race, GC cancellation, voice loading, and splits narration into natural
 * prosodic clauses with warm pitch/rate variation so the voiceover sounds human and expressive.
 */

const QUICK_PROMPTS = [
  { id: 'summary', label: 'About Vinod' },
  { id: 'a11y', label: 'STGI & Accessibility' },
  { id: 'builds', label: 'AI Apps & Extensions' },
  { id: 'cad', label: 'CAD, VR & Education' },
  { id: 'contact', label: 'Contact & Resume' }
];

const PREFERRED_MALE_VOICES = [
  'Google UK English Male',
  'Microsoft Guy Online (Natural)',
  'Microsoft Andrew Online (Natural)',
  'Microsoft Brian Online (Natural)',
  'Microsoft Ryan Online (Natural)',
  'Microsoft Christopher Online (Natural)',
  'Microsoft Eric Online (Natural)',
  'Microsoft Steffan Online (Natural)',
  'Daniel (Enhanced)',
  'Daniel (Premium)',
  'Daniel (English (UK))',
  'Daniel',
  'Rishi (Enhanced)',
  'Rishi (English (India))',
  'Rishi',
  'Aman',
  'Arthur',
  'Aaron',
  'Alex',
  'Oliver (Enhanced)',
  'Evan (Enhanced)',
  'Nathan (Enhanced)',
  'Tom (Enhanced)',
  'Lee (Enhanced)',
  'Malcolm (Enhanced)',
  'Microsoft David'
];

const NOVELTY_VOICE_RE =
  /novelty|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|organ|ralph|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox/i;

const MALE_VOICE_RE =
  /^(daniel|rishi|aman|arthur|aaron|alex|oliver|evan|nathan|tom|lee|malcolm|gordon|guy|andrew|brian|ryan|christopher|eric|steffan|david|mark|george|james)\b|english\s*male|\bmale\b/i;

const FEMALE_VOICE_RE =
  /^(samantha|zoe|ava|serena|allison|karen|kathy|moira|tara|tessa|victoria|kate|fiona|veena)\b|female/i;

const TONE_PROSODY = {
  warm: { pitch: 0.94, rate: 0.96 },
  proud: { pitch: 0.97, rate: 0.98 },
  calm: { pitch: 0.90, rate: 0.93 },
  curious: { pitch: 0.96, rate: 0.98 }
};

export class VRAssistantBot {
  constructor({ profile, projects, pipeline, callbacks = {} }) {
    this.profile = profile || {};
    this.projects = projects || [];
    this.pipeline = pipeline || {};
    this.callbacks = callbacks;

    this.voiceEnabled = true;
    this.soundPaused = false;
    this.isSpeaking = false;
    this.lastSpokenText = '';
    this.lastClipId = null;
    this.lastTone = 'warm';
    this.selectedVoice = null;
    this.activeEngine = 'Vinod Tone · Prabhat';
    this.currentAudio = null;
    this.audioOnDone = null;
    this.analyser = null;
    this.analyserData = null;
    this.activeUtterance = null;
    this.speakTimer = null;
    this.clauseTimer = null;
    this.keepAliveTimer = null;
    this.audioCtx = null;
    this.speechSessionId = 0;

    this.isMaleVoice = false;
    this.selectBestVoice = this.selectBestVoice.bind(this);
    this.initVoices();
  }

  getCandidateMaleVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    const clean = voices.filter((v) => /^en/i.test(v.lang) && !NOVELTY_VOICE_RE.test(v.name));
    const ordered = [];
    for (const name of PREFERRED_MALE_VOICES) {
      const m =
        clean.find((v) => v.name === name) ||
        clean.find((v) => v.name.toLowerCase().startsWith(name.toLowerCase()));
      if (m && !ordered.includes(m)) ordered.push(m);
    }
    for (const v of clean) {
      if (MALE_VOICE_RE.test(v.name) && !FEMALE_VOICE_RE.test(v.name) && !ordered.includes(v)) {
        ordered.push(v);
      }
    }
    return ordered;
  }

  cycleVoice() {
    const candidates = this.getCandidateMaleVoices();
    if (!candidates.length) return this.selectedVoice;
    const idx = candidates.indexOf(this.selectedVoice);
    this.selectedVoice = candidates[(idx + 1) % candidates.length];
    this.isMaleVoice = true;
    this.emitState();
    if (this.voiceEnabled && !this.soundPaused && this.lastSpokenText) {
      this.speak(this.lastSpokenText, { tone: this.lastTone });
    }
    return this.selectedVoice;
  }

  selectBestVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;

    const candidates = this.getCandidateMaleVoices();
    if (candidates.length) {
      if (!candidates.includes(this.selectedVoice)) {
        this.selectedVoice = candidates[0];
      }
      this.isMaleVoice = true;
      this.emitState();
      return;
    }

    const cleanVoices = voices.filter((v) => /^en/i.test(v.lang) && !NOVELTY_VOICE_RE.test(v.name));
    const neutralFallback = cleanVoices.find((v) => !FEMALE_VOICE_RE.test(v.name));
    const chosen = neutralFallback || cleanVoices[0] || voices.find((v) => /^en/i.test(v.lang)) || voices[0] || null;
    this.selectedVoice = chosen;
    this.isMaleVoice = Boolean(chosen && MALE_VOICE_RE.test(chosen.name));
    this.emitState();
  }

  initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.selectBestVoice();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', this.selectBestVoice);
    } else {
      window.speechSynthesis.onvoiceschanged = this.selectBestVoice;
    }
  }

  emitState() {
    this.callbacks.onSoundStateChange?.({
      enabled: this.voiceEnabled,
      paused: this.soundPaused,
      speaking: this.isSpeaking,
      voiceName: this.activeEngine || this.selectedVoice?.name || 'Vinod Tone · Prabhat'
    });
  }

  /**
   * Returns real-time 0..1 syllable amplitude from Web Audio AnalyserNode (or natural fallback wave)
   * so the 3D avatar's mouth and jaw stay synchronized while explaining.
   */
  getSpeechLevel() {
    if (!this.voiceEnabled || this.soundPaused || !this.isSpeaking) return 0;
    if (this.analyser && this.analyserData && this.currentAudio && !this.currentAudio.paused) {
      try {
        this.analyser.getByteTimeDomainData(this.analyserData);
        let sum = 0;
        for (let i = 0; i < this.analyserData.length; i++) {
          const v = (this.analyserData[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this.analyserData.length);
        return Math.min(1, Math.max(0, (rms - 0.012) * 5.2));
      } catch {
        // fallback below
      }
    }
    const t = performance.now() * 0.001;
    const syll = 0.42 + 0.35 * Math.sin(t * 14.5) + 0.2 * Math.sin(t * 23.0 + 1.1);
    return Math.min(1, Math.max(0.08, syll));
  }

  unlockAudio() {
    if (typeof window === 'undefined') return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !this.audioCtx) {
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume();
      }
    } catch {
      // ignore Web Audio restriction
    }
    if ('speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.getVoices();
      } catch {
        // ignore
      }
    }
  }

  playChime(freq = 528) {
    if (!this.voiceEnabled || this.soundPaused) return;
    try {
      this.unlockAudio();
      if (!this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // ignore
    }
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = Boolean(enabled);
    if (!this.voiceEnabled) {
      this.stopSpeech();
    } else {
      this.unlockAudio();
      if (!this.soundPaused && (this.lastClipId || this.lastSpokenText)) {
        this.speak(this.lastSpokenText, { tone: this.lastTone, clipId: this.lastClipId });
      }
    }
    this.emitState();
  }

  pauseSound() {
    this.soundPaused = true;
    if (this.currentAudio && !this.currentAudio.paused) {
      this.currentAudio.pause();
      this.isSpeaking = false;
    } else {
      this.stopSpeech();
    }
    this.emitState();
  }

  resumeSound() {
    this.soundPaused = false;
    this.unlockAudio();
    if (this.voiceEnabled && this.currentAudio && this.currentAudio.paused && this.currentAudio.src) {
      this.currentAudio
        .play()
        .then(() => {
          this.isSpeaking = true;
          this.emitState();
        })
        .catch(() => {
          this.speak(this.lastSpokenText, { tone: this.lastTone, clipId: this.lastClipId });
        });
      return;
    }
    this.emitState();
    if (this.voiceEnabled && (this.lastClipId || this.lastSpokenText)) {
      this.speak(this.lastSpokenText, { tone: this.lastTone, clipId: this.lastClipId });
    }
  }

  togglePauseSound() {
    if (this.soundPaused) {
      this.resumeSound();
    } else {
      this.pauseSound();
    }
    return this.soundPaused;
  }

  /**
   * Speaks via studio-grade neural male audio tracks first (energetic human prosody & rise/fall),
   * falling back cleanly to system Web Speech only for arbitrary unmatched custom queries.
   */
  speak(text, { tone = 'warm', clipId = null, onDone } = {}) {
    if (!text && !clipId) return;
    this.lastSpokenText = text;
    this.lastClipId = clipId;
    this.lastTone = tone;
    this.speechSessionId += 1;
    const sessionId = this.speechSessionId;

    this.clearAudioOnly();
    if (this.speakTimer) clearTimeout(this.speakTimer);
    if (this.clauseTimer) clearTimeout(this.clauseTimer);
    this.speakTimer = null;
    this.clauseTimer = null;

    if (!this.voiceEnabled || this.soundPaused) {
      return;
    }

    if (clipId && typeof Audio !== 'undefined') {
      const audio = new Audio(`./assets/audio/${clipId}.mp3?v=20261226h`);
      audio.crossOrigin = 'anonymous';
      audio.preload = 'auto';
      this.currentAudio = audio;
      this.audioOnDone = onDone || null;
      this.activeEngine = 'Vinod Tone · Prabhat';

      // Wire Web Audio AnalyserNode when AudioContext is running for real-time lip-sync
      try {
        if (this.audioCtx && this.audioCtx.state === 'running') {
          const src = this.audioCtx.createMediaElementSource(audio);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 128;
          src.connect(analyser);
          analyser.connect(this.audioCtx.destination);
          this.analyser = analyser;
          this.analyserData = new Uint8Array(analyser.frequencyBinCount);
        } else {
          this.analyser = null;
          this.analyserData = null;
        }
      } catch {
        this.analyser = null;
        this.analyserData = null;
      }

      audio.onplay = () => {
        if (sessionId !== this.speechSessionId) return;
        this.isSpeaking = true;
        this.emitState();
      };

      audio.onended = () => {
        if (sessionId !== this.speechSessionId) return;
        this.isSpeaking = false;
        this.currentAudio = null;
        this.emitState();
        const done = this.audioOnDone;
        this.audioOnDone = null;
        done?.();
      };

      audio.onerror = () => {
        if (sessionId !== this.speechSessionId) return;
        this.currentAudio = null;
        this.speakWithWebSpeech(text, { tone, onDone, sessionId });
      };

      audio.play().catch(() => {
        if (sessionId !== this.speechSessionId) return;
        this.currentAudio = null;
        this.speakWithWebSpeech(text, { tone, onDone, sessionId });
      });
      return;
    }

    this.speakWithWebSpeech(text, { tone, onDone, sessionId });
  }

  speakWithWebSpeech(text, { tone = 'warm', onDone, sessionId }) {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.isSpeaking = false;
      this.emitState();
      onDone?.();
      return;
    }

    const synth = window.speechSynthesis;
    const hadPending = synth.speaking || synth.pending;

    try {
      if (hadPending) synth.cancel();
      if (synth.paused) synth.resume();
    } catch {
      // ignore
    }

    const clauses = text
      .split(/(?<=[.!?—])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const list = clauses.length ? clauses : [text];
    const baseProsody = TONE_PROSODY[tone] || TONE_PROSODY.warm;

    const speakClause = (idx) => {
      if (sessionId !== this.speechSessionId || !this.voiceEnabled || this.soundPaused) return;
      if (idx >= list.length) {
        this.isSpeaking = false;
        this.activeUtterance = null;
        if (this.keepAliveTimer) {
          clearInterval(this.keepAliveTimer);
          this.keepAliveTimer = null;
        }
        this.emitState();
        onDone?.();
        return;
      }

      try {
        this.selectBestVoice();
        const phrase = list[idx];
        const utter = new SpeechSynthesisUtterance(phrase);
        this.activeUtterance = utter;

        if (this.selectedVoice) {
          utter.voice = this.selectedVoice;
          utter.lang = this.selectedVoice.lang || 'en-US';
          this.activeEngine = this.selectedVoice.name;
        } else {
          utter.lang = 'en-US';
        }

        const isQuestion = phrase.endsWith('?');
        const isLast = idx === list.length - 1;
        const genderAdjust = this.isMaleVoice ? 0 : -0.09;
        utter.pitch = Math.min(
          1.12,
          Math.max(0.78, baseProsody.pitch + genderAdjust + (isQuestion ? 0.04 : isLast ? -0.025 : idx % 2 === 0 ? 0.015 : 0))
        );
        utter.rate = Math.min(1.06, Math.max(0.88, baseProsody.rate + (idx === 0 ? 0.015 : 0)));
        utter.volume = 1.0;

        utter.onstart = () => {
          if (sessionId !== this.speechSessionId) return;
          this.isSpeaking = true;
          this.emitState();
        };

        utter.onend = () => {
          if (sessionId !== this.speechSessionId) return;
          this.clauseTimer = setTimeout(() => speakClause(idx + 1), isLast ? 0 : 160);
        };

        utter.onerror = () => {
          if (sessionId !== this.speechSessionId) return;
          this.isSpeaking = false;
          this.activeUtterance = null;
          this.emitState();
        };

        if (!this.keepAliveTimer) {
          this.keepAliveTimer = setInterval(() => {
            if (synth.speaking && !this.soundPaused) {
              try {
                synth.resume();
              } catch {
                // ignore
              }
            }
          }, 8000);
        }

        synth.speak(utter);
      } catch {
        this.isSpeaking = false;
        this.emitState();
      }
    };

    if (hadPending) {
      this.speakTimer = setTimeout(() => speakClause(0), 70);
    } else {
      speakClause(0);
    }
  }

  clearAudioOnly() {
    this.analyser = null;
    this.analyserData = null;
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.src = '';
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    this.audioOnDone = null;
  }

  stopSpeech() {
    this.speechSessionId += 1;
    this.clearAudioOnly();
    if (this.speakTimer) clearTimeout(this.speakTimer);
    if (this.clauseTimer) clearTimeout(this.clauseTimer);
    if (this.keepAliveTimer) clearInterval(this.keepAliveTimer);
    this.speakTimer = null;
    this.clauseTimer = null;
    this.keepAliveTimer = null;
    this.activeUtterance = null;
    this.isSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.emitState();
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
        tone: 'warm',
        clipId: 'qa-summary',
        reply:
          'Vinod N Nagabhushana is a Senior UX Specialist & AI Experience Architect with 8+ years across Enterprise Fintech, Healthcare, GovTech, and Spatial CAD/VR—holding an M.Des from IIITDMJ, B.E. Mechanical from VTU, and grounded systems focus from managing a farm.'
      };
    }

    if (q.includes('a11y') || q.includes('stgi') || q.includes('wcag') || q.includes('508') || q.includes('usda') || q.includes('access')) {
      return {
        roomId: 'enterprise',
        gesture: 'pointLeft',
        tone: 'proud',
        clipId: 'qa-a11y',
        reply:
          'At STGI, Vinod leads release-scale accessibility—WCAG 2.1 AA, Section 508, and VoiceOver in Chrome across USDA, DOD, Perkins & ProsperUS Borrower—plus 100+ AI-assisted enablement assets paired with Peak Design System.'
      };
    }

    if (q.includes('adp') || q.includes('temenos') || q.includes('kony') || q.includes('bank') || q.includes('tax')) {
      return {
        roomId: 'enterprise',
        gesture: 'pointRight',
        tone: 'calm',
        clipId: 'qa-adp',
        reply:
          'At ADP he streamlined payroll tax (W2/W2C) and wage garnishment workflows via live testing. At Temenos (Kony), he architected Customer 360 Admin Console banking modules, omnichannel Campaigns, and Loan flows.'
      };
    }

    if (q.includes('app') || q.includes('build') || q.includes('extension') || q.includes('pqc') || q.includes('unplug') || q.includes('zerodha') || q.includes('veilguard')) {
      return {
        roomId: 'pipeline',
        gesture: 'walk',
        tone: 'curious',
        clipId: 'qa-builds',
        reply:
          `Corridor II houses ${extCount} privacy-first Chrome extensions (PQC Alert, LeanPrompt) and ${appCount} pipeline apps including Unplug Me, iPad Class Studio, zerodha-ai-lab (HMM + LightGBM), VeilGuard, and Zip Daily Puzzle.`
      };
    }

    if (q.includes('video') || q.includes('youtube') || q.includes('suno') || q.includes('chemistry') || q.includes('audio') || q.includes('clueso')) {
      return {
        roomId: 'spatial',
        gesture: 'pointLeft',
        tone: 'warm',
        clipId: 'qa-video',
        reply:
          'Corridor III showcases his AI media pipelines—Python + YouTube Data API daemons for Chemistry Simplified and Global Shift Daily, Premiere/After Effects/Clueso guides, and EN/KN Suno AI audio stems.'
      };
    }

    if (q.includes('cad') || q.includes('vr') || q.includes('unity') || q.includes('kpit') || q.includes('grabcad') || q.includes('edu') || q.includes('degree')) {
      return {
        roomId: 'spatial',
        gesture: 'pointRight',
        tone: 'proud',
        clipId: 'qa-cad',
        reply:
          'Vinod holds an M.Des from IIITDM Jabalpur and B.E. Mechanical from VTU, ranked Top 5 of 157 teams in KPIT’s Electric Bus contest, published 41 CAD models on GrabCAD with 5,976+ downloads, and prototypes Unity VR/AR scenes.'
      };
    }

    if (q.includes('contact') || q.includes('email') || q.includes('resume') || q.includes('linkedin') || q.includes('reach')) {
      return {
        roomId: 'atrium',
        gesture: 'welcome',
        tone: 'warm',
        clipId: 'qa-contact',
        reply:
          'You can connect directly via LinkedIn Messenger (/in/vinodnskandha), email vinodnskandha@gmail.com, or open his Resume PDF right from the top navigation bar.'
      };
    }

    return {
      roomId: null,
      gesture: 'welcome',
      tone: 'warm',
      clipId: null,
      reply:
        'Vinod bridges 8+ years of Enterprise UX & WCAG AA leadership (STGI, ADP, Temenos) with local-first AI tools, Python media pipelines, and 3D CAD/VR prototyping. Pick any room chip or try “STGI & Accessibility”!'
    };
  }
}
