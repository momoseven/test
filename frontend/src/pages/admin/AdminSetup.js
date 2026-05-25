import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

export default function AdminSetup() {
  const { admin, setup } = useAuth();
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(null);
  const [form, setForm] = useState({ email: "", password: "", confirm: "", name: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/admin/setup-status").then((r) => setAllowed(!r.data.setup_done));
  }, []);

  if (admin) return <Navigate to="/admin" replace />;
  if (allowed === false) return <Navigate to="/admin/login" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Mot de passe : 8 caractères minimum");
      return;
    }
    setLoading(true);
    try {
      await setup(form.email, form.password, form.name || "Aurélie");
      toast.success("Bienvenue dans votre espace !");
      navigate("/admin");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen px-6 py-16 bg-[#FDFDF9] flex items-center justify-center" data-testid="admin-setup-page">
      <div className="w-full max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F5F5ED] text-[#C66545]">
            <ShieldCheck size={26} />
          </div>
          <p className="mt-6 text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Premier lancement</p>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">Créez votre compte administrateur</h1>
          <p className="mt-4 text-sm text-[#5C665D]">
            Cette étape n'est disponible qu'une seule fois. Choisissez bien vos identifiants — vous pourrez ensuite gérer rendez-vous, témoignages, horaires et newsletter.
          </p>
        </div>

        <form onSubmit={submit} className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-7 space-y-5">
          <div>
            <Label htmlFor="s-name">Votre nom</Label>
            <Input id="s-name" data-testid="setup-name" placeholder="Aurélie Moreau" className="mt-2 rounded-xl"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="s-email">Email *</Label>
            <Input id="s-email" type="email" required data-testid="setup-email" placeholder="aurelie@cabinet.fr" className="mt-2 rounded-xl"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="s-pw">Mot de passe * <span className="text-xs text-[#7C8B74]">(8 caractères min.)</span></Label>
            <Input id="s-pw" type="password" required data-testid="setup-password" className="mt-2 rounded-xl"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="s-pw2">Confirmer le mot de passe *</Label>
            <Input id="s-pw2" type="password" required data-testid="setup-password-confirm" className="mt-2 rounded-xl"
              value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </div>
          <Button
            type="submit"
            disabled={loading}
            data-testid="setup-submit"
            className="w-full rounded-full bg-[#C66545] hover:bg-[#A85235] py-6 text-[15px]"
          >
            {loading ? <Loader2 className="animate-spin" size={16} /> : "Créer le compte"}
          </Button>
        </form>
      </div>
    </section>
  );
}
