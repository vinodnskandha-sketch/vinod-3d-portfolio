import { ANALYTICS_CONFIG } from '../data/portfolio.js';

const STORAGE_KEY = 'vinod_portfolio_analytics_v1';
const UTM_SESSION_KEY = 'vinod_utm_attribution_v1';

class PortfolioAnalytics {
  constructor() {
    this.sessionStart = Date.now();
    this.sessionId = `sess_${Math.random().toString(36).slice(2, 9)}`;
    this.seenSections = new Set();
    this.attribution = this.extractAttribution();
    this.deviceInfo = this.extractDeviceInfo();
    this.store = this.loadStore();
    this.currentSession = this.createSessionRecord();

    this.initExternalTrackers();
    this.recordEvent('session_start', {
      traffic_source: this.attribution.trafficSource,
      utm_source: this.attribution.utm_source || '(none)',
      utm_medium: this.attribution.utm_medium || '(none)',
      utm_campaign: this.attribution.utm_campaign || '(none)',
      referrer_host: this.attribution.referrerHost,
      device_type: this.deviceInfo.deviceType,
      os_name: this.deviceInfo.os,
      browser_name: this.deviceInfo.browser,
      viewport: this.deviceInfo.viewport
    });
    this.observeSections();
  }

  extractAttribution() {
    const params = new URLSearchParams(window.location.search);
    const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref'];
    let stored = {};
    try {
      stored = JSON.parse(sessionStorage.getItem(UTM_SESSION_KEY) || '{}') || {};
    } catch {
      stored = {};
    }

    const fromUrl = {};
    utmKeys.forEach((k) => {
      const val = params.get(k)?.trim();
      if (val) fromUrl[k] = val;
    });

    const merged = { ...stored, ...fromUrl };
    if (Object.keys(fromUrl).length > 0) {
      try {
        sessionStorage.setItem(UTM_SESSION_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage errors
      }
    }

    const rawReferrer = document.referrer || '';
    let referrerHost = 'Direct';
    if (rawReferrer) {
      try {
        referrerHost = new URL(rawReferrer).hostname.replace(/^www\./, '') || 'Direct';
      } catch {
        referrerHost = rawReferrer;
      }
    }

    let trafficSource = merged.utm_source || merged.ref || '';
    if (!trafficSource) {
      const host = referrerHost.toLowerCase();
      if (host.includes('linkedin') || host === 'lnkd.in') trafficSource = 'linkedin_organic';
      else if (host.includes('behance')) trafficSource = 'behance';
      else if (host.includes('grabcad')) trafficSource = 'grabcad';
      else if (host.includes('github')) trafficSource = 'github';
      else if (host.includes('google.')) trafficSource = 'google_search';
      else if (referrerHost !== 'Direct') trafficSource = referrerHost;
      else trafficSource = 'direct';
    }

    return {
      ...merged,
      referrer: rawReferrer || 'Direct',
      referrerHost,
      trafficSource
    };
  }

  extractDeviceInfo() {
    const ua = navigator.userAgent || '';
    const w = window.innerWidth;
    const isTabletUa = /iPad|Tablet|PlayBook|Silk/i.test(ua);
    const isMobileUa = /Mobi|Android|iPhone|iPod/i.test(ua) && !isTabletUa;

    let deviceType = 'Desktop';
    if (isMobileUa || w < 720) deviceType = 'Mobile';
    else if (isTabletUa || w < 1040) deviceType = 'Tablet';

    let os = 'Other';
    if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Linux/i.test(ua)) os = 'Linux';

    let browser = 'Other';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';

    return {
      deviceType,
      os,
      browser,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      touch: (navigator.maxTouchPoints || 0) > 0
    };
  }

  loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.sessions)) {
          return {
            sourceCounts: {},
            utmCampaignCounts: {},
            deviceCounts: {},
            osCounts: {},
            browserCounts: {},
            ...parsed
          };
        }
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
      sourceCounts: {},
      utmCampaignCounts: {},
      deviceCounts: {},
      osCounts: {},
      browserCounts: {},
      sessions: []
    };
  }

  saveStore() {
    try {
      if (this.store.sessions.length > 50) {
        this.store.sessions = this.store.sessions.slice(-50);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store));
    } catch {
      // ignore storage quota issues
    }
  }

  createSessionRecord() {
    this.store.totalVisits += 1;

    const srcKey = this.attribution.utm_medium
      ? `${this.attribution.trafficSource} / ${this.attribution.utm_medium}`
      : this.attribution.trafficSource;
    this.store.sourceCounts[srcKey] = (this.store.sourceCounts[srcKey] || 0) + 1;

    if (this.attribution.utm_campaign) {
      const c = this.attribution.utm_campaign;
      this.store.utmCampaignCounts[c] = (this.store.utmCampaignCounts[c] || 0) + 1;
    }

    const d = this.deviceInfo;
    this.store.deviceCounts[d.deviceType] = (this.store.deviceCounts[d.deviceType] || 0) + 1;
    this.store.osCounts[d.os] = (this.store.osCounts[d.os] || 0) + 1;
    this.store.browserCounts[d.browser] = (this.store.browserCounts[d.browser] || 0) + 1;

    const record = {
      id: this.sessionId,
      startedAt: new Date(this.sessionStart).toISOString(),
      referrer: this.attribution.referrer,
      referrerHost: this.attribution.referrerHost,
      trafficSource: this.attribution.trafficSource,
      utm: {
        source: this.attribution.utm_source || '',
        medium: this.attribution.utm_medium || '',
        campaign: this.attribution.utm_campaign || '',
        content: this.attribution.utm_content || '',
        term: this.attribution.utm_term || ''
      },
      device: this.deviceInfo,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      language: navigator.language || 'en',
      viewport: this.deviceInfo.viewport,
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

    if (typeof window.gtag === 'function') {
      window.gtag('event', name, {
        ...detail,
        traffic_source: detail.traffic_source || this.attribution.trafficSource,
        device_type: detail.device_type || this.deviceInfo.deviceType
      });
    }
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
      topSource: topFromMap(this.store.sourceCounts),
      topDevice: topFromMap(this.store.deviceCounts),
      externalStatus: ANALYTICS_CONFIG.ga4MeasurementId
        ? `GA4 Active (${ANALYTICS_CONFIG.ga4MeasurementId})`
        : ANALYTICS_CONFIG.goatcounterCode
          ? `GoatCounter Active (${ANALYTICS_CONFIG.goatcounterCode})`
          : 'Local Journey Logger Active (Add GA4 / GoatCounter ID for cloud aggregation)',
      currentSession: this.currentSession,
      allSessionsCount: this.store.sessions.length,
      sectionCounts: this.store.sectionCounts,
      modeCounts: this.store.modeCounts,
      sourceCounts: this.store.sourceCounts,
      deviceCounts: this.store.deviceCounts
    };
  }

  exportJSON() {
    const blob = new Blob([JSON.stringify(this.store, null, 2)], { type: 'application/json' });
    this.downloadBlob(blob, `vinod-portfolio-journey-logs-${new Date().toISOString().slice(0, 10)}.json`);
  }

  exportCSV() {
    const rows = [
      [
        'session_id',
        'started_at',
        'traffic_source',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'referrer',
        'device_type',
        'os',
        'browser',
        'viewport',
        'offset_sec',
        'event',
        'detail'
      ]
    ];
    this.store.sessions.forEach((s) => {
      (s.journey || []).forEach((j) => {
        rows.push([
          s.id,
          s.startedAt,
          s.trafficSource || 'direct',
          s.utm?.source || '',
          s.utm?.medium || '',
          s.utm?.campaign || '',
          s.referrer || 'Direct',
          s.device?.deviceType || '',
          s.device?.os || '',
          s.device?.browser || '',
          s.viewport || '',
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
      sourceCounts: {},
      utmCampaignCounts: {},
      deviceCounts: {},
      osCounts: {},
      browserCounts: {},
      sessions: [this.currentSession]
    };
    this.saveStore();
  }
}

export const analytics = new PortfolioAnalytics();
