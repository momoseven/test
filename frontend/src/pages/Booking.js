import { useEffect, useMemo, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { fr } from "date-fns/locale";

function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function Booking() {
  const [services, setServices] = useState([]);
  const [date, setDate] = useState(undefined);
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    service: "",
    time_slot: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    api.get("/services").then((r) => setServices(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!date) {
      setAvailability(null);
      return;
    }
    setLoadingSlots(true);
    api
      .get("/booking/availability", { params: { date_iso: toISODate(date) } })
      .then((r) => setAvailability(r.data))
      .catch(() => toast.error("Impossible de charger les créneaux"))
      .finally(() => setLoadingSlots(false));
    setForm((f) => ({ ...f, time_slot: "" }));
  }, [date]);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const isDisabled = (d) => {
    if (d < today) return true;
    const day = d.getDay();
    return day === 0 || day === 6;
  };

  const canSubmit =
    form.full_name && form.email && form.phone && form.service && form.time_slot && date;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      toast.error("Merci de compléter tous les champs requis.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        appointment_date: toISODate(date),
      };
      const res = await api.post("/appointments", payload);
      setSuccess(res.data);
      toast.success("Rendez-vous confirmé · email envoyé !");
    } catch (err) {
      const msg = err?.response?.data?.detail || "Erreur lors de la réservation";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <section className="px-6 md:px-12 lg:px-24 py-24 max-w-3xl mx-auto text-center" data-testid="booking-success">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#F5F5ED] grid place-items-center text-[#C66545]">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="mt-8 font-serif text-5xl md:text-6xl leading-tight">Merci, {success.full_name.split(" ")[0]}.</h1>
        <p className="mt-6 text-[#5C665D] text-lg">
          Votre rendez-vous est confirmé pour le <strong>{success.appointment_date}</strong> à <strong>{success.time_slot}</strong>.
        </p>
        <p className="mt-2 text-sm text-[#7C8B74]">
          {success.email_sent
            ? `Un email de confirmation vient d'être envoyé à ${success.email}.`
            : "Votre rendez-vous est bien enregistré. (Envoi d'email non disponible)"}
        </p>
        <div className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-8 text-left">
          <p className="text-xs uppercase tracking-[0.2em] text-[#7C8B74]">Récapitulatif</p>
          <dl className="mt-4 grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-[#5C665D]">Prestation</dt><dd>{success.service_label}</dd>
            <dt className="text-[#5C665D]">Date</dt><dd>{success.appointment_date}</dd>
            <dt className="text-[#5C665D]">Heure</dt><dd>{success.time_slot}</dd>
            <dt className="text-[#5C665D]">Téléphone</dt><dd>{success.phone}</dd>
          </dl>
        </div>
        <Button
          data-testid="booking-new-btn"
          onClick={() => { setSuccess(null); setDate(undefined); setForm({ full_name: "", email: "", phone: "", service: "", time_slot: "", message: "" }); }}
          className="mt-10 rounded-full bg-[#C66545] hover:bg-[#A85235] px-7 py-6 text-[15px]"
        >
          Prendre un autre rendez-vous
        </Button>
      </section>
    );
  }

  return (
    <section className="px-6 md:px-12 lg:px-24 py-16" data-testid="booking-page">
      <div className="max-w-6xl mx-auto">
        <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Réservation en ligne</p>
        <h1 className="mt-3 font-serif text-5xl md:text-6xl leading-tight">Choisissez votre <span className="italic text-[#C66545]">moment</span>.</h1>
        <p className="mt-6 text-[#5C665D] max-w-2xl">
          Le cabinet est ouvert du lundi au vendredi. Sélectionnez une date puis un créneau pour commencer.
        </p>

        <form onSubmit={handleSubmit} className="mt-12 grid lg:grid-cols-12 gap-8">
          {/* Calendar */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#E8E8E0] bg-white p-6">
              <Label className="text-xs tracking-[0.2em] uppercase text-[#7C8B74]">1. Date</Label>
              <div className="mt-3 flex justify-center">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  disabled={isDisabled}
                  locale={fr}
                  data-testid="booking-calendar"
                  className="rounded-2xl"
                />
              </div>
            </div>
          </div>

          {/* Slots + form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-[#E8E8E0] bg-white p-6">
              <Label className="text-xs tracking-[0.2em] uppercase text-[#7C8B74]">2. Créneau</Label>
              {!date && <p className="mt-4 text-sm text-[#7C8B74]">Sélectionnez d'abord une date.</p>}
              {date && loadingSlots && (
                <p className="mt-4 text-sm text-[#7C8B74] flex items-center gap-2"><Loader2 className="animate-spin" size={14} /> Chargement…</p>
              )}
              {date && availability && availability.closed && (
                <p className="mt-4 text-sm text-[#C66545]">Le cabinet est fermé ce jour.</p>
              )}
              {date && availability && !availability.closed && (
                <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 gap-2" data-testid="time-slots-grid">
                  {["09:00","10:00","11:00","14:00","15:00","16:00","17:00"].map((s) => {
                    const isAvailable = availability.available.includes(s);
                    const selected = form.time_slot === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => setForm((f) => ({ ...f, time_slot: s }))}
                        data-testid={`slot-${s}`}
                        className={`rounded-full px-4 py-3 text-sm border transition-all flex items-center justify-center gap-1
                          ${selected ? "bg-[#C66545] text-white border-[#C66545]"
                                     : isAvailable ? "border-[#E8E8E0] hover:border-[#C66545] hover:text-[#C66545]"
                                                   : "border-[#E8E8E0] text-[#7C8B74]/50 line-through cursor-not-allowed"}`}
                      >
                        <Clock size={12} /> {s}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-[#E8E8E0] bg-white p-6 space-y-5">
              <Label className="text-xs tracking-[0.2em] uppercase text-[#7C8B74]">3. Vos informations</Label>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="full_name" className="text-sm">Nom complet *</Label>
                  <Input
                    id="full_name"
                    data-testid="input-full-name"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Jeanne Dupont"
                    className="mt-2 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone" className="text-sm">Téléphone *</Label>
                  <Input
                    id="phone"
                    data-testid="input-phone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="06 12 34 56 78"
                    className="mt-2 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="email" className="text-sm">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  data-testid="input-email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jeanne@email.com"
                  className="mt-2 rounded-xl"
                  required
                />
              </div>

              <div>
                <Label className="text-sm">Type de consultation *</Label>
                <Select value={form.service} onValueChange={(v) => setForm({ ...form, service: v })}>
                  <SelectTrigger className="mt-2 rounded-xl" data-testid="select-service">
                    <SelectValue placeholder="Choisir une prestation" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s.key} value={s.key} data-testid={`service-option-${s.key}`}>
                        {s.label} — {s.duration} · {s.price}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="message" className="text-sm">Un mot pour Aurélie (optionnel)</Label>
                <Textarea
                  id="message"
                  data-testid="input-message"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Quelques précisions sur votre demande…"
                  className="mt-2 rounded-xl min-h-[100px]"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting || !canSubmit}
                data-testid="booking-submit-button"
                className="w-full rounded-full bg-[#C66545] hover:bg-[#A85235] py-6 text-[15px]"
              >
                {submitting ? (
                  <span className="inline-flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Enregistrement…</span>
                ) : (
                  "Confirmer le rendez-vous"
                )}
              </Button>
              <p className="text-xs text-[#7C8B74] text-center">
                En confirmant, vous recevrez un email récapitulatif. Vos données restent confidentielles.
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
