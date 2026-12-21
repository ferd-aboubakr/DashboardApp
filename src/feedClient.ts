import {
  FeedMeta,
  FeedResult,
  FleetResponse,
  SignalItem,
  SignalsResponse,
  UnitDetailResponse,
  UnitReading,
} from './types';

// Single data module owning all feed URLs. Swap VITE_FEED_BASE (or this file) to connect a real API.
const RAW_BASE =
  (import.meta.env.VITE_FEED_BASE as string | undefined)?.trim() ||
  'https://YOUR-USER.github.io/fieldnode-feed/data';
const FEED_BASE = RAW_BASE.replace(/\/+$/, '');
const FETCH_TIMEOUT_MS = 6000;
const CACHE_PREFIX = 'fieldnode.cache.v1.';

function isPlaceholderBase(base: string): boolean {
  return base.includes('YOUR-USER.github.io');
}

function writeCache<T>(key: string, data: T): void {
  try {
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // ignore quota errors
  }
}

function readCache<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: T };
    return parsed?.data ?? null;
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/* -------------------------------------------------------------------------- */
/* Embedded synthetic fallback dataset ("exemple intégré")                    */
/* 4 Oriental-region units: red pulse (Zaio dry_run), amber (Berkane frost),  */
/* green (Ahfir healthy), grey (Oujda offline).                               */
/* -------------------------------------------------------------------------- */

function getNowAnchor(): Date {
  return new Date();
}

function toCasablancaMorningIso(hoursUtc: number, minutesUtc: number): string {
  const d = new Date();
  d.setUTCHours(hoursUtc, minutesUtc, 0, 0);
  // Ensure the timestamp is in the past if current UTC hour is earlier
  if (d.getTime() > Date.now() - 10 * 60 * 1000) {
    d.setTime(Date.now() - 45 * 60 * 1000);
  }
  return d.toISOString();
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function buildDailyTotals(baseValues: number[]): Record<string, number> {
  const result: Record<string, number> = {};
  const today = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    result[key] = baseValues[6 - i];
  }
  return result;
}

function buildReadings(unitId: string): UnitReading[] {
  const points: UnitReading[] = [];
  const totalPoints = 48 * 12; // 48h @ 5 min = 576 points
  const now = Date.now();

  for (let i = totalPoints - 1; i >= 0; i -= 1) {
    const tsMs = now - i * 5 * 60 * 1000;
    const d = new Date(tsMs);
    const hour = d.getUTCHours();
    const min = d.getUTCMinutes();
    const wave = Math.sin((i / totalPoints) * Math.PI * 10) * 6;
    const micro = ((i * 17) % 7) - 3;

    let pump = false;
    let flow = 0;
    let temp = 16 + Math.sin(((hour - 6) / 24) * Math.PI * 2) * 5;

    if (unitId === 'FN-001') {
      // Zaio citrus: scheduled morning & late-afternoon irrigation, dry-run drop this morning
      const inWindow = (hour >= 5 && hour <= 10) || (hour >= 16 && hour <= 19);
      pump = inWindow;
      if (i < 16) {
        // Recent dry run event: pump ON but flow crashed to ~2 L/min
        pump = true;
        flow = Math.max(0, 1.8 + (i % 3) * 0.4);
      } else if (inWindow) {
        flow = Math.max(18, Math.round((142 + wave + micro) * 10) / 10);
      } else {
        flow = 0;
      }
      temp = Math.round((18.5 + Math.sin(((hour - 8) / 24) * Math.PI * 2) * 3.2) * 10) / 10;
    } else if (unitId === 'FN-002') {
      // Berkane greenhouse: cool night readings triggering frost alert
      const inWindow = (hour >= 6 && hour <= 11) || (hour >= 14 && hour <= 17);
      pump = inWindow;
      flow = inWindow ? Math.max(10, Math.round((84 + wave * 0.7 + micro) * 10) / 10) : 0;
      const nightDip = hour >= 1 && hour <= 6 ? -11.5 : 0;
      temp = Math.round((13.2 + nightDip + Math.sin(((hour - 7) / 24) * Math.PI * 2) * 2.8) * 10) / 10;
    } else if (unitId === 'FN-003') {
      // Ahfir olive grove: steady healthy irrigation
      const inWindow = (hour >= 6 && hour <= 12) || (hour >= 17 && hour <= 20);
      pump = inWindow;
      flow = inWindow ? Math.max(20, Math.round((118 + wave * 0.5 + micro * 0.8) * 10) / 10) : 0;
      temp = Math.round((17.4 + Math.sin(((hour - 7) / 24) * Math.PI * 2) * 2.4) * 10) / 10;
    } else {
      // FN-004 Oujda offline since ~11h ago
      if (i < 132) {
        points.push({
          ts: d.toISOString(),
          flow_lpm: null,
          temp_c: null,
          pump: null,
        });
        continue;
      }
      const inWindow = hour >= 7 && hour <= 12;
      pump = inWindow;
      flow = inWindow ? Math.max(15, Math.round((92 + wave * 0.6 + (min % 5)) * 10) / 10) : 0;
      temp = Math.round((16.0 + Math.sin(((hour - 8) / 24) * Math.PI * 2) * 2.6) * 10) / 10;
    }

    points.push({
      ts: d.toISOString(),
      flow_lpm: flow,
      temp_c: temp,
      pump,
    });
  }
  return points;
}

