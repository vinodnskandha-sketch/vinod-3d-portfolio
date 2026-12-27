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

const AUDIO_TRANSLATED_CLIPS = new Set([
  'tour-atrium',
  'tour-ai-learning',
  'tour-creator',
  'tour-stgi-a11y',
  'tour-enablement',
  'tour-adp-temenos',
  'tour-extensions',
  'tour-apps',
  'tour-kpit-cad',
  'tour-ergonomics',
  'tour-vr-media',
  'tour-finish',
  'qa-summary'
]);

const LANG_META = {
  en: { label: 'EN', locale: 'en-IN', voiceLabel: 'Prabhat · EN' },
  hi: { label: 'HI', locale: 'hi-IN', voiceLabel: 'Madhur · हिंदी' },
  te: { label: 'TE', locale: 'te-IN', voiceLabel: 'Mohan · తెలుగు' },
  kn: { label: 'KN', locale: 'kn-IN', voiceLabel: 'Gagan · ಕನ್ನಡ' }
};

const LOCALIZED_TEXT = {
  hi: {
    'tour-atrium': 'नमस्ते! मैं विनोद हूँ, एक मल्टी-डिसिप्लिनरी टेक प्रोफेशनल और डिज़ाइन जनरलिस्ट। मैंने मैकेनिकल इंजीनियरिंग और एर्गोनॉमिक्स से शुरुआत की, फिर एंटरप्राइज़ UX डिज़ाइन, वीडियो क्रिएशन और यूट्यूब में विस्तार किया, और आज इन सभी को निरंतर AI लर्निंग के साथ इस 12-कोनों वाले 360° स्टूडियो में जोड़ता हूँ।',
    'tour-ai-learning': 'रोड 01: मेरी वर्तमान टेक और AI लर्निंग यात्रा — मुझे नए AI मॉडल्स एक्सप्लोर करना, एजेंटिक वर्कफ़्लो और पायथन ऑटोमेशन पाइपलाइन बनाना पसंद है।',
    'tour-creator': 'रोड 02: मेरा वीडियो क्रिएटर और यूट्यूबर रूप — मैं Chemistry Simplified और Global Shift Daily चलाता हूँ, Premiere व After Effects में एडिटिंग करता हूँ और Suno AI संगीत बनाता हूँ।',
    'tour-stgi-a11y': 'रोड 03: STGI में मेरा एंड-टू-एंड डिज़ाइन दायरा — जहाँ मैं सभी फ़ेडरल प्रोग्राम्स के लिए UX और WCAG 2.1 AA एक्सेसिबिलिटी के साथ-साथ डिज़ाइन ऑटोमेशन, विज़ुअल स्टोरी PPTs, Clueso गाइड्स, इवेंट प्रिंट मीडिया और मार्केटिंग कोलैटरल संभालता हूँ।',
    'tour-enablement': 'रोड 04: हालिया प्लेबुक से आगे बढ़कर अब मैं लाइव AI इंटीग्रेटेड कोडेड फ़िक्स, Figma Make और Peak डिज़ाइन सिस्टम ऑटोमेशन पर काम कर रहा हूँ।',
    'tour-adp-temenos': 'रोड 05: मेरा FinTech अनुभव — ADP में मैंने पेरोल टैक्स व वेज गार्निशमेंट वर्कफ़्लो सुधारे, और उससे पहले Temenos में Customer 360 बैंकिंग मॉड्यूल्स डिज़ाइन किए।',
    'tour-extensions': 'रोड 06: मैंने दैनिक ज़रूरतों के लिए ज़ीरो-टेलीमेट्री क्रोम एक्सटेंशन्स बनाए — क्वांटम सुरक्षा के लिए PQC Alert और प्राइवेट टोकन ट्रिमिंग के लिए LeanPrompt।',
    'tour-apps': 'रोड 07: मेरे पाँच सक्रिय एप्स — Unplug Me, iPad Class Studio, Zerodha AI Lab (HMM + LightGBM), VeilGuard और Zip Daily Puzzle।',
    'tour-kpit-cad': 'रोड 08: मेरी मैकेनिकल इंजीनियरिंग नींव — KPIT इलेक्ट्रिक बस प्रतियोगिता में Top 5 और GrabCAD पर 41 3D CAD मॉडल्स (लगभग 6,000 डाउनलोड)।',
    'tour-ergonomics': 'रोड 09: IIITDM जबलपुर से M.Des और एर्गोनॉमिस्ट की मेरी शिक्षा, जिसने मुझे हर उत्पाद को मानव-केंद्रित और सहज कोणों से देखना सिखाया।',
    'tour-vr-media': 'रोड 10: मैं इसी स्थानिक समझ को Unity VR, AR डिस्प्ले और रियल-टाइम ऑर्बिटल 3D शेडर्स में बदलता हूँ।',
    'tour-finish': 'यही मेरी 12 कोनों की 360° कहानी पूरी करता है—इंजीनियरिंग, UX, वीडियो, AI और फ़ार्म प्रबंधन के संतुलन के साथ एक डिज़ाइन-टेक जनरलिस्ट के रूप में!',
    'qa-summary': 'नमस्ते, मैं विनोद हूँ—UX डिज़ाइन, वीडियो क्रिएशन, यूट्यूब, AI लर्निंग, मैकेनिकल इंजीनियरिंग, एर्गोनॉमिक्स और फ़ार्म अनुभव को जोड़ने वाला एक जनरलिस्ट।'
  },
  te: {
    'tour-atrium': 'నమస్కారం! నేను వినోద్‌ను, మల్టీ-డిసిప్లినరీ టెక్ ప్రొఫెషనల్ & డిజైన్ జనరలిస్ట్‌ను. మెకానికల్ ఇంజనీరింగ్ & ఎర్గోనామిక్స్‌తో ప్రారంభించి, ఎంటర్‌ప్రైజ్ UX డిజైన్, వీడియో క్రియేషన్ మరియు యూట్యూబ్ ద్వారా ఇప్పుడు నిరంతర AI లెర్నింగ్‌తో వీటన్నింటినీ ఈ 12 కోణాల 360° స్టూడియోలో కలుపుతున్నాను.',
    'tour-ai-learning': 'రోడ్ 01: నా ప్రస్తుత టెక్ & AI లెర్నింగ్ ప్రయాణం — ఏజెంటిక్ వర్క్‌ఫ్లోలు, పైథాన్ ఆటోమేషన్ మరియు లోకల్-ఫస్ట్ టూల్స్ నిర్మించడం నాకు ఎంతో ఇష్టం.',
    'tour-creator': 'రోడ్ 02: వీడియో క్రియేటర్, ఎడిటర్ & యూట్యూబర్‌గా నా పని — Chemistry Simplified, Global Shift Daily ఛానెల్స్, Premiere ఎడిట్స్ మరియు Suno AI మ్యూజిక్ ఇక్కడ ఉన్నాయి.',
    'tour-stgi-a11y': 'రోడ్ 03: STGI లో నా ఎండ్-టు-ఎండ్ డిజైన్ బాధ్యత — అన్ని ఫెడరల్ ప్రోగ్రామ్స్ కోసం UX & WCAG 2.1 AA యాక్సెసిబిలిటీతో పాటు డిజైన్ ఆటోమేషన్, విజువల్ PPTs, Clueso గైడ్స్, ప్రింట్ మీడియా మరియు మార్కెటింగ్ కొలేటరల్ నిర్వహిస్తున్నాను.',
    'tour-enablement': 'రోడ్ 04: ప్లేబుక్ పునాది నుండి ముందుకు వెళ్లి లైవ్ AI కోడెడ్ ఫిక్సులు, Figma Make మరియు Peak డిజైన్ సిస్టమ్ ఆటోమేషన్ చేస్తున్నాను.',
    'tour-adp-temenos': 'రోడ్ 05: నా FinTech అనుభవం — ADP లో పేరోల్ టాక్స్ ప్రక్రియలు సులభం చేశాను, మరియు Temenos లో Customer 360 బ్యాంకింగ్ మాడ్యూల్స్ డిజైన్ చేశాను.',
    'tour-extensions': 'రోడ్ 06: నేను నిర్మించిన ప్రైవసీ క్రోమ్ ఎక్స్‌టెన్షన్లు — క్వాంటం రక్షణకు PQC Alert మరియు టోకెన్ ట్రిమ్మింగ్‌కు LeanPrompt.',
    'tour-apps': 'రోడ్ 07: నేను రూపొందిస్తున్న ఐదు యాప్‌లు — Unplug Me, iPad Class Studio, Zerodha AI Lab, VeilGuard మరియు Zip Daily Puzzle.',
    'tour-kpit-cad': 'రోడ్ 08: నా మెకానికల్ ఇంజనీరింగ్ పునాది — KPIT ఎలక్ట్రిక్ బస్సు పోటీలో Top 5 మరియు GrabCAD లో 41 3D CAD మోడల్స్.',
    'tour-ergonomics': 'రోడ్ 09: IIITDM జబల్‌పూర్ M.Des మరియు ఎర్గోనమిస్ట్‌గా నా హ్యూమన్-ఫ్యాక్టర్స్ దృక్కోణం.',
    'tour-vr-media': 'రోడ్ 10: యూనిటీ VR, AR ఇంటర్‌ఫేసులు మరియు 3D ఆర్బిటల్ షేడర్లతో నేను చేసిన స్పేషియల్ ప్రయోగాలు.',
    'tour-finish': 'ఇదే నా 12 కోణాల 360° కథ — ఇంజనీరింగ్, UX, వీడియో, AI మరియు ఫామ్ అనుభవం కలిసిన ఒక క్రియేటివ్ జనరలిస్ట్ ప్రయాణం!',
    'qa-summary': 'నమస్కారం, నేను వినోద్‌ను — UX డిజైన్, వీడియో క్రియేషన్, AI లెర్నింగ్, మెకానికల్ ఇంజనీరింగ్ & ఎర్గోనామిక్స్ కలిపిన జనరలిస్ట్‌ను.'
  },
  kn: {
    'tour-atrium': 'ನಮಸ್ಕಾರ! ನಾನು ವಿನೋದ್, ಮಲ್ಟಿ-ಡಿಸಿಪ್ಲಿನರಿ ಟೆಕ್ ಪ್ರೊಫೆಷನಲ್ ಮತ್ತು ಡಿಸೈನ್ ಜನರಲಿಸ್ಟ್. ಮೆಕ್ಯಾನಿಕಲ್ ಎಂಜಿನಿಯರಿಂಗ್ ಮತ್ತು ಎರ್ಗೋನಾಮಿಕ್ಸ್‌ನಿಂದ ಆರಂಭಿಸಿ, ಎಂಟರ್‌ಪ್ರೈಸ್ UX ಡಿಸೈನ್, ವಿಡಿಯೋ ಕ್ರಿಯೇಷನ್ ಹಾಗೂ ಯೂಟ್ಯೂಬ್ ಮೂಲಕ ಇಂದು ನಿರಂತರ AI ಕಲಿಕೆಯೊಂದಿಗೆ ಇವೆಲ್ಲವನ್ನೂ ಈ 12 ಮೂಲೆಗಳ 360° ಸ್ಟುಡಿಯೋದಲ್ಲಿ ಸೇರಿಸುತ್ತಿದ್ದೇನೆ.',
    'tour-ai-learning': 'ಮಾರ್ಗ 01: ನನ್ನ ಈಗಿನ ಟೆಕ್ ಮತ್ತು AI ಕಲಿಕೆ — ಏಜೆಂಟಿಕ್ ವರ್ಕ್‌ಫ್ಲೋಗಳು, ಪೈಥಾನ್ ಆಟೋಮೇಷನ್ ಹಾಗೂ ಲೋಕಲ್-ಫಸ್ಟ್ ಟೂಲ್‌ಗಳನ್ನು ನಿರ್ಮಿಸುವುದು ನನ್ನ ಆಸಕ್ತಿ.',
    'tour-creator': 'ಮಾರ್ಗ 02: ವಿಡಿಯೋ ಕ್ರಿಯೇಟರ್, ಎಡಿಟರ್ ಮತ್ತು ಯೂಟ್ಯೂಬರ್ ಆಗಿ ನನ್ನ ಕೆಲಸ — Chemistry Simplified, Global Shift Daily, Premiere ಎಡಿಟ್‌ಗಳು ಮತ್ತು Suno AI ಸಂಗೀತ.',
    'tour-stgi-a11y': 'ಮಾರ್ಗ 03: STGI ನಲ್ಲಿ ನನ್ನ ಎಂಡ್-ಟು-ಎಂಡ್ ಡಿಸೈನ್ ಜವಾಬ್ದಾರಿ — ಎಲ್ಲಾ ಫೆಡರಲ್ ಪ್ರೋಗ್ರಾಮ್‌ಗಳಿಗಾಗಿ UX ಮತ್ತು WCAG 2.1 AA ಆಕ್ಸೆಸಿಬಿಲಿಟಿ ಜೊತೆಗೆ ಡಿಸೈನ್ ಆಟೋಮೇಷನ್, ವಿಜುವಲ್ PPTs, Clueso ಗೈಡ್‌ಗಳು, ಪ್ರಿಂಟ್ ಮೀಡಿಯಾ ಮತ್ತು ಮಾರ್ಕೆಟಿಂಗ್ ಕೊಲ್ಯಾಟರಲ್ ನಿರ್ವಹಿಸುತ್ತೇನೆ.',
    'tour-enablement': 'ಮಾರ್ಗ 04: ಪ್ಲೇಬುಕ್ ಹಂತದಿಂದ ಮುಂದೆ ಸಾಗಿ ಲೈವ್ AI ಕೋಡೆಡ್ ಫಿಕ್ಸ್‌ಗಳು, Figma Make ಮತ್ತು Peak ಡಿಸೈನ್ ಸಿಸ್ಟಮ್ ಆಟೋಮೇಷನ್ ಮಾಡುತ್ತಿದ್ದೇನೆ.',
    'tour-adp-temenos': 'ಮಾರ್ಗ 05: ನನ್ನ FinTech ಅನುಭವ — ADP ನಲ್ಲಿ ಪೇರೋಲ್ ಟ್ಯಾಕ್ಸ್ ಪ್ರಕ್ರಿಯೆಗಳನ್ನು ಸರಳಗೊಳಿಸಿದೆ ಮತ್ತು Temenos ನಲ್ಲಿ Customer 360 ಬ್ಯಾಂಕಿಂಗ್ ಮಾಡ್ಯೂಲ್‌ಗಳನ್ನು ವಿನ್ಯಾಸಗೊಳಿಸಿದೆ.',
    'tour-extensions': 'ಮಾರ್ಗ 06: ನಾನು ನಿರ್ಮಿಸಿದ ಪ್ರೈವಸಿ ಕ್ರೋಮ್ ಎಕ್ಸ್‌ಟೆನ್ಷನ್‌ಗಳಾದ PQC Alert ಮತ್ತು LeanPrompt.',
    'tour-apps': 'ಮಾರ್ಗ 07: ನಾನು ಅಭಿವೃದ್ಧಿಪಡಿಸುತ್ತಿರುವ ಐದು ಆ್ಯಪ್‌ಗಳು — Unplug Me, iPad Class Studio, Zerodha AI Lab, VeilGuard ಮತ್ತು Zip Daily Puzzle.',
    'tour-kpit-cad': 'ಮಾರ್ಗ 08: ನನ್ನ ಮೆಕ್ಯಾನಿಕಲ್ ಎಂಜಿನಿಯರಿಂಗ್ ಹಿನ್ನೆಲೆ — KPIT ಎಲೆಕ್ಟ್ರಿಕ್ ಬಸ್ ಟಾಪ್ 5 ಮತ್ತು GrabCAD ನಲ್ಲಿ 41 3D CAD ಮಾದರಿಗಳು.',
    'tour-ergonomics': 'ಮಾರ್ಗ 09: IIITDM ಜಬಲ್‌ಪುರ M.Des ಮತ್ತು ಎರ್ಗೋನಮಿಸ್ಟ್ ಆಗಿ ನನ್ನ ಮಾನವ-ಕೇಂದ್ರಿತ ವಿನ್ಯಾಸ ದೃಷ್ಟಿಕೋನ.',
    'tour-vr-media': 'ಮಾರ್ಗ 10: ಯೂನಿಟಿ VR, AR ಇಂಟರ್‌ಫೇಸ್‌ಗಳು ಮತ್ತು 3D ಆರ್ಬಿಟಲ್ ಶೇಡರ್ ಪ್ರಯೋಗಗಳು.',
    'tour-finish': 'ಇದು ನನ್ನ 12 ಮೂಲೆಗಳ 360° ಕಥೆ — ಎಂಜಿನಿಯರಿಂಗ್, UX, ವಿಡಿಯೋ, AI ಮತ್ತು ಫಾರ್ಮ್ ಅನುಭವವನ್ನು ಸೇರಿಸಿದ ಒಬ್ಬ ಕ್ರಿಯೇಟಿವ್ ಜನರಲಿಸ್ಟ್ ಪಯಣ!',
    'qa-summary': 'ನಮಸ್ಕಾರ, ನಾನು ವಿನೋದ್ — UX ಡಿಸೈನ್, ವಿಡಿಯೋ ಕ್ರಿಯೇಷನ್, AI ಕಲಿಕೆ, ಮೆಕ್ಯಾನಿಕಲ್ ಎಂಜಿನಿಯರಿಂಗ್ ಮತ್ತು ಎರ್ಗೋನಾಮಿಕ್ಸ್ ಸೇರಿಸಿದ ಜನರಲಿಸ್ಟ್.'
  }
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
    this.language = 'en'; // English default; switchable to hi, te, kn
    this.lastSpokenText = '';
    this.lastClipId = null;
    this.lastTone = 'warm';
    this.selectedVoice = null;
    this.activeEngine = 'Prabhat · EN';
    this.currentAudio = null;
    this.sharedAudio = null;
    this.sharedAudioSource = null;
    this.audioOnDone = null;
    this.analyser = null;
    this.analyserData = null;
    this.freqData = null;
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

    // Never fall back to a female browser voice (keeps male identity strictly consistent)
    const cleanVoices = voices.filter(
      (v) => /^en/i.test(v.lang) && !NOVELTY_VOICE_RE.test(v.name) && !FEMALE_VOICE_RE.test(v.name)
    );
    const chosen = cleanVoices.find((v) => MALE_VOICE_RE.test(v.name)) || null;
    this.selectedVoice = chosen;
    this.isMaleVoice = Boolean(chosen);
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
    const meta = LANG_META[this.language] || LANG_META.en;
    this.callbacks.onSoundStateChange?.({
      enabled: this.voiceEnabled,
      paused: this.soundPaused,
      speaking: this.isSpeaking,
      language: this.language,
      voiceName: this.activeEngine || meta.voiceLabel
    });
  }

  setLanguage(lang = 'en') {
    const next = LANG_META[lang] ? lang : 'en';
    this.language = next;
    this.activeEngine = LANG_META[next].voiceLabel;
    this.stopSpeech();
    this.emitState();
    return next;
  }

  getLocalizedCaption(clipId, fallbackText) {
    if (this.language !== 'en' && clipId && LOCALIZED_TEXT[this.language]?.[clipId]) {
      return LOCALIZED_TEXT[this.language][clipId];
    }
    return fallbackText;
  }

  /**
   * Returns real-time 0..1 syllable amplitude + 5 frequency bands from Web Audio AnalyserNode
   * so both the 2D/VR chatbot portrait lip-sync and the 3D hologram stay locked to every syllable.
   */
  getSpeechMetrics() {
    if (!this.voiceEnabled || this.soundPaused || !this.isSpeaking) {
      return { speaking: false, level: 0, bands: [0, 0, 0, 0, 0] };
    }
    if (this.analyser && this.analyserData && this.currentAudio && !this.currentAudio.paused) {
      try {
        this.analyser.getByteTimeDomainData(this.analyserData);
        let sum = 0;
        for (let i = 0; i < this.analyserData.length; i++) {
          const v = (this.analyserData[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this.analyserData.length);
        const level = Math.min(1, Math.max(0, (rms - 0.01) * 5.8));

        let bands = [level * 0.7, level * 0.95, level, level * 0.85, level * 0.6];
        if (this.freqData) {
          this.analyser.getByteFrequencyData(this.freqData);
          const pick = (a, b) => {
            let acc = 0;
            const end = Math.min(this.freqData.length, b);
            for (let k = a; k < end; k++) acc += this.freqData[k];
            return Math.min(1, acc / Math.max(1, (end - a) * 185));
          };
          bands = [pick(1, 5), pick(5, 11), pick(11, 20), pick(20, 32), pick(32, 48)];
        }
        return { speaking: true, level, bands };
      } catch {
        // fallback below
      }
    }
    const t = performance.now() * 0.001;
    const syll = Math.min(1, Math.max(0.06, 0.42 + 0.34 * Math.sin(t * 15.2) + 0.22 * Math.sin(t * 24.4 + 1.1)));
    return {
      speaking: true,
      level: syll,
      bands: [
        Math.min(1, syll * (0.7 + 0.25 * Math.sin(t * 11.0))),
        Math.min(1, syll * (0.95 + 0.2 * Math.cos(t * 14.0))),
        syll,
        Math.min(1, syll * (0.85 + 0.2 * Math.sin(t * 17.0))),
        Math.min(1, syll * (0.65 + 0.25 * Math.cos(t * 19.0)))
      ]
    };
  }

  getSpeechLevel() {
    return this.getSpeechMetrics().level;
  }

  ensureAudioPipeline() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.sharedAudio) {
      this.sharedAudio = new Audio();
      this.sharedAudio.crossOrigin = 'anonymous';
      this.sharedAudio.preload = 'auto';
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx && !this.audioCtx) {
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx && !this.sharedAudioSource) {
        this.sharedAudioSource = this.audioCtx.createMediaElementSource(this.sharedAudio);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.55;
        this.sharedAudioSource.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
        this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      }
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
    } catch {
      // Fallback safely if AudioContext blocked
    }
    return this.sharedAudio;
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

    const resolvedClipId =
      clipId && this.language === 'en'
        ? clipId
        : clipId && AUDIO_TRANSLATED_CLIPS.has(clipId)
        ? `${clipId}-${this.language}`
        : clipId;
    const spokenText = this.getLocalizedCaption(clipId, text);

    if (resolvedClipId && typeof Audio !== 'undefined') {
      const audio = this.ensureAudioPipeline() || new Audio();
      audio.src = `./assets/audio/${resolvedClipId}.mp3?v=20261227j`;
      audio.currentTime = 0;
      this.currentAudio = audio;
      this.audioOnDone = onDone || null;
      this.activeEngine = (LANG_META[this.language] || LANG_META.en).voiceLabel;
      // Mark speaking synchronously so the tour timer never prematurely skips Stop 0 while buffering
      this.isSpeaking = true;
      this.emitState();

      audio.onplay = () => {
        if (sessionId !== this.speechSessionId) return;
        if (this.audioCtx?.state === 'suspended') this.audioCtx.resume().catch(() => {});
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
        this.speakWithWebSpeech(spokenText, { tone, onDone, sessionId });
      };

      audio.play().catch(() => {
        if (sessionId !== this.speechSessionId) return;
        this.currentAudio = null;
        this.speakWithWebSpeech(spokenText, { tone, onDone, sessionId });
      });
      return;
    }

    this.speakWithWebSpeech(spokenText, { tone, onDone, sessionId });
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
          utter.lang = this.selectedVoice.lang || 'en-IN';
          this.activeEngine = 'Prabhat · Male';
        } else {
          // Avoid jarring OS female fallback voices; pulse live visual speaking wave cleanly while user reads caption
          this.isSpeaking = true;
          this.activeEngine = 'Caption · Live';
          this.emitState();
          const readMs = Math.min(4800, Math.max(2200, phrase.length * 36));
          this.clauseTimer = setTimeout(() => {
            if (sessionId !== this.speechSessionId) return;
            this.isSpeaking = false;
            this.activeUtterance = null;
            this.emitState();
            onDone?.();
          }, readMs);
          return;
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
    if (this.currentAudio) {
      try {
        this.currentAudio.onplay = null;
        this.currentAudio.onended = null;
        this.currentAudio.onerror = null;
        this.currentAudio.pause();
        if (this.currentAudio !== this.sharedAudio) {
          this.currentAudio.src = '';
        }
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
    const extCount = (this.pipeline.extensions || []).length || 2;
    const appCount = (this.pipeline.apps || []).length || 5;

    if (!q || /^(hi|hello|hey|namaste|vanakkam|namaskara)\b/.test(q) || q.includes('about') || q.includes('who') || q.includes('intro') || q.includes('summary') || q.includes('generalist') || q.includes('farm')) {
      return {
        roomId: 'aboutme',
        gesture: 'welcome',
        tone: 'warm',
        clipId: 'qa-summary',
        reply:
          'Hi, I’m Vinod — a multidisciplinary designer and tech generalist combining 8+ years in UX and WCAG Accessibility with AI learning, video creation, YouTube, mechanical CAD, ergonomics, and managing a farm.'
      };
    }

    if (q.includes('grow') || q.includes('skill') || q.includes('tool') || q.includes('stack') || q.includes('trend') || q.includes('pentagon') || q.includes('ai ') || q === 'ai' || q.includes('workflow') || q.includes('agent') || q.includes('figma')) {
      return {
        roomId: 'atrium',
        gesture: 'present',
        tone: 'curious',
        clipId: 'tour-ai-learning',
        reply:
          'I grow with AI every day across five pillars: shipping AI-integrated coded fixes and Figma Make workflows in UX, building local-first Chrome extensions and agentic apps, automating YouTube and Suno AI media pipelines, and prototyping 3D/VR shaders.'
      };
    }

    if (q.includes('a11y') || q.includes('stgi') || q.includes('wcag') || q.includes('508') || q.includes('usda') || q.includes('access') || q.includes('federal') || q.includes('voiceover') || q.includes('ux')) {
      return {
        roomId: 'enterprise',
        gesture: 'present',
        tone: 'proud',
        clipId: 'qa-a11y',
        reply:
          'At STGI, I provide end-to-end design support across the organization—from UX design and WCAG 2.1 AA accessibility across federal programs to complex design automation, visual storytelling PPTs, Clueso guides, event print media, and marketing collateral.'
      };
    }

    if (q.includes('adp') || q.includes('temenos') || q.includes('kony') || q.includes('bank') || q.includes('tax') || q.includes('fintech') || q.includes('experience') || q.includes('work')) {
      return {
        roomId: 'enterprise',
        gesture: 'cad',
        tone: 'calm',
        clipId: 'qa-adp',
        reply:
          'At ADP I streamlined payroll tax (W2/W2C) and wage garnishment workflows via live testing. Earlier at Temenos (Kony), I architected Customer 360 Admin Console banking modules, omnichannel Campaigns, and Loan flows.'
      };
    }

    if (q.includes('app') || q.includes('build') || q.includes('extension') || q.includes('project') || q.includes('pqc') || q.includes('leanprompt') || q.includes('unplug') || q.includes('zerodha') || q.includes('veilguard') || q.includes('ipad') || q.includes('zip') || q.includes('chrome')) {
      return {
        roomId: 'pipeline',
        gesture: 'present',
        tone: 'curious',
        clipId: 'qa-builds',
        reply:
          `I built ${extCount} privacy-first Chrome extensions (PQC Alert, LeanPrompt) and ${appCount} active pipeline apps including Unplug Me, iPad Class Studio, zerodha-ai-lab (HMM + LightGBM), VeilGuard, and Zip Daily Puzzle.`
      };
    }

    if (q.includes('video') || q.includes('youtube') || q.includes('suno') || q.includes('chemistry') || q.includes('audio') || q.includes('clueso') || q.includes('creator') || q.includes('edit')) {
      return {
        roomId: 'spatial',
        gesture: 'creative',
        tone: 'warm',
        clipId: 'qa-video',
        reply:
          'My media pipeline pairs Python + YouTube Data API daemons for Chemistry Simplified and Global Shift Daily with Premiere, After Effects, Clueso guides, and EN/KN Suno AI audio stems.'
      };
    }

    if (q.includes('cad') || q.includes('vr') || q.includes('unity') || q.includes('kpit') || q.includes('grabcad') || q.includes('edu') || q.includes('degree') || q.includes('ergonom') || q.includes('mechan') || q.includes('3d')) {
      return {
        roomId: 'spatial',
        gesture: 'cad',
        tone: 'proud',
        clipId: 'qa-cad',
        reply:
          'I hold an M.Des from IIITDM Jabalpur and B.E. Mechanical from VTU, ranked Top 5 of 157 teams in KPIT’s Electric Bus contest, published 41 CAD models on GrabCAD with 5,976+ downloads, and prototype Unity VR/AR scenes.'
      };
    }

    if (q.includes('contact') || q.includes('email') || q.includes('resume') || q.includes('linkedin') || q.includes('reach') || q.includes('hire') || q.includes('job') || q.includes('available')) {
      return {
        roomId: 'atrium',
        gesture: 'celebrate',
        tone: 'warm',
        clipId: 'qa-contact',
        reply:
          'You can connect with me directly via LinkedIn (/in/vinodnskandha), email vinodnskandha@gmail.com, or open my Resume PDF right from the top navigation bar.'
      };
    }

    return {
      roomId: 'atrium',
      gesture: 'present',
      tone: 'warm',
      clipId: 'qa-summary',
      reply:
        'Hi, I’m Vinod — I bridge 8+ years of Enterprise UX & WCAG AA leadership (STGI, ADP, Temenos) with daily AI workflows, local-first apps, YouTube media systems, and 3D CAD/VR prototyping. Tap any topic chip or ask about my Grow with AI skills!'
    };
  }
}
