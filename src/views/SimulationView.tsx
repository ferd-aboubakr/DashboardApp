import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  Camera,
  Check,
  CircleHelp,
  ClipboardList,
  Lightbulb,
  MapPinned,
  Power,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sprout,
  Waves,
  X,
} from 'lucide-react';
import { FarmArea, FleetUnit, Language, SignalItem } from '../types';
import { formatCasablancaDateTime, formatNumber, getSeverityColor } from '../utils/format';
import { SIM_OPERATOR_SUGGESTIONS, SIM_SIGNAL_LABELS } from './simulationCopy';

interface SimulationViewProps {
  units: FleetUnit[];
  signals: SignalItem[];
  farms: FarmArea[];
  onSaveFarm: (farm: FarmArea) => void;
  onRemoveFarm: (farmId: string) => void;
  lang: Language;
}

type DeviceState = { pump: boolean; lights: boolean; camera: boolean; monitor: boolean };
type DeviceKey = keyof DeviceState;
type SimLog = { id: string; ts: string; unitId: string; device: string; command: string };

const COPY = {
  fr: {
    title: 'Sites & mise en service', subtitle: 'Définissez une parcelle, associez un nœud de suivi et consultez les signaux du site.',
    only: 'SIMULATION SEULEMENT', privacy: 'Les zones et commandes restent dans ce navigateur. Aucune action n’est envoyée à une pompe ou à un appareil réel.',
    mapTitle: 'Parcelle & affectation', mapHelp: 'Zoomez sur la parcelle avant de tracer ses limites. La surface reste une estimation de démonstration.', centerMe: 'Centrer sur ma position', locating: 'Localisation…', locationDenied: 'Position indisponible ou refusée.', start: 'Dessiner une parcelle', stop: 'Annuler le tracé', undo: 'Annuler le dernier point', points: (n: number) => `${n} points`, name: 'Nom de la parcelle', crop: 'Culture', assign: 'Nœud simulé', save: 'Enregistrer la parcelle', noFarm: 'Aucune parcelle créée. Cliquez sur “Dessiner une parcelle”, puis placez au moins 3 points.', saved: 'Parcelles de simulation', loadDemo: 'Charger une parcelle exemple', removeFarm: 'Supprimer la parcelle', confirmRemoveFarm: 'Supprimer cette parcelle locale de simulation ?', area: 'Surface estimée', hectares: 'ha', selectFarm: 'Sélectionnez une parcelle',
    monitoring: 'Fiche du site', current: 'État courant du nœud associé', last: 'Dernier relevé', flow: 'Débit', volume: 'Volume aujourd’hui', temp: 'Température', signal: 'Dernier signal simulé', noSignal: 'Aucun signal pour cette unité.', suggestions: 'À vérifier par l’opérateur', suggestionFallback: 'Aucune alerte dans le flux de démonstration. Vérifiez la calibration et comparez la mesure au terrain avant toute décision.', demoAssignment: 'Affectation de démo · appareil non installé', source: 'Source d’eau', pumpModel: 'Pompe déclarée', capabilities: 'Fonctions suivies', fieldBoundaryNote: 'Position et surface indicatives; confirmer la limite avec l’exploitant.',
    command: 'Banc de test des commandes', commandSummary: 'Ouvrir les commandes simulées', commandHelp: 'Banc local uniquement — aucun appareil ni service distant n’est connecté.', pump: 'Pompe (démo)', lights: 'Éclairage (démo)', camera: 'Caméra (démo)', monitor: 'Moniteur (démo)', on: 'Marche', off: 'Arrêt', capture: 'Simuler une capture', refresh: 'Simuler une lecture', mappedDataNote: 'Les mesures et signaux viennent du flux synthétique associé, pas d’une sonde réelle sur cette parcelle.', commandLog: 'Journal des commandes simulées', emptyLog: 'Aucune commande simulée pour le moment.', sent: 'Commande locale simulée', reset: 'Réinitialiser les appareils', confirmReset: 'Réinitialiser les états simulés ?', reviewed: 'Marquer comme relu', reviewDone: 'Relu', fieldName: 'Ex. Parcelle Nord', cropName: 'Ex. Agrumes', caution: 'Ne branchez pas cette vue à des sorties réelles. Toute commande réelle nécessite un autre projet, une revue de sécurité et une autorisation explicite.',
  },
  ar: {
    title: 'المواقع والتجهيز', subtitle: 'حدد قطعة، اربط بها وحدة متابعة، وراجع إشارات الموقع.',
    only: 'محاكاة فقط', privacy: 'تبقى القطع والأوامر في هذا المتصفح. لا يتم إرسال أي أمر إلى مضخة أو جهاز حقيقي.',
    mapTitle: 'القطعة وربط الوحدة', mapHelp: 'كبّر الخريطة قبل رسم الحدود. المساحة تقديرية للمحاكاة فقط.', centerMe: 'موقعي', locating: 'جارٍ تحديد الموقع…', locationDenied: 'الموقع غير متاح أو مرفوض.', start: 'ارسم قطعة', stop: 'إلغاء الرسم', undo: 'تراجع عن آخر نقطة', points: (n: number) => `${n} نقاط`, name: 'اسم القطعة', crop: 'المحصول', assign: 'الوحدة المحاكاة', save: 'حفظ القطعة', noFarm: 'لا توجد قطعة بعد. اضغط «ارسم قطعة» ثم ضع 3 نقاط على الأقل.', saved: 'قطع المحاكاة', loadDemo: 'تحميل قطعة تجريبية', removeFarm: 'حذف القطعة', confirmRemoveFarm: 'حذف هذه القطعة من محاكاة المتصفح؟', area: 'المساحة التقديرية', hectares: 'هكتار', selectFarm: 'اختر قطعة',
    monitoring: 'ملف الموقع', current: 'حالة الوحدة المرتبطة', last: 'آخر قراءة', flow: 'التدفق', volume: 'حجم اليوم', temp: 'الحرارة', signal: 'آخر إشارة تجريبية', noSignal: 'لا توجد إشارة لهذه الوحدة.', suggestions: 'مراجعة المشغل', suggestionFallback: 'لا يوجد تنبيه في بيانات العرض. تحقق من المعايرة وقارن القراءة بالواقع قبل اتخاذ قرار.', demoAssignment: 'ربط تجريبي · الجهاز غير مثبت', source: 'مصدر الماء', pumpModel: 'المضخة المسجلة', capabilities: 'القياسات المتابعة', fieldBoundaryNote: 'الموقع والمساحة تقريبيان؛ أكد الحدود مع المزارع.',
    command: 'منضدة اختبار الأوامر', commandSummary: 'فتح الأوامر المحاكاة', commandHelp: 'اختبار محلي فقط — لا يوجد جهاز أو خدمة بعيدة متصلة.', pump: 'مضخة (تجريبي)', lights: 'إنارة (تجريبي)', camera: 'كاميرا (تجريبي)', monitor: 'مراقبة (تجريبي)', on: 'تشغيل', off: 'إيقاف', capture: 'محاكاة التقاط صورة', refresh: 'محاكاة قراءة جديدة', mappedDataNote: 'القراءات والإشارات من بيانات تجريبية مرتبطة بالوحدة، وليست من مستشعر فعلي في هذه القطعة.', commandLog: 'سجل الأوامر المحاكاة', emptyLog: 'لا توجد أوامر بعد.', sent: 'أمر محلي محاكى', reset: 'إعادة ضبط الأجهزة', confirmReset: 'إعادة ضبط الحالات المحاكاة؟', reviewed: 'تمت المراجعة', reviewDone: 'تمت المراجعة', fieldName: 'مثال: القطعة الشمالية', cropName: 'مثال: الحمضيات', caution: 'لا توصل هذه الواجهة بمخارج حقيقية. التحكم الحقيقي يتطلب مشروعاً منفصلاً ومراجعة سلامة وموافقة صريحة.',
  },
  dar: {
    title: 'Sites w tajhiz', subtitle: '7edded parcelle, rbet biha unité dyal moraqaba, w raje3 signaux dyal site.',
    only: 'SIMULATION BO7DHA', privacy: 'Parcelles w commandes kaybqaw f had navigateur. Ma kaytsift 7ta commande l-pompa wla chi appareil 7a9i9i.',
    mapTitle: 'Parcelle w rbet l-unité', mapHelp: 'Zoom 3la l-parcelle qbel ma trsem l-7doud. L-misa7a taqribiya démo.', centerMe: 'Centrer 3la blasti', locating: 'Kanqelleb…', locationDenied: 'GPS ma khdemch wla mrefoud.', start: 'Rsem parcelle', stop: 'Lghi r-rasm', undo: 'Rje3 akher point', points: (n: number) => `${n} points`, name: 'Smiya dyal parcelle', crop: 'Zer3a', assign: 'Nœud simulé', save: 'Sajjel parcelle', noFarm: 'Mazal ma kayna parcelle. Klik 3la “Rsem parcelle” w dir 3 points.', saved: 'Parcelles simulées', loadDemo: '7ell parcelle exemple', removeFarm: '7yed parcelle', confirmRemoveFarm: 'T7yed had parcelle men simulation f had navigateur?', area: 'Misa7a taqribiya', hectares: 'ha', selectFarm: 'Khtar parcelle',
    monitoring: 'Fiche dyal l-site', current: '7alat nœud li mربوط', last: 'Akhir qiraya', flow: 'Débit', volume: 'L-ma lyoum', temp: 'S5ana', signal: 'Akhir signal démo', noSignal: 'Ma kayn signal l had l-unité.', suggestions: 'Chno yراجع l’opérateur', suggestionFallback: 'Ma kayn tanbih f data démo. Chof calibration w qaren m3a l-waqi3 qbel ay qarar.', demoAssignment: 'Rbet démo · appareil mazal ma tركبch', source: 'Masdar lma', pumpModel: 'Pompa msajla', capabilities: 'Qirayat li katetbe3', fieldBoundaryNote: 'Blassa w misa7a taqribiyin; t2kked m3a l-fellah.',
    command: 'Banc test dyal commandes', commandSummary: '7ell commandes simulées', commandHelp: 'Test local bo7do — ma kayn 7ta appareil wla service b3id mربوط.', pump: 'Pompa (démo)', lights: 'Daw (démo)', camera: 'Camera (démo)', monitor: 'Moniteur (démo)', on: 'Khdem', off: 'Tfi', capture: 'Simuli photo', refresh: 'Simuli qiraya jdida', mappedDataNote: 'L-qirayat w signaux men data démo dyal l-unité, machi men capteur f had l-parcelle.', commandLog: 'Journal commandes simulées', emptyLog: 'Mazal ma kayn 7ta commande.', sent: 'Commande locale simulée', reset: 'Rje3 l-appareils l-asas', confirmReset: 'Rje3 l-7alat simulées kif kanou?', reviewed: 'Tqrat', reviewDone: 'Tqrat', fieldName: 'Matal: Parcelle Nord', cropName: 'Matal: Agrumes', caution: 'Ma trebetch had l-interface b sorties 7a9iqiyin. Contrôle 7a9i9i khaso projet akhor, sécurité w permission.',
  },
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function estimateAreaHa(points: [number, number][]): number {
  if (points.length < 3) return 0;
  const meanLat = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const xScale = 111.32 * Math.cos((meanLat * Math.PI) / 180);
  const xy = points.map(([lat, lng]) => [lng * xScale, lat * 110.574] as [number, number]);
  let area = 0;
  for (let i = 0; i < xy.length; i += 1) {
    const [x1, y1] = xy[i];
    const [x2, y2] = xy[(i + 1) % xy.length];
    area += x1 * y2 - x2 * y1;
  }
  return Math.round((Math.abs(area) / 2) * 100) / 100;
}

function ClickCapture({ enabled, onPoint }: { enabled: boolean; onPoint: (p: [number, number]) => void }) {
  useMapEvents({
    click(event) {
      if (enabled) onPoint([event.latlng.lat, event.latlng.lng]);
    },
  });
  return null;
}

function MapFlyTo({ target }: { target: { lat: number; lng: number; zoom: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.7 });
  }, [map, target]);
  return null;
}

