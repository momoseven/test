import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

export default function AdminLogin() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/admin/setup-status").then((r) => setSetupNeeded(!r.data.setup_done));
  }, []);

  if (admin) return <Navigate to="/admin" replace />;
  if (setupNeeded) return <Navigate to="/admin/setup" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success("Bon retour !");
      navigate("/admin");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Identifiants incorrects");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen px-6 py-16 bg-[#FDFDF9] flex items-center justify-center" data-testid="admin-login-page">
      <div className="w-full max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F5F5ED] text-[#C66545]">
            <Lock size={24} />
          </div>
          <p className="mt-6 text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Espace privé</p>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">Connexion</h1>
        </div>

        <form onSubmit={submit} className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-7 space-y-5">
          <div>
            <Label htmlFor="l-email">Email</Label>
            <Input id="l-email" type="email" required data-testid="login-email" className="mt-2 rounded-xl"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="l-pw">Mot de passe</Label>
            <Input id="l-pw" type="password" required data-testid="login-password" className="mt-2 rounded-xl"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <Button type="submit" disabled={loading} data-testid="login-submit"
            className="w-full rounded-full bg-[#C66545] hover:bg-[#A85235] py-6 text-[15px]">
            {loading ? <Loader2 className="animate-spin" size={16} /> : "Se connecter"}
          </Button>
          <Link to="/admin/forgot-password" data-testid="login-forgot-link" className="block text-center text-sm text-[#C66545] hover:underline">
            Mot de passe oublié ?
          </Link>
          <Link to="/" className="block text-center text-sm text-[#7C8B74] hover:text-[#C66545]">← Retour au site</Link>
        </form>
      </div>
    </section>
  );
}