function buildEmbeddedMeta(): FeedMeta {
  return {
    schema: '1.0',
    generated_at: getNowAnchor().toISOString(),
    ttl_seconds: 30,
    units: 4,
    note: 'FieldNode demo feed v1.0 — exemple intégré (données synthétiques, Oriental).',
  };
}

function buildEmbeddedFleet(): FleetResponse {
  return {
    units: [
      {
        id: 'FN-001',
        name: 'Domaine Moulouya — Zaio',
        segment: 'Vergers',
        crop: 'Agrumes (Clémentine)',
        pump: 'Submersible 7.5 kW',
        source: 'Forage P1',
        lat: 34.938,
        lng: -2.735,
        area_ha: 14.5,
        installed: '2025-11-12',
        current: {
          flow_lpm: 2.1,
          temp_c: 20.4,
          pump: true,
          last_seen: hoursAgoIso(0.08),
          online: true,
        },
        today_l: 18420,
        alerts_24h: 2,
      },
      {
        id: 'FN-002',
        name: 'Serres de Berkane',
        segment: 'Maraîchage sous serre',
        crop: 'Tomates cerises',
        pump: 'Surface 5.5 kW',
        source: 'Bassin Nord',
        lat: 34.918,
        lng: -2.32,
        area_ha: 4.2,
        installed: '2026-01-20',
        current: {
          flow_lpm: 82.4,
          temp_c: 11.8,
          pump: true,
          last_seen: hoursAgoIso(0.12),
          online: true,
        },
        today_l: 24680,
        alerts_24h: 2,
      },
      {
        id: 'FN-003',
        name: 'Oliveraie Triffa — Ahfir',
        segment: 'Arboriculture',
        crop: 'Oliviers (Picholine)',
        pump: 'Submersible 11 kW',
        source: 'Forage Est',
        lat: 34.951,
        lng: -2.104,
        area_ha: 22.0,
        installed: '2025-09-05',
        current: {
          flow_lpm: 119.6,
          temp_c: 17.6,
          pump: true,
          last_seen: hoursAgoIso(0.05),
          online: true,
        },
        today_l: 41250,
        alerts_24h: 0,
      },
      {
        id: 'FN-004',
        name: 'Ferme Angad — Oujda',
        segment: 'Vergers',
        crop: 'Grenadiers',
        pump: 'Surface 4 kW',
        source: 'Puits Sud',
        lat: 34.682,
        lng: -1.911,
        area_ha: 8.8,
        installed: '2026-02-14',
        current: {
          flow_lpm: null,
          temp_c: null,
          pump: null,
          last_seen: hoursAgoIso(11.2),
          online: false,
        },
        today_l: 0,
        alerts_24h: 1,
      },
    ],
  };
}

