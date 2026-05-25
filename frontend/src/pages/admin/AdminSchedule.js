import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2 } from "lucide-react";

const DAYS = [
  { key: 0, label: "Lundi" },
  { key: 1, label: "Mardi" },
  { key: 2, label: "Mercredi" },
  { key: 3, label: "Jeudi" },
  { key: 4, label: "Vendredi" },
  { key: 5, label: "Samedi" },
  { key: 6, label: "Dimanche" },
];

export default function AdminSchedule() {
  const [data, setData] = useState(null);
  const [newSlot, setNewSlot] = useState("");
  const [newHoliday, setNewHoliday] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/admin/schedule").then((r) => setData(r.data));
  }, []);

  const toggleDay = (day) => {
    const set = new Set(data.open_days);
    set.has(day) ? set.delete(day) : set.add(day);
    setData({ ...data, open_days: Array.from(set).sort() });
  };

  const addSlot = () => {
    if (!/^\d{2}:\d{2}$/.test(newSlot)) {
      toast.error("Format attendu : HH:MM (ex. 14:30)");
      return;
    }
    if (data.time_slots.includes(newSlot)) {
      toast.info("Ce créneau existe déjà");
      return;
    }
    setData({ ...data, time_slots: [...data.time_slots, newSlot].sort() });
    setNewSlot("");
  };

  const removeSlot = (s) => setData({ ...data, time_slots: data.time_slots.filter((x) => x !== s) });

  const addHoliday = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newHoliday)) {
      toast.error("Format attendu : AAAA-MM-JJ");
      return;
    }
    if (data.holidays.includes(newHoliday)) {
      toast.info("Cette date existe déjà");
      return;
    }
    setData({ ...data, holidays: [...data.holidays, newHoliday].sort() });
    setNewHoliday("");
  };

  const removeHoliday = (h) => setData({ ...data, holidays: data.holidays.filter((x) => x !== h) });

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/admin/schedule", {
        open_days: data.open_days,
        time_slots: data.time_slots,
        holidays: data.holidays,
      });
      toast.success("Paramètres enregistrés");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erreur");
    } finally {
      setSaving(false);
    }
  };

  if (!data) return <div className="py-16 text-center text-[#7C8B74]"><Loader2 className="animate-spin inline"/></div>;

  return (
    <div data-testid="admin-schedule" className="space-y-8 max-w-4xl">
      <div>
        <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Configuration</p>
        <h1 className="mt-2 font-serif text-3xl md:text-4xl">Horaires & jours fériés</h1>
        <p className="mt-3 text-sm text-[#5C665D]">
          Ces paramètres pilotent automatiquement le calendrier visible par les patients.
        </p>
      </div>

      {/* Open days */}
      <section className="rounded-3xl border border-[#E8E8E0] bg-white p-7">
        <h2 className="font-serif text-xl">Jours d'ouverture</h2>
        <p className="text-sm text-[#7C8B74] mt-1">Cliquez pour activer ou désactiver un jour.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const active = data.open_days.includes(d.key);
            return (
              <button
                key={d.key}
                onClick={() => toggleDay(d.key)}
                data-testid={`day-${d.key}`}
                className={`rounded-full px-5 py-2.5 text-sm border transition-all ${
                  active ? "bg-[#C66545] text-white border-[#C66545]" : "border-[#E8E8E0] hover:border-[#C66545]"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Slots */}
      <section className="rounded-3xl border border-[#E8E8E0] bg-white p-7">
        <h2 className="font-serif text-xl">Créneaux horaires</h2>
        <p className="text-sm text-[#7C8B74] mt-1">Tous les créneaux possibles sur un jour ouvert.</p>
        <div className="mt-5 flex flex-wrap gap-2 mb-5">
          {data.time_slots.map((s) => (
            <span key={s} className="inline-flex items-center gap-2 rounded-full bg-[#F5F5ED] px-4 py-2 text-sm">
              {s}
              <button onClick={() => removeSlot(s)} data-testid={`remove-slot-${s}`} aria-label="Supprimer" className="text-[#7C8B74] hover:text-red-500">
                <Trash2 size={12} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1 max-w-xs">
            <Label htmlFor="new-slot">Ajouter un créneau (HH:MM)</Label>
            <Input id="new-slot" data-testid="new-slot-input" placeholder="14:30" className="mt-1 rounded-xl"
              value={newSlot} onChange={(e) => setNewSlot(e.target.value)} />
          </div>
          <Button onClick={addSlot} data-testid="add-slot-btn" className="rounded-full bg-[#2B332C] hover:bg-[#1f2521]">
            <Plus size={14} className="mr-1" /> Ajouter
          </Button>
        </div>
      </section>

      {/* Holidays */}
      <section className="rounded-3xl border border-[#E8E8E0] bg-white p-7">
        <h2 className="font-serif text-xl">Jours de fermeture exceptionnelle</h2>
        <p className="text-sm text-[#7C8B74] mt-1">Vacances, congés, jours fériés…</p>
        <div className="mt-5 space-y-2 mb-5">
          {data.holidays.length === 0 && <p className="text-sm text-[#7C8B74]">Aucun jour fermé.</p>}
          {data.holidays.map((h) => (
            <div key={h} className="flex items-center justify-between rounded-2xl bg-[#F5F5ED] px-4 py-2.5 text-sm">
              <span>{h}</span>
              <button onClick={() => removeHoliday(h)} data-testid={`remove-holiday-${h}`} aria-label="Supprimer"
                className="text-[#7C8B74] hover:text-red-500">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1 max-w-xs">
            <Label htmlFor="new-holiday">Ajouter une date (AAAA-MM-JJ)</Label>
            <Input id="new-holiday" type="date" data-testid="new-holiday-input" className="mt-1 rounded-xl"
              value={newHoliday} onChange={(e) => setNewHoliday(e.target.value)} />
          </div>
          <Button onClick={addHoliday} data-testid="add-holiday-btn" className="rounded-full bg-[#2B332C] hover:bg-[#1f2521]">
            <Plus size={14} className="mr-1" /> Ajouter
          </Button>
        </div>
      </section>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} data-testid="save-schedule"
          className="rounded-full bg-[#C66545] hover:bg-[#A85235] px-8 py-6 text-[15px]">
          {saving ? <Loader2 className="animate-spin" size={16}/> : "Enregistrer les modifications"}
        </Button>
      </div>
    </div>
  );
}
