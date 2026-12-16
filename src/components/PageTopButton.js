import React, { useEffect, useState } from 'react';
import { useLocale } from '@site/src/components/locale';

export default function PageTopButton() {
  const { locale } = useLocale();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 150);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div id="pageTopBtn" className={visible ? 'is-visible' : undefined}>
      <button
        type="button"
        className="pm-pagetop"
        aria-label={locale === 'ja' ? 'ページTOPへ戻る' : 'Back to top'}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />
    </div>
  );
}
