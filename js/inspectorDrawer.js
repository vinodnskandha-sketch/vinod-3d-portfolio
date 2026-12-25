/**
 * Quick Inspector Drawer: slide-over telemetry inspector anchored over the viewport
 * without resetting or unmounting the 3D WebGL stage.
 */

export class InspectorDrawer {
  constructor(drawerEl, callbacks = {}) {
    this.el = drawerEl;
    this.callbacks = callbacks;
    this.lastTriggerEl = null;
    this.activeItem = null;

    if (!this.el) return;
    this.bodyEl = this.el.querySelector('#inspector-drawer-body');
    this.closeBtn = this.el.querySelector('#inspector-close-btn');
    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close());
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
      const focusBtn = e.target.closest('#inspector-focus-btn');
      if (focusBtn && this.activeItem) {
        this.callbacks.onFocusCluster?.(this.activeItem);
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.hidden) {
        this.close();
      }
    });
  }

  open(item, triggerEl = null) {
    if (!this.el || !this.bodyEl || !item) return;
    this.activeItem = item;
    this.lastTriggerEl = triggerEl || document.activeElement;

    const groupNames = {
      extensions: 'Chrome Extension (MV3)',
      apps: 'Application Pipeline',
      videolab: 'AI & Video Lab'
    };

    const sourceLabel =
      item.sourceMode === 'workspace-verified'
        ? 'Synced from Local Workspace'
        : 'Store / Active Dev Entry';

    const mediaHtml = item.thumbnail
      ? `<div class="inspector-media">
           <img src="${item.thumbnail}" alt="${item.name} preview" loading="lazy" />
           <span class="inspector-media-tag">${sourceLabel}</span>
         </div>`
      : '';

    this.bodyEl.innerHTML = `
      <div class="inspector-top-badges">
        <span class="inspector-group-badge">${groupNames[item.group] || 'Pipeline Build'}</span>
        <span class="inspector-status-badge">${item.status}</span>
      </div>

      <h2 id="inspector-drawer-title" class="inspector-title">${item.name}</h2>
      <p class="inspector-version">Build: <code>${item.version || 'v1.0'}</code> · Accent Node #${(item.clusterIndex ?? 0) + 1}</p>

      ${mediaHtml}

      <p class="inspector-summary">${item.summary}</p>

      <div class="inspector-block">
        <h3>Stack &amp; Architecture</h3>
        <div class="tag-row">
          ${(item.stack || []).map((s) => `<span class="tag">${s}</span>`).join('')}
        </div>
      </div>

      <div class="inspector-block inspector-callout">
        <h3>Privacy Posture</h3>
        <p>${item.privacyPosture}</p>
      </div>

      <div class="inspector-block inspector-callout-amber">
        <h3>ON / OFF Toggle Note</h3>
        <p>${item.toggleNote}</p>
      </div>

      <div class="inspector-actions">
        <button type="button" class="btn btn-primary btn-sm" id="inspector-focus-btn">
          Highlight 3D Cluster
        </button>
        <button type="button" class="btn btn-ghost btn-sm" id="inspector-dismiss-btn">
          Done
        </button>
      </div>
    `;

    this.bodyEl.querySelector('#inspector-dismiss-btn')?.addEventListener('click', () => this.close());

    this.el.hidden = false;
    requestAnimationFrame(() => {
      this.el.classList.add('is-open');
      this.closeBtn?.focus({ preventScroll: true });
    });
  }

  close() {
    if (!this.el || this.el.hidden) return;
    this.el.classList.remove('is-open');
    this.el.hidden = true;
    this.callbacks.onClose?.(this.activeItem);
    this.activeItem = null;
    if (this.lastTriggerEl && typeof this.lastTriggerEl.focus === 'function') {
      this.lastTriggerEl.focus({ preventScroll: true });
    }
  }
}
