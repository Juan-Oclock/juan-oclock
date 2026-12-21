import Link from 'next/link';
import { PiArrowUpRight, PiCalendarDots, PiCheckCircle, PiCoffee, PiEnvelopeSimple, PiSunHorizon } from 'react-icons/pi';
import { appMetadata } from './metadata';
import s from './site.module.css';

export const metadata = appMetadata('', 'One Juan for Mac | Juan Oclock',
  'A personal macOS planner by Juan Oclock. Review priority Gmail messages, turn requests into tasks and plan around Apple Calendar.');

function Morning() {
  return (
    <figure className={s.morning}>
      <div className={s.window}>
        <div className={s.chrome} aria-hidden="true"><i /><i /><i /></div>
        <div className={s.sun}><PiSunHorizon aria-hidden="true" /> Morning briefing</div>
        <h2>Today</h2>
        <div className={s.mail}>
          <PiEnvelopeSimple aria-hidden="true" />
          <div><strong>Design review</strong><p>“Can you send the sketches before we meet?”</p></div>
        </div>
        <ol className={s.timeline}>
          <li><time>9:00</time><PiCheckCircle aria-hidden="true" />Send sketches</li>
          <li><time>9:30</time><PiCalendarDots aria-hidden="true" />Design meeting</li>
          <li><time>10:15</time><PiCoffee aria-hidden="true" />Coffee break</li>
        </ol>
      </div>
      <figcaption>Example morning with fictional data</figcaption>
    </figure>
  );
}

export default function OneJuan() {
  return (
    <>
      <section className={s.hero}>
        <div>
          <h1>One Juan</h1>
          <p className={s.lead}>A personal planner for Mac that turns a crowded inbox into a day you can review.</p>
          <p>I built One Juan to keep my projects, errands and daily routines alongside my calendar. Each morning I decide which requests deserve time and where they fit.</p>
          <p className={s.byline}>Built by Juan Oclock for personal use on one Mac.</p>
        </div>
        <Morning />
      </section>
      <section className={s.explainer}>
        <h2>How One Juan uses Gmail</h2>
        <div>
          <p>Connecting Gmail is optional. Read-only access lets One Juan check up to 20 recent Inbox messages per connected account for requests, deadlines and bill reminders. It uses the sender, subject, labels and a short preview to highlight important mail in the morning briefing.</p>
          <p>In Search &amp; Memory, you can also search Gmail history across accounts. One Juan reads matching messages and attachments on request and extracts text on your Mac.</p>
          <p>Local rules group related messages. You can also turn on Apple Intelligence to suggest tasks on the Mac. You choose what to save. One Juan cannot send, edit or delete your Gmail messages.</p>
          <p>With Apple Calendar connected, the planner works around busy times. Only time blocks you review and confirm are written to the dedicated One Juan calendar.</p>
          <Link className={s.more} href="/one-juan/privacy">Read the Privacy Policy <PiArrowUpRight aria-hidden="true" /></Link>
        </div>
      </section>
    </>
  );
}
