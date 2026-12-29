import {
  PROFILE,
  LATEST_IMPACT,
  EXPERIENCE_TIMELINE,
  PROJECTS,
  SKILLS_MATRIX,
  CREDENTIALS
} from '../data/portfolio.js';
import { PortfolioStage } from './portfolioStage.js?v=20261227e';
import { BuildTelemetryBar } from './buildTelemetryBar.js?v=20261227k';
import { InspectorDrawer } from './inspectorDrawer.js?v=20261227k';
import { FlowHostGuide } from './flowHostGuide.js?v=20261227e';
import { StoryScrubber } from './storyScrubber.js';
import { VRCorridorStage, VR_ROOMS, TOUR_STOPS } from './vrCorridorStage.js?v=20261229a';
import { VRAssistantBot } from './vrAssistantBot.js?v=20261229a';
import { LipSyncPortraitStage } from './lipSyncStage.js?v=20261227f';
import { DottedPortraitViewer } from './dottedPortrait.js?v=20261227e';
import { AmbientMusicEngine } from './ambientMusic.js?v=20261227e';
import { CADLabViewer } from './cadViewer.js';
import { analytics } from './analytics.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let cadViewerInstance = null;
let heroStudioInstance = null;
let telemetryBarInstance = null;
let inspectorDrawerInstance = null;
let flowHostInstance = null;
let storyScrubberInstance = null;
let vrCorridorInstance = null;
let dottedViewerInstance = null;
let pipelineDataCache = null;
let activeCaseStudyOpen = null;
const THEME_KEY = 'vinod_portfolio_theme';

async function loadPipelineData() {
  try {
    const res = await fetch('./data/pipeline.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return {
      localFirst: true,
      extensions: [],
      apps: [],
      videoLab: [],
      chapters: []
    };
  }
}

let cinematicMotionEnabled = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function syncCinematicReel(chapterId = 'systems') {
  const layer = $('#cinematic-reel-layer');
  if (!layer) return;
  const videos = $$('.cinematic-reel-video', layer);
  const isLight = document.documentElement.dataset.theme === 'light';
  videos.forEach((vid) => {
    const isTarget = vid.dataset.act === chapterId;
    vid.classList.toggle('active', isTarget);
    if (isTarget && cinematicMotionEnabled && !isLight) {
      vid.play().catch(() => {});
    } else if (!vid.paused) {
      vid.pause();
    }
  });
}

function setCinematicMotion(enabled) {
  cinematicMotionEnabled = Boolean(enabled);
  const activeId = heroStudioInstance?.activeChapter || 'systems';
  syncCinematicReel(activeId);
}

function initCinemaReelStrip(onJumpAct) {
  const cards = $$('.cinema-core-card');
  if (!cards.length) return;
  cards.forEach((card) => {
    const vid = $('video', card);
    const playPreview = () => {
      if (vid && cinematicMotionEnabled) vid.play().catch(() => {});
    };
    const pausePreview = () => {
      if (vid && !vid.paused) vid.pause();
    };
    card.addEventListener('mouseenter', playPreview);
    card.addEventListener('focus', playPreview);
    card.addEventListener('mouseleave', pausePreview);
    card.addEventListener('blur', pausePreview);

    const activate = () => {
      const actId = card.dataset.jumpAct;
      if (actId) onJumpAct?.(actId);
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });
}

function updateSceneHUD(chapterMeta, focusedItem = null) {
  if (!chapterMeta) return;
  const kickerEl = $('#hero-chapter-kicker');
  const summaryEl = $('#hero-chapter-summary');
  const modeTitleEl = $('#hud-mode-title');
  const modeDescEl = $('#hud-mode-desc');

  if (kickerEl) kickerEl.textContent = chapterMeta.kicker;
  if (summaryEl && focusedItem) {
    summaryEl.textContent = `${focusedItem.name} (${focusedItem.status}) — ${focusedItem.summary}`;
  } else if (summaryEl && !focusedItem) {
    summaryEl.textContent =
      '8+ years uniting enterprise UX & WCAG accessibility with agentic AI tools, cinematic media, and industrial 3D engineering.';
  }
  if (modeTitleEl) {
    modeTitleEl.textContent = `${chapterMeta.actRoman || chapterMeta.index} · ${chapterMeta.title}`;
  }
  if (modeDescEl) {
    modeDescEl.textContent = focusedItem
      ? `Camera locked on ${focusedItem.name} · Drag canvas to orbit`
      : 'Move cursor to repel particles · Click any pill above to fly camera';
  }

  storyScrubberInstance?.setActiveChapter(chapterMeta.id);
  syncCinematicReel(chapterMeta.id);

  $$('.chapter-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.chapter === chapterMeta.id);
  });
}

function announceScene(text) {
  const region = $('#scene-live-region');
  if (!region || !text) return;
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = text;
  });
}

function renderFallbackGrid(pipeline) {
  const grid = $('#webgl-fallback-grid');
  if (!grid) return;
  const chapters = pipeline?.chapters || [];
  grid.innerHTML = chapters
    .map(
      (ch) => `
      <article class="fallback-card" style="border-top: 2px solid ${ch.accent || '#38BDF8'}">
        <span class="chapter-index">${ch.index} · ${ch.kicker}</span>
        <h3>${ch.title}</h3>
        <p>${ch.summary}</p>
      </article>
    `
    )
    .join('');
  grid.hidden = false;
  const canvas = $('#hero-canvas');
  if (canvas) canvas.hidden = true;
}

