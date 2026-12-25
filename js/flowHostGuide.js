/**
 * Google Flow Character Guide Host.
 * Displays an obsidian-framed host portrait pose matching the active Act (I–IV)
 * or selected pipeline build, paired with a crisp 1-line speech caption and
 * explicit Host Guide: ON/OFF toggle.
 */

export class FlowHostGuide {
  constructor(rootEl, pipelineData, callbacks = {}) {
    this.root = rootEl;
    this.data = pipelineData || { chapters: [] };
    this.callbacks = callbacks;
    this.enabled = true;
    this.currentChapterId = 'systems';
    this.currentItem = null;
    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (!this.root) return;
    this.render();
    this.bindEvents();
    this.setChapter('systems');
  }

  render() {
    this.root.innerHTML = `
      <div class="flow-host-card" id="flow-host-card">
        <div class="flow-host-top">
          <span class="flow-host-badge">
            <span class="flow-dot" aria-hidden="true"></span>
            <span id="flow-host-act-tag">ACT I · SIGNAL &amp; SHIELD</span>
          </span>
          <button
            type="button"
            class="hud-mini-btn flow-host-toggle"
            id="flow-host-toggle-btn"
            aria-pressed="true"
            title="Show or hide Google Flow host guide"
          >
            Host Guide: ON
          </button>
        </div>

        <div class="flow-host-body" id="flow-host-body">
          <div class="flow-avatar-wrap">
            <img
              id="flow-host-img"
              src="./assets/flow-host/host_act1.jpg"
              alt="Google Flow guide portrait"
              width="72"
              height="72"
            />
          </div>
          <p class="flow-host-caption" id="flow-host-caption">
            Drag across the scanline grid to probe WCAG 2.1 AA contrast &amp; VoiceOver focus rings.
          </p>
        </div>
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
    this.root.classList.toggle('host-collapsed', !this.enabled);

    if (btn) {
      btn.setAttribute('aria-pressed', String(this.enabled));
      btn.textContent = `Host Guide: ${this.enabled ? 'ON' : 'OFF'}`;
    }
    if (body) {
      body.hidden = !this.enabled;
    }
    this.callbacks.onToggle?.(this.enabled);
  }

  setReducedMotion(reduced) {
    this.reducedMotion = Boolean(reduced);
    this.root.classList.toggle('reduced-motion', this.reducedMotion);
  }

  setChapter(chapterId) {
    this.currentChapterId = chapterId || 'systems';
    this.currentItem = null;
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
    this.currentItem = item;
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
        setTimeout(() => imgEl.classList.remove('pose-swap'), 220);
      }
      imgEl.src = pose;
    }
  }
}
