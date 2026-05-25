import { Link, NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { to: "/", label: "Accueil" },
  { to: "/a-propos", label: "À propos" },
  { to: "/conseils", label: "Conseils" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-testid="site-navbar"
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? "backdrop-blur-xl bg-[#FDFDF9]/80 border-b border-[#E8E8E0]" : "bg-transparent"
      }`}
    >
      <nav className="px-6 md:px-12 lg:px-24 h-20 flex items-center justify-between">
        <Link to="/" data-testid="nav-logo" className="flex items-center gap-2 group">
          <span className="w-9 h-9 rounded-full bg-[#C66545] text-white grid place-items-center font-serif text-lg">
            A
          </span>
          <div className="leading-tight">
            <p className="font-serif text-lg text-[#2B332C]">Aurélie Moreau</p>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#7C8B74]">Nutritionniste</p>
          </div>
        </Link>

        <ul className="hidden md:flex items-center gap-9">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.to === "/"}
                data-testid={`nav-link-${l.label.toLowerCase().replace(/\s/g, "-")}`}
                className={({ isActive }) =>
                  `text-[15px] underline-grow ${isActive ? "text-[#C66545]" : "text-[#2B332C] hover:text-[#C66545]"}`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <Link
          to="/rendez-vous"
          data-testid="nav-cta-booking"
          className="hidden md:inline-flex items-center rounded-full bg-[#C66545] hover:bg-[#A85235] text-white px-6 py-3 text-sm font-medium transition-all hover:-translate-y-0.5 shadow-sm hover:shadow-md"
        >
          Prendre rendez-vous
        </Link>

        <button
          data-testid="mobile-menu-toggle"
          aria-label="Menu"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden w-10 h-10 grid place-items-center rounded-full border border-[#E8E8E0]"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-[#E8E8E0] bg-[#FDFDF9]" data-testid="mobile-menu">
          <ul className="px-6 py-4 space-y-3">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `block py-2 text-base ${isActive ? "text-[#C66545]" : "text-[#2B332C]"}`
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
            <li>
              <Link
                to="/rendez-vous"
                onClick={() => setOpen(false)}
                data-testid="mobile-cta-booking"
                className="inline-flex w-full justify-center rounded-full bg-[#C66545] text-white px-5 py-3 text-sm font-medium"
              >
                Prendre rendez-vous
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