function initChapterDeck(pipeline, onSelectBuild, onOpenLayer) {
  const grid = $('#chapters-grid');
  if (!grid) return;
  const chapters = pipeline?.chapters || [];
  const allBuilds = [...(pipeline?.extensions || []), ...(pipeline?.apps || []), ...(pipeline?.videoLab || [])];

  const renderActAction = (ch) => {
    if (ch.id === 'systems') {
      return `
        <div class="act-beat-actions">
          <button type="button" class="act-inline-link" data-open-layer="highlights">
            Open 2022–2026 Highlights &amp; Metrics Layer ↓
          </button>
          <button type="button" class="act-inline-link" data-open-layer="a11y">
            Open Live WCAG Contrast Lab ↓
          </button>
        </div>
      `;
    }
    if (ch.id === 'pipeline') {
      const pipeBuilds = [...(pipeline?.extensions || []), ...(pipeline?.apps || [])];
      return `
        <div class="act-inline-builds" role="group" aria-label="Extensions and Pipeline Apps">
          ${pipeBuilds
            .map(
              (b) => `
              <button type="button" class="act-build-chip" data-build-id="${b.id}">
                <span class="pill-dot" style="--pill-accent:${b.accent}" aria-hidden="true"></span>
                <span>${b.shortLabel || b.name}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;
    }
    if (ch.id === 'videolab') {
      const labBuilds = pipeline?.videoLab || [];
      return `
        <div class="act-inline-builds" role="group" aria-label="AI Video and Audio Lab Tools">
          ${labBuilds
            .map(
              (b) => `
              <button type="button" class="act-build-chip" data-build-id="${b.id}">
                <span class="pill-dot" style="--pill-accent:${b.accent}" aria-hidden="true"></span>
                <span>${b.shortLabel || b.name}</span>
              </button>
            `
            )
            .join('')}
        </div>
      `;
    }
    return `
      <div class="act-beat-actions">
        <a href="#works" class="act-inline-link">Explore Selected Work ↓</a>
        <button type="button" class="act-inline-link" data-open-layer="cad">Open 3D CAD &amp; VR Lab ↓</button>
      </div>
    `;
  };

  grid.innerHTML = chapters
    .map(
      (ch, idx) => `
      <article
        class="journey-act-beat${idx === 0 ? ' active' : ''}"
        id="act-${ch.id}"
        data-chapter="${ch.id}"
        style="--chapter-accent:${ch.accent || '#38BDF8'}"
      >
        <span class="chapter-index">${(ch.actRoman || `ACT ${ch.index}`).toUpperCase()} · ${ch.kicker}</span>
        <h3>${ch.title}</h3>
        <p>${ch.summary}</p>
        ${renderActAction(ch)}
      </article>
    `
    )
    .join('');

  grid.addEventListener('click', (e) => {
    const buildBtn = e.target.closest('.act-build-chip');
    if (buildBtn) {
      const found = allBuilds.find((b) => b.id === buildBtn.dataset.buildId);
      if (found) onSelectBuild?.(found, buildBtn);
      return;
    }
    const layerBtn = e.target.closest('[data-open-layer]');
    if (layerBtn) {
      onOpenLayer?.(layerBtn.dataset.openLayer);
    }
  });

  if (typeof IntersectionObserver !== 'undefined') {
    const beats = $$('.journey-act-beat', grid);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const chapterId = entry.target.dataset.chapter;
          const meta = chapters.find((c) => c.id === chapterId);
          if (!meta) return;
          beats.forEach((b) => b.classList.toggle('active', b === entry.target));
          if (document.body.classList.contains('inspector-open')) return;
          heroStudioInstance?.setChapter(chapterId);
          flowHostInstance?.setChapter(chapterId);
          updateSceneHUD(meta, null);
        });
      },
      { rootMargin: '-28% 0px -38% 0px', threshold: 0.1 }
    );
    beats.forEach((beat) => observer.observe(beat));
  }
}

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
        <div class="tag-row">
          ${item.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
        </div>
        ${
          item.caseStudyId
            ? `<div><button type="button" class="text-link impact-case-btn" style="background:none;border:none;padding:0;cursor:pointer" data-id="${item.caseStudyId}">Read Deep Dive →</button></div>`
            : ''
        }
      </article>
    `
  ).join('');

  $$('.impact-case-btn', grid).forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.id));
  });
}

function initProjects(filter = 'featured') {
  const grid = $('#projects-grid');
  if (!grid) return;

  let list = PROJECTS;
  if (filter === 'featured') {
    list = PROJECTS.filter((p) => p.featured);
  } else if (filter !== 'all') {
    list = PROJECTS.filter((p) => p.category === filter);
  }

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
              ${p.tools.slice(0, 3).map((t) => `<span class="tag">${t}</span>`).join('')}
            </div>
            <div class="project-card-footer">
              <button type="button" class="btn btn-ghost btn-sm open-case-btn" data-id="${p.id}">
                Deep Dive →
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
  if (cadViewerInstance) {
    cadViewerInstance.resize();
    return;
  }
  const canvas = $('#cad-canvas');
  const listEl = $('#cad-list');
  if (!canvas || !listEl) return;

  const cadProjects = PROJECTS.filter((p) => p.category === '3D CAD & Industrial' && p.image);
  cadViewerInstance = new CADLabViewer(canvas);
  let activeId = cadProjects[0]?.id;

  const selectCAD = (project) => {
    activeId = project.id;
    cadViewerInstance.setModel(project.proceduralType, project.accent);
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
    cadViewerInstance.setWireframe(next);
  });

  spinBtn?.addEventListener('click', () => {
    const next = spinBtn.getAttribute('aria-pressed') !== 'true';
    spinBtn.setAttribute('aria-pressed', String(next));
    spinBtn.textContent = next ? 'Auto Turntable' : 'Resume Turntable';
    cadViewerInstance.setAutoSpin(next);
  });

  openBtn?.addEventListener('click', () => {
    if (activeId) openProjectModal(activeId);
  });
}

function openInnerLayer(layerKey) {
  const targetTab = document.querySelector(`.layer-tab-btn[data-layer="${layerKey}"]`);
  const section = $('#studio-layers');
  if (targetTab && !targetTab.classList.contains('active')) {
    targetTab.click();
  }
  if (section) {
    section.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }
}

function initInnerLayers() {
  const tabs = $$('.layer-tab-btn');
  const panels = {
    highlights: $('#layer-panel-highlights'),
    cad: $('#layer-panel-cad'),
    journey: $('#layer-panel-journey'),
    a11y: $('#layer-panel-a11y')
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.layer;
      const wasActive = tab.classList.contains('active');

      tabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      Object.values(panels).forEach((p) => {
        if (p) p.hidden = true;
      });

      if (!wasActive) {
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        if (panels[target]) {
          panels[target].hidden = false;
          if (target === 'highlights' && !dottedViewerInstance) {
            requestAnimationFrame(() => {
              const dpCanvas = $('#dotted-portrait-canvas');
              if (dpCanvas) dottedViewerInstance = new DottedPortraitViewer(dpCanvas);
            });
          }
          if (target === 'cad') {
            requestAnimationFrame(() => {
              initCADLab();
              if (cadViewerInstance) {
                cadViewerInstance.setTheme(document.documentElement.dataset.theme || 'dark');
              }
            });
          }
          analytics.recordEvent('inner_layer_open', { section: `layer_${target}` });
        }
      }
    });
  });
}

function openProjectModal(projectId) {
  const p = PROJECTS.find((item) => item.id === projectId);
  const modal = $('#project-modal');
  const content = $('#modal-content');
  if (!p || !modal || !content) return;

  activeCaseStudyOpen = { id: p.id, title: p.title, openedAt: Date.now() };

  const processHtml = p.process?.length
    ? `<div class="modal-box" style="margin-bottom:16px">
         <h4>UX &amp; AI EXECUTION PROCESS</h4>
         <ul class="impact-list">${p.process.map((step) => `<li>${step}</li>`).join('')}</ul>
       </div>`
    : '';

  const decisionsHtml = p.decisions?.length
    ? `<div class="modal-box">
         <h4>KEY DESIGN DECISIONS</h4>
         <ul class="impact-list">${p.decisions.map((d) => `<li>${d}</li>`).join('')}</ul>
       </div>`
    : `<div class="modal-box">
         <h4>APPROACH &amp; SOLUTION</h4>
         <p style="margin:0;color:var(--text-secondary);font-size:0.92rem">${p.solution}</p>
       </div>`;

  const deliverablesHtml = p.deliverables?.length
    ? `<div class="modal-box" style="margin-bottom:16px">
         <h4>CORE DELIVERABLES &amp; ARTIFACTS</h4>
         <div class="tag-row">${p.deliverables.map((d) => `<span class="tag">${d}</span>`).join('')}</div>
       </div>`
    : '';

  content.innerHTML = `
    <span class="section-eyebrow">${p.category} · ${p.year}</span>
    <h2 id="modal-title" class="section-title" style="margin-bottom:6px">${p.title}</h2>
    <p class="project-meta" style="margin:0">${p.role}</p>
    ${p.scope ? `<div class="modal-scope-strip"><span class="tag">${p.scope}</span></div>` : ''}
    ${p.image ? `<img class="modal-hero-img" src="${p.image}" alt="${p.title}" />` : ''}
    <p style="color:var(--text-secondary);margin-top:12px">${p.summary}</p>
    <div class="modal-two-col">
      <div class="modal-box">
        <h4>PROBLEM CONTEXT &amp; CHALLENGE</h4>
        <p style="margin:0;color:var(--text-secondary);font-size:0.92rem">${p.challenge}</p>
      </div>
      ${decisionsHtml}
    </div>
    ${processHtml}
    ${deliverablesHtml}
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
  if (activeCaseStudyOpen) {
    const dwellSec = Math.max(1, Math.round((Date.now() - activeCaseStudyOpen.openedAt) / 1000));
    analytics.recordEvent('case_study_dwell', {
      id: activeCaseStudyOpen.id,
      title: activeCaseStudyOpen.title,
      seconds: dwellSec
    });
    activeCaseStudyOpen = null;
  }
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

function initHeroStudio(pipeline) {
  pipelineDataCache = pipeline;
  const canvas = $('#hero-canvas');
  const barRoot = $('#telemetry-bar');
  const drawerEl = $('#inspector-drawer');
  const hostEl = $('#flow-host-guide');
  const scrubberEl = $('#story-scrubber');

  const chapters = pipeline?.chapters || [];
  const getChapterMeta = (id) => chapters.find((c) => c.id === id) || chapters[0];

  flowHostInstance = new FlowHostGuide(hostEl, pipeline, {
    onToggle: (enabled) => {
      announceScene(`Flow Host Guide switched ${enabled ? 'ON' : 'OFF'}.`);
    }
  });

  storyScrubberInstance = new StoryScrubber(scrubberEl, pipeline, {
    onSelectAct: (ch) => {
      telemetryBarInstance?.setActive(null);
      heroStudioInstance?.setChapter(ch.id);
      flowHostInstance?.setChapter(ch.id);
      updateSceneHUD(ch, null);
      const actEl = document.getElementById(`act-${ch.id}`);
      if (actEl) {
        actEl.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'center'
        });
      }
      analytics.recordEvent('story_act_switch', { act: ch.id });
    },
    onToggleAmbientMotion: (enabled) => {
      heroStudioInstance?.setAmbientMotion(enabled);
      setCinematicMotion(enabled);
      announceScene(`Ambient Motion ${enabled ? 'ON' : 'OFF'}.`);
    },
    onResetFlight: () => {
      telemetryBarInstance?.setActive(null);
      heroStudioInstance?.resetView();
      const activeCh = getChapterMeta(heroStudioInstance?.activeChapter || 'systems');
      flowHostInstance?.setChapter(activeCh.id);
      updateSceneHUD(activeCh, null);
      analytics.recordEvent('studio_camera_reset', { act: activeCh.id });
    }
  });

  const allBuilds = [...(pipeline?.extensions || []), ...(pipeline?.apps || []), ...(pipeline?.videoLab || [])];

  const selectAndInspectBuild = (item, triggerEl = null, focusClose = true) => {
    heroStudioInstance?.focusBuild(item);
    flowHostInstance?.setBuild(item);
    telemetryBarInstance?.setActive(item.id);
    const chapterId = item.group === 'extensions' || item.group === 'apps' ? 'pipeline' : item.chapter || 'videolab';
    updateSceneHUD(getChapterMeta(chapterId), item);
    inspectorDrawerInstance?.open(item, triggerEl, focusClose);
    analytics.recordEvent('telemetry_pill_inspect', { id: item.id, name: item.name });
  };

  inspectorDrawerInstance = new InspectorDrawer(drawerEl, {
    onFocusCluster: (item) => {
      heroStudioInstance?.focusBuild(item);
      flowHostInstance?.setBuild(item);
      const chapterId = item.group === 'extensions' || item.group === 'apps' ? 'pipeline' : item.chapter || 'videolab';
      updateSceneHUD(getChapterMeta(chapterId), item);
    },
    onStepBuild: (item) => {
      selectAndInspectBuild(item, null, false);
    },
    onClose: () => {
      telemetryBarInstance?.setActive(null);
    }
  });
  inspectorDrawerInstance.setItems(allBuilds);

  initCinemaReelStrip((actId) => {
    const ch = getChapterMeta(actId);
    if (!ch) return;
    telemetryBarInstance?.setActive(null);
    heroStudioInstance?.setChapter(ch.id);
    flowHostInstance?.setChapter(ch.id);
    updateSceneHUD(ch, null);
    const actEl = document.getElementById(`act-${ch.id}`);
    if (actEl) {
      actEl.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center'
      });
    }
  });
  syncCinematicReel('systems');

  telemetryBarInstance = new BuildTelemetryBar(barRoot, pipeline, {
    onSelectBuild: (item, triggerEl) => {
      selectAndInspectBuild(item, triggerEl, true);
    }
  });

  initChapterDeck(
    pipeline,
    (item, triggerEl) => selectAndInspectBuild(item, triggerEl, true),
    (layerKey) => openInnerLayer(layerKey)
  );

  if (canvas) {
    heroStudioInstance = new PortfolioStage(canvas, pipeline, {
      getSpeechLevel: () => window.__vinodBot?.getSpeechLevel?.() || 0,
      onAnnounce: (msg) => announceScene(msg),
      onFps: (fps) => {
        const badge = $('#hud-fps');
        if (badge) badge.textContent = `${fps} FPS`;
      },
      onMotionPolicyChange: (reduced) => {
        flowHostInstance?.setReducedMotion(reduced);
        if (reduced) storyScrubberInstance?.setAmbientMotion(false, false);
      },
      onFallback: () => {
        renderFallbackGrid(pipeline);
      }
    });

    heroStudioInstance.setTheme(document.documentElement.dataset.theme || 'dark');
    const firstChapter = getChapterMeta('systems');
    if (firstChapter) updateSceneHUD(firstChapter, null);

    // Subtle scroll-linked timeline scrubbing for Act III waveform ribbon
    let scrollTicking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(() => {
          const maxScroll = Math.max(1, window.innerHeight * 1.4);
          const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
          heroStudioInstance?.scrubTimeline(progress);
          scrollTicking = false;
        });
      },
      { passive: true }
    );
  }

  initVRRoomMode(pipeline, selectAndInspectBuild);
}

