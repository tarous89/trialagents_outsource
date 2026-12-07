// Public listing, support and legal pages for TrialAgents Outsource (outsource.trialagents.com/outsource-info/<section>),
// as CTIS's ctis-info pages. Reachable without signing in; linked from both plugin manifests, the OAuth resource
// metadata and Settings › Support. Staged from tarous89/trialagents_outsource (integration/intel-app/app).
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PLUGIN_PUBLISHER_ADDRESS as address, PLUGIN_PUBLISHER_NAME as publisher } from '@/app/lib/plugin-publisher';
import styles from './information.module.css';

const email = 'contact@trialagents.com';
const base = 'https://outsource.trialagents.com/outsource-info/';
const pages = {
  about: {
    title: 'TrialAgents Outsource',
    description: 'Manage RFPs, RFIs and CRO selection for clinical trials in a browser, Claude or ChatGPT.',
    body: <>
      <p>Each vendor selection is a project: its scope (deliverables, milestones, qualifications and criteria), the vendors on its longlist and shortlist, the requests for proposal or information sent to them, their responses, your team’s ratings, custom views and the award.</p>
      <p>Your assistant can suggest vendors from the TrialAgents CRO directory and other sources, with the source of each suggestion, draft scopes, requests, answers and follow-ups, draft ratings for a person to confirm, and save comparisons as custom views. Vendors answer through a link in their invitation, signed in with the email address the request was sent to.</p>
      <p>Projects, scope, vendor lists and draft requests are free. Sending email to vendors needs the Premium plan (€99 per month) or the Team plan (€249 per month, with team members), managed in Settings › Billing on this website.</p>
    </>,
  },
  support: {
    title: 'TrialAgents Outsource support',
    description: 'Get help with connections, projects, vendor requests, emails or billing.',
    body: <>
      <p>For product support, privacy requests or a security concern, email us below. Tell us whether you were using the browser, Claude or ChatGPT, the project name, what you were trying to do, and the error message or reference if there was one. Keep passwords, access tokens and patient data out of your message.</p>
      <h2>Connect an assistant</h2>
      <p>In Claude, install the TrialAgents Outsource plugin or add a remote connector with <code>https://mcp.trialagents.com/outsource/claude</code>. In ChatGPT, add TrialAgents Outsource from the app directory, or for private testing create a developer-mode app with <code>https://mcp.trialagents.com/outsource/chatgpt</code> and OAuth. Sign in with your TrialAgents account when asked. To disconnect, use the assistant’s connector or app settings, or Settings › App on this website.</p>
      <h2>Common questions</h2>
      <p><strong>A project is missing.</strong> Check the email address you signed in with and the workspace selected in Projects. Archived projects are listed under Archived.</p>
      <p><strong>I can read but not change a project.</strong> Ask the workspace owner for editor access.</p>
      <p><strong>A vendor cannot open a request.</strong> The vendor must sign in with the email address the request was sent to. A request that was closed, declined or expired needs to be resent.</p>
      <p><strong>Emails.</strong> Drafted emails (requests, reminders you send, answers, follow-ups and notices) are shown to you before they go. Automatic reminders are sent without that step while they are on; the workspace owner sets the lead time, or 0 to turn them off, in Settings › App.</p>
    </>,
  },
  privacy: {
    title: 'TrialAgents Outsource privacy policy',
    description: 'How TrialAgents handles account, project, vendor and email information when you use TrialAgents Outsource in a browser, Claude or ChatGPT.',
    body: <>
      <h2>Who handles your information</h2>
      <p>{publisher}, {address}, operates TrialAgents Outsource. Use the email below for privacy requests. The owner of a workspace decides who belongs to it and which vendors are contacted, and can help with requests about that workspace’s content.</p>
      <h2>What we process and why</h2>
      <p><strong>Accounts and teams.</strong> Names, email addresses and sign-in information of workspace members and vendor users, to give them access; workspace roles and notification preferences.</p>
      <p><strong>Projects.</strong> The scope, vendor organizations, notes, qualification checks, draft and sent requests, ratings, the award and custom views that you and your assistant save.</p>
      <p><strong>Vendor contacts.</strong> The names, email addresses and job titles of vendor contacts that you add, so requests and other emails reach them. We do not research people to find contact details.</p>
      <p><strong>Vendor responses.</strong> Answers, prices, questions, follow-up replies and uploaded files that vendors submit, with the name and email address of the person who submitted them.</p>
      <p><strong>Files.</strong> Files you attach to requests, answers and follow-ups, and files vendors upload. In ChatGPT, a file you attach is fetched from ChatGPT’s file storage only when you ask to add it.</p>
      <p><strong>Emails.</strong> The emails Outsource sends (vendor invitations, reminders, answers, follow-ups, notices and receipts, and team notifications): recipients, content and delivery status.</p>
      <p><strong>Activity.</strong> An activity log of who changed what and when, including changes made through Claude or ChatGPT, and support messages you send us.</p>
      <p><strong>Billing.</strong> For Premium and Team, customer and subscription identifiers, subscription status and billing events, to manage access. Stripe handles payment details during checkout.</p>
      <p>We use this information only to provide Outsource, keep it secure and answer you. Outsource is for business records about vendor selection; do not enter patient-level health data.</p>
      <h2>Who receives information</h2>
      <p>Members of a workspace see its projects according to their role. Each vendor sees only its own request: the overview, instructions, questions and files sent to it, and its own response; never other vendors, criteria, ratings or internal notes.</p>
      <p>When you use Claude, Anthropic receives the tool results returned to that conversation; when you use ChatGPT, OpenAI receives them. Outsource processes what the assistant sends to its tools.</p>
      <p>Hosting and authentication providers help run the service. Resend delivers emails; they contain the sender name, project and request names and the message text. Stripe processes payments.</p>
      <h2>Emails to vendors</h2>
      <p>Requests, reminders you send, answers, follow-ups and notices are drafted and shown to the sender, who can edit them, before they are sent. While automatic reminders are on (by default 2 days before a request closes), Outsource emails vendors that have not submitted without that review; the workspace owner changes the lead time or turns them off in Settings › App. A vendor who submits receives a receipt. The example project never emails anyone.</p>
      <h2>Where and how long information is kept</h2>
      <p>The database, including uploaded files, is hosted by Render in Frankfurt. Projects are kept until a member deletes them. Archiving a project closes its open requests and keeps it read-only. Deleting a project removes its vendors, requests, responses, files, ratings and views; the workspace activity log and the record of emails already sent stay with the workspace. Render’s rolling point-in-time recovery window is up to seven days. Contact us to delete a workspace or your account, or to ask what remains in logs or backups.</p>
      <h2>Your choices and rights</h2>
      <p>You can edit or delete projects, vendors and contacts, change notification settings and automatic reminders, remove members, and disconnect an assistant. You can ask for access, correction, erasure, restriction, objection or a portable copy of your personal data, as applicable. Vendor contacts can ask the workspace that contacted them, or us. You may also complain to a data protection authority.</p>
    </>,
  },
  terms: {
    title: 'TrialAgents Outsource terms of service',
    description: 'These terms cover use of TrialAgents Outsource in a browser and through its Claude and ChatGPT apps.',
    body: <>
      <p>TrialAgents Outsource is operated by {publisher}, {address}. By using it you agree to these terms. If you act for an organization, you must have authority to do so.</p>
      <p>Use Outsource for lawful professional work with information you have the right to process, including the vendor contacts you add and the emails you send them. Protect your credentials and respect what others share with you. You retain rights to your material and vendors to theirs. TrialAgents retains rights to its software, templates and the TrialAgents CRO directory.</p>
      <p>Vendor suggestions, drafts, ratings and comparisons produced with an assistant can be incomplete or wrong. Directory entries describe recorded clinical-trial applications, not a vendor’s capability, quality or capacity. Review them before relying on them; choosing vendors, what you send them and the award remain your decisions. Emails cannot be recalled once sent.</p>
      <p>Projects, scope, vendor lists and draft requests are free. Sending email to vendors needs Premium (€99 per month) or Team (€249 per month, with team members), billed monthly through Stripe and cancellable in Settings › Billing; access continues until the end of the paid period. We aim to provide reliable access; availability and generated results vary. Your mandatory legal rights and any separate written agreement continue to apply.</p>
    </>,
  },
} as const;

