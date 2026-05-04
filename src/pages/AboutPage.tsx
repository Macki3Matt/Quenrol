import { motion } from "framer-motion";
import { APP_FEATURES, CALM_TIPS, FAQS } from "../data/static";

export function AboutPage() {
  return (
    <main className="pageFlow aboutPage">
      <section className="pageHeroSmall liquidCard">
        <p className="eyebrow">About the app</p>
        <h1>Quenrol is a smart queue companion for school services.</h1>
        <p>
          Quenrol helps students, applicants, parents, visitors, alumni, faculty, and staff join a campus office queue, receive a digital ticket, monitor their status, and communicate with queue officers.
        </p>
      </section>
      <section className="featureGrid">
        {APP_FEATURES.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <motion.article key={feature.title} className="glassCard featureCard" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
              <Icon size={24} />
              <h2>{feature.title}</h2>
              <p>{feature.description}</p>
            </motion.article>
          );
        })}
      </section>
      <section className="contentGrid twoColumns">
        <article className="glassCard">
          <h2>Calm design rules used here</h2>
          <div className="calmList compactList">
            {CALM_TIPS.map((tip) => <article key={tip}><strong>Guide</strong><p>{tip}</p></article>)}
          </div>
        </article>
        <article className="glassCard">
          <h2>FAQs</h2>
          <div className="faqList">
            {FAQS.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
          </div>
        </article>
      </section>
    </main>
  );
}