function initVRRoomMode(pipeline, onInspectPipeline) {
  const toggleBtn = $('#vr-room-toggle-btn');
  const overlay = $('#vr-room-overlay');
  const canvas = $('#vr-corridor-canvas');
  const nav = $('#vr-room-nav');
  if (!toggleBtn || !overlay || !canvas) return;

  const labelEl = toggleBtn.querySelector('.vr-switch-label');
  const allBuilds = [...(pipeline?.extensions || []), ...(pipeline?.apps || []), ...(pipeline?.videoLab || [])];
  const tourToggleBtn = $('#vr-tour-toggle-btn');
  const tourNextBtn = $('#vr-tour-next-btn');
  const scriptProgressEl = $('#vr-script-progress');
  const soundPauseBtn = $('#vr-sound-pause-btn');
  const voiceStatusEl = $('#vr-voice-status');
  const qaToggleBtn = $('#vr-qa-toggle-btn');
  const qaPanel = $('#vr-qa-panel');
  const qaChips = $('#vr-qa-chips');
  const qaForm = $('#vr-qa-form');
  const qaInput = $('#vr-qa-input');
  const voiceToggleBtn = $('#vr-voice-toggle-btn');
  const musicToggleBtn = $('#vr-music-toggle-btn');
  const exhibitsEl = $('#vr-room-exhibits');
  const ambientMusic = new AmbientMusicEngine();

  const syncMusicButton = () => {
    if (!musicToggleBtn) return;
    musicToggleBtn.setAttribute('aria-pressed', String(ambientMusic.enabled));
    musicToggleBtn.textContent = ambientMusic.enabled ? '🎵' : '🔇';
    musicToggleBtn.title = `Spatial ambient music: ${ambientMusic.enabled ? 'ON' : 'OFF'}`;
  };

  const syncSoundButtons = ({ enabled, paused, speaking, voiceName }) => {
    ambientMusic.setDuck(Boolean(enabled && speaking && !paused));
    if (voiceToggleBtn) {
      voiceToggleBtn.setAttribute('aria-pressed', String(enabled));
      voiceToggleBtn.textContent = enabled ? '🔊' : '🔇';
      voiceToggleBtn.title = `Voice narration: ${enabled ? 'ON' : 'OFF'}`;
    }
    if (soundPauseBtn) {
      soundPauseBtn.setAttribute('aria-pressed', String(paused));
      soundPauseBtn.classList.toggle('is-paused', paused);
      soundPauseBtn.textContent = paused ? '▶' : '⏸';
      soundPauseBtn.title = paused ? 'Resume narration' : 'Pause narration';
    }
    if (voiceStatusEl) {
      voiceStatusEl.classList.toggle('is-speaking', Boolean(speaking));
      const shortVoice = String(voiceName || 'Prabhat').replace(/\s*\(English.*\)/i, '');
      if (!enabled) voiceStatusEl.textContent = 'Muted';
      else if (paused) voiceStatusEl.textContent = 'Paused';
      else if (speaking) voiceStatusEl.textContent = `🎙 ${shortVoice}`;
      else voiceStatusEl.textContent = shortVoice;
    }

    // Sync steady-head Google Flow speaking video & waveform bars on BOTH webpage & VR chatbots
    const isActivelySpeaking = Boolean(enabled && speaking && !paused);
    const webStage = $('#web-qa-stage');
    const vrStage = $('#vr-qa-stage');
    const webStatus = $('#web-qa-status');
    const targetSrc = './assets/cinematic/vinod_chat_steady.mp4';

    [webStage, vrStage].forEach((stage) => {
      if (!stage) return;
      stage.classList.toggle('is-speaking', isActivelySpeaking);
      const vid = $('video', stage);
      if (vid && !vid.getAttribute('src')?.endsWith('vinod_chat_steady.mp4')) {
        vid.src = targetSrc;
        vid.play().catch(() => {});
      }
    });
    if (webStatus) {
      webStatus.textContent = isActivelySpeaking ? `🎙 Speaking · ${voiceName || 'Prabhat'}` : 'Listening · Ready';
    }
  };

  const assistantBot = new VRAssistantBot({
    profile: PROFILE,
    projects: PROJECTS,
    pipeline,
    callbacks: { onSoundStateChange: syncSoundButtons }
  });
  window.__vinodBot = assistantBot;

  // Mount real-time Web Audio FFT lip-sync WebGL stage on BOTH Webpage & VR chatbots (EN / HI / TE / KN)
  const webLipSync = new LipSyncPortraitStage($('#web-qa-stage'), () => assistantBot.getSpeechMetrics());
  const vrLipSync = new LipSyncPortraitStage($('#vr-qa-stage'), () => assistantBot.getSpeechMetrics());
  window.__vinodLipSync = { webLipSync, vrLipSync };

  const chipsHtml = assistantBot
    .getQuickPrompts()
    .map((p) => `<button type="button" class="vr-qa-chip" data-query="${p.label}">${p.label}</button>`)
    .join('');
  if (qaChips) qaChips.innerHTML = chipsHtml;
  const webQaChips = $('#web-qa-chips');
  if (webQaChips) webQaChips.innerHTML = chipsHtml;

  const handleBotQuestion = (text) => {
    assistantBot.unlockAudio();
    if (assistantBot.soundPaused) assistantBot.soundPaused = false;
    if (!assistantBot.voiceEnabled) assistantBot.voiceEnabled = true;

    const res = assistantBot.answer(text);
    if (vrCorridorInstance && !overlay.hidden) {
      vrCorridorInstance.pauseTour();
      if (res.roomId) vrCorridorInstance.jumpToRoom(res.roomId);
      vrCorridorInstance.pulseAssistant(res.gesture);
    }
    const hostEl = $('#vr-host-caption');
    const webReplyEl = $('#web-chatbot-reply');
    const vrReplyEl = $('#vr-qa-reply');
    const localized = assistantBot.getLocalizedCaption(res.clipId, res.reply);
    const cleanQ = String(text || '').trim();
    const formatted = cleanQ ? `“${cleanQ}” — ${localized}` : localized;
    if (hostEl) hostEl.textContent = localized;
    if (webReplyEl) webReplyEl.textContent = formatted;
    if (vrReplyEl) vrReplyEl.textContent = formatted;
    announceScene(localized);
    assistantBot.playChime(600);
    assistantBot.speak(res.reply, { tone: res.tone || 'warm', clipId: res.clipId || null });
  };

  // Speak-a-Question Microphone Support (Web Speech Recognition API) for BOTH Webpage & VR Chatbots
  const bindVoiceMic = (btn, inputEl) => {
    if (!btn) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      btn.title = 'Voice mic unavailable in this browser — type or tap a topic chip';
      btn.disabled = true;
      return;
    }
    btn.addEventListener('click', () => {
      try {
        assistantBot.unlockAudio();
        assistantBot.stopSpeech();
        const rec = new SpeechRec();
        rec.lang = assistantBot.language === 'hi' ? 'hi-IN' : assistantBot.language === 'te' ? 'te-IN' : assistantBot.language === 'kn' ? 'kn-IN' : 'en-IN';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        btn.classList.add('is-listening');
        const webStatus = $('#web-qa-status');
        if (webStatus) webStatus.textContent = '🎤 Listening to you...';
        rec.onresult = (ev) => {
          const spoken = ev.results?.[0]?.[0]?.transcript?.trim();
          if (spoken) {
            if (inputEl) inputEl.value = spoken;
            handleBotQuestion(spoken);
          }
        };
        rec.onerror = (err) => {
          btn.classList.remove('is-listening');
          if (webStatus) webStatus.textContent = 'Type or tap a topic below';
          const replyEl = $('#web-chatbot-reply');
          if (replyEl && (err?.error === 'not-allowed' || err?.error === 'service-not-allowed')) {
            replyEl.textContent = 'Microphone access is blocked in this browser — type your question or tap any topic chip below and I will answer aloud!';
          }
        };
        rec.onend = () => {
          btn.classList.remove('is-listening');
        };
        rec.start();
      } catch {
        btn.classList.remove('is-listening');
      }
    });
  };

  bindVoiceMic($('#vr-qa-mic-btn'), qaInput);
  bindVoiceMic($('#web-qa-mic-btn'), $('#web-qa-input'));

  // Floating Basic Webpage Speakable Chatbot Wiring
  const webChatToggle = $('#web-chatbot-toggle');
  const webChatPanel = $('#web-chatbot-panel');
  const webChatClose = $('#web-chatbot-close');
  const webQaForm = $('#web-qa-form');
  const webQaInput = $('#web-qa-input');

  const setWebChatOpen = (open) => {
    if (!webChatPanel) return;
    webChatPanel.hidden = !open;
    webChatToggle?.setAttribute('aria-expanded', String(open));
    if (open) {
      assistantBot.unlockAudio();
      $('#web-qa-video')?.play().catch(() => {});
    }
  };

  webChatToggle?.addEventListener('click', () => setWebChatOpen(webChatPanel?.hidden));
  webChatClose?.addEventListener('click', () => setWebChatOpen(false));
  $('#hero-ask-vinod-btn')?.addEventListener('click', () => {
    setWebChatOpen(true);
    handleBotQuestion('About Vinod');
  });
  $('#hero-open-vr-btn')?.addEventListener('click', () => {
    toggleBtn?.click();
  });

  webQaChips?.addEventListener('click', (e) => {
    const chip = e.target.closest('.vr-qa-chip');
    if (chip) handleBotQuestion(chip.dataset.query);
  });

  webQaForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = webQaInput?.value?.trim();
    if (!val) return;
    handleBotQuestion(val);
    webQaInput.value = '';
  });

  $('#web-chatbot-lang')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.vr-lang-btn');
    if (!btn) return;
    const lang = assistantBot.setLanguage(btn.dataset.lang);
    $$('#vr-lang-switch .vr-lang-btn, #web-chatbot-lang .vr-lang-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.lang === lang)
    );
    handleBotQuestion('About Vinod');
  });

  qaChips?.addEventListener('click', (e) => {
    const chip = e.target.closest('.vr-qa-chip');
    if (chip) handleBotQuestion(chip.dataset.query);
  });

  qaForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = qaInput?.value?.trim();
    if (!val) return;
    handleBotQuestion(val);
    qaInput.value = '';
  });

  qaToggleBtn?.addEventListener('click', () => {
    if (!qaPanel) return;
    const open = qaPanel.hidden;
    qaPanel.hidden = !open;
    qaToggleBtn.setAttribute('aria-expanded', String(open));
  });

  voiceToggleBtn?.addEventListener('click', () => {
    const next = voiceToggleBtn.getAttribute('aria-pressed') !== 'true';
    assistantBot.setVoiceEnabled(next);
  });

  musicToggleBtn?.addEventListener('click', () => {
    const next = !ambientMusic.enabled;
    ambientMusic.setEnabled(next);
    syncMusicButton();
    announceScene(next ? 'Spatial background music playing.' : 'Spatial background music muted.');
  });

  $('#vr-lang-switch')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.vr-lang-btn');
    if (!btn) return;
    const lang = assistantBot.setLanguage(btn.dataset.lang);
    $$('#vr-lang-switch .vr-lang-btn').forEach((b) => b.classList.toggle('active', b.dataset.lang === lang));
    if (vrCorridorInstance?.tourActive) {
      const stop = TOUR_STOPS[vrCorridorInstance.tourIndex];
      if (stop) vrCorridorInstance.jumpToTourStop(vrCorridorInstance.tourIndex);
    } else {
      const res = assistantBot.answer('about');
      const hostEl = $('#vr-host-caption');
      const localized = assistantBot.getLocalizedCaption(res.clipId, res.reply);
      if (hostEl) hostEl.textContent = localized;
      assistantBot.speak(res.reply, { tone: 'warm', clipId: res.clipId });
    }
  });

  soundPauseBtn?.addEventListener('click', () => {
    const paused = assistantBot.togglePauseSound();
    announceScene(paused ? 'Walkthrough voice sound paused.' : 'Walkthrough voice sound resumed.');
  });

  voiceStatusEl?.addEventListener('click', () => {
    assistantBot.unlockAudio();
    const next = assistantBot.cycleVoice();
    if (next) announceScene(`Switched male narrator voice to ${next.name}.`);
  });

  tourToggleBtn?.addEventListener('click', () => {
    if (!vrCorridorInstance) return;
    assistantBot.unlockAudio();
    if (vrCorridorInstance.tourActive) {
      vrCorridorInstance.pauseTour();
      assistantBot.stopSpeech();
    } else {
      vrCorridorInstance.startTour(0);
    }
  });

  tourNextBtn?.addEventListener('click', () => {
    assistantBot.unlockAudio();
    vrCorridorInstance?.nextTourStop();
  });

  if (nav) {
    nav.innerHTML = VR_ROOMS.map(
      (r, idx) => `
      <button type="button" class="vr-room-pill${idx === 0 ? ' active' : ''}" data-room="${r.id}">
        ${r.num} ${r.shortNav || r.title}
      </button>
    `
    ).join('');

    nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.vr-room-pill');
      if (!btn || !vrCorridorInstance) return;
      vrCorridorInstance.pauseTour();
      vrCorridorInstance.jumpToRoom(btn.dataset.room);
    });
  }

  const updateRoomHUD = (room, exhibits = []) => {
    const numEl = $('#vr-room-num');
    const titleEl = $('#vr-room-title');
    const hostEl = $('#vr-host-caption');
    if (numEl) numEl.textContent = `ROOM ${room.num} · ${room.subtitle.toUpperCase()}`;
    if (titleEl) titleEl.textContent = room.title;
    if (hostEl && !vrCorridorInstance?.tourActive) hostEl.textContent = room.hostCaption;
    $$('.vr-room-pill, .vr-radar-node').forEach((p) => p.classList.toggle('active', p.dataset.room === room.id));

    if (exhibitsEl) {
      exhibitsEl.innerHTML = exhibits.length
        ? exhibits
            .map(
              (ex) =>
                `<button type="button" class="vr-exhibit-chip" data-room="${room.id}" data-ex-idx="${ex.index}">${ex.label}</button>`
            )
            .join('')
        : '';
    }
    announceScene(`${room.title}. ${room.hostCaption}`);
  };

  exhibitsEl?.addEventListener('click', (e) => {
    const chip = e.target.closest('.vr-exhibit-chip');
    if (!chip || !vrCorridorInstance) return;
    vrCorridorInstance.focusExhibitByIndex(chip.dataset.room, Number(chip.dataset.exIdx));
  });

  $('#vr-radar')?.addEventListener('click', (e) => {
    const node = e.target.closest('.vr-radar-node');
    if (node && vrCorridorInstance) {
      vrCorridorInstance.pauseTour();
      vrCorridorInstance.jumpToRoom(node.dataset.room);
      return;
    }
    if (e.target.closest('#vr-step-fwd-btn')) vrCorridorInstance?.nudgeStep(-4.2);
    if (e.target.closest('#vr-step-back-btn')) vrCorridorInstance?.nudgeStep(4.2);
    if (e.target.closest('#vr-turn-left-btn')) vrCorridorInstance?.nudgeTurn(0.32);
    if (e.target.closest('#vr-turn-right-btn')) vrCorridorInstance?.nudgeTurn(-0.32);
  });

  const hoverLabelEl = $('#vr-hover-label');
  const radarDotEl = $('#vr-radar-dot');

  const exitVR = () => {
    if (overlay.hidden) return;
    overlay.hidden = true;
    assistantBot.stopSpeech();
    ambientMusic.stop();
    if (hoverLabelEl) hoverLabelEl.hidden = true;
    document.body.style.overflow = '';
    toggleBtn.setAttribute('aria-pressed', 'false');
    if (labelEl) labelEl.textContent = 'VR Room: OFF';
    if (tourToggleBtn) {
      tourToggleBtn.setAttribute('aria-pressed', 'false');
      tourToggleBtn.textContent = '▶ Tour';
    }
    if (tourNextBtn) tourNextBtn.hidden = true;
    if (scriptProgressEl) scriptProgressEl.hidden = true;
    vrCorridorInstance?.dispose();
    vrCorridorInstance = null;
    announceScene('Exited VR Corridor Mode back to portfolio view.');
  };

  const enterVR = () => {
    assistantBot.unlockAudio();
    assistantBot.emitState();
    ambientMusic.start();
    syncMusicButton();
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    toggleBtn.setAttribute('aria-pressed', 'true');
    if (labelEl) labelEl.textContent = 'Exit VR Room';

    vrCorridorInstance = new VRCorridorStage(
      canvas,
      { projects: PROJECTS, pipeline, profile: PROFILE },
      {
        onRoomChange: (room, exhibits) => updateRoomHUD(room, exhibits),
        onAssistantClick: () => {
          if (qaPanel) qaPanel.hidden = false;
          qaToggleBtn?.setAttribute('aria-expanded', 'true');
          const res = assistantBot.answer('about');
          const hostEl = $('#vr-host-caption');
          if (hostEl) hostEl.textContent = res.reply;
          assistantBot.speak(res.reply, { tone: res.tone || 'warm', clipId: res.clipId || null });
        },
        isVoiceBlocking: () => assistantBot.voiceEnabled && (assistantBot.isSpeaking || assistantBot.soundPaused),
        getSpeechLevel: () => assistantBot.getSpeechLevel(),
        onTourStateChange: ({ active, index, stop, completed }) => {
          if (tourToggleBtn) {
            tourToggleBtn.setAttribute('aria-pressed', String(active));
            tourToggleBtn.textContent = active ? '⏸ Pause' : completed ? '↻ Replay' : '▶ Tour';
          }
          if (tourNextBtn) tourNextBtn.hidden = !active;
          if (scriptProgressEl) {
            scriptProgressEl.hidden = !active && !completed;
            if (typeof index === 'number') {
              const pct = TOUR_STOPS[index]?.pct ?? Math.round(((index + 1) / TOUR_STOPS.length) * 100);
              scriptProgressEl.textContent = `${pct}% · ${index + 1} / ${TOUR_STOPS.length}`;
            }
          }
          if (stop) {
            const hostEl = $('#vr-host-caption');
            const localizedText = assistantBot.getLocalizedCaption(stop.id, stop.speech);
            if (hostEl) hostEl.textContent = `${stop.title} — ${localizedText}`;
            announceScene(`${stop.title}. ${localizedText}`);
            assistantBot.playChime(stop.chime || 528);
            const expectedIdx = index;
            assistantBot.speak(stop.speech, {
              tone: stop.tone || 'warm',
              clipId: stop.id,
              onDone: () => {
                setTimeout(() => {
                  if (vrCorridorInstance?.tourIndex === expectedIdx) {
                    vrCorridorInstance.advanceTourFromAudio();
                  }
                }, 750);
              }
            });
          } else if (completed) {
            const hostEl = $('#vr-host-caption');
            if (hostEl) hostEl.textContent = '100% Walkthrough Complete — Walk freely, inspect any card, or ask me a question!';
          }
        },
        onSculpturePulse: (msg) => {
          const hostEl = $('#vr-host-caption');
          if (hostEl) hostEl.textContent = msg;
          announceScene(msg);
        },
        onHoverChange: (info) => {
          if (!hoverLabelEl) return;
          if (!info) {
            hoverLabelEl.hidden = true;
            return;
          }
          hoverLabelEl.textContent = info.label;
          hoverLabelEl.style.left = `${Math.min(window.innerWidth - 240, Math.max(12, info.x))}px`;
          hoverLabelEl.style.top = `${Math.max(40, info.y)}px`;
          hoverLabelEl.hidden = false;
        },
        onPositionUpdate: ({ gazeAngle }) => {
          if (!radarDotEl || typeof gazeAngle !== 'number') return;
          const r = 38;
          const px = 50 + Math.sin(gazeAngle) * r;
          const py = 50 - Math.cos(gazeAngle) * r;
          radarDotEl.style.left = `${px.toFixed(1)}%`;
          radarDotEl.style.top = `${py.toFixed(1)}%`;
        },
        onRequestExit: () => {
          if (!inspectorDrawerInstance?.el?.hidden || !$('#project-modal')?.hidden) return;
          exitVR();
        },
        onExhibitSelect: (action) => {
          if (action.type === 'project') {
            openProjectModal(action.id);
          } else if (action.type === 'pipeline') {
            const found = allBuilds.find((b) => b.id === action.id);
            if (found) onInspectPipeline?.(found, null, true);
          } else if (action.type === 'room') {
            vrCorridorInstance?.jumpToRoom(action.roomId);
          } else if (action.type === 'layer') {
            exitVR();
            openInnerLayer(action.layer);
          } else if (action.type === 'exit') {
            exitVR();
          }
        }
      }
    );
    analytics.recordEvent('vr_corridor_enter');
  };

  toggleBtn.addEventListener('click', () => {
    if (overlay.hidden) enterVR();
    else exitVR();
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

function initThemeSwitcher() {
  const btn = $('#theme-toggle-btn');
  const mobileBtn = $('#mobile-theme-btn');
  const icon = $('#theme-icon');
  const label = $('#theme-label');

  const applyTheme = (theme, record = false) => {
    const mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      // ignore storage errors
    }

    const isLight = mode === 'light';
    if (btn) {
      btn.setAttribute('aria-pressed', String(isLight));
      btn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
    }
    if (icon) icon.textContent = isLight ? '🌙' : '☀️';
    if (label) label.textContent = isLight ? 'Dark' : 'Light';
    if (mobileBtn) mobileBtn.textContent = isLight ? 'Switch to Dark' : 'Switch to Light';

    if (heroStudioInstance) heroStudioInstance.setTheme(mode);
    if (cadViewerInstance) cadViewerInstance.setTheme(mode);
    syncCinematicReel(heroStudioInstance?.activeChapter || 'systems');

    if (record) analytics.recordEvent('theme_switch', { theme: mode });
  };

  let initial = 'dark';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') initial = saved;
  } catch {
    // ignore
  }
  applyTheme(initial, false);

  const toggle = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next, true);
  };

  btn?.addEventListener('click', toggle);
  mobileBtn?.addEventListener('click', toggle);
}

