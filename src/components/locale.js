import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import labelsEn from '@site/src/data/labels.en.generated.json';

const WORDS = {
  ja: {
    siteName: '公式サイト・始め方',
    starting: 'ゲームの始め方',
    topLabel: '公式トップ',
    capturedLabel: 'Archive.org キャプチャ: ',
    allCaptures: '全履歴',
    platformLinks: [
      { to: '/starting', label: 'プラットフォーム選択' },
      { to: '/starting/ps4', label: 'PlayStation®4' },
      { to: '/starting/ps3', label: 'PlayStation®3' },
      { to: '/starting/win', label: 'Windows®' },
      { to: '/starting/netcafe', label: '公認ネットカフェ' },
    ],
  },
  en: {
    siteName: 'Official Site & Starting Guide',
    starting: 'How to Start Playing',
    topLabel: 'Official Top',
    capturedLabel: 'Archived capture: ',
    allCaptures: 'All captures',
    platformLinks: [
      { to: '/starting', label: 'Platform Select' },
      { to: '/starting/ps4', label: 'PlayStation®4' },
      { to: '/starting/ps3', label: 'PlayStation®3' },
      { to: '/starting/win', label: 'Windows®' },
      { to: '/starting/netcafe', label: 'Certified Net Cafe' },
    ],
  },
};

export function useLocale() {
  const { i18n } = useDocusaurusContext();
  const locale = i18n.currentLocale === 'en' ? 'en' : 'ja';
  const trLabel = (s) => (locale === 'en' ? labelsEn[s] || s : s);
  return {
    locale,
    words: WORDS[locale],
    trLabel,
  };
}
