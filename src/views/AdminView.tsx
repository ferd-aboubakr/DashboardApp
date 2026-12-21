import { useMemo, useState } from 'react';
import { Dictionary } from '../i18n';
import { FleetUnit, Language, SeverityLevel, SignalItem } from '../types';
import {
  formatCasablancaDateTime,
  formatNumber,
  getSeverityColor,
} from '../utils/format';

interface AdminViewProps {
  units: FleetUnit[];
  signals: SignalItem[];
  lang: Language;
  dict: Dictionary;
  onSelectUnit: (unitId: string) => void;
}

type SeverityFilter = 'all' | SeverityLevel;

const SEVERITY_OPTIONS: SeverityFilter[] = ['all', 'critical', 'high', 'medium', 'low'];

export function AdminView({
  units,
  signals,
  lang,
  dict,
  onSelectUnit,
}: AdminViewProps) {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');

  const onlineCount = useMemo(
    () => units.filter((u) => u.current.online).length,
    [units],
  );

  const totalTodayLitres = useMemo(() => {
    const valid = units.filter((u) => u.today_l !== null);
    if (valid.length === 0) return null;
    return valid.reduce((sum, u) => sum + (u.today_l ?? 0), 0);
  }, [units]);

  const latest30Signals = useMemo(() => {
    return [...signals]
      .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
      .slice(0, 30);
  }, [signals]);

  const filteredSignals = useMemo(() => {
    if (severityFilter === 'all') return latest30Signals;
    return latest30Signals.filter((s) => s.severity === severityFilter);
  }, [latest30Signals, severityFilter]);

  return (
    <section className="max-w-7xl mx-auto px-4 py-5 space-y-5">
      {/* Fleet summary line */}
      <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[14px] text-[#B9C4B4] font-medium">
            {dict.admin.fleetSummaryTitle}
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <span className="font-mono tabular-nums text-[26px] font-bold text-[#7BC47F]">
              {dict.admin.onlineCount(onlineCount, units.length)}
            </span>
            <span className="text-[18px] text-[#F5F0E6]">
              {dict.admin.totalLitresToday}:{' '}
              <span className="font-mono tabular-nums font-bold">
                {totalTodayLitres === null
                  ? dict.missing
                  : `${formatNumber(totalTodayLitres)} ${dict.unit.litresUnit}`}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Responsive two-column layout at >= 900px */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-12 gap-5 items-start">
        {/* Units table */}
        <div className="min-[900px]:col-span-6 rounded-2xl bg-[#17392B] border border-[#2C5241] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2C5241]">
            <h1 className="text-[20px] font-bold text-[#F5F0E6]">
              {dict.admin.unitsTableTitle}
            </h1>
            <p className="text-[14px] text-[#B9C4B4] mt-0.5">
              {dict.admin.tableHint}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[#2C5241] text-[13px] text-[#B9C4B4] font-medium">
                  <th className="py-3 px-4 text-start whitespace-nowrap">{dict.admin.colId}</th>
                  <th className="py-3 px-3 text-start">{dict.admin.colName}</th>
                  <th className="py-3 px-3 text-start whitespace-nowrap">{dict.admin.colStatus}</th>
                  <th className="py-3 px-3 text-end whitespace-nowrap">{dict.admin.colTodayL}</th>
                  <th className="py-3 px-3 text-end whitespace-nowrap">{dict.admin.colAlerts24h}</th>
                  <th className="py-3 px-4 text-end whitespace-nowrap">{dict.admin.colLastSeen}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2C5241]">
                {units.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => onSelectUnit(u.id)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectUnit(u.id);
                      }
                    }}
                    className="min-h-[56px] hover:bg-[#1f4938] active:bg-[#245340] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-mono text-[15px] text-[#B9C4B4] whitespace-nowrap">
                      {u.id}
                    </td>
                    <td className="py-3.5 px-3 text-[16px] font-semibold text-[#F5F0E6]">
                      {u.name}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className="inline-block px-2.5 py-1 rounded-md text-[13px] font-semibold"
                        style={{
                          color: u.current.online ? '#0F2E22' : '#F5F0E6',
                          backgroundColor: u.current.online ? '#7BC47F' : '#2C5241',
                        }}
                      >
                        {u.current.online ? dict.unit.online : dict.unit.offline}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-end font-mono tabular-nums text-[15px] text-[#F5F0E6] whitespace-nowrap">
                      {u.today_l === null ? dict.missing : `${formatNumber(u.today_l)} ${dict.unit.litresUnit}`}
                    </td>
                    <td
                      className="py-3.5 px-3 text-end font-mono tabular-nums text-[15px] font-bold whitespace-nowrap"
                      style={{
                        color: u.alerts_24h > 0 ? '#E4572E' : '#B9C4B4',
                      }}
                    >
                      {formatNumber(u.alerts_24h)}
                    </td>
                    <td className="py-3.5 px-4 text-end font-mono tabular-nums text-[14px] text-[#B9C4B4] whitespace-nowrap">
                      {formatCasablancaDateTime(u.current.last_seen, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signals log (latest 30) with severity filters */}
        <div className="min-[900px]:col-span-6 rounded-2xl bg-[#17392B] border border-[#2C5241] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#2C5241] space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[20px] font-bold text-[#F5F0E6]">
                {dict.admin.signalsLogTitle}
              </h2>
              <span className="text-[14px] text-[#B9C4B4]">
                {dict.admin.signalsLogSubtitle}
              </span>
            </div>

            {/* Interactive severity filters */}
            <div
              role="group"
              aria-label="Severity filter"
              className="flex flex-wrap gap-2"
            >
              {SEVERITY_OPTIONS.map((opt) => {
                const active = severityFilter === opt;
                const label =
                  opt === 'all' ? dict.admin.filterAll : dict.severityNames[opt];
                const accent = opt === 'all' ? '#F5F0E6' : getSeverityColor(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSeverityFilter(opt)}
                    className={`min-h-[40px] px-3.5 rounded-lg border text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-[#0F2E22]'
                        : 'bg-[#0F2E22] text-[#F5F0E6] border-[#2C5241] hover:border-[#B9C4B4]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: accent, borderColor: accent }
                        : undefined
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredSignals.length === 0 ? (
            <div className="px-5 py-10 text-center text-[16px] text-[#B9C4B4]">
              {dict.admin.noSignalsMatching}
            </div>
          ) : (
            <ul className="divide-y divide-[#2C5241] max-h-[620px] overflow-y-auto">
              {filteredSignals.map((sig, idx) => (
                <li
                  key={`${sig.unit_id}-${sig.ts}-${idx}`}
                  className="px-5 py-4 space-y-1.5 hover:bg-[#1c4434] transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[15px]">
                      <span className="font-mono tabular-nums text-[#B9C4B4]">
                        {formatCasablancaDateTime(sig.ts, lang)}
                      </span>
                      <span aria-hidden="true" className="text-[#2C5241]">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectUnit(sig.unit_id)}
                        className="font-mono font-semibold text-[#F5F0E6] underline decoration-[#2C5241] hover:decoration-[#7BC47F] cursor-pointer"
                      >
                        {sig.unit_id}
                      </button>
                      <span aria-hidden="true" className="text-[#2C5241]">
                        ·
                      </span>
                      <span className="font-semibold text-[#F5F0E6]">
                        {dict.signalNames[sig.signal]}
                      </span>
                    </div>
                    <span
                      className="text-[14px] font-bold"
                      style={{ color: getSeverityColor(sig.severity) }}
                    >
                      {dict.severityNames[sig.severity]}
                    </span>
                  </div>
                  <p className="text-[15px] text-[#B9C4B4] leading-snug">
                    <span className="text-[#F5F0E6]">{sig.evidence}</span>{' '}
                    <span className="text-[#7BC47F] font-medium">→ {sig.action}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
