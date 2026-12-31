/**
 * Quick Inspector Side Sheet: non-modal floating side panel docked cleanly beside the
 * 3D WebGL stage so the canvas remains sharp, unblurred, and interactive.
 */

export class InspectorDrawer {
  constructor(panelEl, callbacks = {}) {
    this.el = panelEl;
    this.callbacks = callbacks;
    this.lastTriggerEl = null;
    this.activeItem = null;
    this.items = [];

    if (!this.el) return;
    this.bodyEl = this.el.querySelector('#inspector-drawer-body');
    this.closeBtn = this.el.querySelector('#inspector-close-btn');
    this.prevBtn = this.el.querySelector('#inspector-prev-btn');
    this.nextBtn = this.el.querySelector('#inspector-next-btn');
    this.bindEvents();
  }

  setItems(items = []) {
    this.items = items;
  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close());
    this.prevBtn?.addEventListener('click', () => this.step(-1));
    this.nextBtn?.addEventListener('click', () => this.step(1));

    this.el.addEventListener('click', (e) => {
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

  step(delta) {
    if (!this.items.length || !this.activeItem) return;
    const idx = this.items.findIndex((i) => i.id === this.activeItem.id);
    const nextIdx = (idx + delta + this.items.length) % this.items.length;
    const nextItem = this.items[nextIdx];
    if (nextItem) {
      this.callbacks.onStepBuild?.(nextItem);
      this.open(nextItem, this.lastTriggerEl, false);
    }
  }

  open(item, triggerEl = null, focusClose = true) {
    if (!this.el || !this.bodyEl || !item) return;
    this.activeItem = item;
    if (triggerEl) this.lastTriggerEl = triggerEl;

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
      <p class="inspector-version">${item.stats ? `<strong>${item.stats}</strong>` : `Build: <code>${item.version || 'v1.0'}</code> · Node #${(item.clusterIndex ?? 0) + 1}`}</p>

      ${mediaHtml}

      <p class="inspector-summary">${item.summary}</p>

      ${
        item.problemSolved
          ? `<div class="inspector-block inspector-callout">
               <h3>Problem Solved &amp; User Impact</h3>
               <p>${item.problemSolved}</p>
             </div>`
          : ''
      }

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

      ${this.renderInteractiveDemo(item)}

      <div class="inspector-actions">
        ${
          item.storeUrl
            ? `<a href="${item.storeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${item.storeLabel || 'Open Live Link ↗'}</a>`
            : `<button type="button" class="btn btn-primary btn-sm" id="inspector-focus-btn">Re-Center 3D Cluster</button>`
        }
        <button type="button" class="btn btn-ghost btn-sm" id="inspector-dismiss-btn">
          Close Panel
        </button>
      </div>
    `;

    this.bodyEl.querySelector('#inspector-dismiss-btn')?.addEventListener('click', () => this.close());
    this.bindInteractiveDemo(item);

    document.body.classList.add('inspector-open');
    this.el.hidden = false;
    requestAnimationFrame(() => {
      this.el.classList.add('is-open');
      if (focusClose) {
        this.closeBtn?.focus({ preventScroll: true });
      }
    });
  }

  renderInteractiveDemo(item) {
    const id = item?.id || '';
    if (id === 'pqc-alert') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · PQC Handshake Inspector</h3><span class="demo-badge" id="pqc-demo-badge">ML-KEM-768 SAFE</span></div>
          <div class="demo-controls">
            <button type="button" class="demo-chip active" data-pqc-site="safe">bank.example (ML-KEM)</button>
            <button type="button" class="demo-chip" data-pqc-site="legacy">legacy.example (RSA-2048)</button>
            <button type="button" class="demo-chip" id="pqc-master-toggle" aria-pressed="true">Master: ON</button>
          </div>
          <p class="demo-output" id="pqc-demo-out">TLS 1.3 · X25519MLKEM768 verified locally. Zero remote telemetry.</p>
        </div>`;
    }
    if (id === 'leanprompt') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · Local Token Trimmer</h3><span class="demo-badge" id="lp-saved-badge">Ready</span></div>
          <textarea class="demo-textarea" id="lp-input" rows="2">Basically, could you please kind of just summarize actually all of the really important WCAG accessibility audit points for me?</textarea>
          <div class="demo-controls">
            <button type="button" class="demo-chip active" id="lp-trim-btn">Trim Tokens Locally →</button>
          </div>
          <p class="demo-output" id="lp-output">Click Trim to strip filler phrases 100% locally in your browser.</p>
        </div>`;
    }
    if (id === 'unplug-me') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · Focus Lock Timer</h3><span class="demo-badge" id="unplug-time">25:00</span></div>
          <div class="demo-controls">
            <button type="button" class="demo-chip active" id="unplug-start-btn">▶ Start Focus</button>
            <button type="button" class="demo-chip" id="unplug-reset-btn">↺ Reset</button>
          </div>
          <p class="demo-output" id="unplug-status">Distraction shield ready · Android 16 focus cadence.</p>
        </div>`;
    }
    if (id === 'ipad-class-studio') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · Chalkboard Draw Pad</h3><span class="demo-badge">● LIVE DRAW</span></div>
          <canvas id="ipad-demo-canvas" width="310" height="104" class="demo-canvas"></canvas>
          <div class="demo-controls">
            <button type="button" class="demo-chip active" data-chalk="#38BDF8">Cyan Ink</button>
            <button type="button" class="demo-chip" data-chalk="#F59E0B">Amber Ink</button>
            <button type="button" class="demo-chip" id="ipad-clear-btn">Clear</button>
          </div>
        </div>`;
    }
    if (id === 'zerodha-ai-lab') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · 2-State GaussianHMM</h3><span class="demo-badge" id="hmm-badge">State 0 · Low-Vol</span></div>
          <div class="demo-controls">
            <button type="button" class="demo-chip active" data-hmm="low">Low-Vol Trend</button>
            <button type="button" class="demo-chip" data-hmm="high">High-Vol Chop</button>
          </div>
          <p class="demo-output" id="hmm-out">Calibrated LightGBM Prob: 0.74 · Triple-Barrier: +1.8R Target Active.</p>
        </div>`;
    }
    if (id === 'veilguard') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · PII Privacy Shield</h3><span class="demo-badge" id="vg-badge">MASKED</span></div>
          <div class="demo-controls">
            <button type="button" class="demo-chip active" id="vg-toggle-btn">Privacy Mask: ON</button>
          </div>
          <p class="demo-output" id="vg-out">User: [REDACTED] · Email: v***@***.com · Token: ••••••••</p>
        </div>`;
    }
    if (id === 'zip-daily-puzzle') {
      return `
        <div class="inspector-block inspector-demo-box" id="live-app-demo">
          <div class="demo-header"><h3>⚡ Try Live Snippet · Mini Zip Path (1 → 4)</h3><span class="demo-badge" id="zip-badge">Tap 1</span></div>
          <div class="demo-zip-grid" id="zip-demo-grid">
            <button type="button" class="demo-zip-cell" data-n="1">1</button>
            <button type="button" class="demo-zip-cell" data-n="2">2</button>
            <button type="button" class="demo-zip-cell" data-n="3">3</button>
            <button type="button" class="demo-zip-cell" data-n="4">4</button>
          </div>
        </div>`;
    }
    return '';
  }

  bindInteractiveDemo(item) {
    if (this._demoTimer) {
      clearInterval(this._demoTimer);
      this._demoTimer = null;
    }
    const id = item?.id || '';
    const box = this.bodyEl?.querySelector('#live-app-demo');
    if (!box) return;

    if (id === 'pqc-alert') {
      let enabled = true;
      let site = 'safe';
      const render = () => {
        const badge = box.querySelector('#pqc-demo-badge');
        const out = box.querySelector('#pqc-demo-out');
        if (!enabled) {
          badge.textContent = 'PAUSED';
          out.textContent = 'Inspection paused for this tab via Master Toggle.';
        } else if (site === 'safe') {
          badge.textContent = 'ML-KEM-768 SAFE';
          out.textContent = 'TLS 1.3 · X25519MLKEM768 verified locally. Zero remote telemetry.';
        } else {
          badge.textContent = 'RSA-2048 ALERT';
          out.textContent = 'Warning: Classical RSA-2048 handshake detected — not post-quantum safe.';
        }
      };
      box.querySelectorAll('[data-pqc-site]').forEach((btn) => {
        btn.addEventListener('click', () => {
          site = btn.dataset.pqcSite;
          box.querySelectorAll('[data-pqc-site]').forEach((b) => b.classList.toggle('active', b === btn));
          render();
        });
      });
      const toggle = box.querySelector('#pqc-master-toggle');
      toggle?.addEventListener('click', () => {
        enabled = !enabled;
        toggle.textContent = `Master: ${enabled ? 'ON' : 'OFF'}`;
        toggle.setAttribute('aria-pressed', String(enabled));
        render();
      });
    } else if (id === 'leanprompt') {
      box.querySelector('#lp-trim-btn')?.addEventListener('click', () => {
        const raw = box.querySelector('#lp-input')?.value || '';
        const trimmed = raw
          .replace(/\b(basically|could you please|please|kind of|just|actually|really|for me)\b/gi, '')
          .replace(/\s{2,}/g, ' ')
          .replace(/^,\s*/, '')
          .trim();
        const saved = Math.max(0, Math.round((1 - trimmed.length / Math.max(1, raw.length)) * 100));
        box.querySelector('#lp-saved-badge').textContent = `-${saved}% Tokens`;
        box.querySelector('#lp-output').textContent = trimmed || 'Enter text to trim locally.';
      });
    } else if (id === 'unplug-me') {
      let secs = 25 * 60;
      const timeEl = box.querySelector('#unplug-time');
      const statusEl = box.querySelector('#unplug-status');
      const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      box.querySelector('#unplug-start-btn')?.addEventListener('click', (e) => {
        if (this._demoTimer) {
          clearInterval(this._demoTimer);
          this._demoTimer = null;
          e.target.textContent = '▶ Resume Focus';
          statusEl.textContent = 'Focus session paused.';
        } else {
          e.target.textContent = '⏸ Pause';
          statusEl.textContent = 'Deep focus shield active — notifications silenced.';
          this._demoTimer = setInterval(() => {
            secs = Math.max(0, secs - 1);
            if (timeEl) timeEl.textContent = fmt(secs);
          }, 1000);
        }
      });
      box.querySelector('#unplug-reset-btn')?.addEventListener('click', () => {
        if (this._demoTimer) clearInterval(this._demoTimer);
        this._demoTimer = null;
        secs = 25 * 60;
        if (timeEl) timeEl.textContent = fmt(secs);
        box.querySelector('#unplug-start-btn').textContent = '▶ Start Focus';
        statusEl.textContent = 'Reset to 25:00 focus block.';
      });
    } else if (id === 'ipad-class-studio') {
      const cvs = box.querySelector('#ipad-demo-canvas');
      const ctx = cvs?.getContext('2d');
      if (!cvs || !ctx) return;
      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      let ink = '#38BDF8';
      let drawing = false;
      const pt = (e) => {
        const r = cvs.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * cvs.width, ((e.clientY - r.top) / r.height) * cvs.height];
      };
      cvs.addEventListener('pointerdown', (e) => {
        drawing = true;
        const [x, y] = pt(e);
        ctx.beginPath();
        ctx.moveTo(x, y);
      });
      cvs.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const [x, y] = pt(e);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineTo(x, y);
        ctx.stroke();
      });
      window.addEventListener('pointerup', () => { drawing = false; });
      box.querySelectorAll('[data-chalk]').forEach((b) => {
        b.addEventListener('click', () => {
          ink = b.dataset.chalk;
          box.querySelectorAll('[data-chalk]').forEach((x) => x.classList.toggle('active', x === b));
        });
      });
      box.querySelector('#ipad-clear-btn')?.addEventListener('click', () => {
        ctx.fillStyle = '#070b12';
        ctx.fillRect(0, 0, cvs.width, cvs.height);
      });
    } else if (id === 'zerodha-ai-lab') {
      box.querySelectorAll('[data-hmm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const isLow = btn.dataset.hmm === 'low';
          box.querySelectorAll('[data-hmm]').forEach((b) => b.classList.toggle('active', b === btn));
          box.querySelector('#hmm-badge').textContent = isLow ? 'State 0 · Low-Vol' : 'State 1 · High-Vol';
          box.querySelector('#hmm-out').textContent = isLow
            ? 'Calibrated LightGBM Prob: 0.74 · Triple-Barrier: +1.8R Target Active.'
            : 'Calibrated LightGBM Prob: 0.31 · Volatility Filter: Position Sized Down / Flat.';
        });
      });
    } else if (id === 'veilguard') {
      let masked = true;
      const btn = box.querySelector('#vg-toggle-btn');
      btn?.addEventListener('click', () => {
        masked = !masked;
        btn.textContent = `Privacy Mask: ${masked ? 'ON' : 'OFF'}`;
        box.querySelector('#vg-badge').textContent = masked ? 'MASKED' : 'VISIBLE';
        box.querySelector('#vg-out').textContent = masked
          ? 'User: [REDACTED] · Email: v***@***.com · Token: ••••••••'
          : 'User: Demo Account · Email: demo@local.test · Token: sk_demo_9941';
      });
    } else if (id === 'zip-daily-puzzle') {
      let next = 1;
      box.querySelectorAll('.demo-zip-cell').forEach((cell) => {
        cell.addEventListener('click', () => {
          const n = Number(cell.dataset.n);
          if (n === next) {
            cell.classList.add('solved');
            next += 1;
            box.querySelector('#zip-badge').textContent = next > 4 ? '✓ Solved!' : `Tap ${next}`;
          }
        });
      });
    }
  }

  close() {
    if (this._demoTimer) {
      clearInterval(this._demoTimer);
      this._demoTimer = null;
    }
    if (!this.el || this.el.hidden) return;
    document.body.classList.remove('inspector-open');
    this.el.classList.remove('is-open');
    this.el.hidden = true;
    this.callbacks.onClose?.(this.activeItem);
    this.activeItem = null;
    if (this.lastTriggerEl && typeof this.lastTriggerEl.focus === 'function') {
      this.lastTriggerEl.focus({ preventScroll: true });
    }
  }
}
