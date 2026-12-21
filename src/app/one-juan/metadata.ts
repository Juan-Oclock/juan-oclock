import type { Metadata } from 'next';

export function appMetadata(path: string, title: string, description: string): Metadata {
  const url = '/one-juan' + path;
  const icon = '/images/one-juan/icon.png';
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { url, title, description, siteName: 'One Juan', type: 'website', images: [icon] },
    twitter: { card: 'summary', title, description, images: [icon] },
    icons: { icon },
  };
}
