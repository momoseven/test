import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { api } from "@/lib/api";

export default function Testimonials() {
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    api.get("/testimonials").then((r) => setItems(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 7000);
    return () => clearInterval(t);
  }, [items.length]);

  if (!items.length) return null;

  const current = items[idx];

  return (
    <section className="px-6 md:px-12 lg:px-24 py-24 bg-[#F5F5ED]" data-testid="testimonials-section">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-end justify-between flex-wrap gap-6 mb-12">
          <div>
            <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Ils m'ont fait confiance</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">Des histoires, <span className="italic text-[#C66545]">vraies</span>.</h2>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setIdx((i) => (i - 1 + items.length) % items.length)}
              data-testid="testimonial-prev"
              aria-label="Témoignage précédent"
              className="w-11 h-11 rounded-full border border-[#E8E8E0] bg-white grid place-items-center hover:border-[#C66545] hover:text-[#C66545] transition-all"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => setIdx((i) => (i + 1) % items.length)}
              data-testid="testimonial-next"
              aria-label="Témoignage suivant"
              className="w-11 h-11 rounded-full border border-[#E8E8E0] bg-white grid place-items-center hover:border-[#C66545] hover:text-[#C66545] transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div key={current.id} className="rounded-[2rem] bg-white border border-[#E8E8E0] p-10 md:p-14 fade-up" data-testid="testimonial-card">
          <Quote size={28} className="text-[#C66545]" />
          <p className="mt-6 font-serif text-2xl md:text-3xl leading-[1.4] text-[#2B332C]">
            « {current.content} »
          </p>
          <div className="mt-8 flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="font-medium text-[#2B332C]">{current.author}</p>
              {current.role && <p className="text-sm text-[#7C8B74]">{current.role}</p>}
            </div>
            <div className="flex gap-1 text-[#C66545]">
              {Array.from({ length: current.rating || 5 }).map((_, i) => (
                <Star key={i} size={16} fill="currentColor" strokeWidth={0} />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-center gap-2">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              data-testid={`testimonial-dot-${i}`}
              aria-label={`Témoignage ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${i === idx ? "w-8 bg-[#C66545]" : "w-2 bg-[#E8E8E0]"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
