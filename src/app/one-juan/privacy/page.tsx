import PortfolioLink from '@/components/PortfolioLink';
import Link from 'next/link';
import { appMetadata } from '../metadata';
import s from '../site.module.css';

export const metadata = appMetadata('/privacy', 'One Juan Privacy Policy | Juan Oclock',
  'How One Juan reads Gmail, handles planner information on your Mac, and lets you control, revoke and delete your data.');

export default function Privacy() {
  return (
    <article className={s.document}>
      <h1>Privacy Policy</h1>
      <p className={s.date}>One Juan · Effective December 21, 2026</p>
      <p>Juan Oclock built <Link href="/one-juan">One Juan</Link> as a personal macOS planner. This policy explains the app’s data use and the public pages about it. The app works without a One Juan account. Visiting these pages does not connect your mailbox or give the website access to your planner.</p>

      <h2>Gmail access and purpose</h2>
      <p>Each mailbox requires your consent through Google. The Gmail read-only permission allows the app to read messages and settings throughout that account. One Juan uses it to identify the account, highlight important mail, suggest tasks, group related messages and identify possible bills and due dates for review.</p>
      <p><strong>Inbox checks.</strong> For each active mailbox, One Juan requests the profile email address and up to 20 recent Inbox messages per check. It requests message and thread identifiers, labels, timestamps, headers and a short snippet. It uses the sender and subject from the headers. These checks skip attachments and full message bodies. One Juan cannot send, edit or delete email.</p>
      <p>The Mac contacts Google directly when you refresh, during scheduled briefing checks and periodically while the app is active. You can choose which accounts appear in your morning briefing. Local rules sort previews. If you enable both workspace and mailbox permissions, Apple Intelligence can analyze the sender, subject and preview on your Mac. Gmail analysis has no cloud AI fallback.</p>

      <h2>Gmail history and attachment search</h2>
      <p>When you run a Gmail history search in Search &amp; Memory, One Juan sends your Gmail search terms and mail filters to Google for the accounts you select. It retrieves matching messages and attachments one page at a time. Results can include older, sent and archived mail. Spam and Trash are excluded by default.</p>
      <p>One Juan extracts text from supported files on your Mac and can recognize text in images and scanned PDFs. The phrase you enter in <strong>Find text inside files</strong> and your AI question stay on your Mac. One Juan keeps search results and extracted text in memory for the search session and excludes them from planner backups.</p>
      <p>To ask Apple Intelligence about Gmail history, enable AI for both the workspace and the mailbox, then select the message or attachment excerpts you want to include. History excerpts start unchecked. Apple Intelligence uses your question, the date and the selected excerpts on your Mac to answer with source links. One Juan does not send these excerpts to a cloud AI service.</p>

      <h2>What is saved and for how long</h2>
      <p>Gmail previews and analysis stay in memory until replaced, cleared or the app quits. The app keeps account addresses and preferences in local settings. Google sign-in credentials and integration keys are stored in macOS Keychain.</p>
      <p>Tasks and bills you save can retain account, message and thread references, receipt times, grouping and resolution information, amounts, due dates and payment history. Pending suggestions can include the sender and subject until filed. One Juan keeps saved planner records on your Mac until you remove or replace them. Disconnecting a mailbox does not erase saved work.</p>
      <p>Local planner files and exported backups are readable files. They may also contain notes, voice transcripts, client work, health measurements, nutrition, workouts and financial records. Backups exclude credentials, the mail preview cache and mailbox settings. Protect your Mac and backup locations. Storage you sync or share may make copies elsewhere.</p>

      <h2>Other connections you control</h2>
      <p><strong>Calendar and notifications.</strong> With Full Access to Apple Calendar, One Juan uses selected events to calculate availability. Planning requests use free time windows. If you explicitly confirm an export, the selected block titles and times, including any text you saved from email, can sync through the calendar provider. The app stores calendar choices and export references locally. Mac alerts can show timing and, if enabled, titles or bill names.</p>
      <p><strong>Voice and AI.</strong> Voice capture transcribes audio on the Mac and does not save recordings. For optional planning, writing or capture requests, you can choose a local model or confirm a request to OpenAI or Anthropic. Review the fields shown before sending. They may include text you enter, preferences, selected task details, nutrition goals or content drafts. The provider’s own retention rules apply. Avoid pasting private mail into cloud requests.</p>
      <p><strong>App reports and publishing.</strong> Separate connections can read selected app or website performance data from App Store Connect, Ahrefs, Google Analytics or Google Search Console. Google reporting permissions are independent of Gmail. Reports can include page paths, search queries and traffic metrics. The local report cache retains up to a year of daily readings. You can select report signals to inform a reviewed content request. Approved publishing requests send selected content to your configured site or Buffer and its connected channels. Submission records stay on your Mac.</p>

      <h2>Sharing and Google API Limited Use</h2>
      <p>One Juan’s use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
      <p>One Juan uses Google data only for the features described here. It does not sell Google data, use it for advertising, credit decisions or training general AI models, or give the developer remote access to your mailbox. Transfers are limited to the services needed for features you request. Support does not require access to your inbox.</p>

      <h2>Pause, revoke or delete</h2>
      <p>In Settings, open <strong>Manage Gmail accounts</strong>. Pause stops checks and clears previews. Disconnect removes that mailbox’s local credential and previews. To revoke Google authorization, remove One Juan from <a href="https://myaccount.google.com/connections">Google Account connections</a> for each account. You can forget the desktop client after disconnecting all mailboxes.</p>
      <p>Remove saved tasks separately and stop tracking bills you no longer need. Disconnect reporting sources to remove their local reports and credentials. You can revoke Calendar and microphone access in macOS System Settings. To erase remaining local records, quit One Juan and remove its local app data and any exported backups after disconnecting accounts. Separately remove copies you exported to calendars or other services. Contact Juan for help before deleting files.</p>

      <h2>This website and support</h2>
      <p>Vercel hosts these pages and may process request information such as your IP address and browser details to deliver and protect the site. The portfolio contact form sends the name, email and message you provide through Resend to Juan for a response. Please leave out passwords, access tokens and private messages.</p>
      <p>For privacy questions or deletion assistance, <PortfolioLink href="/#contact">contact Juan Oclock</PortfolioLink>. Updates will appear here with a revised date. A new use of Google data will be disclosed and require consent before it begins.</p>
    </article>
  );
}
