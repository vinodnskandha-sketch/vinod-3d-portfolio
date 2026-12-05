import {
  PROFILE,
  LATEST_IMPACT,
  EXPERIENCE_TIMELINE,
  PROJECTS,
  SKILLS_MATRIX,
  CREDENTIALS
} from '../data/portfolio.js';
import { HeroStudio3D } from './scene3d.js';
import { CADLabViewer } from './cadViewer.js';
import { analytics } from './analytics.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function initHeroMetrics() {
  const container = $('#hero-metrics');
  if (!container) return;
  container.innerHTML = PROFILE.metrics
    .map(
      (m) => `
      <div class="metric-chip">
        <strong>${m.value}</strong>
        <span>${m.label}</span>
        <small>${m.detail}</small>
      </div>
    `
    )
    .join('');
}

function initLatestImpact() {
  const grid = $('#impact-grid');
  if (!grid) return;
  grid.innerHTML = LATEST_IMPACT.map(
    (item) => `
      <article class="impact-card">
        <span class="impact-badge">${item.badge}</span>
        <div>
          <h3>${item.title}</h3>
          <span class="impact-org">${item.org}</span>
        </div>
        <p>${item.description}</p>
        <ul class="impact-list">
          ${item.highlights.map((h) => `<li>${h}</li>`).join('')}
        </ul>
        <div class="tag-row">
          ${item.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
        </div>
      </article>
    `
  ).join('');
}

