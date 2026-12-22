export type Language = 'fr' | 'ar' | 'dar';

export type TabId = 'carte' | 'unites' | 'admin' | 'simulation';

export interface FarmArea {
  id: string;
  name: string;
  crop: string;
  unitId: string;
  polygon: [number, number][];
  areaHa: number;
  createdAt: string;
}

export type SignalType =
  | 'dry_run'
  | 'dry_run_risk'
  | 'leak'
  | 'frost'
  | 'heat'
  | 'offline';

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';

export type FeedSource = 'live' | 'cache' | 'embedded';

export interface FeedMeta {
  schema: string;
  generated_at: string;
  ttl_seconds: number;
  units: number;
  note: string;
}

export interface UnitCurrent {
  flow_lpm: number | null;
  temp_c: number | null;
  pump: boolean | null;
  last_seen: string | null;
  online: boolean;
}

export interface FleetUnit {
  id: string;
  name: string;
  segment: string;
  crop: string;
  pump: string;
  source: string;
  lat: number;
  lng: number;
  area_ha: number | null;
  installed: string | null;
  current: UnitCurrent;
  today_l: number | null;
  alerts_24h: number;
}

export interface FleetResponse {
  units: FleetUnit[];
}

export interface UnitReading {
  ts: string;
  flow_lpm: number | null;
  temp_c: number | null;
  pump: boolean | null;
}

export interface UnitDetailResponse {
  unit_id: string;
  name: string;
  daily_l: Record<string, number>;
  readings: UnitReading[];
}

export interface SignalItem {
  unit_id: string;
  name: string;
  signal: SignalType;
  severity: SeverityLevel;
  ts: string;
  evidence: string;
  action: string;
  sms_fr: string;
  sms_dar: string;
}

export interface SignalsResponse {
  signals: SignalItem[];
}

export interface FeedResult<T> {
  data: T;
  source: FeedSource;
  fetchedAt: number;
}