function initScrollSpy() {
  const navLinks = $$('.main-nav a.nav-link');
  const sections = $$('main section[id]');
  if (!navLinks.length || !sections.length || typeof IntersectionObserver === 'undefined') return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach((a) => {
            a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
          });
        }
      });
    },
    { rootMargin: '-35% 0px -55% 0px' }
  );

  sections.forEach((sec) => observer.observe(sec));
}

function initInteractions() {
  const copyResumeLink = async () => {
    const resumeUrl = new URL('./assets/Vinod_N_Resume.pdf', window.location.href).href;
    const toast = $('#nav-copy-toast');
    analytics.recordEvent('resume_link_copy');
    try {
      await navigator.clipboard.writeText(resumeUrl);
      if (toast) toast.textContent = 'Resume PDF link copied!';
    } catch {
      if (toast) toast.textContent = resumeUrl;
    }
    if (toast) {
      toast.hidden = false;
      setTimeout(() => {
        toast.hidden = true;
      }, 2600);
    }
  };

  $('#copy-resume-btn')?.addEventListener('click', copyResumeLink);
  $('#mobile-copy-resume-btn')?.addEventListener('click', copyResumeLink);
  $('#open-resume-btn')?.addEventListener('click', () => analytics.recordEvent('resume_pdf_open'));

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

function initGrowWithAIRadar() {
  const svg = $('#ai-pentagon-svg');
  const pillarsEl = $('#ai-pillars-list');
  const avgEl = $('#ai-radar-avg');
  const badgeEl = $('#ai-era-badge');
  const fillEl = $('#ai-timeline-fill');
  const toggleGroup = $('#ai-era-toggle');
  const replayBtn = $('#ai-replay-btn');
  const sectionEl = $('#grow-with-ai');
  if (!svg || !pillarsEl) return;

  const PILLARS = [
    {
      id: 'ux',
      short: 'UX & A11y',
      title: 'Enterprise UX & WCAG Accessibility',
      baseline: 82,
      agentic: 97,
      daily: 'AI-integrated coded fixes, Figma Make prototypes, automated WCAG 2.1 AA & VoiceOver audits across federal programs.'
    },
    {
      id: 'ai',
      short: 'AI Orch.',
      title: 'AI Orchestration & Local-First Tools',
      baseline: 46,
      agentic: 95,
      daily: 'Directing multi-agent coding workflows to ship PQC Alert (537 installs), Calm Companion (115 installs), LeanPrompt, Zerodha HMM, and VeilGuard.'
    },
    {
      id: 'media',
      short: 'Video & Audio',
      title: 'YouTube, Film & Suno AI Pipelines',
      baseline: 68,
      agentic: 94,
      daily: 'Python YouTube Data API daemons, Premiere/AE + Clueso guides, Google Flow Veo 3.1 studio renders & EN/KN Suno AI.'
    },
    {
      id: 'cad',
      short: '3D CAD & VR',
      title: 'Mechanical CAD & Spatial XR',
      baseline: 80,
      agentic: 96,
      daily: '41 GrabCAD models & KPIT EV roots extended into real-time Three.js shaders, Unity VR rooms & volumetric avatars.'
    },
    {
      id: 'ergo',
      short: 'Ergonomics',
      title: 'Human Factors & Systems Clarity',
      baseline: 84,
      agentic: 95,
      daily: 'IIITDMJ M.Des human-factors rigor applied daily to simplify cognitive load, focus UX, and grounded product decisions.'
    }
  ];

  // Progress t: 0.0 = Earlier Foundation, 1.0 = Live 2026 AI
  let progress = 1.0;
  let targetProgress = 1.0;
  let activeIdx = 0;
  let pulsePhase = 0;
  let hasAutoEvolved = false;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const cx = 240;
  const cy = 198;
  const maxR = 122;

  const pt = (idx, val) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / 5;
    const r = (val / 100) * maxR;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };

  const polyPoints = (vals) => vals.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');
  const interpVal = (p, t) => p.baseline + (p.agentic - p.baseline) * t;

  const renderCards = (t) => {
    pillarsEl.innerHTML = PILLARS.map((p, idx) => {
      const val = Math.round(interpVal(p, t));
      const gain = val - p.baseline;
      return `
        <article class="ai-pillar-card${idx === activeIdx ? ' active' : ''}" data-pillar-idx="${idx}" tabindex="0">
          <div class="ai-pillar-top">
            <strong>${p.title}</strong>
            <span class="ai-pillar-score">${val}% <em>${gain > 0 ? `+${gain}% AI` : 'Base'}</em></span>
          </div>
          <div class="ai-pillar-bar" aria-hidden="true">
            <span class="ai-bar-base" style="width:${p.baseline}%"></span>
            <span class="ai-bar-live" style="width:${val}%"></span>
          </div>
          <p>${p.daily}</p>
        </article>
      `;
    }).join('');
  };

  const renderSVG = (t, pulse = 0) => {
    const baseVals = PILLARS.map((p) => p.baseline);
    const liveVals = PILLARS.map((p, idx) => {
      const target = interpVal(p, t);
      const wave = t > 0.85 && !reduced ? Math.sin(pulse + idx * 1.15) * 1.1 : 0;
      return Math.min(100, Math.max(20, target + wave));
    });

    const rings = [25, 50, 75, 100]
      .map((lvl) => `<polygon class="radar-grid-ring" points="${polyPoints([lvl, lvl, lvl, lvl, lvl])}" />`)
      .join('');

    const spokes = PILLARS.map((_, i) => {
      const [x, y] = pt(i, 100);
      return `<line class="radar-spoke" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" />`;
    }).join('');

    const dots = liveVals
      .map((v, i) => {
        const [x, y] = pt(i, v);
        const isSel = i === activeIdx;
        return `<circle class="radar-node${isSel ? ' active' : ''}" data-pillar-idx="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? 7 : 5}" />`;
      })
      .join('');

    const labels = PILLARS.map((p, i) => {
      const [x, y] = pt(i, 121);
      const anchor = i === 0 ? 'middle' : i === 1 || i === 2 ? 'start' : 'end';
      const val = Math.round(interpVal(p, t));
      return `
        <text class="radar-label${i === activeIdx ? ' active' : ''}" data-pillar-idx="${i}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}">
          ${p.short} · ${val}%
        </text>
      `;
    }).join('');

    svg.innerHTML = `
      <defs>
        <linearGradient id="aiRadarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.42" />
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0.24" />
        </linearGradient>
      </defs>
      ${rings}
      ${spokes}
      <polygon class="radar-poly-base" points="${polyPoints(baseVals)}" />
      <polygon class="radar-poly-live" points="${polyPoints(liveVals)}" />
      ${dots}
      ${labels}
    `;

    if (avgEl) {
      const avg = (PILLARS.reduce((s, p) => s + interpVal(p, t), 0) / PILLARS.length).toFixed(1);
      const year = Math.round(2022 + t * 4);
      const label = t < 0.15 ? 'Earlier Foundation' : t < 0.85 ? `${year} Evolving` : '2026 Live AI';
      avgEl.textContent = `${avg}% · ${label}`;
    }
    if (badgeEl) {
      const year = Math.round(2022 + t * 4);
      badgeEl.textContent = t < 0.15 ? 'EARLIER FOUNDATION' : t < 0.85 ? `EVOLVING · ${year} AI TREND` : '2026 LIVE AI EVOLUTION';
    }
    if (fillEl) {
      fillEl.style.width = `${Math.round(t * 100)}%`;
    }
  };

  const setEraButtons = (era) => {
    $$('.ai-era-btn[data-era]', toggleGroup).forEach((b) => b.classList.toggle('active', b.dataset.era === era));
  };

  const playEvolution = () => {
    progress = 0;
    targetProgress = 1;
    setEraButtons('agentic');
  };

  toggleGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('.ai-era-btn');
    if (!btn) return;
    if (btn === replayBtn) {
      playEvolution();
      return;
    }
    const era = btn.dataset.era || 'agentic';
    targetProgress = era === 'baseline' ? 0 : 1;
    setEraButtons(era);
  });

  pillarsEl.addEventListener('click', (e) => {
    const card = e.target.closest('.ai-pillar-card');
    if (!card) return;
    activeIdx = Number(card.dataset.pillarIdx) || 0;
    renderCards(progress);
    renderSVG(progress, pulsePhase);
  });

  svg.addEventListener('click', (e) => {
    const hit = e.target.closest('[data-pillar-idx]');
    if (!hit) return;
    activeIdx = Number(hit.dataset.pillarIdx) || 0;
    renderCards(progress);
    renderSVG(progress, pulsePhase);
  });

  // Automatically trigger Earlier -> 2026 Live AI evolution animation when section enters view
  if (sectionEl && typeof IntersectionObserver !== 'undefined' && !reduced) {
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((en) => en.isIntersecting) && !hasAutoEvolved) {
          hasAutoEvolved = true;
          playEvolution();
        }
      },
      { threshold: 0.28 }
    );
    obs.observe(sectionEl);
  }

  renderCards(progress);
  renderSVG(progress, 0);

  if (!reduced) {
    let lastCardStep = -1;
    setInterval(() => {
      pulsePhase += 0.16;
      const diff = targetProgress - progress;
      if (Math.abs(diff) > 0.004) {
        progress += Math.sign(diff) * Math.min(Math.abs(diff), 0.045);
      } else {
        progress = targetProgress;
      }
      renderSVG(progress, pulsePhase);
      const stepKey = Math.round(progress * 20);
      if (stepKey !== lastCardStep) {
        lastCardStep = stepKey;
        renderCards(progress);
      }
    }, 60);
  }
}

