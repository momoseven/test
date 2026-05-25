import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { CalendarCheck, MessagesSquare, Clock, Mail as MailIcon, LogOut, Home as HomeIcon, UserCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import AdminAppointments from "@/pages/admin/AdminAppointments";
import AdminTestimonials from "@/pages/admin/AdminTestimonials";
import AdminSchedule from "@/pages/admin/AdminSchedule";
import AdminNewsletter from "@/pages/admin/AdminNewsletter";
import AdminAccount from "@/pages/admin/AdminAccount";

const TABS = [
  { key: "appointments", label: "Rendez-vous", icon: CalendarCheck },
  { key: "testimonials", label: "Témoignages", icon: MessagesSquare },
  { key: "schedule", label: "Horaires & fériés", icon: Clock },
  { key: "newsletter", label: "Newsletter", icon: MailIcon },
  { key: "account", label: "Mon compte", icon: UserCircle },
];

export default function AdminDashboard() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("appointments");
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (admin) {
      api.get("/admin/stats").then((r) => setStats(r.data)).catch(() => {});
    }
  }, [admin, tab]);

  if (admin === undefined) {
    return <section className="min-h-screen grid place-items-center text-[#7C8B74]">Chargement…</section>;
  }
  if (admin === null) return <Navigate to="/admin/login" replace />;

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div className="min-h-screen bg-[#FDFDF9]" data-testid="admin-dashboard">
      {/* Header */}
      <header className="border-b border-[#E8E8E0] bg-white">
        <div className="px-6 md:px-12 lg:px-16 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-[#C66545] text-white grid place-items-center font-serif">A</span>
            <div className="leading-tight">
              <p className="font-serif text-lg">Espace administration</p>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#7C8B74]">Connecté · {admin.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="hidden md:inline-flex items-center gap-2 text-sm text-[#5C665D] hover:text-[#C66545]">
              <HomeIcon size={15} /> Voir le site
            </Link>
            <button
              onClick={handleLogout}
              data-testid="admin-logout"
              className="inline-flex items-center gap-2 rounded-full border border-[#E8E8E0] px-4 py-2 text-sm hover:border-[#C66545] hover:text-[#C66545] transition-all"
            >
              <LogOut size={14} /> Déconnexion
            </button>
          </div>
        </div>
      </header>

      {/* Stats strip */}
      {stats && (
        <div className="px-6 md:px-12 lg:px-16 py-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 border-b border-[#E8E8E0] bg-[#F5F5ED]">
          <Stat label="RDV demain" value={stats.appointments_tomorrow} highlight />
          <Stat label="RDV à venir" value={stats.appointments_upcoming} />
          <Stat label="RDV terminés" value={stats.appointments_done} />
          <Stat label="RDV total" value={stats.appointments_total} />
          <Stat label="Témoignages" value={stats.testimonials} />
          <Stat label="Abonnés" value={stats.subscribers} />
          <Stat label="Messages" value={stats.messages} />
        </div>
      )}

      {/* Tabs */}
      <div className="px-6 md:px-12 lg:px-16 pt-6">
        <div className="flex flex-wrap gap-2 border-b border-[#E8E8E0]" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              data-testid={`tab-${t.key}`}
              className={`inline-flex items-center gap-2 px-5 py-3 text-sm border-b-2 transition-all ${
                tab === t.key
                  ? "border-[#C66545] text-[#C66545]"
                  : "border-transparent text-[#5C665D] hover:text-[#C66545]"
              }`}
            >
              <t.icon size={15} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <main className="px-6 md:px-12 lg:px-16 py-8 pb-24">
        {tab === "appointments" && <AdminAppointments />}
        {tab === "testimonials" && <AdminTestimonials />}
        {tab === "schedule" && <AdminSchedule />}
        {tab === "newsletter" && <AdminNewsletter />}
        {tab === "account" && <AdminAccount />}
      </main>
    </div>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div className={`rounded-2xl px-4 py-3 ${highlight ? "bg-[#FDF1EC] border border-[#C66545]/30" : "bg-white border border-[#E8E8E0]"}`}>
      <p className={`text-[11px] uppercase tracking-[0.18em] ${highlight ? "text-[#C66545]" : "text-[#7C8B74]"}`}>{label}</p>
      <p className={`mt-1 font-serif text-3xl ${highlight ? "text-[#C66545]" : "text-[#2B332C]"}`}>{value}</p>
    </div>
  );
}
