import { UserRound } from "lucide-react";
import { DEVELOPERS } from "../data/static";

export function DevelopersPage() {
  return (
    <main className="pageFlow developersPage">
      <section className="pageHeroSmall liquidCard">
        <p className="eyebrow">Developers / About us</p>
        <h1>Built by the Quenrol team.</h1>
        <p>Add your real photos later by placing image files in public/images/developers and updating src/data/static.ts.</p>
      </section>
      <section className="developerGrid">
        {DEVELOPERS.map((member) => (
          <article className="glassCard developerCard" key={member.name}>
            <div className="developerPhoto">
              {member.photo ? <img src={member.photo} alt={member.name} /> : <UserRound size={42} />}
            </div>
            <h2>{member.name}</h2>
            <p>{member.role}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
