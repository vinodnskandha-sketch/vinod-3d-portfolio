/**
 * Minimal Google Flow Character Whisper Guide.
 * Displays a quiet circular Flow portrait + 1-line caption anchored cleanly
 * in the stage corner, with an unobtrusive Host Guide: ON/OFF toggle.
 */

export class FlowHostGuide {
  constructor(rootEl, pipelineData, callbacks = {}) {
    this.root = rootEl;
    this.data = pipelineData || { chapters: [] };
    this.callbacks = callbacks;
    this.enabled = true;
    this.currentChapterId = 'systems';
    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (!this.root) return;
    this.render();
    this.bindEvents();
    this.setChapter('systems');
  }

  render() {
    this.root.innerHTML = `
      <div class="flow-whisper-pill" id="flow-host-card">
        <div class="flow-avatar-mini">
          <video
            id="flow-host-video"
            src="./assets/cinematic/vinod_portrait_loop.mp4"
            poster="./assets/flow-host/vinod_real_studio.jpg"
            autoplay
            muted
            loop
            playsinline
            width="40"
            height="40"
            aria-label="Vinod live Google Flow studio portrait"
          ></video>
        </div>
        <div class="flow-whisper-copy" id="flow-host-body">
          <span class="flow-whisper-tag" id="flow-host-act-tag">ACT I · SIGNAL &amp; SHIELD</span>
          <p class="flow-host-caption" id="flow-host-caption">
            Scroll gently through four acts—or hover the grid to probe particles.
          </p>
        </div>
        <button
          type="button"
          class="flow-mini-toggle"
          id="flow-host-toggle-btn"
          aria-pressed="true"
          title="Toggle Flow Host Guide ON or OFF"
        >
          Host: ON
        </button>
      </div>
    `;
  }

  bindEvents() {
    const toggleBtn = this.root.querySelector('#flow-host-toggle-btn');
    toggleBtn?.addEventListener('click', () => {
      this.setEnabled(!this.enabled);
    });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    const btn = this.root.querySelector('#flow-host-toggle-btn');
    const body = this.root.querySelector('#flow-host-body');
    const avatar = this.root.querySelector('.flow-avatar-mini');
    this.root.classList.toggle('host-collapsed', !this.enabled);

    if (btn) {
      btn.setAttribute('aria-pressed', String(this.enabled));
      btn.textContent = `Host: ${this.enabled ? 'ON' : 'OFF'}`;
    }
    if (body) body.hidden = !this.enabled;
    if (avatar) avatar.hidden = !this.enabled;
    this.callbacks.onToggle?.(this.enabled);
  }

  setReducedMotion(reduced) {
    this.reducedMotion = Boolean(reduced);
    this.root.classList.toggle('reduced-motion', this.reducedMotion);
    const vid = this.root.querySelector('#flow-host-video');
    if (vid) {
      if (this.reducedMotion) vid.pause();
      else vid.play().catch(() => {});
    }
  }

  setChapter(chapterId) {
    this.currentChapterId = chapterId || 'systems';
    const chapter = (this.data.chapters || []).find((c) => c.id === this.currentChapterId);
    if (!chapter) return;

    this.updateView({
      tag: `${chapter.actRoman || 'ACT'} · ${chapter.shortTitle || chapter.title}`.toUpperCase(),
      pose: chapter.hostPose || './assets/flow-host/host_act1.jpg',
      caption: chapter.hostCaption || chapter.summary,
      accent: chapter.accent || '#38BDF8'
    });
  }

  setBuild(item) {
    if (!item) return;
    const chId = item.group === 'extensions' || item.group === 'apps' ? 'pipeline' : item.chapter || 'videolab';
    const chapter = (this.data.chapters || []).find((c) => c.id === chId);

    this.updateView({
      tag: `${chapter?.actRoman || 'ACT'} · ${item.shortLabel || item.name}`.toUpperCase(),
      pose: chapter?.hostPose || './assets/flow-host/host_act2.jpg',
      caption: item.hostCaption || item.summary,
      accent: item.accent || '#38BDF8'
    });
  }

  updateView({ tag, pose, caption, accent }) {
    const tagEl = this.root.querySelector('#flow-host-act-tag');
    const imgEl = this.root.querySelector('#flow-host-img');
    const captionEl = this.root.querySelector('#flow-host-caption');
    const cardEl = this.root.querySelector('#flow-host-card');

    if (cardEl && accent) cardEl.style.setProperty('--host-accent', accent);
    if (tagEl) tagEl.textContent = tag;
    if (captionEl) captionEl.textContent = caption;
    if (imgEl && pose && imgEl.getAttribute('src') !== pose) {
      if (!this.reducedMotion) {
        imgEl.classList.add('pose-swap');
        setTimeout(() => imgEl.classList.remove('pose-swap'), 200);
      }
      imgEl.src = pose;
    }
  }
}