function initOrchestrationFlow() {
  const flowEl = $('#orchestration-flow');
  const detailEl = $('#orch-detail-bar');
  if (!flowEl || !detailEl) return;

  const DETAILS = {
    direction:
      '<strong>01 · Human Strategy &amp; UX:</strong> Every AI workflow starts with real human intent — accessibility standards, ergonomic clarity, and sharp problem definition before a single agent runs.',
    agents:
      '<strong>02 · Multi-Agent Fleet:</strong> I coordinate specialized coding, design, research, and QA agents alongside Figma Make to turn requirements into working UI, audits, and coded fixes rapidly.',
    pipelines:
      '<strong>03 · End-to-End Pipelines:</strong> Automated Python daemons, YouTube Data API uploaders, Google Flow Veo 3.1 studio renders, Clueso walkthroughs, and bilingual Suno AI stems run as repeatable systems.',
    outcomes:
      '<strong>04 · Shipped Outcomes:</strong> Verified in production — 652 Chrome Web Store installs (0 uninstalls), federal WCAG 2.1 AA compliance, 100+ enablement assets, and interactive 3D/VR experiences.'
  };

  flowEl.addEventListener('click', (e) => {
    const node = e.target.closest('.orch-node');
    if (!node) return;
    const key = node.dataset.orch;
    if (!DETAILS[key]) return;
    $$('.orch-node', flowEl).forEach((n) => n.classList.toggle('active', n === node));
    detailEl.innerHTML = DETAILS[key];
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  initHeroMetrics();
  initLatestImpact();
  initProjects('featured');
  initTimelineAndSidebar();
  initInnerLayers();
  initOrchestrationFlow();
  initGrowWithAIRadar();
  const pipeline = await loadPipelineData();
  initHeroStudio(pipeline);
  initThemeSwitcher();
  initScrollSpy();
  initAccessibilityLab();
  initModalEvents();
  initInteractions();
});
