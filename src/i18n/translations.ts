import type { LanguageCode } from '../types/browser';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'si', label: 'Sinhala', nativeLabel: 'සිංහල' },
];

export interface UiCopy {
  tagline: string;
  searchPlaceholder: string;
  quickAccess: string;
  recentlyVisited: string;
  commandCenter: string;
  bookmarks: string;
  history: string;
  downloads: string;
  readingAndNotes: string;
  settings: string;
  privateMode: string;
  searchAction: string;
}

const DICTIONARIES: Record<LanguageCode, UiCopy> = {
  en: {
    tagline: 'Your Browser. Your World.',
    searchPlaceholder: 'Search with GREEN DRAGON or enter website URL...',
    quickAccess: 'Quick Access',
    recentlyVisited: 'Recently Visited',
    commandCenter: 'Command Center',
    bookmarks: 'Bookmarks',
    history: 'History',
    downloads: 'Downloads',
    readingAndNotes: 'Reading & Notes',
    settings: 'Settings',
    privateMode: 'Private Session · History Disabled',
    searchAction: 'Search',
  },
  es: {
    tagline: 'Tu Navegador. Tu Mundo.',
    searchPlaceholder: 'Busca en GREEN DRAGON o escribe una URL...',
    quickAccess: 'Acceso Rápido',
    recentlyVisited: 'Visitados Recientemente',
    commandCenter: 'Centro de Control',
    bookmarks: 'Marcadores',
    history: 'Historial',
    downloads: 'Descargas',
    readingAndNotes: 'Lectura y Notas',
    settings: 'Configuración',
    privateMode: 'Sesión Privada · Sin Historial',
    searchAction: 'Buscar',
  },
  fr: {
    tagline: 'Votre Navigateur. Votre Monde.',
    searchPlaceholder: 'Rechercher sur GREEN DRAGON ou saisir une URL...',
    quickAccess: 'Accès Rapide',
    recentlyVisited: 'Récemment Visités',
    commandCenter: 'Centre de Commande',
    bookmarks: 'Favoris',
    history: 'Historique',
    downloads: 'Téléchargements',
    readingAndNotes: 'Lecture & Notes',
    settings: 'Paramètres',
    privateMode: 'Navigation Privée · Historique Désactivé',
    searchAction: 'Chercher',
  },
  de: {
    tagline: 'Dein Browser. Deine Welt.',
    searchPlaceholder: 'Mit GREEN DRAGON suchen oder URL eingeben...',
    quickAccess: 'Schnellzugriff',
    recentlyVisited: 'Kürzlich Besucht',
    commandCenter: 'Kommandozentrale',
    bookmarks: 'Lesezeichen',
    history: 'Verlauf',
    downloads: 'Downloads',
    readingAndNotes: 'Leseliste & Notizen',
    settings: 'Einstellungen',
    privateMode: 'Privater Modus · Verlauf Deaktiviert',
    searchAction: 'Suchen',
  },
  ja: {
    tagline: 'あなたのブラウザ、あなたの世界。',
    searchPlaceholder: 'GREEN DRAGONで検索またはURLを入力...',
    quickAccess: 'クイックアクセス',
    recentlyVisited: '最近アクセスしたサイト',
    commandCenter: 'コマンドセンター',
    bookmarks: 'ブックマーク',
    history: '履歴',
    downloads: 'ダウンロード',
    readingAndNotes: 'リーディングとメモ',
    settings: '設定',
    privateMode: 'プライベートモード・履歴保存オフ',
    searchAction: '検索',
  },
  hi: {
    tagline: 'आपका ब्राउज़र। आपकी दुनिया।',
    searchPlaceholder: 'GREEN DRAGON पर खोजें या वेबसाइट URL लिखें...',
    quickAccess: 'त्वरित पहुँच',
    recentlyVisited: 'हाल ही में देखे गए',
    commandCenter: 'कमांड सेंटर',
    bookmarks: 'बुकमार्क्स',
    history: 'इतिहास',
    downloads: 'डाउनलोड्स',
    readingAndNotes: 'रीडिंग और नोट्स',
    settings: 'सेटिंग्स',
    privateMode: 'प्राइवेट सत्र · इतिहास बंद',
    searchAction: 'खोजें',
  },
  si: {
    tagline: 'ඔබේ බ්‍රව්සරය. ඔබේ ලෝකය.',
    searchPlaceholder: 'GREEN DRAGON තුළ සොයන්න හෝ වෙබ් ලිපිනයක් ඇතුළත් කරන්න...',
    quickAccess: 'ඉක්මන් ප්‍රවේශය',
    recentlyVisited: 'මෑතකදී පිවිසි වෙබ් අඩවි',
    commandCenter: 'පාලන මධ්‍යස්ථානය',
    bookmarks: 'පොත් සලකුණු',
    history: 'ඉතිහාසය',
    downloads: 'බාගැනීම්',
    readingAndNotes: 'කියවීම් සහ සටහන්',
    settings: 'සැකසුම්',
    privateMode: 'පෞද්ගලික සැසිය · ඉතිහාසය අක්‍රීයයි',
    searchAction: 'සොයන්න',
  },
};

export function getUiCopy(lang: LanguageCode | undefined): UiCopy {
  return DICTIONARIES[lang || 'en'] ?? DICTIONARIES.en;
}
