import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, MessageSquare } from 'lucide-react';
import { getEmbeddedUnitSnapshot, getUnit } from '../feedClient';
import { Dictionary } from '../i18n';
import { FleetUnit, Language, SignalItem, UnitDetailResponse } from '../types';
import {
  formatCasablancaDateTime,
  formatCasablancaDayLabel,
  formatCasablancaHourLabel,
  formatCasablancaTime,
  formatNumber,
  getSeverityColor,
  isSameDayInCasablanca,
} from '../utils/format';

interface UnitesViewProps {
  units: FleetUnit[];
  signals: SignalItem[];
  selectedUnitId: string;
  onSelectUnit: (unitId: string) => void;
  lang: Language;
  dict: Dictionary;
}

export function UnitesView({
  units,
  signals,
  selectedUnitId,
  onSelectUnit,
  lang,
  dict,
}: UnitesViewProps) {
  const unit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? units[0],
    [units, selectedUnitId],
  );

  const [detail, setDetail] = useState<UnitDetailResponse | null>(() =>
    unit ? getEmbeddedUnitSnapshot(unit.id) : null,
  );
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (!unit) return;
    let active = true;
    setDetail(getEmbeddedUnitSnapshot(unit.id));
    setLoadingDetail(true);

    getUnit(unit.id)
      .then((res) => {
        if (!active) return;
        setDetail(res.data);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [unit?.id]);

  const unitSignals = useMemo(() => {
    if (!unit) return [];
    return signals
      .filter((s) => s.unit_id === unit.id)
      .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  }, [signals, unit]);

  const latestSignal = unitSignals[0] ?? null;

  const todayHighAlert = useMemo(() => {
    return (
      unitSignals.find(
        (s) =>
          (s.severity === 'critical' || s.severity === 'high') &&
          isSameDayInCasablanca(s.ts),
      ) ?? null
    );
  }, [unitSignals]);

  // Subsample 48h readings for crisp, outdoor-legible line chart (every 30 min = ~96 points)
  const flowSeries = useMemo(() => {
    const raw = detail?.readings ?? [];
    if (raw.length === 0) return [];
    const step = raw.length > 160 ? 6 : Math.max(1, Math.floor(raw.length / 96));
    const sampled = raw.filter((_, idx) => idx % step === 0 || idx === raw.length - 1);
    return sampled.map((r) => ({
      ts: r.ts,
      label: formatCasablancaHourLabel(r.ts),
      fullTime: formatCasablancaDateTime(r.ts, lang),
      flow: r.flow_lpm,
    }));
  }, [detail, lang]);

  const dailySeries = useMemo(() => {
    const map = detail?.daily_l ?? {};
    const keys = Object.keys(map).sort().slice(-7);
    return keys.map((day) => ({
      day,
      label: formatCasablancaDayLabel(day, lang),
      litres: map[day],
    }));
  }, [detail, lang]);

  if (!unit) {
    return (
      <section className="max-w-5xl mx-auto px-4 py-10 text-center text-[#B9C4B4]">
        {dict.unit.noChartData}
      </section>
    );
  }

  const smsText = latestSignal
    ? lang === 'dar'
      ? latestSignal.sms_dar
      : latestSignal.sms_fr
    : '';

  const pumpLabel =
    unit.current.pump === null
      ? dict.missing
      : unit.current.pump
        ? dict.unit.pumpOn
        : dict.unit.pumpOff;

  return (
    <section className="max-w-5xl mx-auto px-4 py-5 space-y-5">
      {/* Unit selector chips */}
      <div className="space-y-2">
        <div className="text-[14px] text-[#B9C4B4] font-medium">
          {dict.unit.selectPrompt}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {units.map((u) => {
            const active = u.id === unit.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onSelectUnit(u.id)}
                className={`min-h-[48px] px-4 rounded-xl border text-[16px] font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F5F0E6] text-[#0F2E22] border-[#F5F0E6]'
                    : 'bg-[#17392B] text-[#F5F0E6] border-[#2C5241] hover:border-[#7BC47F]'
                }`}
              >
                <span className="font-mono text-[14px] opacity-80">{u.id}</span>
                <span>{u.name.split('—')[0].trim()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unit header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#2C5241]">
        <div>
          <h1 className="text-[26px] font-bold text-[#F5F0E6] leading-tight">
            {unit.name}
          </h1>
          <p className="text-[16px] text-[#B9C4B4] mt-1">
            {unit.crop} · {dict.unit.areaLabel}:{' '}
            <span className="font-mono tabular-nums text-[#F5F0E6]">
              {unit.area_ha === null
                ? dict.missing
                : `${formatNumber(unit.area_ha, { maximumFractionDigits: 1 })} ${dict.unit.haUnit}`}
            </span>{' '}
            · {dict.unit.sourceLabel}: {unit.source || dict.missing} ·{' '}
            {dict.unit.pumpModelLabel}: {unit.pump || dict.missing}
          </p>
        </div>
        <div className="text-[15px] font-semibold flex items-center gap-2">
          <span style={{ color: unit.current.online ? '#7BC47F' : '#B9C4B4' }}>
            {unit.current.online ? dict.unit.online : dict.unit.offline}
          </span>
        </div>
      </div>

      {/* Today's critical/high alert banner */}
      {todayHighAlert && (
        <div
          role="alert"
          className="rounded-2xl bg-[#17392B] border-2 px-4 py-4 flex items-start gap-3"
          style={{ borderColor: getSeverityColor(todayHighAlert.severity) }}
        >
          <AlertTriangle
            className="w-6 h-6 shrink-0 mt-0.5"
            style={{ color: getSeverityColor(todayHighAlert.severity) }}
          />
          <div className="space-y-0.5 min-w-0">
            <div
              className="text-[15px] font-semibold"
              style={{ color: getSeverityColor(todayHighAlert.severity) }}
            >
              {dict.unit.alertTodayTitle} · {dict.severityNames[todayHighAlert.severity]}
            </div>
            <div className="text-[19px] font-bold text-[#F5F0E6]">
              {dict.signalNames[todayHighAlert.signal]} —{' '}
              <span className="font-mono tabular-nums">
                {formatCasablancaTime(todayHighAlert.ts, lang)}
              </span>
            </div>
            <p className="text-[16px] text-[#B9C4B4]">{todayHighAlert.evidence}</p>
          </div>
        </div>
      )}

      {/* Primary KPI grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5 rounded-2xl bg-[#17392B] border border-[#2C5241] p-5 flex flex-col justify-between">
          <div className="text-[15px] text-[#B9C4B4] font-medium">
            {dict.unit.todayLitres}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-[44px] sm:text-[50px] font-bold leading-none text-[#F5F0E6]">
              {formatNumber(unit.today_l)}
            </span>
            {unit.today_l !== null && (
              <span className="font-mono text-[20px] text-[#B9C4B4]">
                {dict.unit.litresUnit}
              </span>
            )}
          </div>
          <div className="mt-3 text-[15px] text-[#B9C4B4]">
            {dict.unit.lastSeen}:{' '}
            <span className="font-mono tabular-nums text-[#F5F0E6]">
              {formatCasablancaDateTime(unit.current.last_seen, lang)}
            </span>
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-4 flex flex-col justify-between">
            <div className="text-[14px] text-[#B9C4B4]">{dict.unit.currentFlow}</div>
            <div className="mt-2">
              <div className="font-mono tabular-nums text-[28px] sm:text-[32px] font-bold text-[#F5F0E6] leading-tight">
                {formatNumber(unit.current.flow_lpm, { maximumFractionDigits: 1 })}
              </div>
              <div className="font-mono text-[14px] text-[#B9C4B4]">
                {dict.unit.lpmUnit}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-4 flex flex-col justify-between">
            <div className="text-[14px] text-[#B9C4B4]">{dict.unit.waterTemp}</div>
            <div className="mt-2">
              <div className="font-mono tabular-nums text-[28px] sm:text-[32px] font-bold text-[#F5F0E6] leading-tight">
                {formatNumber(unit.current.temp_c, { maximumFractionDigits: 1 })}
              </div>
              <div className="font-mono text-[14px] text-[#B9C4B4]">
                {dict.unit.tempUnit}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-4 flex flex-col justify-between">
            <div className="text-[14px] text-[#B9C4B4]">{dict.unit.pumpState}</div>
            <div className="mt-2">
              <span
                className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-lg font-mono text-[20px] font-bold border"
                style={{
                  color:
                    unit.current.pump === true
                      ? '#0F2E22'
                      : unit.current.pump === false
                        ? '#F5F0E6'
                        : '#B9C4B4',
                  backgroundColor:
                    unit.current.pump === true
                      ? '#7BC47F'
                      : unit.current.pump === false
                        ? '#0F2E22'
                        : 'transparent',
                  borderColor:
                    unit.current.pump === true
                      ? '#7BC47F'
                      : '#2C5241',
                }}
              >
                {pumpLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 48h Flow Line Chart */}
        <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-5">
          <div className="mb-4">
            <h2 className="text-[19px] font-bold text-[#F5F0E6]">
              {dict.unit.flowChartTitle}
            </h2>
            <p className="text-[14px] text-[#B9C4B4]">
              {dict.unit.flowChartSubtitle}
            </p>
          </div>
          {loadingDetail && flowSeries.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-[#B9C4B4]">
              {dict.unit.loadingChart}
            </div>
          ) : flowSeries.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-[#B9C4B4]">
              {dict.unit.noChartData}
            </div>
          ) : (
            <div className="h-[240px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={flowSeries} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                  <CartesianGrid stroke="#2C5241" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#B9C4B4"
                    tick={{ fill: '#B9C4B4', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                    minTickGap={34}
                  />
                  <YAxis
                    stroke="#B9C4B4"
                    tick={{ fill: '#B9C4B4', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                    width={46}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F2E22',
                      border: '1px solid #2C5241',
                      borderRadius: '10px',
                      color: '#F5F0E6',
                      fontSize: '14px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullTime ?? ''
                    }
                    formatter={(value) => [
                      value === null || value === undefined
                        ? dict.missing
                        : `${formatNumber(Number(value), { maximumFractionDigits: 1 })} ${dict.unit.lpmUnit}`,
                      dict.unit.currentFlow,
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="flow"
                    stroke="#7BC47F"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 7-Day Daily Litres Bar Chart */}
        <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-5">
          <div className="mb-4">
            <h2 className="text-[19px] font-bold text-[#F5F0E6]">
              {dict.unit.dailyChartTitle}
            </h2>
            <p className="text-[14px] text-[#B9C4B4]">
              {dict.unit.dailyChartSubtitle}
            </p>
          </div>
          {dailySeries.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-[#B9C4B4]">
              {dict.unit.noChartData}
            </div>
          ) : (
            <div className="h-[240px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySeries} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid stroke="#2C5241" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#B9C4B4"
                    tick={{ fill: '#B9C4B4', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  />
                  <YAxis
                    stroke="#B9C4B4"
                    tick={{ fill: '#B9C4B4', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                    width={54}
                    tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F2E22',
                      border: '1px solid #2C5241',
                      borderRadius: '10px',
                      color: '#F5F0E6',
                      fontSize: '14px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                    formatter={(value) => [
                      `${formatNumber(Number(value))} ${dict.unit.litresUnit}`,
                      dict.unit.todayLitres,
                    ]}
                  />
                  <Bar
                    dataKey="litres"
                    fill="#E8B93E"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Dernier signal + SMS preview */}
      <div className="rounded-2xl bg-[#17392B] border border-[#2C5241] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C5241] pb-3">
          <h2 className="text-[19px] font-bold text-[#F5F0E6]">
            {dict.unit.latestSignalTitle}
          </h2>
          {latestSignal && (
            <div className="flex items-center gap-3 text-[15px]">
              <span
                className="font-semibold"
                style={{ color: getSeverityColor(latestSignal.severity) }}
              >
                {dict.severityNames[latestSignal.severity]}
              </span>
              <span className="font-mono tabular-nums text-[#B9C4B4]">
                {formatCasablancaDateTime(latestSignal.ts, lang)}
              </span>
            </div>
          )}
        </div>

        {latestSignal ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-[22px] font-bold text-[#F5F0E6]">
                {dict.signalNames[latestSignal.signal]}
              </div>
              <div>
                <div className="text-[14px] text-[#B9C4B4] font-medium">
                  {dict.unit.evidenceLabel}
                </div>
                <p className="text-[17px] text-[#F5F0E6] mt-0.5">
                  {latestSignal.evidence}
                </p>
              </div>
              <div>
                <div className="text-[14px] text-[#B9C4B4] font-medium">
                  {dict.unit.actionLabel}
                </div>
                <p className="text-[17px] text-[#7BC47F] font-medium mt-0.5">
                  {latestSignal.action}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#0F2E22] border border-[#2C5241] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2 text-[14px] text-[#B9C4B4]">
                <span className="flex items-center gap-1.5 font-medium">
                  <MessageSquare className="w-4 h-4 text-[#7BC47F]" />
                  <span>{dict.unit.smsPreviewTitle}</span>
                </span>
                <span className="font-mono text-[13px] text-[#F5F0E6]">
                  {lang === 'dar' ? dict.unit.smsLangTagDar : dict.unit.smsLangTagFr}
                </span>
              </div>
              <p
                dir="ltr"
                className="text-[16px] leading-relaxed text-[#F5F0E6] font-mono bg-[#17392B]/60 rounded-lg p-3 border border-[#2C5241]"
              >
                {smsText}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-[17px] text-[#B9C4B4]">{dict.unit.noSignalRecorded}</p>
        )}
      </div>
    </section>
  );
}
