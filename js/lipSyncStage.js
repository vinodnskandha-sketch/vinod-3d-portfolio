/**
 * Real-Time Audio-Driven Lip-Sync Stage for Ask Vinod Chatbots (Webpage + VR).
 * Renders the steady-head Google Flow portrait video onto a WebGL shader canvas that:
 * 1. Keeps Vinod's lips naturally closed during silence and pauses between words.
 * 2. Drives photorealistic Gaussian lower-lip/jaw articulation + subtle mouth aperture
 *    in 1:1 sync with real-time Web Audio RMS & vowel-formant energy from VRAssistantBot.
 * 3. Drives the 5-bar voice waveform visualizer directly from live frequency bands.
 */

const VERT_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  uniform sampler2D uVideo;
  uniform float uMouthOpen;
  uniform float uVowelWidth;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    // Flip Y for HTMLVideoElement texture coordinates
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);

    // Subtle natural alive breathing when idle or speaking
    float breath = sin(uTime * 1.9) * 0.0025;
    uv.y += breath * smoothstep(0.15, 0.95, uv.y);

    // Mouth center in vinod_chat_steady.mp4 (16:9 chest-up portrait): x=0.50, y_top=0.618
    vec2 mouthCenter = vec2(0.502, 0.618);
    vec2 d = uv - mouthCenter;

    // Smooth elliptical mask covering lower lip & chin (below lip line: d.y > -0.008)
    float rx = 0.068 + uVowelWidth * 0.012;
    float ry = 0.052;
    vec2 normD = vec2(d.x / rx, d.y / ry);
    float distSq = dot(normD, normD);
    float mask = exp(-distSq * 1.65);

    // Lower-lip & jaw downward articulation proportional to real-time audio envelope
    float lowerMask = smoothstep(-0.012, 0.014, d.y) * mask;
    float upperMask = smoothstep(0.012, -0.016, d.y) * mask;
    float openAmt = clamp(uMouthOpen, 0.0, 1.0);

    vec2 sampleUv = uv;
    // Pull lower lip & chin smoothly downward, subtle upper-lip lift on strong vowels
    sampleUv.y -= lowerMask * openAmt * 0.022;
    sampleUv.y += upperMask * openAmt * 0.005;
    // Slight horizontal lip rounding on open vowels
    sampleUv.x -= (d.x) * mask * openAmt * 0.06;

    vec4 col = texture2D(uVideo, clamp(sampleUv, 0.001, 0.999));

    // Photorealistic inner mouth cavity shadow right along the lip seam when mouth opens
    float seamX = d.x / (0.044 + uVowelWidth * 0.008);
    float seamY = (d.y - openAmt * 0.006) / (0.004 + openAmt * 0.012);
    float cavity = exp(-(seamX * seamX * 2.2 + seamY * seamY * 3.8)) * smoothstep(0.08, 0.55, openAmt);
    col.rgb *= (1.0 - cavity * 0.56);

    gl_FragColor = col;
  }
`;

export class LipSyncPortraitStage {
  constructor(stageEl, getSpeechMetrics) {
    this.stageEl = stageEl;
    this.video = stageEl?.querySelector('video') || null;
    this.waveBars = Array.from(stageEl?.querySelectorAll('.qa-wave-bars span') || []);
    this.getSpeechMetrics = getSpeechMetrics;

    this.canvas = null;
    this.gl = null;
    this.tex = null;
    this.uniforms = {};
    this.smoothOpen = 0;
    this.smoothWidth = 0;
    this.rafId = null;
    this.disposed = false;

    if (this.stageEl && this.video) {
      this.initWebGL();
      this.startLoop();
    }
  }

  initWebGL() {
    const canvas = document.createElement('canvas');
    canvas.className = 'qa-lipsync-canvas';
    canvas.width = 480;
    canvas.height = 270;
    canvas.setAttribute('aria-hidden', 'true');

    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'default' });
    if (!gl) return;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.canvas = canvas;
    this.gl = gl;
    this.tex = tex;
    this.uniforms = {
      uVideo: gl.getUniformLocation(prog, 'uVideo'),
      uMouthOpen: gl.getUniformLocation(prog, 'uMouthOpen'),
      uVowelWidth: gl.getUniformLocation(prog, 'uVowelWidth'),
      uTime: gl.getUniformLocation(prog, 'uTime')
    };

    // Mount canvas smoothly over the hidden video source
    this.stageEl.insertBefore(canvas, this.video.nextSibling);
    this.stageEl.classList.add('has-lipsync-canvas');
  }

  startLoop() {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      // Skip work when chatbot panel is hidden
      const panel = this.stageEl.closest('[hidden]');
      if (panel) return;

      const metrics = this.getSpeechMetrics?.() || { level: 0, speaking: false, bands: [0, 0, 0, 0, 0] };
      const targetOpen = metrics.speaking ? Math.min(1, metrics.level * 1.25) : 0;
      const targetWidth = metrics.speaking ? Math.min(1, (metrics.bands?.[2] || metrics.level) * 1.1) : 0;

      // Fast attack, smooth natural release for crisp syllable tracking
      const attack = targetOpen > this.smoothOpen ? 0.42 : 0.24;
      this.smoothOpen += (targetOpen - this.smoothOpen) * attack;
      this.smoothWidth += (targetWidth - this.smoothWidth) * 0.28;

      // Sync video playback: keep on calm closed-lip idle window (4.0s-6.5s) when silent,
      // and modulate playbackRate to syllable cadence when speaking
      if (this.video && this.video.readyState >= 2) {
        if (!metrics.speaking || this.smoothOpen < 0.04) {
          if (this.video.currentTime < 4.0 || this.video.currentTime > 6.6) {
            this.video.currentTime = 5.4;
          }
          if (!this.video.paused) this.video.pause();
        } else {
          this.video.playbackRate = Math.min(1.5, Math.max(0.85, 0.85 + this.smoothOpen * 0.65));
          if (this.video.paused) this.video.play().catch(() => {});
        }
      }

      // Update live 5-bar waveform directly from real audio bands
      if (this.waveBars.length && metrics.bands) {
        this.waveBars.forEach((bar, i) => {
          const val = metrics.speaking ? Math.max(0.18, metrics.bands[i] ?? metrics.level) : 0.14;
          bar.style.transform = `scaleY(${(0.25 + val * 1.15).toFixed(2)})`;
        });
      }

      // Render audio-synced lip-sync frame via WebGL
      if (this.gl && this.video && this.video.readyState >= 2) {
        const gl = this.gl;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.video);
        } catch {
          return;
        }
        gl.uniform1i(this.uniforms.uVideo, 0);
        gl.uniform1f(this.uniforms.uMouthOpen, this.smoothOpen);
        gl.uniform1f(this.uniforms.uVowelWidth, this.smoothWidth);
        gl.uniform1f(this.uniforms.uTime, performance.now() * 0.001);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.canvas?.remove();
  }
}
