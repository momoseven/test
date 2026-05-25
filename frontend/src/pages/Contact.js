import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Mail, MapPin, Phone, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/contact", form);
      setSent(true);
      toast.success("Message envoyé — je reviens vers vous rapidement.");
      setForm({ name: "", email: "", message: "" });
    } catch {
      toast.error("Erreur lors de l'envoi du message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="px-6 md:px-12 lg:px-24 py-16" data-testid="contact-page">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-12">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Contact</p>
          <h1 className="mt-3 font-serif text-5xl md:text-6xl leading-tight">
            Échangeons <span className="italic text-[#C66545]">simplement</span>.
          </h1>
          <p className="mt-6 text-[#5C665D]">
            Une question avant de prendre rendez-vous ? Une demande spécifique ?
            Écrivez-moi, je vous réponds dans la journée.
          </p>

          <ul className="mt-10 space-y-5 text-[15px]">
            <li className="flex items-start gap-3"><MapPin size={18} className="text-[#C66545] mt-1" />
              <div><p className="font-medium">Cabinet</p><p className="text-[#5C665D]">12 rue des Tilleuls, 75011 Paris</p></div>
            </li>
            <li className="flex items-start gap-3"><Phone size={18} className="text-[#C66545] mt-1" />
              <div><p className="font-medium">Téléphone</p><p className="text-[#5C665D]">01 23 45 67 89</p></div>
            </li>
            <li className="flex items-start gap-3"><Mail size={18} className="text-[#C66545] mt-1" />
              <div><p className="font-medium">Email</p><p className="text-[#5C665D]">contact@aurelienutrition.fr</p></div>
            </li>
          </ul>
        </div>

        <form onSubmit={submit} className="rounded-3xl border border-[#E8E8E0] bg-white p-7 space-y-5">
          <div>
            <Label htmlFor="c-name">Nom</Label>
            <Input id="c-name" data-testid="contact-name" name="name" placeholder="Votre nom" required className="mt-2 rounded-xl"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="c-email">Email</Label>
            <Input id="c-email" type="email" data-testid="contact-email" name="email" placeholder="vous@email.com" required className="mt-2 rounded-xl"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="c-message">Message</Label>
            <Textarea id="c-message" data-testid="contact-message" name="message" placeholder="Votre message…" required className="mt-2 rounded-xl min-h-[140px]"
              value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <Button
            type="submit"
            disabled={loading || sent}
            data-testid="contact-submit"
            className="w-full rounded-full bg-[#C66545] hover:bg-[#A85235] py-6 text-[15px]"
          >
            {loading ? <span className="inline-flex items-center gap-2"><Loader2 className="animate-spin" size={16}/> Envoi…</span> : sent ? "Message envoyé ✓" : "Envoyer le message"}
          </Button>
        </form>
      </div>
    </section>
  );
}
