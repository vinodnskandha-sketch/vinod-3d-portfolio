import { ANALYTICS_CONFIG } from '../data/portfolio.js';

const STORAGE_KEY = 'vinod_portfolio_analytics_v1';

class PortfolioAnalytics {
  constructor() {
    this.sessionStart = Date.now();
    this.sessionId = `sess_${Math.random().toString(36).slice(2, 9)}`;
    this.seenSections = new Set();
    this.store = this.loadStore();
    this.currentSession = this.createSessionRecord();

    this.initExternalTrackers();
    this.recordEvent('session_start', {
      referrer: document.referrer || 'Direct',
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      device: window.innerWidth < 720 ? 'Mobile' : window.innerWidth < 1040 ? 'Tablet' : 'Desktop'
    });
    this.observeSections();
  }

  loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.sessions)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return {
      totalVisits: 0,
      eventCounts: {},
      sectionCounts: {},
      modeCounts: {},
      projectCounts: {},
      sessions: []
    };
  }

  saveStore() {
    try {
      // Keep the most recent 40 sessions for clean post-analysis
      if (this.store.sessions.length > 40) {
        this.store.sessions = this.store.sessions.slice(-40);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store));
    } catch {
      // ignore storage quota issues
    }
  }

  createSessionRecord() {
    this.store.totalVisits += 1;
    const record = {
      id: this.sessionId,
      startedAt: new Date(this.sessionStart).toISOString(),
      referrer: document.referrer || 'Direct',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      language: navigator.language || 'en',
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      journey: []
    };
    this.store.sessions.push(record);
    this.saveStore();
    return record;
  }

  initExternalTrackers() {
    const { ga4MeasurementId, goatcounterCode } = ANALYTICS_CONFIG;

    if (ga4MeasurementId) {
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4MeasurementId)}`;
      document.head.appendChild(s);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', ga4MeasurementId, { anonymize_ip: true });
    }

    if (goatcounterCode) {
      const gc = document.createElement('script');
      gc.async = true;
      gc.dataset.goatcounter = `https://${encodeURIComponent(goatcounterCode)}.goatcounter.com/count`;
      gc.src = 'https://gc.zgo.at/count.js';
      document.head.appendChild(gc);
    }
  }

  recordEvent(name, detail = {}) {
    const offsetSec = Number(((Date.now() - this.sessionStart) / 1000).toFixed(1));
    const entry = {
      t: offsetSec,
      timestamp: new Date().toISOString(),
      event: name,
      detail
    };

    this.currentSession.journey.push(entry);
    this.store.eventCounts[name] = (this.store.eventCounts[name] || 0) + 1;

    if (name === 'section_view' && detail.section) {
      this.store.sectionCounts[detail.section] = (this.store.sectionCounts[detail.section] || 0) + 1;
    }
    if (name === 'studio_mode_switch' && detail.mode) {
      this.store.modeCounts[detail.mode] = (this.store.modeCounts[detail.mode] || 0) + 1;
    }
    if ((name === 'case_study_open' || name === 'cad_model_select') && detail.title) {
      this.store.projectCounts[detail.title] = (this.store.projectCounts[detail.title] || 0) + 1;
    }

    this.saveStore();

    // Forward to GA4 if configured
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, detail);
    }
    // Forward custom event to GoatCounter if configured
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count({
        path: `event/${name}/${detail.mode || detail.section || detail.id || 'action'}`,
        title: name,
        event: true
      });
    }
  }

  observeSections() {
    const sections = document.querySelectorAll('main section[id]');
    if (!sections.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (!this.seenSections.has(id)) {
              this.seenSections.add(id);
              this.recordEvent('section_view', { section: id });
            }
          }
        });
      },
      { threshold: 0.25 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  getSummary() {
    const elapsedSec = Math.round((Date.now() - this.sessionStart) / 1000);
    const topFromMap = (obj) => {
      const entries = Object.entries(obj || {});
      if (!entries.length) return '—';
      entries.sort((a, b) => b[1] - a[1]);
      return `${entries[0][0]} (${entries[0][1]})`;
    };

    return {
      totalVisits: this.store.totalVisits,
      currentElapsedSec: elapsedSec,
      sectionsReached: this.seenSections.size,
      totalJourneySteps: this.currentSession.journey.length,
      topMode: topFromMap(this.store.modeCounts),
      topProject: topFromMap(this.store.projectCounts),
      externalStatus: ANALYTICS_CONFIG.ga4MeasurementId
        ? `GA4 Active (${ANALYTICS_CONFIG.ga4MeasurementId})`
        : ANALYTICS_CONFIG.goatcounterCode
          ? `GoatCounter Active (${ANALYTICS_CONFIG.goatcounterCode})`
          : 'Local Journey Logger Active (Add GA4 / GoatCounter ID for cloud aggregation)',
      currentSession: this.currentSession,
      allSessionsCount: this.store.sessions.length,
      sectionCounts: this.store.sectionCounts,
      modeCounts: this.store.modeCounts
    };
  }

  exportJSON() {
    const blob = new Blob([JSON.stringify(this.store, null, 2)], { type: 'application/json' });
    this.downloadBlob(blob, `vinod-portfolio-journey-logs-${new Date().toISOString().slice(0, 10)}.json`);
  }

  exportCSV() {
    const rows = [['session_id', 'started_at', 'referrer', 'viewport', 'offset_sec', 'event', 'detail']];
    this.store.sessions.forEach((s) => {
      s.journey.forEach((j) => {
        rows.push([
          s.id,
          s.startedAt,
          s.referrer,
          s.viewport,
          String(j.t),
          j.event,
          JSON.stringify(j.detail).replaceAll('"', '""')
        ]);
      });
    });
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, `vinod-portfolio-journey-events-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  clearLogs() {
    this.store = {
      totalVisits: 1,
      eventCounts: {},
      sectionCounts: {},
      modeCounts: {},
      projectCounts: {},
      sessions: [this.currentSession]
    };
    this.saveStore();
  }
}

export const analytics = new PortfolioAnalytics();
