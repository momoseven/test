import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

export default function AdminResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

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
      await api.post("/auth/reset-password", { token, new_password: form.password });
      setDone(true);
      toast.success("Mot de passe mis à jour");
      setTimeout(() => navigate("/admin/login"), 2500);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erreur lors de la réinitialisation");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <section className="min-h-screen px-6 py-16 grid place-items-center text-center">
        <div>
          <h1 className="font-serif text-3xl">Lien invalide</h1>
          <Link to="/admin/login" className="mt-4 inline-block text-[#C66545]">Retour à la connexion</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen px-6 py-16 bg-[#FDFDF9] flex items-center justify-center" data-testid="admin-reset-page">
      <div className="w-full max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F5F5ED] text-[#C66545]">
            {done ? <CheckCircle2 size={26} /> : <KeyRound size={24} />}
          </div>
          <p className="mt-6 text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Réinitialisation</p>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">
            {done ? "Mot de passe modifié" : "Nouveau mot de passe"}
          </h1>
        </div>

        {done ? (
          <div className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-7 text-center" data-testid="reset-success">
            <p className="text-[#5C665D]">Redirection vers la page de connexion…</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-7 space-y-5">
            <div>
              <Label htmlFor="r-pw">Nouveau mot de passe <span className="text-xs text-[#7C8B74]">(8 caractères min.)</span></Label>
              <Input id="r-pw" type="password" required data-testid="reset-password" className="mt-2 rounded-xl"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="r-pw2">Confirmer</Label>
              <Input id="r-pw2" type="password" required data-testid="reset-password-confirm" className="mt-2 rounded-xl"
                value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
            </div>
            <Button type="submit" disabled={loading} data-testid="reset-submit"
              className="w-full rounded-full bg-[#C66545] hover:bg-[#A85235] py-6 text-[15px]">
              {loading ? <Loader2 className="animate-spin" size={16} /> : "Modifier le mot de passe"}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
