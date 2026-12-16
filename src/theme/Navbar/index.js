import React, { useEffect } from 'react';
import Navbar from '@theme-original/Navbar';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useLocale } from '@site/src/components/locale';

export default function NavbarWrapper(props) {
  const base = useBaseUrl('/');
  const { pathname } = useLocation();
  const { words } = useLocale();
  const rel = pathname.startsWith(base) ? pathname.slice(base.length).replace(/\/$/, '') : '';

  useEffect(() => {
    const onClick = (e) => {
      const a = e.target?.closest?.('.navbar a[lang]');
      if (!a) return;
      const lang = a.getAttribute('lang');
      if (lang === 'ja' || lang === 'en') {
        try { localStorage.setItem('ddon-locale', lang); localStorage.setItem('ddon-starting-locale', lang); } catch {}
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const currentPlatform = words.platformLinks.find((p) => p.to.slice(1) === rel);

  return (
    <div className={rel ? 'pm-header-wrap' : 'pm-header-wrap pm-header-wrap--lp'}>
      <Navbar {...props} />
      <div className="pm-crumbs">
        <ol>
          <li>{rel ? <Link to="/">{words.siteName}</Link> : <span>{words.siteName}</span>}</li>
          {rel.startsWith('starting') && (
            <>
              <li>{rel === 'starting' ? <span>{words.starting}</span> : <Link to="/starting">{words.starting}</Link>}</li>
              {rel !== 'starting' && currentPlatform && (
                <li><span>{currentPlatform.label}</span></li>
              )}
            </>
          )}
        </ol>
      </div>
    </div>
  );
}