function buildEmbeddedSignals(): SignalsResponse {
  const zaioMorning = toCasablancaMorningIso(7, 18);
  const signals: SignalItem[] = [
    {
      unit_id: 'FN-001',
      name: 'Domaine Moulouya — Zaio',
      signal: 'dry_run',
      severity: 'critical',
      ts: zaioMorning,
      evidence: 'Pompe ON mais débit tombé à 2,1 L/min pendant 25 min (référence 135–150 L/min).',
      action: 'Couper la pompe et vérifier le niveau du forage P1 ainsi que la crépine.',
      sms_fr:
        'FieldNode [FN-001 Zaio]: Alerte marche à sec. Pompe ON, débit 2,1 L/min. Arrêtez la pompe et vérifiez le forage P1.',
      sms_dar:
        'FieldNode [FN-001 Zaio]: L-pompa khddama bla ma (2,1 L/min). Tfi l-pompa w qelleb niveau dyal l-bir P1.',
    },
    {
      unit_id: 'FN-002',
      name: 'Serres de Berkane',
      signal: 'frost',
      severity: 'medium',
      ts: hoursAgoIso(4.5),
      evidence: 'Température relevée à 2,4 °C dans la zone bassin/serre pendant 40 min.',
      action: 'Fermer les ouvrants nocturnes et surveiller la boucle de circulation.',
      sms_fr:
        'FieldNode [FN-002 Berkane]: Risque de gel (2,4 °C). Vérifiez les bâches de la serre cette nuit.',
      sms_dar:
        'FieldNode [FN-002 Berkane]: Lgel ghadi yji llila (2,4 °C). Sedd s-serra mzyan w raqeb l-ma.',
    },
    {
      unit_id: 'FN-004',
      name: 'Ferme Angad — Oujda',
      signal: 'offline',
      severity: 'low',
      ts: hoursAgoIso(11.1),
      evidence: 'Aucune trame reçue depuis plus de 11 h (batterie/signal GSM non confirmé).',
      action: 'Contrôler le boîtier solaire et la carte SIM sur site.',
      sms_fr:
        'FieldNode [FN-004 Oujda]: Unité hors ligne depuis 11 h. Vérifiez l’alimentation et la réception réseau.',
      sms_dar:
        'FieldNode [FN-004 Oujda]: L-boîtier ma kayssifetch men 11 sa3a. Qelleb l-batterie w r-réseau.',
    },
    {
      unit_id: 'FN-001',
      name: 'Domaine Moulouya — Zaio',
      signal: 'dry_run_risk',
      severity: 'high',
      ts: hoursAgoIso(18.5),
      evidence: 'Baisse progressive du débit de 148 à 96 L/min en fin de cycle.',
      action: 'Réduire la durée de tirage consécutive et contrôler le rabattement du forage.',
      sms_fr:
        'FieldNode [FN-001 Zaio]: Risque de marche à sec (débit 96 L/min en baisse). Surveillez le forage.',
      sms_dar:
        'FieldNode [FN-001 Zaio]: S-sabib kaynzel (96 L/min). Khatar t-khddam bla ma, raqeb l-bir.',
    },
    {
      unit_id: 'FN-002',
      name: 'Serres de Berkane',
      signal: 'frost',
      severity: 'medium',
      ts: hoursAgoIso(22.0),
      evidence: 'Minimale nocturne observée à 2,9 °C vers 05 h 15.',
      action: 'Maintenir un contrôle visuel des conduites exposées.',
      sms_fr:
        'FieldNode [FN-002 Berkane]: Température basse (2,9 °C). Contrôlez les conduites extérieures.',
      sms_dar:
        'FieldNode [FN-002 Berkane]: L-bard qasse7 (2,9 °C). Raqeb t-tuyauwat li barra.',
    },
    {
      unit_id: 'FN-003',
      name: 'Oliveraie Triffa — Ahfir',
      signal: 'leak',
      severity: 'low',
      ts: hoursAgoIso(36.0),
      evidence: 'Léger écart de 6 L/min entre deux cycles d’ouverture vanne secteur B.',
      action: 'Vérifier les raccords goutte-à-goutte lors du prochain passage.',
      sms_fr:
        'FieldNode [FN-003 Ahfir]: Variation légère sur secteur B (+6 L/min). Contrôle visuel conseillé.',
      sms_dar:
        'FieldNode [FN-003 Ahfir]: Kayn farq khfif f secteur B (+6 L/min). Qelleb l-goutte-à-goutte.',
    },
    {
      unit_id: 'FN-002',
      name: 'Serres de Berkane',
      signal: 'heat',
      severity: 'low',
      ts: hoursAgoIso(52.0),
      evidence: 'Température eau entrée serre relevée à 29,4 °C à midi.',
      action: 'Décaler l’apport d’eau principal en matinée si nécessaire.',
      sms_fr:
        'FieldNode [FN-002 Berkane]: Eau chaude détectée (29,4 °C). Contrôlez l’ombre du bassin.',
      sms_dar:
        'FieldNode [FN-002 Berkane]: L-ma skhoun (29,4 °C). Sqi f s-sba7 bkri ila momkin.',
    },
    {
      unit_id: 'FN-001',
      name: 'Domaine Moulouya — Zaio',
      signal: 'leak',
      severity: 'medium',
      ts: hoursAgoIso(68.0),
      evidence: 'Débit résiduel de 4,5 L/min détecté pompe arrêtée pendant 15 min.',
      action: 'Inspecter la vanne de tête de parcelle pour détecter un suintement.',
      sms_fr:
        'FieldNode [FN-001 Zaio]: Fuite possible (4,5 L/min pompe OFF). Vérifiez la vanne principale.',
      sms_dar:
        'FieldNode [FN-001 Zaio]: Ymken kayna fuite (4,5 L/min w l-pompa tafya). Qelleb l-vanne.',
    },
  ];
  return { signals };
}

