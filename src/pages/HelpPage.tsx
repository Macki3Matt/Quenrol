import { HelpCircle, MessageCircle, ShieldCheck } from "lucide-react";

export function HelpPage() {
  return (
    <main className="pageFlow">
      <section className="pageHeroSmall liquidCard">
        <p className="eyebrow"><HelpCircle size={16} /> Help</p>
        <h1>Use Quenrol in three calm steps.</h1>
        <p>Choose the office, get your ticket, and follow the live status until the queue officer calls you.</p>
      </section>
      <section className="featureGrid helpGrid">
        <article className="glassCard featureCard"><strong>1</strong><h2>Select office</h2><p>Pick Registrar, Cashier, Enrollment, Advising, Guidance, or another available office.</p></article>
        <article className="glassCard featureCard"><strong>2</strong><h2>Get ticket</h2><p>Review your transaction type and concern before creating a ticket.</p></article>
        <article className="glassCard featureCard"><strong>3</strong><h2>Be ready</h2><p>Confirm presence when near the office and proceed when called.</p></article>
      </section>
      <section className="contentGrid twoColumns">
        <article className="glassCard"><h2><ShieldCheck size={20} /> Safety</h2><p>Cancellation and no-show actions ask for confirmation or provide undo. Public displays should use ticket codes, not full names.</p></article>
        <article className="glassCard"><h2><MessageCircle size={20} /> Questions</h2><p>Tap the floating chat icon at the lower right to send a query to the queue officer.</p></article>
      </section>
    </main>
  );
}
