/**
 * Spacious Architectural Showcase for Extensions (2), Active Apps (5), and AI & Video Pipelines.
 * Replaces the cramped top header micro-tag bar with clean, generous interactive cards
 * that open the live Build Inspector drawer & interactive micro-demos on click.
 */

export class BuildTelemetryBar {
  constructor(rootEl, pipelineData, callbacks = {}) {
    this.root = rootEl;
    this.data = pipelineData || { extensions: [], apps: [], videoLab: [] };
    this.callbacks = callbacks;
    this.activeId = null;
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

  renderGroup(eyebrow, title, items, groupKey) {
    const cards = (items || [])
      .map(
        (item) => `
        <button
          type="button"
          class="build-showcase-card${this.activeId === item.id ? ' active' : ''}"
          data-build-id="${item.id}"
          data-group="${groupKey}"
          aria-pressed="${this.activeId === item.id ? 'true' : 'false'}"
        >
          <div class="build-card-head">
            <span class="pill-dot" style="--pill-accent:${item.accent || '#38BDF8'}" aria-hidden="true"></span>
            <strong>${item.name || item.shortLabel}</strong>
            <span class="build-card-arrow" aria-hidden="true">↗</span>
          </div>
          <p class="build-card-desc">${item.tagline || item.summary || item.status || 'Interactive build details'}</p>
          <div class="build-card-footer">
            <span class="build-card-status">${item.stats || item.status || 'Local-First Build'}</span>
            ${
              item.storeUrl
                ? `<a class="build-store-link" href="${item.storeUrl}" target="_blank" rel="noopener noreferrer">${item.storeLabel || 'Open Live ↗'}</a>`
                : ''
            }
          </div>
        </button>
      `
      )
      .join('');

    return `
      <div class="builds-category-col" role="group" aria-label="${title}">
        <div class="builds-category-head">
          <span class="builds-category-eyebrow">${eyebrow}</span>
          <h3>${title}</h3>
        </div>
        <div class="builds-cards-stack">${cards}</div>
      </div>
    `;
  }

  render() {
    const extCount = (this.data.extensions || []).length;
    const appCount = (this.data.apps || []).length;
    const labCount = (this.data.videoLab || []).length;

    this.root.innerHTML = `
      <div class="builds-showcase-grid">
        ${this.renderGroup(`2 LIVE · 1 IN PROGRESS`, 'Chrome Extensions', this.data.extensions, 'extensions')}
        ${this.renderGroup(`${appCount} ACTIVE APPS & PLATFORMS`, 'Applications & Hubs', this.data.apps, 'apps')}
        ${this.renderGroup(`${labCount} FACTORIES & LABS`, '3D, AI & Media Pipelines', this.data.videoLab, 'videolab')}
      </div>
    `;
  }

  bindEvents() {
    this.root.addEventListener('click', (e) => {
      if (e.target.closest('.build-store-link')) return;
      const card = e.target.closest('.build-showcase-card');
      if (!card) return;
      const id = card.dataset.buildId;
      const item = this.itemMap.get(id);
      if (!item) return;

      this.setActive(id);
      this.callbacks.onSelectBuild?.(item, card);
    });
  }

  setActive(id) {
    this.activeId = id || null;
    this.root.querySelectorAll('.build-showcase-card').forEach((btn) => {
      const isActive = btn.dataset.buildId === this.activeId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }
}
