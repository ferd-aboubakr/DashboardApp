import { Language, SeverityLevel, SignalType } from './types';

export interface Dictionary {
  appName: string;
  demoBadge: string;
  offlineBanner: string;
  embeddedBanner: string;
  feedUpdatedAt: string;
  refreshedAgo: (seconds: number) => string;
  justNow: string;
  nav: {
    carte: string;
    unites: string;
    admin: string;
    simulation: string;
  };
  langLabel: Record<Language, string>;
  map: {
    layerOsm: string;
    layerSatellite: string;
    myPosition: string;
    locating: string;
    geoDenied: string;
    geoUnavailable: string;
    distancesTitle: string;
    kmUnit: string;
    viewUnit: string;
    legendTitle: string;
    legendOk: string;
    legendWarn: string;
    legendCritical: string;
    legendOffline: string;
    noSignal: string;
    popupCrop: string;
    popupToday: string;
    popupFlow: string;
    popupPump: string;
    popupLastSeen: string;
    popupLatestSignal: string;
    recenterHint: string;
  };
  unit: {
    selectPrompt: string;
    todayLitres: string;
    currentFlow: string;
    waterTemp: string;
    pumpState: string;
    lastSeen: string;
    pumpOn: string;
    pumpOff: string;
    online: string;
    offline: string;
    areaLabel: string;
    sourceLabel: string;
    pumpModelLabel: string;
    alertTodayTitle: string;
    flowChartTitle: string;
    flowChartSubtitle: string;
    dailyChartTitle: string;
    dailyChartSubtitle: string;
    latestSignalTitle: string;
    evidenceLabel: string;
    actionLabel: string;
    smsPreviewTitle: string;
    smsLangTagFr: string;
    smsLangTagDar: string;
    noSignalRecorded: string;
    loadingChart: string;
    noChartData: string;
    litresUnit: string;
    lpmUnit: string;
    tempUnit: string;
    haUnit: string;
  };
  admin: {
    fleetSummaryTitle: string;
    onlineCount: (online: number, total: number) => string;
    totalLitresToday: string;
    unitsTableTitle: string;
    tableHint: string;
    colId: string;
    colName: string;
    colStatus: string;
    colTodayL: string;
    colAlerts24h: string;
    colLastSeen: string;
    signalsLogTitle: string;
    signalsLogSubtitle: string;
    filterAll: string;
    noSignalsMatching: string;
    colTime: string;
    colUnit: string;
    colSignal: string;
    colSeverity: string;
    colDetails: string;
  };
  signalNames: Record<SignalType, string>;
  severityNames: Record<SeverityLevel, string>;
  missing: string;
}

