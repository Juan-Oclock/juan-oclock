import type { ReactNode } from 'react';

// Portfolio routes return complete HTML documents and need a full navigation.
export default function PortfolioLink({ href, children }: {
  href: '/' | '/#contact';
  children: ReactNode;
}) {
  return <a href={href}>{children}</a>;
}