type PageProps = { params: Promise<{ section: string }> };

function getPage(section: string) {
  if (!Object.hasOwn(pages, section)) notFound();
  return pages[section as keyof typeof pages];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { section } = await params;
  const { title, description } = getPage(section);
  const url = base + section;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'TrialAgents Outsource', type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}

export default async function OutsourceInformation({ params }: PageProps) {
  const { section } = await params;
  const page = getPage(section);
  return (
    <main className={styles.page}>
      <article className={styles.article} aria-labelledby="information-title">
        <header>
          <p className={styles.publisher}>TrialAgents Outsource · {publisher}</p>
          <h1 id="information-title">{page.title}</h1>
        </header>
        <div className={styles.copy}>
          <p>{page.description}</p>
          {(section === 'privacy' || section === 'terms') && <p><small>Updated <time dateTime="2026-12-07">7 December 2026</time></small></p>}
          {page.body}
          <p><a href={'mailto:' + email}>{email}</a></p>
        </div>
        <nav className={styles.links} aria-label="TrialAgents Outsource information">
          {Object.entries(pages).filter(([id]) => id !== section).map(([id, info]) => (
            <Link key={id} href={'/outsource-info/' + id}>{info.title}</Link>
          ))}
          {/* The app is a route handler, not a Next page: load it in full. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/">Open TrialAgents Outsource</a>
        </nav>
      </article>
    </main>
  );
}
