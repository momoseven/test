import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { CheckCircle2, Trash2, XCircle, Clock as ClockIcon, Mail, Phone, Loader2, BellRing } from "lucide-react";

const STATUS_STYLE = {
  confirmed: "bg-[#FDF1EC] text-[#C66545] border-[#C66545]/30",
  done: "bg-[#EEF2EC] text-[#4F6451] border-[#7C8B74]/30",
  cancelled: "bg-[#F5F5ED] text-[#7C8B74] border-[#E8E8E0] line-through",
};

const STATUS_LABEL = {
  confirmed: "Confirmé",
  done: "Terminé",
  cancelled: "Annulé",
};

export default function AdminAppointments() {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState("all");
  const [runningReminders, setRunningReminders] = useState(false);

  const load = () => {
    api.get("/admin/appointments").then((r) => setItems(r.data));
  };

  useEffect(() => { load(); }, []);

  const runReminders = async () => {
    setRunningReminders(true);
    try {
      const res = await api.post("/admin/reminders/run");
      const { sent, failed, checked, date } = res.data;
      if (checked === 0) {
        toast.info(`Aucun RDV programmé pour demain (${date}).`);
      } else {
        toast.success(`Rappels envoyés : ${sent} / ${checked} (${failed} échec${failed > 1 ? "s" : ""})`);
      }
      load();
    } catch {
      toast.error("Erreur lors de l'envoi des rappels");
    } finally {
      setRunningReminders(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/admin/appointments/${id}`, { status });
      toast.success(`RDV ${STATUS_LABEL[status].toLowerCase()}`);
      load();
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Supprimer définitivement ce rendez-vous ?")) return;
    try {
      await api.delete(`/admin/appointments/${id}`);
      toast.success("Rendez-vous supprimé");
      load();
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  if (items === null) return <Loader />;

  const filtered = filter === "all" ? items : items.filter((a) => a.status === filter);

  return (
    <div data-testid="admin-appointments">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Gestion</p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">Rendez-vous</h1>
          <p className="mt-2 text-sm text-[#7C8B74]">Les rappels J-1 sont envoyés automatiquement chaque heure.</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <button
            onClick={runReminders}
            disabled={runningReminders}
            data-testid="run-reminders"
            className="inline-flex items-center gap-2 rounded-full bg-[#7C8B74] hover:bg-[#6A7763] text-white px-5 py-2.5 text-sm transition-all disabled:opacity-60"
          >
            {runningReminders ? <Loader2 className="animate-spin" size={14} /> : <BellRing size={14} />}
            Envoyer les rappels J-1
          </button>
          {["all", "confirmed", "done", "cancelled"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              data-testid={`filter-${s}`}
              className={`rounded-full px-4 py-2 text-sm border transition-all ${
                filter === s ? "bg-[#2B332C] text-white border-[#2B332C]" : "border-[#E8E8E0] hover:border-[#C66545] hover:text-[#C66545]"
              }`}
            >
              {s === "all" ? "Tous" : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#E8E8E0] p-10 text-center text-[#7C8B74]">
          Aucun rendez-vous dans cette vue.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[#E8E8E0] bg-white">
          <table className="w-full text-sm" data-testid="appointments-table">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[0.18em] text-[#7C8B74] border-b border-[#E8E8E0]">
                <th className="px-5 py-4">Date & créneau</th>
                <th className="px-5 py-4">Patient</th>
                <th className="px-5 py-4">Contact</th>
                <th className="px-5 py-4">Prestation</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className="border-b border-[#F5F5ED] last:border-0 hover:bg-[#FDFDF9]">
                  <td className="px-5 py-4">
                    <p className="font-serif text-lg">{a.appointment_date}</p>
                    <p className="text-[#7C8B74] text-xs flex items-center gap-1"><ClockIcon size={12} /> {a.time_slot}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium">{a.full_name}</p>
                    {a.message && <p className="text-xs text-[#7C8B74] line-clamp-1 max-w-xs">"{a.message}"</p>}
                  </td>
                  <td className="px-5 py-4">
                    <p className="flex items-center gap-1 text-xs text-[#5C665D]"><Mail size={11} /> {a.email}</p>
                    <p className="flex items-center gap-1 text-xs text-[#5C665D] mt-0.5"><Phone size={11} /> {a.phone}</p>
                  </td>
                  <td className="px-5 py-4 text-[#5C665D]">{a.service_label}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-block rounded-full border px-3 py-1 text-xs ${STATUS_STYLE[a.status] || ""}`}>
                      {STATUS_LABEL[a.status] || a.status}
                    </span>
                    {a.reminder_sent && (
                      <span title="Rappel J-1 envoyé" className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#EEF2EC] text-[#4F6451] px-2 py-0.5 text-[10px]">
                        <BellRing size={9} /> rappelé
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap space-x-1">
                    {a.status !== "done" && (
                      <button onClick={() => updateStatus(a.id, "done")} data-testid={`done-${a.id}`}
                        title="Marquer terminé"
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-[#7C8B74] hover:text-[#7C8B74]">
                        <CheckCircle2 size={13} /> Terminé
                      </button>
                    )}
                    {a.status !== "cancelled" && (
                      <button onClick={() => updateStatus(a.id, "cancelled")} data-testid={`cancel-${a.id}`}
                        title="Annuler"
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-[#C66545] hover:text-[#C66545]">
                        <XCircle size={13} /> Annuler
                      </button>
                    )}
                    <button onClick={() => remove(a.id)} data-testid={`delete-${a.id}`}
                      title="Supprimer"
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-red-500 hover:text-red-500">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Loader() {
  return <div className="py-16 text-center text-[#7C8B74]"><Loader2 className="animate-spin inline" /></div>;
}
