import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Command, Map as MapIcon, ShieldCheck } from 'lucide-react';
import {
  getFleet,
  getInitialSnapshot,
  getMeta,
  getSignals,
} from './feedClient';
import {
  DICTIONARIES,
  readStoredLanguage,
  storeLanguage,
} from './i18n';
import {
  FeedMeta,
  FeedSource,
  FarmArea,
  FleetUnit,
  Language,
  SignalItem,
  TabId,
} from './types';
import { formatCasablancaDateTime } from './utils/format';
import { AdminView } from './views/AdminView';
import { CarteView } from './views/CarteView';
import { UnitesView } from './views/UnitesView';
import { SimulationView } from './views/SimulationView';

const POLL_INTERVAL_MS = 30_000;
const LANGUAGES: Language[] = ['fr', 'ar', 'dar'];

export default function App() {
  const initial = useMemo(() => getInitialSnapshot(), []);

  const [lang, setLang] = useState<Language>(() => readStoredLanguage());
  const [activeTab, setActiveTab] = useState<TabId>('carte');
  const [meta, setMeta] = useState<FeedMeta>(initial.meta);
  const [units, setUnits] = useState<FleetUnit[]>(initial.fleet.units);
  const [signals, setSignals] = useState<SignalItem[]>(initial.signals.signals);
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initial.fleet.units[0]?.id ?? 'FN-001',
  );
  const [farmAreas, setFarmAreas] = useState<FarmArea[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('fn-sim-farms-v1') ?? '[]') as FarmArea[];
    } catch {
      return [];
    }
  });
  const [feedSource, setFeedSource] = useState<FeedSource>(initial.source);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [lastRefreshedMs, setLastRefreshedMs] = useState<number>(Date.now());
  const [secondsAgo, setSecondsAgo] = useState<number>(0);

  const inFlightRef = useRef(false);
  const dict = DICTIONARIES[lang];

  // Sync document direction & language on change and persist to localStorage
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang === 'ar' ? 'ar' : 'fr';
    storeLanguage(lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('fn-sim-farms-v1', JSON.stringify(farmAreas));
  }, [farmAreas]);

  // Poll fleet.json + signals.json every 30s; pause when tab is hidden
  const refreshFeed = useCallback(async (includeMeta = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const promises = [getFleet(), getSignals()] as const;
      const [fleetRes, signalsRes] = await Promise.all(promises);
      setUnits(fleetRes.data.units);
      setSignals(signalsRes.data.signals);
      setFeedSource(fleetRes.source);
      setFetchFailed(false);
      setLastRefreshedMs(Date.now());
      setSecondsAgo(0);

      setSelectedUnitId((prev) =>
        fleetRes.data.units.some((u) => u.id === prev)
          ? prev
          : fleetRes.data.units[0]?.id ?? prev,
      );

      if (includeMeta) {
        const metaRes = await getMeta();
        setMeta(metaRes.data);
      }
    } catch {
      // Keep last valid data on failure and surface offline banner
      setFetchFailed(true);
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    // Non-blocking initial refresh
    void refreshFeed(true);

    let timer: number | null = null;

    const startPolling = () => {
      if (timer !== null) return;
      timer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void refreshFeed(false);
        }
      }, POLL_INTERVAL_MS);
    };

    const stopPolling = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshFeed(false);
        startPolling();
      } else {
        stopPolling();
      }
    };

    if (document.visibilityState === 'visible') {
      startPolling();
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshFeed]);

  // Tick the "actualisé il y a Xs" line smoothly every second
  useEffect(() => {
    const id = window.setInterval(() => {
      const elapsed = Math.max(0, Math.floor((Date.now() - lastRefreshedMs) / 1000));
      setSecondsAgo(elapsed);
    }, 1000);
    return () => window.clearInterval(id);
  }, [lastRefreshedMs]);

  const handleJumpToUnit = useCallback((unitId: string) => {
    setSelectedUnitId(unitId);
    setActiveTab('unites');
  }, []);

  const handleSaveFarm = useCallback((farm: FarmArea) => {
    setFarmAreas((current) => [...current, farm]);
  }, []);

  const handleRemoveFarm = useCallback((farmId: string) => {
    setFarmAreas((current) => current.filter((farm) => farm.id !== farmId));
  }, []);

  const freshnessLabel =
    secondsAgo < 2 ? dict.justNow : dict.refreshedAgo(secondsAgo);

  const showOfflineBanner = fetchFailed;
  const showEmbeddedBanner = !fetchFailed && feedSource === 'embedded';

  return (
    <div className="min-h-dvh flex flex-col bg-[#0F2E22] text-[#F5F0E6]">
      {/* Compact sticky top header */}
      <header className="sticky top-0 z-50 bg-[#0F2E22]/96 backdrop-blur-md border-b border-[#2C5241]">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('carte')}
            className="text-[20px] font-bold tracking-tight text-[#F5F0E6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {dict.appName}
          </button>

          {/* Language toggle: FR / AR / DAR */}
          <div
            role="group"
            aria-label="Language"
            className="flex items-center p-1 rounded-xl bg-[#17392B] border border-[#2C5241] shrink-0"
          >
            {LANGUAGES.map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`min-h-[36px] min-w-[44px] px-2.5 rounded-lg text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F5F0E6] text-[#0F2E22]'
                      : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
                  }`}
                >
                  {dict.langLabel[code]}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Persistent demo notice + freshness strip */}
      <div className="bg-[#17392B] border-b border-[#2C5241] px-3 sm:px-4 py-1.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] sm:text-[14px]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="font-semibold text-[#E8B93E]">
              {dict.demoBadge}
            </span>
            {showOfflineBanner && (
              <>
                <span aria-hidden="true" className="text-[#2C5241]">
                  ·
                </span>
                <span className="font-semibold text-[#E4572E]">
                  {dict.offlineBanner}
                </span>
              </>
            )}
            {showEmbeddedBanner && (
              <>
                <span aria-hidden="true" className="text-[#2C5241]">
                  ·
                </span>
                <span className="text-[#B9C4B4]">
                  {dict.embeddedBanner}
                </span>
              </>
            )}
          </div>
          <div className="text-[#B9C4B4] flex flex-wrap items-center gap-x-2">
            <span>
              {dict.feedUpdatedAt}:{' '}
              <span className="font-mono tabular-nums text-[#F5F0E6]">
                {formatCasablancaDateTime(meta.generated_at, lang)}
              </span>
            </span>
            <span aria-hidden="true" className="text-[#2C5241]">
              ·
            </span>
            <span className="font-mono tabular-nums">{freshnessLabel}</span>
          </div>
        </div>
      </div>

      {/* Main view area */}
      <main className="flex-1 pb-[76px]">
        {activeTab === 'carte' && (
          <CarteView
            units={units}
            signals={signals}
            farmAreas={farmAreas}
            lang={lang}
            dict={dict}
            onSelectUnit={handleJumpToUnit}
          />
        )}
        {activeTab === 'unites' && (
          <UnitesView
            units={units}
            signals={signals}
            selectedUnitId={selectedUnitId}
            onSelectUnit={setSelectedUnitId}
            lang={lang}
            dict={dict}
          />
        )}
        {activeTab === 'admin' && (
          <AdminView
            units={units}
            signals={signals}
            lang={lang}
            dict={dict}
            onSelectUnit={handleJumpToUnit}
          />
        )}
        {activeTab === 'simulation' && (
          <SimulationView
            units={units}
            signals={signals}
            farms={farmAreas}
            onSaveFarm={handleSaveFarm}
            onRemoveFarm={handleRemoveFarm}
            lang={lang}
          />
        )}
      </main>

      {/* Fixed bottom tab bar (4 tabs, >=48px tap targets) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 inset-x-0 z-50 bg-[#0F2E22]/96 backdrop-blur-md border-t border-[#2C5241] pb-safe"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-4 h-[64px]">
          <button
            type="button"
            onClick={() => setActiveTab('carte')}
            aria-current={activeTab === 'carte' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[13px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'carte'
                ? 'text-[#7BC47F]'
                : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
            }`}
          >
            <MapIcon className="w-5 h-5" />
            <span className="whitespace-nowrap">{dict.nav.carte}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('unites')}
            aria-current={activeTab === 'unites' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[13px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'unites'
                ? 'text-[#7BC47F]'
                : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
            }`}
          >
            <Activity className="w-5 h-5" />
            <span className="whitespace-nowrap">{dict.nav.unites}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            aria-current={activeTab === 'admin' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[13px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'admin'
                ? 'text-[#7BC47F]'
                : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
            <span className="whitespace-nowrap">{dict.nav.admin}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('simulation')}
            aria-current={activeTab === 'simulation' ? 'page' : undefined}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[13px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'simulation'
                ? 'text-[#E8B93E]'
                : 'text-[#B9C4B4] hover:text-[#F5F0E6]'
            }`}
          >
            <Command className="w-5 h-5" />
            <span className="whitespace-nowrap">{dict.nav.simulation}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
