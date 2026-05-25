import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { ArrowUpRight } from "lucide-react";

export default function Articles() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/articles")
      .then((r) => setArticles(r.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="px-6 md:px-12 lg:px-24 py-16" data-testid="articles-page">
      <div className="max-w-6xl mx-auto">
        <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Conseils nutritionnels</p>
        <h1 className="mt-3 font-serif text-5xl md:text-6xl leading-tight">
          Lire pour mieux <span className="italic text-[#C66545]">comprendre</span>.
        </h1>
        <p className="mt-6 max-w-2xl text-[#5C665D] text-lg">
          Mes articles pour démêler le vrai du faux et nourrir une réflexion personnelle autour de l'alimentation.
        </p>

        {loading ? (
          <p className="mt-16 text-[#7C8B74]">Chargement des articles…</p>
        ) : (
          <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((a, i) => (
              <Link
                key={a.id}
                to={`/conseils/${a.slug}`}
                data-testid={`article-card-${a.slug}`}
                className={`group rounded-3xl overflow-hidden border border-[#E8E8E0] bg-white hover:-translate-y-1 hover:shadow-lg transition-all duration-300 fade-up ${
                  i === 0 ? "lg:col-span-2 lg:row-span-1" : ""
                }`}
              >
                <div className={`overflow-hidden ${i === 0 ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
                  <img src={a.cover} alt={a.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                </div>
                <div className="p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#7C8B74]">{a.category} · {a.read_time}</span>
                    <ArrowUpRight size={16} className="text-[#C66545]" />
                  </div>
                  <h2 className={`mt-4 font-serif leading-tight ${i === 0 ? "text-4xl" : "text-2xl"}`}>{a.title}</h2>
                  <p className="mt-3 text-sm text-[#5C665D] line-clamp-2">{a.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
