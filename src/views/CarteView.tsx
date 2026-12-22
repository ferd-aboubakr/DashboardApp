import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Crosshair, Layers, MapPin, ChevronRight } from 'lucide-react';
import { Dictionary } from '../i18n';
import { FarmArea, FleetUnit, Language, SignalItem } from '../types';
import {
  formatCasablancaDateTime,
  formatNumber,
  getSeverityColor,
  haversineKm,
  isWithinLast24Hours,
} from '../utils/format';

// Fix Leaflet default marker icon resolution in Vite bundles
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const ORIENTAL_CENTER: [number, number] = [34.3, -2.6];
const ORIENTAL_ZOOM = 9;

type MapLayerMode = 'osm' | 'satellite';

type MarkerStatus = 'ok' | 'warn' | 'critical' | 'offline';

interface CarteViewProps {
  units: FleetUnit[];
  signals: SignalItem[];
  farmAreas: FarmArea[];
  lang: Language;
  dict: Dictionary;
  onSelectUnit: (unitId: string) => void;
}

function getLatestSignalForUnit(unitId: string, signals: SignalItem[]): SignalItem | null {
  const unitSignals = signals
    .filter((s) => s.unit_id === unitId)
    .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  return unitSignals[0] ?? null;
}

function getUnitMarkerStatus(unit: FleetUnit, signals: SignalItem[]): MarkerStatus {
  if (!unit.current.online) return 'offline';
  const recent = signals.filter(
    (s) => s.unit_id === unit.id && isWithinLast24Hours(s.ts),
  );
  if (recent.some((s) => s.severity === 'critical' || s.severity === 'high')) {
    return 'critical';
  }
  if (recent.some((s) => s.severity === 'medium' || s.severity === 'low')) {
    return 'warn';
  }
  return 'ok';
}

