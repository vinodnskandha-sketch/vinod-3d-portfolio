/**
 * Interactive 4-Act Story Scrubber:
 * Renders Act I–IV scrubber dots, Prev / Next Beat controls,
 * Reset Flight, and Ambient Motion: ON/OFF toggle.
 */

export class StoryScrubber {
  constructor(rootEl, pipelineData, callbacks = {}) {
    this.root = rootEl;
    this.chapters = pipelineData?.chapters || [];
    this.callbacks = callbacks;
    this.activeIndex = 0;
    this.ambientMotion = !Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (!this.root) return;
    this.render();
    this.bindEvents();
  }

  render() {
    const dotsHtml = this.chapters
      .map((ch, idx) => {
        const active = idx === this.activeIndex;
        return `
          <button
            type="button"
            class="mode-btn chapter-btn${active ? ' active' : ''}"
            data-chapter="${ch.id}"
            data-index="${idx}"
            role="tab"
            aria-selected="${active ? 'true' : 'false'}"
            aria-current="${active ? 'step' : 'false'}"
            title="${ch.actRoman || ''} ${ch.title}"
          >
            <span class="act-dot-indicator" aria-hidden="true"></span>
            <span>${ch.actShort || ch.title}</span>
          </button>
        `;
      })
      .join('');

    this.root.innerHTML = `
      <div class="scrubber-beats" role="tablist" aria-label="4-Act Interactive Story">
        ${dotsHtml}
      </div>
      <div class="minimal-bar-actions">
        <button type="button" class="hud-mini-btn" id="scrubber-prev-btn" aria-label="Previous story act">← Prev</button>
        <button type="button" class="hud-mini-btn" id="scrubber-next-btn" aria-label="Next story act">Next Beat →</button>
        <button
          type="button"
          class="hud-mini-btn"
          id="ambient-motion-btn"
          aria-pressed="${this.ambientMotion ? 'true' : 'false'}"
        >
          Ambient Motion: ${this.ambientMotion ? 'ON' : 'OFF'}
        </button>
        <button type="button" class="hud-mini-btn" id="reset-cam-btn">Reset Flight</button>
      </div>
    `;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const chBtn = e.target.closest('.chapter-btn');
      if (chBtn) {
        this.selectIndex(Number(chBtn.dataset.index));
        return;
      }

      if (e.target.closest('#scrubber-prev-btn')) {
        const nextIdx = (this.activeIndex - 1 + this.chapters.length) % Math.max(1, this.chapters.length);
        this.selectIndex(nextIdx);
        return;
      }

      if (e.target.closest('#scrubber-next-btn')) {
        const nextIdx = (this.activeIndex + 1) % Math.max(1, this.chapters.length);
        this.selectIndex(nextIdx);
        return;
      }

      if (e.target.closest('#ambient-motion-btn')) {
        this.setAmbientMotion(!this.ambientMotion, true);
        return;
      }

      if (e.target.closest('#reset-cam-btn')) {
        this.callbacks.onResetFlight?.();
      }
    });
  }

  selectIndex(idx) {
    const ch = this.chapters[idx];
    if (!ch) return;
    this.setActiveChapter(ch.id);
    this.callbacks.onSelectAct?.(ch, idx);
  }

  setActiveChapter(chapterId) {
    const idx = this.chapters.findIndex((c) => c.id === chapterId);
    if (idx !== -1) this.activeIndex = idx;
    this.root.querySelectorAll('.chapter-btn').forEach((btn, i) => {
      const active = i === this.activeIndex;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      btn.setAttribute('aria-current', active ? 'step' : 'false');
    });
  }

  setAmbientMotion(enabled, notify = false) {
    this.ambientMotion = Boolean(enabled);
    const btn = this.root.querySelector('#ambient-motion-btn');
    if (btn) {
      btn.setAttribute('aria-pressed', String(this.ambientMotion));
      btn.textContent = `Ambient Motion: ${this.ambientMotion ? 'ON' : 'OFF'}`;
    }
    if (notify) this.callbacks.onToggleAmbientMotion?.(this.ambientMotion);
  }
}
