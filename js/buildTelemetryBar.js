/**
 * Integrated Build Telemetry Bar (<= 56px desktop, collapsible on mobile).
 * Displays auto-synced Extensions (2), Apps in Pipeline (5), AI & Video Lab pills,
 * and the Local-First: ON badge without external analytics.
 */

export class BuildTelemetryBar {
  constructor(rootEl, pipelineData, callbacks = {}) {
    this.root = rootEl;
    this.data = pipelineData || { extensions: [], apps: [], videoLab: [] };
    this.callbacks = callbacks;
    this.activeId = null;
    this.mobileExpanded = false;
    this.itemMap = new Map();

    if (!this.root) return;
    this.indexItems();
    this.render();
    this.bindEvents();
  }

  indexItems() {
    [...(this.data.extensions || []), ...(this.data.apps || []), ...(this.data.videoLab || [])].forEach((item) => {
      this.itemMap.set(item.id, item);
    });
  }

  renderGroup(label, items, groupKey) {
    const pills = (items || [])
      .map(
        (item) => `
        <button
          type="button"
          class="telemetry-pill${this.activeId === item.id ? ' active' : ''}"
          data-build-id="${item.id}"
          data-group="${groupKey}"
          aria-pressed="${this.activeId === item.id ? 'true' : 'false'}"
          title="${item.name} — ${item.status}"
        >
          <span class="pill-dot" style="--pill-accent:${item.accent || '#38BDF8'}" aria-hidden="true"></span>
          <span>${item.shortLabel || item.name}</span>
        </button>
      `
      )
      .join('');

    return `
      <div class="telemetry-group" role="group" aria-label="${label}">
        <span class="telemetry-group-label">${label}</span>
        <div class="telemetry-pills-row">${pills}</div>
      </div>
    `;
  }

  render() {
    const extCount = (this.data.extensions || []).length;
    const appCount = (this.data.apps || []).length;

    this.root.innerHTML = `
      <div class="telemetry-bar-inner">
        <div class="telemetry-mobile-header">
          <button
            type="button"
            class="telemetry-collapse-btn"
            id="telemetry-collapse-btn"
            aria-expanded="false"
            aria-controls="telemetry-scroll-track"
          >
            <span class="pulse-dot" aria-hidden="true"></span>
            <span>Build Pipeline (${extCount} Ext · ${appCount} Apps · AI Lab)</span>
            <span class="collapse-chevron" aria-hidden="true">▾</span>
          </button>
          <span class="local-first-badge" title="Zero external analytics or tracking scripts">
            <span class="local-dot" aria-hidden="true"></span>
            Local-First: ON
          </span>
        </div>

        <div class="telemetry-scroll-track" id="telemetry-scroll-track">
          ${this.renderGroup(`Extensions (${extCount})`, this.data.extensions, 'extensions')}
          <span class="telemetry-divider" aria-hidden="true"></span>
          ${this.renderGroup(`Apps in Pipeline (${appCount})`, this.data.apps, 'apps')}
          <span class="telemetry-divider" aria-hidden="true"></span>
          ${this.renderGroup('AI & Video Lab', this.data.videoLab, 'videolab')}
        </div>

        <div class="telemetry-bar-meta">
          <span class="local-first-badge desktop-only-badge" title="Zero external analytics, telemetry, or tracking beacons">
            <span class="local-dot" aria-hidden="true"></span>
            Local-First: ON
          </span>
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      const collapseBtn = e.target.closest('#telemetry-collapse-btn');
      if (collapseBtn) {
        this.mobileExpanded = !this.mobileExpanded;
        collapseBtn.setAttribute('aria-expanded', String(this.mobileExpanded));
        this.root.classList.toggle('mobile-open', this.mobileExpanded);
        return;
      }

      const pill = e.target.closest('.telemetry-pill');
      if (!pill) return;
      const id = pill.dataset.buildId;
      const item = this.itemMap.get(id);
      if (!item) return;

      this.setActive(id);
      this.callbacks.onSelectBuild?.(item, pill);
    });
  }

  setActive(id) {
    this.activeId = id || null;
    this.root.querySelectorAll('.telemetry-pill').forEach((btn) => {
      const isMatch = btn.dataset.buildId === this.activeId;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });
  }
}