function createStatusIcon(status: MarkerStatus): L.DivIcon {
  const color =
    status === 'ok'
      ? '#7BC47F'
      : status === 'warn'
        ? '#E8B93E'
        : status === 'critical'
          ? '#E4572E'
          : '#7D8B82';
  const pulseClass = status === 'critical' ? 'fn-marker-pulse' : '';
  return L.divIcon({
    className: 'fn-marker-wrap',
    html: `<div class="fn-marker-dot ${pulseClass}" style="background-color:${color};"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: 'fn-marker-wrap',
    html: `<div class="fn-user-dot"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function MapController({
  target,
  onClearTarget,
}: {
  target: { lat: number; lng: number; zoom?: number; nonce: number } | null;
  onClearTarget: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    // Ensure tiles fill properly after tab transitions
    const t = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(t);
  }, [map]);

  useEffect(() => {
    if (!target) return;
    map.flyTo([target.lat, target.lng], target.zoom ?? 12, { duration: 0.6 });
    onClearTarget();
  }, [target, map, onClearTarget]);

  return null;
}

export function CarteView({
  units,
  signals,
  farmAreas,
  lang,
  dict,
  onSelectUnit,
}: CarteViewProps) {
  const [layer, setLayer] = useState<MapLayerMode>('osm');
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [geoDenied, setGeoDenied] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    nonce: number;
  } | null>(null);

  const statusIcons = useMemo(
    () => ({
      ok: createStatusIcon('ok'),
      warn: createStatusIcon('warn'),
      critical: createStatusIcon('critical'),
      offline: createStatusIcon('offline'),
    }),
    [],
  );

  const userIcon = useMemo(() => createUserLocationIcon(), []);

  const sortedDistances = useMemo(() => {
    if (!userPos) return [];
    return units
      .map((u) => ({
        unit: u,
        km: haversineKm(userPos.lat, userPos.lng, u.lat, u.lng),
        status: getUnitMarkerStatus(u, signals),
      }))
      .sort((a, b) => a.km - b.km);
  }, [userPos, units, signals]);

  const handleLocateMe = () => {
    if (geoDenied) {
      setGeoNotice(dict.map.geoDenied);
      return;
    }
    if (!('geolocation' in navigator)) {
      setGeoNotice(dict.map.geoUnavailable);
      return;
    }
    setLocating(true);
    setGeoNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(next);
        setLocating(false);
        setFlyTarget({ lat: next.lat, lng: next.lng, zoom: 9, nonce: Date.now() });
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoDenied(true);
          setGeoNotice(dict.map.geoDenied);
        } else {
          setGeoNotice(dict.map.geoUnavailable);
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  return (
    <section className="relative flex flex-col w-full h-[calc(100dvh-132px)] min-h-[460px] fn-map-container">
      {/* Top-corner map controls */}
      <div className="pointer-events-none absolute top-3 inset-x-3 z-[450] flex flex-col gap-2 max-w-[360px]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="min-h-[48px] px-4 rounded-xl bg-[#0F2E22]/95 border border-[#2C5241] text-[#F5F0E6] font-semibold text-[16px] flex items-center gap-2 shadow-lg hover:bg-[#17392B] active:scale-[0.99] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
          >
            <Crosshair className="w-5 h-5 text-[#7BC47F]" />
            <span>{locating ? dict.map.locating : dict.map.myPosition}</span>
          </button>

          <div
            role="group"
            aria-label="Map layer"
            className="flex items-center p-1 rounded-xl bg-[#0F2E22]/95 border border-[#2C5241] shadow-lg"
          >
            <button
              type="button"
              onClick={() => setLayer('osm')}
              className={`min-h-[40px] px-3 rounded-lg text-[15px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layer === 'osm'
                  ? 'bg-[#F5F0E6] text-[#0F2E22]'
                  : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>{dict.map.layerOsm}</span>
            </button>
            <button
              type="button"
              onClick={() => setLayer('satellite')}
              className={`min-h-[40px] px-3 rounded-lg text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                layer === 'satellite'
                  ? 'bg-[#F5F0E6] text-[#0F2E22]'
                  : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
              }`}
            >
              {dict.map.layerSatellite}
            </button>
          </div>
        </div>

        {geoNotice && (
          <div className="pointer-events-auto rounded-xl bg-[#17392B]/95 border border-[#E8B93E]/60 px-3.5 py-2.5 text-[15px] text-[#F5F0E6] shadow-lg">
            {geoNotice}
          </div>
        )}

        {userPos && sortedDistances.length > 0 && (
          <div className="pointer-events-auto rounded-xl bg-[#0F2E22]/95 border border-[#2C5241] shadow-xl overflow-hidden max-h-[44vh] flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-[#2C5241] flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-[#F5F0E6]">
                {dict.map.distancesTitle}
              </span>
              <span className="text-[13px] text-[#B9C4B4] hidden sm:inline">
                {dict.map.recenterHint}
              </span>
            </div>
            <ul className="divide-y divide-[#2C5241] overflow-y-auto">
              {sortedDistances.map(({ unit, km, status }) => {
                const dotColor =
                  status === 'ok'
                    ? '#7BC47F'
                    : status === 'warn'
                      ? '#E8B93E'
                      : status === 'critical'
                        ? '#E4572E'
                        : '#7D8B82';
                return (
                  <li key={unit.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setFlyTarget({
                          lat: unit.lat,
                          lng: unit.lng,
                          zoom: 12,
                          nonce: Date.now(),
                        })
                      }
                      className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-start hover:bg-[#17392B] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                          aria-hidden="true"
                        />
                        <span className="text-[15px] font-medium text-[#F5F0E6] truncate">
                          {unit.name}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-[15px] font-semibold text-[#7BC47F] whitespace-nowrap shrink-0">
                        {formatNumber(km, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}{' '}
                        {dict.map.kmUnit}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Compact legend at bottom-left / bottom-right */}
      <div className="pointer-events-none absolute bottom-5 start-3 z-[440] hidden sm:block">
        <div className="pointer-events-auto rounded-xl bg-[#0F2E22]/92 border border-[#2C5241] px-3.5 py-2.5 text-[14px] text-[#F5F0E6] shadow-lg flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#7BC47F]" />
            <span>{dict.map.legendOk}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#E8B93E]" />
            <span>{dict.map.legendWarn}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#E4572E]" />
            <span>{dict.map.legendCritical}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#7D8B82]" />
            <span>{dict.map.legendOffline}</span>
          </span>
        </div>
      </div>

      {/* Leaflet map */}
      <MapContainer
        center={ORIENTAL_CENTER}
        zoom={ORIENTAL_ZOOM}
        zoomControl={true}
        scrollWheelZoom={true}
        className="w-full h-full flex-1 z-10"
      >
        <MapController target={flyTarget} onClearTarget={() => setFlyTarget(null)} />

        {layer === 'osm' ? (
          <TileLayer
            key="osm"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
        ) : (
          <TileLayer
            key="satellite"
            attribution='Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
          />
        )}

        {farmAreas.map((farm) => (
          <Polygon
            key={farm.id}
            positions={farm.polygon}
            pathOptions={{ color: '#E8B93E', weight: 3, fillColor: '#E8B93E', fillOpacity: 0.18 }}
          >
            <Popup minWidth={220}>
              <div className="space-y-2 py-1 text-[#F5F0E6]">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#E8B93E]">Simulation · non installée</div>
                  <h3 className="text-[16px] font-bold">{farm.name}</h3>
                  <p className="text-[13px] text-[#B9C4B4]">{farm.crop} · {formatNumber(farm.areaHa, { maximumFractionDigits: 2 })} ha estimés</p>
                  <p className="text-[12px] text-[#B9C4B4]">Nœud démo: {farm.unitId}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectUnit(farm.unitId)}
                  className="w-full min-h-[42px] rounded-lg bg-[#F5F0E6] px-3 text-[14px] font-semibold text-[#0F2E22]"
                >
                  {dict.map.viewUnit}
                </button>
              </div>
            </Popup>
          </Polygon>
        ))}

        {userPos && (
          <>
            <Marker position={[userPos.lat, userPos.lng]} icon={userIcon}>
              <Popup>
                <div className="p-1 text-[15px] font-semibold flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#3B82F6]" />
                  <span>{dict.map.myPosition}</span>
                </div>
              </Popup>
            </Marker>
            {units.map((unit) => (
              <Polyline
                key={`line-${unit.id}`}
                positions={[
                  [userPos.lat, userPos.lng],
                  [unit.lat, unit.lng],
                ]}
                pathOptions={{
                  color: '#60A5FA',
                  weight: 2,
                  dashArray: '8 8',
                  opacity: 0.85,
                }}
              />
            ))}
          </>
        )}

        {units.map((unit) => {
          const status = getUnitMarkerStatus(unit, signals);
          const latest = getLatestSignalForUnit(unit.id, signals);
          const pumpLabel =
            unit.current.pump === null
              ? dict.missing
              : unit.current.pump
                ? dict.unit.pumpOn
                : dict.unit.pumpOff;

          return (
            <Marker
              key={unit.id}
              position={[unit.lat, unit.lng]}
              icon={statusIcons[status]}
            >
              <Popup minWidth={250} maxWidth={300}>
                <div className="space-y-2.5 py-0.5 text-[#F5F0E6]">
                  <div>
                    <div className="text-[13px] font-mono text-[#B9C4B4]">
                      {unit.id} · {unit.current.online ? dict.unit.online : dict.unit.offline}
                    </div>
                    <h3 className="text-[18px] font-bold leading-tight mt-0.5">
                      {unit.name}
                    </h3>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[15px] border-t border-b border-[#2C5241] py-2">
                    <div>
                      <dt className="text-[12px] text-[#B9C4B4]">{dict.map.popupCrop}</dt>
                      <dd className="font-medium leading-snug">{unit.crop}</dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-[#B9C4B4]">{dict.map.popupPump}</dt>
                      <dd
                        className="font-mono font-semibold"
                        style={{
                          color:
                            unit.current.pump === true
                              ? '#7BC47F'
                              : unit.current.pump === false
                                ? '#B9C4B4'
                                : '#F5F0E6',
                        }}
                      >
                        {pumpLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-[#B9C4B4]">{dict.map.popupToday}</dt>
                      <dd className="font-mono tabular-nums font-semibold">
                        {unit.today_l === null
                          ? dict.missing
                          : `${formatNumber(unit.today_l)} ${dict.unit.litresUnit}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[12px] text-[#B9C4B4]">{dict.map.popupFlow}</dt>
                      <dd className="font-mono tabular-nums font-semibold">
                        {unit.current.flow_lpm === null
                          ? dict.missing
                          : `${formatNumber(unit.current.flow_lpm, { maximumFractionDigits: 1 })} ${dict.unit.lpmUnit}`}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[12px] text-[#B9C4B4]">{dict.map.popupLastSeen}</dt>
                      <dd className="font-mono tabular-nums text-[14px]">
                        {formatCasablancaDateTime(unit.current.last_seen, lang)}
                      </dd>
                    </div>
                  </dl>

                  <div className="text-[14px]">
                    <div className="text-[12px] text-[#B9C4B4] mb-0.5">
                      {dict.map.popupLatestSignal}
                    </div>
                    {latest ? (
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-semibold"
                          style={{ color: getSeverityColor(latest.severity) }}
                        >
                          {dict.signalNames[latest.signal]}
                        </span>
                        <span className="font-mono text-[13px] text-[#B9C4B4]">
                          {dict.severityNames[latest.severity]}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[#B9C4B4]">{dict.map.noSignal}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectUnit(unit.id)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-[#F5F0E6] text-[#0F2E22] font-semibold text-[15px] flex items-center justify-center gap-1.5 hover:bg-[#e7e0d2] transition-colors cursor-pointer"
                  >
                    <span>{dict.map.viewUnit}</span>
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </section>
  );
}
