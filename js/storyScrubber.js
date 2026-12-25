/**
 * Minimal Razor-Thin 4-Act Story Scrubber:
 * Quiet dot indicators (I–IV), Prev/Next Beat arrows, Ambient Motion toggle,
 * and Reset Flight control without crowding the canvas.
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
    const numerals = ['I', 'II', 'III', 'IV'];
    const dotsHtml = this.chapters
      .map((ch, idx) => {
        const active = idx === this.activeIndex;
        return `
          <button
            type="button"
            class="scrubber-dot-btn${active ? ' active' : ''}"
            data-chapter="${ch.id}"
            data-index="${idx}"
            role="tab"
            aria-selected="${active ? 'true' : 'false'}"
            aria-current="${active ? 'step' : 'false'}"
            title="${ch.actRoman || ''} — ${ch.title}"
            aria-label="${ch.actRoman || ''} ${ch.title}"
          >
            <span class="scrubber-numeral">${numerals[idx] || idx + 1}</span>
          </button>
        `;
      })
      .join('');

    this.root.innerHTML = `
      <button type="button" class="scrubber-icon-btn" id="scrubber-prev-btn" aria-label="Previous story act" title="Previous Act">←</button>
      <div class="scrubber-beats" role="tablist" aria-label="4-Act Interactive Story">
        ${dotsHtml}
      </div>
      <button type="button" class="scrubber-icon-btn" id="scrubber-next-btn" aria-label="Next story act" title="Next Beat">→</button>
      <span class="scrubber-sep" aria-hidden="true"></span>
      <button
        type="button"
        class="scrubber-text-btn"
        id="ambient-motion-btn"
        aria-pressed="${this.ambientMotion ? 'true' : 'false'}"
        title="Toggle Ambient Particle Motion"
      >
        Motion: ${this.ambientMotion ? 'ON' : 'OFF'}
      </button>
      <button type="button" class="scrubber-text-btn" id="reset-cam-btn" title="Reset 3D Camera Flight">Reset</button>
    `;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const chBtn = e.target.closest('.scrubber-dot-btn');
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
    this.root.querySelectorAll('.scrubber-dot-btn').forEach((btn, i) => {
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
      btn.textContent = `Motion: ${this.ambientMotion ? 'ON' : 'OFF'}`;
    }
    if (notify) this.callbacks.onToggleAmbientMotion?.(this.ambientMotion);
  }
}