function initProjects(filter = 'all') {
  const grid = $('#projects-grid');
  if (!grid) return;

  const list = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === filter);

  grid.innerHTML = list
    .map((p) => {
      const media = p.image
        ? `<img src="${p.image}" alt="${p.title} visual" loading="lazy" />`
        : `<div class="procedural-thumb" aria-hidden="true">
             <div class="thumb-wireframe">
               <span></span><span></span><span></span><span></span><span></span>
             </div>
             <span class="hud-mono-val" style="color:${p.accent}">${p.year}</span>
           </div>`;

      return `
        <article class="project-card">
          <div class="project-media">
            ${media}
            <span class="project-category-pill">${p.category}</span>
          </div>
          <div class="project-body">
            <span class="project-meta">${p.role} · ${p.year}</span>
            <h3>${p.title}</h3>
            <p>${p.summary}</p>
            <div class="tag-row">
              ${p.tools.slice(0, 4).map((t) => `<span class="tag">${t}</span>`).join('')}
            </div>
            <div class="project-card-footer">
              <button type="button" class="btn btn-ghost btn-sm open-case-btn" data-id="${p.id}">
                Inspect Case Study
              </button>
              ${
                p.externalUrl
                  ? `<a href="${p.externalUrl}" target="_blank" rel="noopener noreferrer" class="text-link">Behance ↗</a>`
                  : ''
              }
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  $$('.open-case-btn', grid).forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.id));
  });
}

function initTimelineAndSidebar() {
  const timelineList = $('#timeline-list');
  if (timelineList) {
    timelineList.innerHTML = EXPERIENCE_TIMELINE.map(
      (item) => `
        <article class="timeline-item ${item.current ? 'current' : ''}">
          <span class="timeline-dot" aria-hidden="true"></span>
          <div class="timeline-top">
            <span class="timeline-period">${item.period}</span>
            <span class="tag">${item.location}</span>
          </div>
          <h3>${item.role}</h3>
          <div class="timeline-company">${item.company}</div>
          <p>${item.summary}</p>
          <ul class="timeline-achievements">
            ${item.achievements.map((a) => `<li>${a}</li>`).join('')}
          </ul>
          <div class="tag-row">
            ${item.stack.map((s) => `<span class="tag">${s}</span>`).join('')}
          </div>
        </article>
      `
    ).join('');
  }

  const skillsEl = $('#skills-groups');
  if (skillsEl) {
    skillsEl.innerHTML = SKILLS_MATRIX.map(
      (grp) => `
        <div class="skill-group">
          <h4>${grp.group}</h4>
          <div class="tag-row">
            ${grp.items.map((i) => `<span class="tag">${i}</span>`).join('')}
          </div>
        </div>
      `
    ).join('');
  }

  const eduEl = $('#education-list');
  if (eduEl) {
    eduEl.innerHTML = CREDENTIALS.education
      .map(
        (e) => `
        <div class="edu-item">
          <strong>${e.degree}</strong>
          <span>${e.field}</span>
          <small>${e.school}</small>
        </div>
      `
      )
      .join('');
  }

  const certsEl = $('#certs-list');
  if (certsEl) {
    certsEl.innerHTML = CREDENTIALS.awardsAndCerts.map((c) => `<li>${c}</li>`).join('');
  }
}

function initCADLab() {
  const canvas = $('#cad-canvas');
  const listEl = $('#cad-list');
  if (!canvas || !listEl) return;

  const cadProjects = PROJECTS.filter((p) => p.category === '3D CAD & Industrial' && p.image);
  const viewer = new CADLabViewer(canvas);
  let activeId = cadProjects[0]?.id;

  const selectCAD = (project) => {
    activeId = project.id;
    viewer.setModel(project.proceduralType, project.accent);
    $('#cad-active-role').textContent = project.role;
    $('#cad-active-title').textContent = project.title;
    $('#cad-active-desc').textContent = project.summary;
    const img = $('#cad-preview-img');
    img.src = project.image;
    img.alt = `${project.title} KeyShot render`;

    $$('.cad-item-btn', listEl).forEach((b) => {
      const isActive = b.dataset.id === project.id;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', String(isActive));
    });
  };

  listEl.innerHTML = cadProjects
    .map(
      (p, idx) => `
      <button
        type="button"
        class="cad-item-btn ${idx === 0 ? 'active' : ''}"
        data-id="${p.id}"
        role="option"
        aria-selected="${idx === 0}"
      >
        <div>
          <strong>${p.title}</strong>
          <small>${p.tools.join(' · ')}</small>
        </div>
        <span class="hud-mono-val">${p.year}</span>
      </button>
    `
    )
    .join('');

  $$('.cad-item-btn', listEl).forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = cadProjects.find((p) => p.id === btn.dataset.id);
      if (found) {
        selectCAD(found);
        analytics.recordEvent('cad_model_select', { id: found.id, title: found.title });
      }
    });
  });

  if (cadProjects[0]) selectCAD(cadProjects[0]);

  const wireBtn = $('#cad-wire-btn');
  const spinBtn = $('#cad-spin-btn');
  const openBtn = $('#cad-view-render-btn');

  wireBtn?.addEventListener('click', () => {
    const next = wireBtn.getAttribute('aria-pressed') !== 'true';
    wireBtn.setAttribute('aria-pressed', String(next));
    viewer.setWireframe(next);
  });

  spinBtn?.addEventListener('click', () => {
    const next = spinBtn.getAttribute('aria-pressed') !== 'true';
    spinBtn.setAttribute('aria-pressed', String(next));
    spinBtn.textContent = next ? 'Auto Turntable' : 'Resume Turntable';
    viewer.setAutoSpin(next);
  });

  openBtn?.addEventListener('click', () => {
    if (activeId) openProjectModal(activeId);
  });
}

function openProjectModal(projectId) {
  const p = PROJECTS.find((item) => item.id === projectId);
  const modal = $('#project-modal');
  const content = $('#modal-content');
  if (!p || !modal || !content) return;

  content.innerHTML = `
    <span class="section-eyebrow">${p.category} · ${p.year}</span>
    <h2 id="modal-title" class="section-title" style="margin-bottom:6px">${p.title}</h2>
    <p class="project-meta" style="margin:0 0 14px">${p.role}</p>
    ${p.image ? `<img class="modal-hero-img" src="${p.image}" alt="${p.title}" />` : ''}
    <p style="color:var(--text-secondary)">${p.summary}</p>
    <div class="modal-two-col">
      <div class="modal-box">
        <h4>CHALLENGE</h4>
        <p style="margin:0;color:var(--text-secondary);font-size:0.92rem">${p.challenge}</p>
      </div>
      <div class="modal-box">
        <h4>APPROACH &amp; SOLUTION</h4>
        <p style="margin:0;color:var(--text-secondary);font-size:0.92rem">${p.solution}</p>
      </div>
    </div>
    <div class="modal-box" style="margin-bottom:16px">
      <h4>MEASURED IMPACT &amp; OUTCOMES</h4>
      <ul class="impact-list">
        ${p.impact.map((i) => `<li>${i}</li>`).join('')}
      </ul>
    </div>
    <div class="tag-row" style="margin-bottom:18px">
      ${p.tools.map((t) => `<span class="tag">${t}</span>`).join('')}
    </div>
    ${
      p.externalUrl
        ? `<a href="${p.externalUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open External Showcase ↗</a>`
        : ''
    }
  `;

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  analytics.recordEvent('case_study_open', { id: p.id, title: p.title, category: p.category });
  $('#modal-close-btn')?.focus();
}

function closeProjectModal() {
  const modal = $('#project-modal');
  if (!modal) return;
  modal.hidden = true;
  document.body.style.overflow = '';
}

function initModalEvents() {
  const modal = $('#project-modal');
  $('#modal-close-btn')?.addEventListener('click', closeProjectModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeProjectModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal?.hidden) closeProjectModal();
  });
}

function initHeroStudio() {
  const canvas = $('#hero-canvas');
  if (!canvas) return;

  const studio = new HeroStudio3D(canvas, {
    onModeChange: (meta, modeKey) => {
      $('#hud-mode-title').textContent = meta.title;
      $('#hud-mode-desc').textContent = meta.desc;
      $('#telemetry-layer').textContent = meta.layer;
      $$('.mode-btn').forEach((btn) => {
        const active = btn.dataset.mode === modeKey;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    },
    onFps: (fps) => {
      const badge = $('#hud-fps');
      if (badge) badge.textContent = `${fps} FPS · WebGL`;
    }
  });

  $$('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      studio.setMode(btn.dataset.mode);
      analytics.recordEvent('studio_mode_switch', { mode: btn.dataset.mode });
    });
  });

  const explodeSlider = $('#explode-slider');
  const explodeVal = $('#explode-val');
  explodeSlider?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    explodeVal.textContent = `${val}%`;
    studio.setExplode(val / 100);
  });

  $$('.finish-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.finish-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      studio.setFinish(btn.dataset.finish);
      analytics.recordEvent('studio_finish_change', { finish: btn.dataset.finish });
    });
  });

  const spinBtn = $('#toggle-spin-btn');
  spinBtn?.addEventListener('click', () => {
    const next = spinBtn.getAttribute('aria-pressed') !== 'true';
    spinBtn.setAttribute('aria-pressed', String(next));
    spinBtn.textContent = next ? 'Pause Orbit' : 'Resume Orbit';
    studio.setAutoSpin(next);
  });

  const wireBtn = $('#toggle-wire-btn');
  wireBtn?.addEventListener('click', () => {
    const next = wireBtn.getAttribute('aria-pressed') !== 'true';
    wireBtn.setAttribute('aria-pressed', String(next));
    studio.setWireframe(next);
  });

  $('#reset-cam-btn')?.addEventListener('click', () => studio.resetCamera());

  // Auto-cycle creative 3D tour button
  const modes = ['ux', 'ai', 'cad', 'spatial'];
  let tourTimer = null;
  const tourBtn = $('#hero-tour-btn');
  tourBtn?.addEventListener('click', () => {
    if (tourTimer) {
      clearInterval(tourTimer);
      tourTimer = null;
      tourBtn.textContent = 'Auto-Cycle 3D Modes';
      return;
    }
    tourBtn.textContent = 'Stop 3D Tour';
    let idx = (modes.indexOf(studio.mode) + 1) % modes.length;
    studio.setMode(modes[idx]);
    tourTimer = setInterval(() => {
      idx = (idx + 1) % modes.length;
      studio.setMode(modes[idx]);
    }, 3800);
  });
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function initAccessibilityLab() {
  const fgInput = $('#a11y-fg');
  const bgInput = $('#a11y-bg');
  const preview = $('#a11y-preview');
  if (!fgInput || !bgInput || !preview) return;

  const update = () => {
    const fg = fgInput.value;
    const bg = bgInput.value;
    $('#a11y-fg-hex').textContent = fg.toUpperCase();
    $('#a11y-bg-hex').textContent = bg.toUpperCase();

    preview.style.color = fg;
    preview.style.backgroundColor = bg;

    const l1 = relativeLuminance(hexToRgb(fg));
    const l2 = relativeLuminance(hexToRgb(bg));
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    $('#a11y-ratio').textContent = `${ratio.toFixed(2)} : 1`;

    const setBadge = (id, label, pass) => {
      const el = $(id);
      if (!el) return;
      el.textContent = `${label} · ${pass ? 'PASS' : 'FAIL'}`;
      el.classList.toggle('pass', pass);
      el.classList.toggle('fail', !pass);
    };

    setBadge('#badge-aa-normal', 'AA Normal (4.5:1)', ratio >= 4.5);
    setBadge('#badge-aa-large', 'AA Large (3.0:1)', ratio >= 3.0);
    setBadge('#badge-aaa-normal', 'AAA Normal (7.0:1)', ratio >= 7.0);
  };

  fgInput.addEventListener('input', update);
  bgInput.addEventListener('input', update);

  $$('.a11y-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      fgInput.value = btn.dataset.fg;
      bgInput.value = btn.dataset.bg;
      update();
      analytics.recordEvent('a11y_lab_preset', { preset: btn.textContent.trim() });
    });
  });

  update();
}

function renderAnalyticsModal() {
  const summary = analytics.getSummary();
  const container = $('#analytics-modal-content');
  if (!container) return;

  const sectionSummary = Object.entries(summary.sectionCounts)
    .map(([sec, count]) => `<span class="tag">#${sec}: ${count}</span>`)
    .join('') || '<span class="tag">Scroll sections to log reach</span>';

  const journeyHtml = summary.currentSession.journey
    .slice()
    .reverse()
    .map(
      (j) => `
      <div class="journey-step">
        <div>
          <code>+${j.t}s</code> · <strong>${j.event}</strong>
          <span style="color:var(--text-secondary)">${Object.entries(j.detail || {})
            .map(([k, v]) => `${k}=${v}`)
            .join(', ')}</span>
        </div>
        <span style="color:var(--text-muted);font-size:0.74rem">${j.timestamp.slice(11, 19)}</span>
      </div>
    `
    )
    .join('');

  container.innerHTML = `
    <span class="section-eyebrow">POST-ANALYSIS VISITOR TELEMETRY</span>
    <h2 id="analytics-modal-title" class="section-title" style="margin-bottom:6px">User Journey &amp; Engagement Logs</h2>
    <p style="margin:0 0 12px;color:var(--text-secondary);font-size:0.9rem">
      Status: <strong style="color:var(--emerald)">${summary.externalStatus}</strong>
    </p>
    <div class="analytics-stat-grid">
      <div class="metric-chip">
        <strong>${summary.totalVisits}</strong>
        <span>Sessions Logged</span>
        <small>${summary.allSessionsCount} stored locally</small>
      </div>
      <div class="metric-chip">
        <strong>${summary.currentElapsedSec}s</strong>
        <span>Current Dwell</span>
        <small>${summary.sectionsReached} sections reached</small>
      </div>
      <div class="metric-chip">
        <strong>${summary.totalJourneySteps}</strong>
        <span>Journey Steps</span>
        <small>Top mode: ${summary.topMode}</small>
      </div>
      <div class="metric-chip">
        <strong style="font-size:1rem">${summary.currentSession.viewport}</strong>
        <span>Referrer: ${summary.currentSession.referrer}</span>
        <small>${summary.currentSession.timezone}</small>
      </div>
    </div>
    <div style="margin-bottom:14px">
      <span class="hud-label">Section Funnel Reach</span>
      <div class="tag-row">${sectionSummary}</div>
    </div>
    <div>
      <span class="hud-label">Current User Journey Path (Newest First)</span>
      <div class="analytics-journey-list">${journeyHtml}</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px">
      <button type="button" class="btn btn-primary btn-sm" id="export-json-btn">Export Journey JSON</button>
      <button type="button" class="btn btn-ghost btn-sm" id="export-csv-btn">Export Events CSV</button>
      <button type="button" class="btn btn-ghost btn-sm" id="clear-logs-btn">Clear Local Logs</button>
    </div>
  `;

  $('#export-json-btn')?.addEventListener('click', () => analytics.exportJSON());
  $('#export-csv-btn')?.addEventListener('click', () => analytics.exportCSV());
  $('#clear-logs-btn')?.addEventListener('click', () => {
    analytics.clearLogs();
    renderAnalyticsModal();
  });
}

function initAnalyticsUI() {
  const modal = $('#analytics-modal');
  const openBtn = $('#open-analytics-btn');
  const closeBtn = $('#analytics-close-btn');

  const openModal = () => {
    renderAnalyticsModal();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  };
  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  openBtn?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal?.hidden) closeModal();
    if (e.shiftKey && e.key.toLowerCase() === 'a' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      openModal();
    }
  });
}

