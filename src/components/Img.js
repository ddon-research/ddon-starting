import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';

export function Img({ src, ...rest }) {
  return <img src={useBaseUrl(`/img/${src}`)} loading="lazy" {...rest} />;
}
