// @ts-check
// The DDON Official Promotional Landing Page & Starting Guide (www.dd-on.jp/ and /starting/*).
// GitHub Pages serves it at https://ddon-research.github.io/ddon-starting/ .
import { themes as prismThemes } from 'prism-react-renderer';

const baseUrl = process.env.DDON_STARTING_BASE_URL || '/ddon-starting/';
const english = process.env.DOCUSAURUS_CURRENT_LOCALE === 'en';
const membersHref = 'https://ddon-research.github.io/ddon-members/' + (english ? 'en/' : '');
const manualHref = 'https://ddon-research.github.io/ddon-manual/' + (english ? 'en/' : '');
const shopHref = 'https://ddon-research.github.io/ddon-shop/' + (english ? 'en/' : '');
const tab = (ja, en) => `<span class="gnavi-tab">${english ? en : ja}</span>`;

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: english
    ? "Dragon's Dogma Online (DDON) Official Site & Starting Guide"
    : '『ドラゴンズドグマ オンライン』公式サイト・ゲームの始め方：CAPCOM',
  tagline: "Dragon's Dogma Online Official Landing Page & Starting Guide (preserved)",
  favicon: 'favicon.ico',
  url: 'https://ddon-research.github.io',
  baseUrl,
  organizationName: 'ddon-research',
  projectName: 'ddon-starting',
  trailingSlash: false,
  onBrokenLinks: 'throw',
  baseUrlIssueBanner: false,
  onBrokenAnchors: 'warn',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja', 'en'],
    localeConfigs: {
      ja: { label: '日本語', htmlLang: 'ja' },
      en: { label: 'English', htmlLang: 'en' },
    },
  },
  headTags: english
    ? []
    : [
        {
          tagName: 'script',
          attributes: { type: 'text/javascript' },
          innerHTML:
            "(function(){try{if(localStorage.getItem('ddon-starting-locale')==='ja')return;var ls=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];for(var i=0;i<ls.length;i++){if(/^ja\\b/i.test(ls[i]||''))return;}var b=" +
            JSON.stringify(baseUrl) +
            ",p=location.pathname;if(p===b.slice(0,-1))p=b;if(p.indexOf(b)!==0)return;var r=p.slice(b.length);if(r==='en'||r.indexOf('en/')===0)return;location.replace(b+'en/'+r+location.search+location.hash);}catch(e){}})();",
        },
      ],
  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl: undefined,
          showLastUpdateTime: false,
          breadcrumbs: false,
        },
        blog: false,
        theme: { customCss: ['./src/css/custom.css', './src/css/starting.generated.css'] },
        sitemap: false,
      }),
    ],
  ],
  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: { defaultMode: 'light', disableSwitch: true, respectPrefersColorScheme: false },
      navbar: {
        items: [
          { type: 'custom-startingDropdown', to: '/', label: english ? 'Starting Guide' : 'ゲームの始め方', position: 'left', className: 'gnavi-tab gnavi-current', activeBaseRegex: '.*' },
          { type: 'html', position: 'left', value: '<a class="gnavi-tab" href="' + membersHref + '" target="_blank" rel="noopener noreferrer">' + (english ? 'Members Site' : 'メンバーサイト') + '</a>' },
          { type: 'html', position: 'left', value: '<a class="gnavi-tab" href="' + manualHref + '" target="_blank" rel="noopener noreferrer">' + (english ? 'Play Manual' : 'プレイマニュアル') + '</a>' },
          { type: 'html', position: 'left', value: '<a class="gnavi-tab" href="' + shopHref + '" target="_blank" rel="noopener noreferrer">' + (english ? 'Shop & Goods' : 'ショップ＆グッズ') + '</a>' },
          { type: 'localeDropdown', position: 'right', className: 'gnavi-tab gnavi-simple' },
        ],
      },
      prism: { theme: prismThemes.github },
    }),
};

export default config;
