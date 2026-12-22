import PortfolioLink from '@/components/PortfolioLink';
import Link from 'next/link';
import { appMetadata } from '../metadata';
import s from '../site.module.css';

export const metadata = appMetadata('/terms', 'One Juan Terms of Service | Juan Oclock',
  'Terms for personal use of the One Juan Mac planner and its optional connections.');

export default function Terms() {
  return (
    <article className={s.document}>
      <h1>Terms of Service</h1>
      <p className={s.date}>One Juan · Effective December 21, 2026</p>
      <p>These terms apply to <Link href="/one-juan">One Juan</Link>, a personal Mac planner developed by Juan Oclock. By using the app you agree to these terms. If you disagree, stop using it. The public site explains the app and its data practices. It does not provide a public download or issue accounts.</p>
      <h2>Personal use</h2>
      <p>You may use an authorized copy for your own planning. Connect only accounts, calendars and data you own or have permission to use. Respect other people’s privacy and rights. Do not resell the app, distribute credentials, bypass account permissions or use the app for unlawful activity.</p>
      <h2>Review before acting</h2>
      <p>Mail previews can omit context. Suggestions, calculations, dates and reminders can be incomplete or incorrect. Check original messages, bills and appointments before relying on them. Recording a payment in One Juan only updates your records. It does not transfer money.</p>
      <p>The app is an organizational aid. It does not provide professional medical, nutritional, financial or legal advice. Keep independent records of important commitments and seek qualified help when needed.</p>
      <h2>Connected services</h2>
      <p>Gmail access is optional and read-only. Other integrations have their own permissions, terms, limits and possible fees. Check the destination and information you select before confirming an AI request, saving calendar blocks or publishing content. You are responsible for the material you choose to share and for having the right to share it.</p>
      <h2>Your records and privacy</h2>
      <p>You retain your rights in the material you enter. Keep your Mac secure, protect your credentials and make private backups before replacing or deleting data. The <Link href="/one-juan/privacy">Privacy Policy</Link> explains how to control data use, disconnect services and remove records.</p>
      <h2>Availability and changes</h2>
      <p>One Juan is provided as available. Features may change, integrations may stop working and notifications may be delayed. Continuous availability and error-free results are not guaranteed. Nothing in these terms limits rights that applicable law protects.</p>
      <p>You can stop using the app at any time. Disconnect linked services before removing the app. Changes to these terms will appear on this page with an updated effective date.</p>
      <h2>Questions</h2>
      <p><PortfolioLink href="/#contact">Contact Juan Oclock</PortfolioLink> about the app or these terms.</p>
    </article>
  );
}
