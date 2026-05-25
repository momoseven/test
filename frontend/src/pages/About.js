import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

const PORTRAIT = "https://images.pexels.com/photos/37722825/pexels-photo-37722825.jpeg";

export default function About() {
  return (
    <section className="px-6 md:px-12 lg:px-24 py-16" data-testid="about-page">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <img src={PORTRAIT} alt="Portrait d'Aurélie" className="w-full rounded-[2rem] aspect-[4/5] object-cover" />
          <div className="mt-6 rounded-3xl border border-[#E8E8E0] p-6 bg-white">
            <p className="text-xs tracking-[0.2em] uppercase text-[#7C8B74]">Diplômes</p>
            <ul className="mt-3 space-y-2 text-sm text-[#2B332C]">
              <li>· DUT Génie Biologique, option Diététique — Paris</li>
              <li>· DU Comportement Alimentaire — Université Paris-Cité</li>
              <li>· Formation TCC appliquée à l'alimentation</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">À propos</p>
          <h1 className="mt-3 font-serif text-5xl md:text-6xl leading-tight">
            La nutrition <span className="italic text-[#C66545]">avec</span> vous, pas contre vous.
          </h1>
          <div className="mt-8 space-y-5 text-[17px] text-[#2B332C] leading-relaxed">
            <p>
              Je m'appelle Aurélie Moreau. Je suis diététicienne-nutritionniste depuis plus de
              douze ans, et je consulte dans mon cabinet du 11ème arrondissement de Paris,
              ainsi qu'en téléconsultation.
            </p>
            <p>
              J'ai longtemps cru qu'il fallait des règles strictes pour bien manger. Au fil des
              consultations, j'ai compris que l'inverse était souvent vrai : c'est la confiance,
              l'écoute du corps et le plaisir qui mènent à un équilibre durable.
            </p>
            <p>
              Mon accompagnement est sans plan rigide, sans calculs de calories, sans jugement.
              Nous travaillons ensemble sur votre histoire, vos contraintes, vos envies — pour
              construire pas à pas une alimentation qui vous fait du bien.
            </p>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 gap-3">
            {[
              "Perte de poids sans frustration",
              "Rééquilibrage alimentaire",
              "Troubles du comportement alimentaire",
              "Nutrition de la femme enceinte",
              "Alimentation enfant & ado",
              "Nutrition sportive",
            ].map((t) => (
              <div key={t} className="flex items-center gap-2 text-sm">
                <CheckCircle2 size={16} className="text-[#C66545]" /> {t}
              </div>
            ))}
          </div>

          <Link
            to="/rendez-vous"
            className="mt-10 inline-flex items-center gap-2 rounded-full bg-[#C66545] hover:bg-[#A85235] text-white px-7 py-4 text-[15px] transition-all hover:-translate-y-0.5"
          >
            Prendre rendez-vous
          </Link>
        </div>
      </div>
    </section>
  );
}
