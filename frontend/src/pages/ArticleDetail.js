import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";

export default function ArticleDetail() {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.get(`/articles/${slug}`)
      .then((r) => setArticle(r.data))
      .catch(() => setError(true));
  }, [slug]);

  if (error) {
    return (
      <section className="px-6 md:px-12 lg:px-24 py-24 max-w-3xl mx-auto text-center">
        <h1 className="font-serif text-4xl">Article introuvable</h1>
        <Link to="/conseils" className="mt-6 inline-flex items-center gap-2 text-[#C66545]">
          <ArrowLeft size={16} /> Retour aux conseils
        </Link>
      </section>
    );
  }

  if (!article) return <section className="px-6 py-24 text-center text-[#7C8B74]">Chargement…</section>;

  return (
    <article className="px-6 md:px-12 lg:px-24 py-16" data-testid="article-detail">
      <div className="max-w-3xl mx-auto">
        <Link to="/conseils" className="inline-flex items-center gap-2 text-sm text-[#7C8B74] hover:text-[#C66545]">
          <ArrowLeft size={14} /> Tous les articles
        </Link>
        <p className="mt-8 text-xs tracking-[0.22em] uppercase text-[#7C8B74]">
          {article.category} · {article.read_time} · {article.published_at}
        </p>
        <h1 className="mt-4 font-serif text-5xl md:text-6xl leading-[1.05]" data-testid="article-title">{article.title}</h1>
        <p className="mt-6 text-xl text-[#5C665D] leading-relaxed">{article.excerpt}</p>
      </div>

      <div className="max-w-4xl mx-auto mt-12">
        <img src={article.cover} alt={article.title} className="w-full rounded-[2rem] aspect-[16/9] object-cover" />
      </div>

      <div className="max-w-3xl mx-auto mt-12 space-y-6 text-[17px] leading-[1.85] text-[#2B332C]">
        {article.content.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="max-w-3xl mx-auto mt-20 rounded-3xl bg-[#F5F5ED] p-10 text-center">
        <h2 className="font-serif text-3xl">Envie d'un accompagnement personnalisé ?</h2>
        <p className="mt-3 text-[#5C665D]">Chaque histoire est unique. Parlons-en autour d'une première consultation.</p>
        <Link
          to="/rendez-vous"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#C66545] hover:bg-[#A85235] text-white px-7 py-4 text-[15px] transition-all hover:-translate-y-0.5"
        >
          Prendre rendez-vous
        </Link>
      </div>
    </article>
  );
}
