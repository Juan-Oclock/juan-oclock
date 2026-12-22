import PortfolioLink from '@/components/PortfolioLink';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './site.module.css';

export default function OneJuanLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.site}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className={styles.header}>
        <Link className={styles.brand} href="/one-juan">
          <Image src="/images/one-juan/icon.png" width={40} height={40} alt="" unoptimized />
          One Juan
        </Link>
        <nav aria-label="One Juan">
          <Link href="/one-juan/privacy">Privacy</Link>
          <Link href="/one-juan/terms">Terms</Link>
          <PortfolioLink href="/#contact">Contact</PortfolioLink>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className={styles.footer}>
        <p>One Juan by <PortfolioLink href="/">Juan Oclock</PortfolioLink></p>
        <nav aria-label="About One Juan">
          <Link href="/one-juan/privacy">Privacy Policy</Link>
          <Link href="/one-juan/terms">Terms of Service</Link>
          <PortfolioLink href="/#contact">Contact Juan</PortfolioLink>
        </nav>
      </footer>
    </div>
  );
}