export function SimulationView({ units, signals, farms, onSaveFarm, onRemoveFarm, lang }: SimulationViewProps) {
  const t = COPY[lang];
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState<[number, number][]>([]);
  const [mapTarget, setMapTarget] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [farmName, setFarmName] = useState('');
  const [cropName, setCropName] = useState('');
  const [draftUnitId, setDraftUnitId] = useState(units[0]?.id ?? '');
  const [selectedFarmId, setSelectedFarmId] = useState(farms[0]?.id ?? '');
  const [reviewedSignals, setReviewedSignals] = useState<string[]>(() => readJson('fn-sim-reviewed-v1', []));
  const [states, setStates] = useState<Record<string, DeviceState>>(() => readJson('fn-sim-devices-v1', {}));
  const [log, setLog] = useState<SimLog[]>(() => readJson('fn-sim-log-v1', []));

  useEffect(() => localStorage.setItem('fn-sim-devices-v1', JSON.stringify(states)), [states]);
  useEffect(() => localStorage.setItem('fn-sim-log-v1', JSON.stringify(log)), [log]);

  const selectedFarm = farms.find((farm) => farm.id === selectedFarmId) ?? farms[0] ?? null;
  const selectedUnit = units.find((unit) => unit.id === selectedFarm?.unitId) ?? null;
  const unitSignals = useMemo(() => selectedUnit ? signals
    .filter((signal) => signal.unit_id === selectedUnit.id)
    .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime()) : [], [selectedUnit, signals]);
  const latestSignal = unitSignals[0] ?? null;
  const currentState: DeviceState = states[selectedFarm?.unitId ?? ''] ?? {
    pump: selectedUnit?.current.pump ?? false,
    lights: false,
    camera: false,
    monitor: selectedUnit?.current.online ?? false,
  };
  const draftArea = estimateAreaHa(draft);

  const addPoint = (point: [number, number]) => setDraft((points) => [...points, point]);
  const locateFarmArea = () => {
    if (!navigator.geolocation) { setLocationError(true); return; }
    setLocating(true); setLocationError(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMapTarget({ lat: position.coords.latitude, lng: position.coords.longitude, zoom: 16 });
        setLocating(false);
      },
      () => { setLocating(false); setLocationError(true); },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  };
  const cancelDrawing = () => { setDrawing(false); setDraft([]); };
  const saveFarm = () => {
    if (draft.length < 3 || !farmName.trim() || !draftUnitId) return;
    const newFarm: FarmArea = {
      id: `SIM-${Date.now().toString(36).toUpperCase()}`,
      name: farmName.trim(), crop: cropName.trim() || '—', unitId: draftUnitId,
      polygon: draft, areaHa: draftArea, createdAt: new Date().toISOString(),
    };
    onSaveFarm(newFarm);
    setSelectedFarmId(newFarm.id);
    setFarmName(''); setCropName(''); setDraft([]); setDrawing(false);
  };
  const loadDemoFarm = () => {
    const unit = units[0];
    if (!unit) return;
    const dLat = 0.0012;
    const dLng = 0.0012;
    const polygon: [number, number][] = [
      [unit.lat - dLat, unit.lng - dLng],
      [unit.lat - dLat, unit.lng + dLng],
      [unit.lat + dLat, unit.lng + dLng],
      [unit.lat + dLat, unit.lng - dLng],
    ];
    const demoFarm: FarmArea = {
      id: `SIM-DEMO-${Date.now().toString(36).toUpperCase()}`,
      name: 'Parcelle exemple — démo', crop: 'Culture exemple', unitId: unit.id,
      polygon, areaHa: estimateAreaHa(polygon), createdAt: new Date().toISOString(),
    };
    onSaveFarm(demoFarm);
    setSelectedFarmId(demoFarm.id);
    setMapTarget({ lat: unit.lat, lng: unit.lng, zoom: 15 });
  };

  const removeSelectedFarm = () => {
    if (!selectedFarm || !window.confirm(t.confirmRemoveFarm)) return;
    onRemoveFarm(selectedFarm.id);
    const next = farms.find((farm) => farm.id !== selectedFarm.id);
    setSelectedFarmId(next?.id ?? '');
  };

  const issueSimCommand = (device: DeviceKey, command: string, next?: boolean) => {
    if (!selectedFarm) return;
    if (device === 'camera' && command === 'capture') {
      setStates((all) => ({ ...all, [selectedFarm.unitId]: { ...currentState, camera: true } }));
    } else if (device === 'monitor' && command === 'refresh') {
      setStates((all) => ({ ...all, [selectedFarm.unitId]: { ...currentState, monitor: true } }));
    } else if (next !== undefined) {
      setStates((all) => ({ ...all, [selectedFarm.unitId]: { ...currentState, [device]: next } }));
    }
    const entry: SimLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ts: new Date().toISOString(), unitId: selectedFarm.unitId, device, command,
    };
    setLog((items) => [entry, ...items].slice(0, 30));
  };

  const toggleReview = (signalId: string) => {
    setReviewedSignals((current) => {
      const next = current.includes(signalId) ? current.filter((id) => id !== signalId) : [...current, signalId];
      localStorage.setItem('fn-sim-reviewed-v1', JSON.stringify(next));
      return next;
    });
  };

  const textBox = 'rounded-2xl border border-[#2C5241] bg-[#17392B]';
  const inputStyle = 'min-h-[46px] w-full rounded-xl border border-[#2C5241] bg-[#0F2E22] px-3 text-[15px] text-[#F5F0E6] outline-none focus:border-[#7BC47F]';

  return (
    <section className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-5 sm:py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[25px] font-bold leading-tight sm:text-[30px]">{t.title}</h1>
          <p className="mt-1 max-w-3xl text-[14px] text-[#B9C4B4] sm:text-[15px]">{t.subtitle}</p>
        </div>
        <span className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#E8B93E]/50 bg-[#3D3210] px-3 text-[13px] font-bold tracking-wide text-[#E8B93E]">
          <CircleHelp className="h-4 w-4" /> {t.only}
        </span>
      </div>
      <div className="rounded-xl border border-[#E8B93E]/40 bg-[#3D3210]/70 px-4 py-3 text-[14px] text-[#F5F0E6]">
        <ShieldAlert className="me-2 inline h-4 w-4 text-[#E8B93E]" />{t.privacy}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className={`${textBox} overflow-hidden xl:col-span-7`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2C5241] p-4">
            <div>
              <h2 className="text-[19px] font-bold">{t.mapTitle}</h2>
              <p className="mt-1 text-[14px] text-[#B9C4B4]">{t.mapHelp}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={locateFarmArea} disabled={locating} className="min-h-[46px] rounded-xl border border-[#2C5241] px-3 text-[14px] disabled:opacity-50">
                <MapPinned className="me-2 inline h-4 w-4" />{locating ? t.locating : t.centerMe}
              </button>
              {!drawing ? (
                <button type="button" onClick={() => { setDraft([]); setDrawing(true); }} className="min-h-[46px] rounded-xl bg-[#F5F0E6] px-4 text-[14px] font-bold text-[#0F2E22]">
                  <MapPinned className="me-2 inline h-4 w-4" />{t.start}
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => setDraft((points) => points.slice(0, -1))} disabled={!draft.length} className="min-h-[46px] rounded-xl border border-[#2C5241] px-3 text-[14px] disabled:opacity-40">
                    <RotateCcw className="me-2 inline h-4 w-4" />{t.undo}
                  </button>
                  <button type="button" onClick={cancelDrawing} className="min-h-[46px] rounded-xl border border-[#E4572E]/50 px-3 text-[14px] text-[#F3A08B]">
                    <X className="me-2 inline h-4 w-4" />{t.stop}
                  </button>
                </>
              )}
            </div>
          </div>

          {locationError && <p role="status" className="border-t border-[#E8B93E]/30 bg-[#3D3210]/50 px-4 py-2 text-[13px] text-[#E8B93E]">{t.locationDenied}</p>}
          <div className="relative h-[42vh] min-h-[320px] sm:h-[480px]">
            <MapContainer center={[34.3, -2.6]} zoom={9} className="h-full w-full" scrollWheelZoom>
              <MapFlyTo target={mapTarget} />
              <ClickCapture enabled={drawing} onPoint={addPoint} />
              <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
              {units.map((unit) => (
                <CircleMarker key={unit.id} center={[unit.lat, unit.lng]} radius={8} pathOptions={{ color: '#F5F0E6', weight: 2, fillColor: unit.current.online ? '#7BC47F' : '#7D8B82', fillOpacity: 0.95 }}>
                  <Popup><b>{unit.id}</b><br />{unit.name}<br />{t.monitoring}: {unit.current.online ? 'online' : 'offline'}</Popup>
                </CircleMarker>
              ))}
              {farms.map((farm) => (
                <Polygon key={farm.id} positions={farm.polygon} pathOptions={{ color: farm.id === selectedFarmId ? '#E8B93E' : '#60A5FA', weight: 3, fillOpacity: 0.2 }} eventHandlers={{ click: () => setSelectedFarmId(farm.id) }}>
                  <Popup><b>{farm.name}</b><br />{farm.crop} · {farm.areaHa} {t.hectares}<br />{farm.unitId}</Popup>
                </Polygon>
              ))}
              {draft.length > 0 && <Polygon positions={draft} pathOptions={{ color: '#E8B93E', dashArray: '7 6', fillOpacity: 0.15 }} />}
            </MapContainer>
            {drawing && <div className="pointer-events-none absolute start-3 top-3 z-[500] rounded-xl border border-[#E8B93E]/60 bg-[#0F2E22]/95 px-3 py-2 text-[14px] font-semibold shadow-lg">{t.points(draft.length)} · click map to add</div>}
          </div>

          {drawing && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#2C5241] p-4 sm:grid-cols-2">
              <label className="text-[13px] text-[#B9C4B4]">{t.name}<input className={`${inputStyle} mt-1`} value={farmName} placeholder={t.fieldName} onChange={(e) => setFarmName(e.target.value)} /></label>
              <label className="text-[13px] text-[#B9C4B4]">{t.crop}<input className={`${inputStyle} mt-1`} value={cropName} placeholder={t.cropName} onChange={(e) => setCropName(e.target.value)} /></label>
              <label className="text-[13px] text-[#B9C4B4] sm:col-span-2">{t.assign}
                <select className={`${inputStyle} mt-1`} value={draftUnitId} onChange={(e) => setDraftUnitId(e.target.value)}>
                  {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.id} — {unit.name}</option>)}
                </select>
              </label>
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <span className="text-[14px] text-[#B9C4B4]">{t.area}: <b className="font-mono text-[#F5F0E6]">{draft.length >= 3 ? draftArea.toFixed(2) : '—'} {t.hectares}</b> · approx.</span>
                <button disabled={draft.length < 3 || !farmName.trim()} onClick={saveFarm} className="min-h-[46px] rounded-xl bg-[#7BC47F] px-4 font-bold text-[#0F2E22] disabled:cursor-not-allowed disabled:opacity-40">
                  <Check className="me-2 inline h-4 w-4" />{t.save}
                </button>
              </div>
            </div>
          )}
          {!drawing && farms.length === 0 && <div className="space-y-3 border-t border-[#2C5241] p-4"><p className="text-[14px] text-[#B9C4B4]">{t.noFarm}</p><button type="button" onClick={loadDemoFarm} className="min-h-[44px] rounded-xl border border-[#7BC47F]/50 bg-[#1D4933] px-4 text-[14px] font-semibold text-[#F5F0E6]"><Sprout className="me-2 inline h-4 w-4" />{t.loadDemo}</button></div>}
          {farms.length > 0 && (
            <div className="border-t border-[#2C5241] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-bold">{t.saved}</h3>
                {selectedFarm && <button type="button" onClick={removeSelectedFarm} className="min-h-[40px] rounded-lg border border-[#E4572E]/40 px-3 text-[12px] text-[#F3A08B]">{t.removeFarm}</button>}
              </div>
              <div className="flex flex-wrap gap-2">
                {farms.map((farm) => <button key={farm.id} onClick={() => setSelectedFarmId(farm.id)} className={`min-h-[42px] rounded-xl border px-3 text-[14px] ${selectedFarm?.id === farm.id ? 'border-[#E8B93E] bg-[#3D3210]' : 'border-[#2C5241] bg-[#0F2E22]'}`}>{farm.name} · {farm.areaHa.toFixed(2)} {t.hectares}</button>)}
              </div>
              <p className="mt-2 text-[12px] text-[#B9C4B4]">{t.fieldBoundaryNote}</p>
            </div>
          )}
        </section>

        <div className="space-y-4 xl:col-span-5">
          <section className={`${textBox} p-4`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h2 className="text-[19px] font-bold">{t.monitoring}</h2><p className="mt-1 text-[13px] text-[#B9C4B4]">{selectedFarm ? `${selectedFarm.name} · ${selectedFarm.crop}` : t.selectFarm}</p></div>
              {selectedFarm && <span className="rounded-full bg-[#2C5241] px-2.5 py-1 font-mono text-[12px]">{selectedFarm.unitId}</span>}
            </div>
            {selectedUnit ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#E8B93E]/40 bg-[#3D3210]/70 px-2.5 py-1 text-[11px] font-semibold text-[#E8B93E]">{t.demoAssignment}</span>
                  <span className="rounded-full border border-[#2C5241] px-2.5 py-1 text-[11px] text-[#B9C4B4]">{selectedUnit.id}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#2C5241] bg-[#0F2E22]/50 p-3 text-[13px]">
                  <div><span className="block text-[11px] text-[#B9C4B4]">{t.source}</span><b>{selectedUnit.source || '—'}</b></div>
                  <div><span className="block text-[11px] text-[#B9C4B4]">{t.pumpModel}</span><b>{selectedUnit.pump || '—'}</b></div>
                </div>
                <div className="mt-3">
                  <p className="mb-1.5 text-[11px] uppercase tracking-wide text-[#B9C4B4]">{t.capabilities}</p>
                  <div className="flex flex-wrap gap-1.5">{[t.flow, t.volume, t.temp, t.pumpModel, t.signal].map((feature) => <span key={feature} className="rounded-full bg-[#2C5241]/70 px-2.5 py-1 text-[11px] text-[#F5F0E6]">{feature}</span>)}</div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Metric label={t.flow} value={selectedUnit.current.flow_lpm === null ? '—' : `${selectedUnit.current.flow_lpm} L/min`} icon={<Waves className="h-4 w-4" />} />
                  <Metric label={t.volume} value={selectedUnit.today_l === null ? '—' : `${formatNumber(selectedUnit.today_l)} L`} icon={<Sprout className="h-4 w-4" />} />
                  <Metric label={t.temp} value={selectedUnit.current.temp_c === null ? '—' : `${selectedUnit.current.temp_c} °C`} icon={<ActivityMark />} />
                  <Metric label={t.last} value={formatCasablancaDateTime(selectedUnit.current.last_seen, lang)} icon={<Radio className="h-4 w-4" />} />
                </div>
                <p className="mt-2 text-[12px] text-[#B9C4B4]">{t.mappedDataNote}</p>
                <div className="mt-3 rounded-xl border border-[#2C5241] bg-[#0F2E22]/70 p-3">
                  <p className="text-[12px] uppercase tracking-wide text-[#B9C4B4]">{t.signal}</p>
                  {latestSignal ? (
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <div><b style={{ color: getSeverityColor(latestSignal.severity) }}>{SIM_SIGNAL_LABELS[lang][latestSignal.signal]}</b><p className="mt-1 text-[13px] text-[#F5F0E6]">{latestSignal.evidence}</p></div>
                      <button onClick={() => toggleReview(`${latestSignal.unit_id}-${latestSignal.ts}`)} className="min-h-[40px] shrink-0 rounded-lg border border-[#2C5241] px-2.5 text-[12px]">{reviewedSignals.includes(`${latestSignal.unit_id}-${latestSignal.ts}`) ? t.reviewDone : t.reviewed}</button>
                    </div>
                  ) : <p className="mt-1 text-[13px] text-[#B9C4B4]">{t.noSignal}</p>}
                </div>
                <div className="mt-3 rounded-xl border border-[#7BC47F]/30 bg-[#17392B] p-3">
                  <h3 className="text-[14px] font-bold">{t.suggestions}</h3>
                  <p className="mt-1 text-[13px] text-[#B9C4B4]">{latestSignal ? SIM_OPERATOR_SUGGESTIONS[lang][latestSignal.signal] : t.suggestionFallback}</p>
                </div>
              </>
            ) : <p className="mt-4 text-[14px] text-[#B9C4B4]">{t.noFarm}</p>}
          </section>

          <details className={`${textBox} p-4`}>
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#2C5241] p-2 text-[#B9C4B4]"><Power className="h-5 w-5" /></div>
                <div><h2 className="text-[16px] font-bold">{t.commandSummary}</h2><p className="mt-1 text-[12px] text-[#B9C4B4]">{t.commandHelp}</p></div>
              </div>
              <span className="rounded-full border border-[#E8B93E]/40 px-2.5 py-1 text-[10px] font-bold text-[#E8B93E]">SIM</span>
            </summary>
            <div className="mt-4 border-t border-[#2C5241] pt-4">
              <div className="mb-3 rounded-lg bg-[#3D3210]/60 px-3 py-2 text-[12px] text-[#E8B93E]">{t.caution}</div>
              {selectedFarm ? <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <DeviceCard icon={<Power className="h-4 w-4" />} title={t.pump} active={currentState.pump} stateLabel={currentState.pump ? t.on : t.off} buttonLabel={currentState.pump ? t.off : t.on} onToggle={() => issueSimCommand('pump', currentState.pump ? 'OFF' : 'ON', !currentState.pump)} />
                <DeviceCard icon={<Lightbulb className="h-4 w-4" />} title={t.lights} active={currentState.lights} stateLabel={currentState.lights ? t.on : t.off} buttonLabel={currentState.lights ? t.off : t.on} onToggle={() => issueSimCommand('lights', currentState.lights ? 'OFF' : 'ON', !currentState.lights)} />
                <DeviceCard icon={<Camera className="h-4 w-4" />} title={t.camera} active={currentState.camera} stateLabel={currentState.camera ? t.on : t.off} buttonLabel={t.capture} onToggle={() => issueSimCommand('camera', 'capture')} />
                <DeviceCard icon={<Radio className="h-4 w-4" />} title={t.monitor} active={currentState.monitor} stateLabel={currentState.monitor ? t.on : t.off} buttonLabel={t.refresh} onToggle={() => issueSimCommand('monitor', 'refresh')} />
              </div> : <p className="text-[14px] text-[#B9C4B4]">{t.selectFarm}</p>}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-[#B9C4B4]">{t.sent}: {log.length} · local log</span>
                <button type="button" onClick={() => { if (selectedFarm && window.confirm(t.confirmReset)) setStates((all) => ({ ...all, [selectedFarm.unitId]: { pump: false, lights: false, camera: false, monitor: true } })); }} className="min-h-[40px] rounded-lg border border-[#2C5241] px-2.5 text-[12px] text-[#B9C4B4]"><RotateCcw className="me-1 inline h-3.5 w-3.5" />{t.reset}</button>
              </div>
              <div className="mt-4 border-t border-[#2C5241] pt-3">
                <div className="mb-2 flex items-center gap-2"><ClipboardList className="h-4 w-4 text-[#7BC47F]" /><h3 className="text-[14px] font-bold">{t.commandLog}</h3></div>
                {log.length === 0 ? <p className="text-[13px] text-[#B9C4B4]">{t.emptyLog}</p> : <ul className="max-h-52 space-y-2 overflow-y-auto">
                  {log.slice(0, 8).map((entry) => <li key={entry.id} className="flex items-start justify-between gap-3 rounded-lg bg-[#0F2E22]/75 px-3 py-2 text-[13px]"><span><b>{entry.device}</b> · {entry.command} · {entry.unitId}<small className="block text-[#B9C4B4]">{t.sent}</small></span><time className="shrink-0 font-mono text-[11px] text-[#B9C4B4]">{formatCasablancaDateTime(entry.ts, lang)}</time></li>)}
                </ul>}
              </div>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return <div className="min-w-0 rounded-xl border border-[#2C5241] bg-[#0F2E22]/70 p-3"><div className="flex items-center gap-2 text-[12px] text-[#B9C4B4]">{icon}<span>{label}</span></div><b className="mt-1 block truncate font-mono text-[15px] tabular-nums text-[#F5F0E6]">{value}</b></div>;
}

function DeviceCard({ icon, title, active, stateLabel, buttonLabel, onToggle }: { icon: ReactNode; title: string; active: boolean; stateLabel: string; buttonLabel: string; onToggle: () => void }) {
  return <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2C5241] bg-[#0F2E22]/70 p-3"><div className="min-w-0"><div className="flex items-center gap-2 text-[14px] font-semibold">{icon}{title}</div><span className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${active ? 'bg-[#1D4933] text-[#7BC47F]' : 'bg-[#2C5241] text-[#B9C4B4]'}`}>{stateLabel}</span></div><button type="button" onClick={onToggle} aria-label={`${title}: ${buttonLabel}`} className="min-h-[42px] rounded-lg border border-[#496D58] px-3 text-[12px] font-bold hover:bg-[#17392B]">{buttonLabel}</button></div>;
}

function ActivityMark() { return <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#7BC47F]" />; }