export const DICTIONARIES: Record<Language, Dictionary> = {
  fr: {
    appName: 'FieldNode',
    demoBadge: 'Données démo — synthétiques',
    offlineBanner: 'hors ligne (démo) — dernières données affichées',
    embeddedBanner: 'exemple intégré — flux distant inaccessible',
    feedUpdatedAt: 'Flux généré',
    refreshedAgo: (s) => `actualisé il y a ${s}s`,
    justNow: 'actualisé à l’instant',
    nav: {
      carte: 'Carte',
      unites: 'Unités',
      admin: 'Admin',
      simulation: 'Sim Lab',
    },
    langLabel: {
      fr: 'FR',
      ar: 'عربي',
      dar: 'DAR',
    },
    map: {
      layerOsm: 'Carte',
      layerSatellite: 'Satellite',
      myPosition: 'Ma position',
      locating: 'Localisation...',
      geoDenied: 'Position refusée. La carte reste centrée sur l’Oriental.',
      geoUnavailable: 'Géolocalisation indisponible sur cet appareil.',
      distancesTitle: 'Distances depuis votre position',
      kmUnit: 'km',
      viewUnit: 'Ouvrir la fiche',
      legendTitle: 'État des unités',
      legendOk: 'En ligne, normal',
      legendWarn: 'Signal moyen/bas <24 h',
      legendCritical: 'Critique/haut <24 h',
      legendOffline: 'Hors ligne',
      noSignal: 'Aucun signal récent',
      popupCrop: 'Culture',
      popupToday: 'Volume du jour',
      popupFlow: 'Débit',
      popupPump: 'Pompe',
      popupLastSeen: 'Dernier relevé',
      popupLatestSignal: 'Dernier signal',
      recenterHint: 'Touchez une ferme pour recentrer',
    },
    unit: {
      selectPrompt: 'Choisir une unité',
      todayLitres: 'Volume aujourd’hui',
      currentFlow: 'Débit actuel',
      waterTemp: 'Température eau',
      pumpState: 'État pompe',
      lastSeen: 'Dernier relevé',
      pumpOn: 'ON',
      pumpOff: 'OFF',
      online: 'En ligne',
      offline: 'Hors ligne',
      areaLabel: 'Surface',
      sourceLabel: 'Source',
      pumpModelLabel: 'Pompe',
      alertTodayTitle: 'Alerte du jour',
      flowChartTitle: 'Débit sur 48 h',
      flowChartSubtitle: 'L/min — relevés toutes les 5 min',
      dailyChartTitle: 'Volumes journaliers (7 jours)',
      dailyChartSubtitle: 'Litres pompés par jour',
      latestSignalTitle: 'Dernier signal',
      evidenceLabel: 'Constat',
      actionLabel: 'Action',
      smsPreviewTitle: 'Aperçu SMS',
      smsLangTagFr: 'SMS FR',
      smsLangTagDar: 'SMS DAR',
      noSignalRecorded: 'Aucun signal enregistré pour cette unité.',
      loadingChart: 'Chargement des relevés...',
      noChartData: 'Aucune donnée disponible.',
      litresUnit: 'L',
      lpmUnit: 'L/min',
      tempUnit: '°C',
      haUnit: 'ha',
    },
    admin: {
      fleetSummaryTitle: 'Synthèse du parc',
      onlineCount: (online, total) => `${online}/${total} en ligne`,
      totalLitresToday: 'Total aujourd’hui',
      unitsTableTitle: 'Unités installées',
      tableHint: 'Touchez une ligne pour ouvrir la vue unité',
      colId: 'ID',
      colName: 'Nom',
      colStatus: 'État',
      colTodayL: 'Aujourd’hui',
      colAlerts24h: 'Alertes 24 h',
      colLastSeen: 'Dernier relevé',
      signalsLogTitle: 'Journal des signaux',
      signalsLogSubtitle: '30 derniers événements',
      filterAll: 'Tous',
      noSignalsMatching: 'Aucun signal pour ce filtre.',
      colTime: 'Heure',
      colUnit: 'Unité',
      colSignal: 'Signal',
      colSeverity: 'Gravité',
      colDetails: 'Constat → Action',
    },
    signalNames: {
      dry_run: 'Marche à sec',
      dry_run_risk: 'Risque marche à sec',
      leak: 'Fuite possible',
      frost: 'Risque de gel',
      heat: 'Forte chaleur',
      offline: 'Hors ligne',
    },
    severityNames: {
      critical: 'Critique',
      high: 'Haut',
      medium: 'Moyen',
      low: 'Bas',
    },
    missing: '—',
  },
  ar: {
    appName: 'FieldNode',
    demoBadge: 'بيانات تجريبية — اصطناعية',
    offlineBanner: 'دون اتصال (تجريبي) — عرض آخر البيانات',
    embeddedBanner: 'مثال مدمج — تعذر الوصول إلى البث الخارجي',
    feedUpdatedAt: 'تاريخ البث',
    refreshedAgo: (s) => `تم التحديث منذ ${s} ث`,
    justNow: 'تم التحديث الآن',
    nav: {
      carte: 'الخريطة',
      unites: 'الوحدات',
      admin: 'الإدارة',
      simulation: 'محاكاة',
    },
    langLabel: {
      fr: 'FR',
      ar: 'عربي',
      dar: 'DAR',
    },
    map: {
      layerOsm: 'خريطة',
      layerSatellite: 'أقمار اصطناعية',
      myPosition: 'موقعي',
      locating: 'جاري تحديد الموقع...',
      geoDenied: 'تم رفض الموقع. تبقى الخريطة على جهة الشرق.',
      geoUnavailable: 'تحديد الموقع غير متوفر على هذا الجهاز.',
      distancesTitle: 'المسافات من موقعك',
      kmUnit: 'كم',
      viewUnit: 'فتح الوحدة',
      legendTitle: 'حالة الوحدات',
      legendOk: 'متصل، عادي',
      legendWarn: 'تنبيه متوسط/منخفض <24 س',
      legendCritical: 'حرج/عالي <24 س',
      legendOffline: 'غير متصل',
      noSignal: 'لا توجد إشارة حديثة',
      popupCrop: 'المحصول',
      popupToday: 'كمية اليوم',
      popupFlow: 'الصبيب',
      popupPump: 'المضخة',
      popupLastSeen: 'آخر قراءة',
      popupLatestSignal: 'آخر تنبيه',
      recenterHint: 'اضغط على الضيعة للتركيز عليها',
    },
    unit: {
      selectPrompt: 'اختر وحدة',
      todayLitres: 'كمية اليوم',
      currentFlow: 'الصبيب الحالي',
      waterTemp: 'حرارة الماء',
      pumpState: 'حالة المضخة',
      lastSeen: 'آخر قراءة',
      pumpOn: 'ON',
      pumpOff: 'OFF',
      online: 'متصل',
      offline: 'غير متصل',
      areaLabel: 'المساحة',
      sourceLabel: 'المصدر',
      pumpModelLabel: 'المضخة',
      alertTodayTitle: 'تنبيه اليوم',
      flowChartTitle: 'الصبيب خلال 48 ساعة',
      flowChartSubtitle: 'لتر/دقيقة — قراءة كل 5 دقائق',
      dailyChartTitle: 'الكميات اليومية (7 أيام)',
      dailyChartSubtitle: 'لترات الماء يوميا',
      latestSignalTitle: 'آخر إشارة',
      evidenceLabel: 'الملاحظة',
      actionLabel: 'الإجراء',
      smsPreviewTitle: 'معاينة رسالة SMS',
      smsLangTagFr: 'SMS FR',
      smsLangTagDar: 'SMS DAR',
      noSignalRecorded: 'لا توجد إشارات مسجلة لهذه الوحدة.',
      loadingChart: 'جاري تحميل القراءات...',
      noChartData: 'لا توجد بيانات متاحة.',
      litresUnit: 'L',
      lpmUnit: 'L/min',
      tempUnit: '°C',
      haUnit: 'ha',
    },
    admin: {
      fleetSummaryTitle: 'ملخص الأسطول',
      onlineCount: (online, total) => `${online}/${total} متصل`,
      totalLitresToday: 'مجموع اليوم',
      unitsTableTitle: 'الوحدات المثبتة',
      tableHint: 'اضغط على صف لفتح تفاصيل الوحدة',
      colId: 'المعرف',
      colName: 'الاسم',
      colStatus: 'الحالة',
      colTodayL: 'اليوم',
      colAlerts24h: 'تنبيهات 24 س',
      colLastSeen: 'آخر قراءة',
      signalsLogTitle: 'سجل الإشارات',
      signalsLogSubtitle: 'آخر 30 حدثا',
      filterAll: 'الكل',
      noSignalsMatching: 'لا توجد إشارات مطابقة لهذا الفلتر.',
      colTime: 'الوقت',
      colUnit: 'الوحدة',
      colSignal: 'الإشارة',
      colSeverity: 'الخطورة',
      colDetails: 'الملاحظة ← الإجراء',
    },
    signalNames: {
      dry_run: 'عمل بدون ماء',
      dry_run_risk: 'خطر عمل بدون ماء',
      leak: 'تسرب محتمل',
      frost: 'خطر الصقيع',
      heat: 'حرارة مرتفعة',
      offline: 'غير متصل',
    },
    severityNames: {
      critical: 'حرج',
      high: 'عالي',
      medium: 'متوسط',
      low: 'منخفض',
    },
    missing: '—',
  },
  dar: {
    appName: 'FieldNode',
    demoBadge: 'Data démo — machi 7a9i9iya',
    offlineBanner: 'Hors ligne (démo) — akhir data li 3andna',
    embeddedBanner: 'Mital mdakhel — ma qdernach njiibo l-feed',
    feedUpdatedAt: 'L-feed tssawb f',
    refreshedAgo: (s) => `t7addet qbel ${s}s`,
    justNow: 't7addet daba',
    nav: {
      carte: 'Khariṭa',
      unites: 'L-Wa7dat',
      admin: 'Admin',
      simulation: 'Sim Lab',
    },
    langLabel: {
      fr: 'FR',
      ar: 'عربي',
      dar: 'DAR',
    },
    map: {
      layerOsm: 'Khariṭa',
      layerSatellite: 'Satellite',
      myPosition: 'Blasti',
      locating: 'Kanqelleb 3la blastek...',
      geoDenied: 'L-blasa mrefouda. L-khariṭa baqya 3la Charq.',
      geoUnavailable: 'GPS ma kaynch f had t-tilifoun.',
      distancesTitle: 'L-masafa men blastek',
      kmUnit: 'km',
      viewUnit: 'Chouf l-wa7da',
      legendTitle: '7alat l-wa7dat',
      legendOk: 'Mettasel, mzyan',
      legendWarn: 'Tanbih mtawasset <24h',
      legendCritical: 'Khatir <24h',
      legendOffline: 'Ma mettaselch',
      noSignal: 'Ma kayn 7ta signal jdid',
      popupCrop: 'L-ghalla',
      popupToday: 'L-ma dyal lyoum',
      popupFlow: 'S-sabib',
      popupPump: 'L-pompa',
      popupLastSeen: 'Akhir qiraya',
      popupLatestSignal: 'Akhir signal',
      recenterHint: 'Work 3la firma bach t-tcentri 3liha',
    },
    unit: {
      selectPrompt: 'Khtar wa7da',
      todayLitres: 'L-ma lyoum',
      currentFlow: 'S-sabib daba',
      waterTemp: '7ararat l-ma',
      pumpState: '7alat l-pompa',
      lastSeen: 'Akhir qiraya',
      pumpOn: 'ON',
      pumpOff: 'OFF',
      online: 'Mettasel',
      offline: 'Tafi',
      areaLabel: 'L-misa7a',
      sourceLabel: 'L-masdar',
      pumpModelLabel: 'L-pompa',
      alertTodayTitle: 'Tanbih dyal lyoum',
      flowChartTitle: 'S-sabib f 48 sa3a',
      flowChartSubtitle: 'L/min — qiraya kol 5 dqiqa',
      dailyChartTitle: 'L-ma kol nhar (7 iyam)',
      dailyChartSubtitle: 'Litres f kol nhar',
      latestSignalTitle: 'Akhir signal',
      evidenceLabel: 'Chno ban',
      actionLabel: 'Chno khass ytdar',
      smsPreviewTitle: 'Chkel dyal SMS',
      smsLangTagFr: 'SMS FR',
      smsLangTagDar: 'SMS DAR',
      noSignalRecorded: 'Ma kayn 7ta signal l had l-wa7da.',
      loadingChart: 'Kan7ammlo l-qirayat...',
      noChartData: 'Ma kaynach data.',
      litresUnit: 'L',
      lpmUnit: 'L/min',
      tempUnit: '°C',
      haUnit: 'ha',
    },
    admin: {
      fleetSummaryTitle: 'Moulakhass l-parc',
      onlineCount: (online, total) => `${online}/${total} mettasel`,
      totalLitresToday: 'L-majmou3 lyoum',
      unitsTableTitle: 'L-wa7dat li mraqqbin',
      tableHint: 'Work 3la satr bach tchouf t-tafassil',
      colId: 'ID',
      colName: 'S-smiya',
      colStatus: 'L-7ala',
      colTodayL: 'Lyoum',
      colAlerts24h: 'Tanbihat 24h',
      colLastSeen: 'Akhir qiraya',
      signalsLogTitle: 'Sijil l-icharat',
      signalsLogSubtitle: 'Akhir 30 signal',
      filterAll: 'Kolchi',
      noSignalsMatching: 'Ma kayn 7ta signal b had l-filtre.',
      colTime: 'L-waqt',
      colUnit: 'L-wa7da',
      colSignal: 'Signal',
      colSeverity: 'L-khoutoura',
      colDetails: 'Chno ban → Chno ytdar',
    },
    signalNames: {
      dry_run: 'L-pompa khddama bla ma',
      dry_run_risk: 'Khatar pompa bla ma',
      leak: 'Sayalan / fuite mo7tmal',
      frost: 'Lgel ghadi yji',
      heat: 'S-skhouniya bzzaf',
      offline: 'Ma mettaselch',
    },
    severityNames: {
      critical: 'Khatir bzzaf',
      high: '3ali',
      medium: 'Mtawasset',
      low: 'Khfif',
    },
    missing: '—',
  },
};

export const LANG_STORAGE_KEY = 'fieldnode.lang';

export function readStoredLanguage(): Language {
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (val === 'fr' || val === 'ar' || val === 'dar') {
      return val;
    }
  } catch {
    // ignore storage failures
  }
  return 'fr';
}

export function storeLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage failures
  }
}
