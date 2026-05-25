import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, Leaf, HeartHandshake, Sparkles, CalendarDays } from "lucide-react";
import { api } from "@/lib/api";
import Testimonials from "@/components/Testimonials";

const HERO_IMG = "https://images.pexels.com/photos/5337519/pexels-photo-5337519.jpeg";
const PORTRAIT = "https://images.pexels.com/photos/37722825/pexels-photo-37722825.jpeg";

export default function Home() {
  const [articles, setArticles] = useState([]);
  const [services, setServices] = useState([]);

  useEffect(() => {
    api.get("/articles").then((r) => setArticles(r.data.slice(0, 3))).catch(() => {});
    api.get("/services").then((r) => setServices(r.data)).catch(() => {});
  }, []);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative px-6 md:px-12 lg:px-24 pt-10 md:pt-20 pb-24">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 fade-up">
            <span className="inline-flex items-center gap-2 text-xs tracking-[0.22em] uppercase text-[#7C8B74]">
              <Leaf size={14} className="text-[#C66545]" /> Cabinet de nutrition · Paris 11
            </span>
            <h1 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.02] text-[#2B332C]">
              Manger mieux,<br/>
              <span className="italic text-[#C66545]">sans jamais</span> se priver.
            </h1>
            <p className="mt-8 text-lg text-[#5C665D] max-w-xl leading-relaxed">
              Je suis Aurélie, diététicienne-nutritionniste. J'accompagne celles
              et ceux qui veulent retrouver une assiette joyeuse, équilibrée et
              durable — loin des régimes et des injonctions.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to="/rendez-vous"
                data-testid="hero-cta-booking"
                className="inline-flex items-center gap-2 rounded-full bg-[#C66545] text-white px-7 py-4 text-[15px] hover:bg-[#A85235] hover:-translate-y-0.5 transition-all shadow-sm"
              >
                <CalendarDays size={17} /> Réserver une consultation
              </Link>
              <Link
                to="/conseils"
                data-testid="hero-cta-articles"
                className="inline-flex items-center gap-2 rounded-full border border-[#2B332C]/15 px-7 py-4 text-[15px] text-[#2B332C] hover:border-[#C66545] hover:text-[#C66545] transition-all"
              >
                Lire les conseils <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-14 flex flex-wrap gap-x-12 gap-y-4 text-sm text-[#5C665D]">
              <div><span className="font-serif text-3xl text-[#2B332C]">12+</span> années d'expérience</div>
              <div><span className="font-serif text-3xl text-[#2B332C]">1500</span> patients accompagnés</div>
              <div><span className="font-serif text-3xl text-[#2B332C]">4.9</span>/5 sur Doctolib</div>
            </div>
          </div>

          <div className="lg:col-span-5 fade-up delay-200">
            <div className="relative">
              <div className="absolute -top-6 -left-6 w-32 h-32 rounded-full bg-[#F5F5ED] -z-0" />
              <img
                src={HERO_IMG}
                alt="Bol végétarien coloré et jus vert"
                className="relative rounded-[2rem] w-full object-cover aspect-[4/5] shadow-xl"
                data-testid="hero-image"
              />
              <div className="absolute -bottom-6 -right-2 bg-white border border-[#E8E8E0] rounded-2xl p-4 shadow-md max-w-[220px]">
                <div className="flex items-center gap-2 text-xs text-[#7C8B74]"><Sparkles size={14} className="text-[#C66545]"/> Approche</div>
                <p className="mt-1 font-serif text-lg leading-snug">Bienveillante, sans culpabilité.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="px-6 md:px-12 lg:px-24 py-20 bg-[#F5F5ED]" data-testid="services-section">
        <div className="flex items-end justify-between flex-wrap gap-6">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Mes consultations</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">Un accompagnement pensé pour vous.</h2>
          </div>
          <Link to="/rendez-vous" className="text-sm underline-grow text-[#C66545]">Voir les créneaux disponibles →</Link>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.map((s, i) => (
            <div
              key={s.key}
              data-testid={`service-card-${s.key}`}
              className={`rounded-3xl p-7 border border-[#E8E8E0] bg-white hover:-translate-y-1 transition-all duration-300 hover:shadow-lg fade-up delay-${(i + 1) * 100}`}
            >
              <div className="w-10 h-10 rounded-full bg-[#FDF1EC] grid place-items-center text-[#C66545] font-serif">
                {i + 1}
              </div>
              <h3 className="mt-5 font-serif text-2xl leading-snug">{s.label}</h3>
              <p className="mt-3 text-sm text-[#5C665D]">{s.duration} · à partir de {s.price}</p>
              <Link to="/rendez-vous" className="mt-6 inline-flex items-center gap-1 text-sm text-[#C66545]">
                Réserver <ArrowRight size={14} />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT */}
      <section className="px-6 md:px-12 lg:px-24 py-24 grid lg:grid-cols-12 gap-12 items-center" data-testid="about-section">
        <div className="lg:col-span-5 order-2 lg:order-1">
          <img
            src={PORTRAIT}
            alt="Aurélie Moreau, diététicienne"
            className="rounded-[2rem] w-full aspect-[4/5] object-cover shadow-md"
          />
        </div>
        <div className="lg:col-span-7 order-1 lg:order-2">
          <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">À propos</p>
          <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">
            Ma promesse : vous redonner <span className="italic text-[#C66545]">confiance</span>.
          </h2>
          <p className="mt-6 text-[#5C665D] leading-relaxed text-[17px]">
            Diplômée de l'École de Diététique de Paris, je consulte depuis plus de douze ans.
            Mon approche est centrée sur l'humain : pas de plans alimentaires interchangeables,
            pas d'interdits absurdes. Nous construisons ensemble une alimentation qui vous ressemble.
          </p>
          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            {[
              { icon: HeartHandshake, t: "Sans jugement", d: "Un espace d'écoute, à votre rythme." },
              { icon: Leaf, t: "Bases scientifiques", d: "Des conseils ancrés dans la nutrition moderne." },
              { icon: Sparkles, t: "Sur-mesure", d: "Un plan unique, pour votre quotidien réel." },
              { icon: CalendarDays, t: "Suivi régulier", d: "Toujours là, entre deux rendez-vous." },
            ].map((b, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-[#F5F5ED] grid place-items-center text-[#C66545] flex-shrink-0">
                  <b.icon size={16} />
                </div>
                <div>
                  <p className="font-serif text-lg">{b.t}</p>
                  <p className="text-sm text-[#5C665D]">{b.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <Testimonials />

      {/* BLOG PREVIEW */}
      <section className="px-6 md:px-12 lg:px-24 py-20" data-testid="blog-preview-section">
        <div className="flex items-end justify-between flex-wrap gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Conseils nutritionnels</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">Pour nourrir aussi votre curiosité.</h2>
          </div>
          <Link to="/conseils" className="text-sm underline-grow text-[#C66545]">Tous les articles →</Link>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {articles.map((a, i) => (
            <Link
              key={a.id}
              to={`/conseils/${a.slug}`}
              data-testid={`home-article-${a.slug}`}
              className={`group rounded-3xl border border-[#E8E8E0] overflow-hidden bg-white hover:-translate-y-1 transition-all duration-300 hover:shadow-lg fade-up delay-${(i + 1) * 100}`}
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img src={a.cover} alt={a.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              </div>
              <div className="p-6">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#7C8B74]">{a.category} · {a.read_time}</span>
                <h3 className="mt-3 font-serif text-2xl leading-tight">{a.title}</h3>
                <p className="mt-3 text-sm text-[#5C665D] line-clamp-2">{a.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA FOOTER */}
      <section className="px-6 md:px-12 lg:px-24 pb-24">
        <div className="rounded-[2.5rem] bg-[#2B332C] text-white p-10 md:p-16 grid md:grid-cols-3 gap-8 items-center">
          <div className="md:col-span-2">
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">Un premier pas. <span className="italic text-[#E8C8B5]">Aujourd'hui.</span></h2>
            <p className="mt-4 text-white/75 max-w-xl">
              30 minutes pour faire connaissance, comprendre vos besoins, et tracer une route nouvelle.
            </p>
          </div>
          <Link
            to="/rendez-vous"
            data-testid="footer-cta-booking"
            className="inline-flex justify-center items-center gap-2 rounded-full bg-[#C66545] hover:bg-[#A85235] text-white px-7 py-4 text-[15px] transition-all hover:-translate-y-0.5"
          >
            Je prends rendez-vous <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