function initInteractions() {
  $$('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      initProjects(btn.dataset.filter);
      analytics.recordEvent('portfolio_filter', { filter: btn.dataset.filter });
    });
  });

  $$('a[href*="linkedin.com"], a[href*="behance.net"], a[href*="grabcad.com"]').forEach((link) => {
    link.addEventListener('click', () => {
      analytics.recordEvent('external_portal_click', { url: link.href });
    });
  });

  const menuBtn = $('#mobile-menu-btn');
  const drawer = $('#mobile-drawer');
  menuBtn?.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', String(!open));
    drawer.hidden = open;
  });
  $$('a', drawer).forEach((link) => {
    link.addEventListener('click', () => {
      menuBtn.setAttribute('aria-expanded', 'false');
      drawer.hidden = true;
    });
  });

  $('#copy-email-btn')?.addEventListener('click', async () => {
    const toast = $('#copy-toast');
    analytics.recordEvent('email_copy');
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      toast.textContent = 'Copied to clipboard!';
    } catch {
      toast.textContent = PROFILE.email;
    }
    setTimeout(() => {
      toast.textContent = '';
    }, 2800);
  });

  const yearEl = $('#footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroMetrics();
  initLatestImpact();
  initProjects('all');
  initTimelineAndSidebar();
  initHeroStudio();
  initCADLab();
  initAccessibilityLab();
  initModalEvents();
  initAnalyticsUI();
  initInteractions();
});
