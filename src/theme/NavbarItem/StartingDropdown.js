import React, { useState } from 'react';
import Link from '@docusaurus/Link';
import DefaultNavbarItem from '@theme-original/NavbarItem/DefaultNavbarItem';
import { useLocale } from '@site/src/components/locale';

export default function StartingDropdown({ type: _type, ...props }) {
  const [open, setOpen] = useState(false);
  const { locale, words } = useLocale();

  if (props.mobile) {
    return <DefaultNavbarItem {...props} />;
  }

  return (
    <div
      className={`navbar__item pm-gnavi-shop${open ? ' is-open' : ''}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <DefaultNavbarItem {...props} />
      <ul className="pm-gnavi-shop-menu">
        <li className="pm-gnavi-shop-item">
          <Link to="/" onClick={() => setOpen(false)}>
            {words.topLabel}
          </Link>
        </li>
        {words.platformLinks.map((it) => (
          <li key={it.to} className="pm-gnavi-shop-item">
            <Link to={it.to} onClick={() => setOpen(false)}>
              {it.label}
            </Link>
          </li>
        ))}
        <li className="pm-gnavi-shop-item">
          <a
            href={'https://ddon-research.github.io/ddon-netcafe/' + (locale === 'en' ? 'en/' : '')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            {locale === 'en' ? 'Official Net Cafe' : '公認ネットカフェサイト'}
          </a>
        </li>
      </ul>
    </div>
  );
}