function buildEmbeddedUnitDetail(unitId: string): UnitDetailResponse {
  const fleet = buildEmbeddedFleet();
  const unit = fleet.units.find((u) => u.id === unitId) ?? fleet.units[0];
  const dailyMap: Record<string, number[]> = {
    'FN-001': [42100, 44800, 39600, 41200, 43900, 36800, 18420],
    'FN-002': [26100, 27400, 25800, 28200, 26900, 27150, 24680],
    'FN-003': [45300, 46900, 44100, 47200, 45800, 46500, 41250],
    'FN-004': [19800, 21400, 20900, 22100, 18400, 12600, 0],
  };
  return {
    unit_id: unit.id,
    name: unit.name,
    daily_l: buildDailyTotals(dailyMap[unit.id] ?? dailyMap['FN-001']),
    readings: buildReadings(unit.id),
  };
}

/* -------------------------------------------------------------------------- */
/* Synchronous snapshot helper (ensures first render never blocks on network) */
/* -------------------------------------------------------------------------- */

export function getInitialSnapshot(): {
  meta: FeedMeta;
  fleet: FleetResponse;
  signals: SignalsResponse;
  source: 'cache' | 'embedded';
} {
  const cachedMeta = readCache<FeedMeta>('meta');
  const cachedFleet = readCache<FleetResponse>('fleet');
  const cachedSignals = readCache<SignalsResponse>('signals');

  if (cachedMeta && cachedFleet && cachedSignals && !isPlaceholderBase(FEED_BASE)) {
    return {
      meta: cachedMeta,
      fleet: cachedFleet,
      signals: cachedSignals,
      source: 'cache',
    };
  }

  return {
    meta: buildEmbeddedMeta(),
    fleet: buildEmbeddedFleet(),
    signals: buildEmbeddedSignals(),
    source: 'embedded',
  };
}

export function getEmbeddedUnitSnapshot(unitId: string): UnitDetailResponse {
  const cached = readCache<UnitDetailResponse>(`unit.${unitId}`);
  if (cached && !isPlaceholderBase(FEED_BASE)) {
    return cached;
  }
  return buildEmbeddedUnitDetail(unitId);
}

/* -------------------------------------------------------------------------- */
/* Public Feed Client API (matches FieldNode v1.0 contract)                   */
/* -------------------------------------------------------------------------- */

export async function getMeta(): Promise<FeedResult<FeedMeta>> {
  if (isPlaceholderBase(FEED_BASE)) {
    return { data: buildEmbeddedMeta(), source: 'embedded', fetchedAt: Date.now() };
  }
  try {
    const data = await fetchJsonWithTimeout<FeedMeta>(`${FEED_BASE}/meta.json`);
    writeCache('meta', data);
    return { data, source: 'live', fetchedAt: Date.now() };
  } catch {
    const cached = readCache<FeedMeta>('meta');
    if (cached) {
      return { data: cached, source: 'cache', fetchedAt: Date.now() };
    }
    return { data: buildEmbeddedMeta(), source: 'embedded', fetchedAt: Date.now() };
  }
}

export async function getFleet(): Promise<FeedResult<FleetResponse>> {
  if (isPlaceholderBase(FEED_BASE)) {
    return { data: buildEmbeddedFleet(), source: 'embedded', fetchedAt: Date.now() };
  }
  const data = await fetchJsonWithTimeout<FleetResponse>(`${FEED_BASE}/fleet.json`);
  writeCache('fleet', data);
  return { data, source: 'live', fetchedAt: Date.now() };
}

export async function getSignals(): Promise<FeedResult<SignalsResponse>> {
  if (isPlaceholderBase(FEED_BASE)) {
    return { data: buildEmbeddedSignals(), source: 'embedded', fetchedAt: Date.now() };
  }
  const data = await fetchJsonWithTimeout<SignalsResponse>(`${FEED_BASE}/signals.json`);
  writeCache('signals', data);
  return { data, source: 'live', fetchedAt: Date.now() };
}

export async function getUnit(id: string): Promise<FeedResult<UnitDetailResponse>> {
  const safeId = encodeURIComponent(id);
  if (isPlaceholderBase(FEED_BASE)) {
    return { data: buildEmbeddedUnitDetail(id), source: 'embedded', fetchedAt: Date.now() };
  }
  try {
    const data = await fetchJsonWithTimeout<UnitDetailResponse>(
      `${FEED_BASE}/units/${safeId}.json`,
    );
    writeCache(`unit.${id}`, data);
    return { data, source: 'live', fetchedAt: Date.now() };
  } catch {
    const cached = readCache<UnitDetailResponse>(`unit.${id}`);
    if (cached) {
      return { data: cached, source: 'cache', fetchedAt: Date.now() };
    }
    return { data: buildEmbeddedUnitDetail(id), source: 'embedded', fetchedAt: Date.now() };
  }
}

export function getFeedBaseDisplay(): string {
  return FEED_BASE;
}
