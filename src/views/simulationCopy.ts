import { Language, SignalType } from '../types';

export const SIM_SIGNAL_LABELS: Record<Language, Record<SignalType, string>> = {
  fr: { dry_run: 'Marche à sec', dry_run_risk: 'Risque de marche à sec', leak: 'Débit anormal / fuite possible', frost: 'Risque de gel', heat: 'Forte chaleur', offline: 'Unité hors ligne' },
  ar: { dry_run: 'عمل بدون ماء', dry_run_risk: 'خطر عمل بدون ماء', leak: 'تدفق غير طبيعي / تسرب محتمل', frost: 'خطر الصقيع', heat: 'حرارة مرتفعة', offline: 'الوحدة غير متصلة' },
  dar: { dry_run: 'Khddam bla ma', dry_run_risk: 'Khatar ykhddam bla ma', leak: 'Débit machi 3adi / fuite', frost: 'Khatar lgel', heat: 'S5ana kbira', offline: 'L-unité barra réseau' },
};

export const SIM_OPERATOR_SUGGESTIONS: Record<Language, Record<SignalType, string>> = {
  fr: {
    dry_run: 'Vérifier sur place la source d’eau, le filtre et l’état de la pompe. Ne pas redémarrer à distance sur la base de cette démo.',
    dry_run_risk: 'Comparer au débit de référence calibré et vérifier la crépine/la source avant toute décision.',
    leak: 'Confirmer que la pompe est arrêtée, puis inspecter compteur, raccords et conduite selon la procédure du site.',
    frost: 'Vérifier la sonde et appliquer le plan de protection culturale défini avec l’exploitant.',
    heat: 'Vérifier la mesure et revoir l’horaire avec l’exploitant; cette simulation ne déclenche aucune action.',
    offline: 'Contrôler sur place l’alimentation, l’antenne et l’heure du dernier paquet avant de conclure à une panne.',
  },
  ar: {
    dry_run: 'تحقق ميدانياً من مصدر الماء والمرشح وحالة المضخة. لا تعِد التشغيل عن بُعد اعتماداً على هذه المحاكاة.',
    dry_run_risk: 'قارن التدفق بمرجع معاير وافحص المرشح والمصدر قبل اتخاذ قرار.',
    leak: 'تأكد من توقف المضخة ثم افحص العداد والوصلات والأنبوب حسب إجراءات الموقع.',
    frost: 'تحقق من الحساس واتبع خطة حماية المحصول المتفق عليها مع المزارع.',
    heat: 'تحقق من القياس وراجع التوقيت مع المزارع؛ هذه المحاكاة لا تنفذ أي إجراء.',
    offline: 'افحص ميدانياً الطاقة والهوائي ووقت آخر حزمة قبل اعتبارها عطلاً.',
  },
  dar: {
    dry_run: 'Chof f l-blassa lma, filtre w pompa. Ma t3awdch tch3el men b3id 3la 7sab démo.',
    dry_run_risk: 'Qaren débit m3a l-reference mcalibrée w chof filtre/source qbel ma tقرر.',
    leak: 'T2kked belli pompa waqfa, w chof compteur, raccordat w tuyau b procedure dyal l-site.',
    frost: 'Chof sonde w tbe3 plan 7imayat zer3a m3a l-fellah.',
    heat: 'T2kked men l-qiraya w raje3 wa9t s-sqi m3a l-fellah; démo ma katdir 7ta action.',
    offline: 'Chof f l-blassa courant, antenne w wa9t akher paquet qbel ma tgoul kayn panne.',
  },
};
