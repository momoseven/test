import { Link } from "react-router-dom";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import NewsletterForm from "@/components/NewsletterForm";

export default function Footer() {
  return (
    <footer data-testid="site-footer" className="mt-24 bg-[#2B332C] text-[#E8E8E0]">
      {/* Newsletter band */}
      <div className="px-6 md:px-12 lg:px-24 py-14 border-b border-white/5 grid lg:grid-cols-2 gap-8 items-center">
        <div>
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#7C8B74]">Newsletter</p>
          <h3 className="mt-3 font-serif text-3xl md:text-4xl text-[#FDFDF9]">Une lettre mensuelle, jamais plus.</h3>
          <p className="mt-3 text-[#E8E8E0]/70 max-w-md text-sm leading-relaxed">
            Recettes de saison, conseils nutrition et nouvelles du cabinet. Désabonnement en un clic.
          </p>
        </div>
        <div className="flex justify-start lg:justify-end">
          <NewsletterForm />
        </div>
      </div>

      <div className="px-6 md:px-12 lg:px-24 py-16 grid md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <p className="font-serif text-3xl text-[#FDFDF9]">Aurélie Moreau</p>
          <p className="mt-2 text-sm tracking-[0.2em] uppercase text-[#7C8B74]">
            Diététicienne-Nutritionniste
          </p>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[#E8E8E0]/80">
            Un accompagnement humain, sans régime, pour retrouver une relation
            apaisée à votre assiette. À Paris ou en visio.
          </p>
        </div>

        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#7C8B74]">Cabinet</p>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 text-[#C66545]" /> 12 rue des Tilleuls, 75011 Paris</li>
            <li className="flex items-start gap-2"><Phone size={15} className="mt-0.5 text-[#C66545]" /> 01 23 45 67 89</li>
            <li className="flex items-start gap-2"><Mail size={15} className="mt-0.5 text-[#C66545]" /> contact@aurelienutrition.fr</li>
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#7C8B74]">Naviguer</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link to="/a-propos" className="hover:text-[#C66545]">À propos</Link></li>
            <li><Link to="/conseils" className="hover:text-[#C66545]">Conseils</Link></li>
            <li><Link to="/rendez-vous" className="hover:text-[#C66545]">Prendre RDV</Link></li>
            <li><Link to="/contact" className="hover:text-[#C66545]">Contact</Link></li>
          </ul>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm text-[#E8E8E0]/70 hover:text-[#C66545]">
            <Instagram size={16} /> @aurelie.nutrition
          </a>
        </div>
      </div>
      <div className="border-t border-white/5 px-6 md:px-12 lg:px-24 py-6 text-xs text-[#7C8B74] flex flex-col md:flex-row md:justify-between gap-2">
        <p>© {new Date().getFullYear()} Cabinet Aurélie Moreau. Tous droits réservés.</p>
        <p>Diététicienne-Nutritionniste — ADELI n°75 99 12345 6</p>
      </div>
    </footer>
  );
}
