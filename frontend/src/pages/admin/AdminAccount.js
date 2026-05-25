import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, KeyRound, UserCircle, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";

export default function AdminAccount() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      toast.error("Les nouveaux mots de passe ne correspondent pas");
      return;
    }
    if (form.next.length < 8) {
      toast.error("Mot de passe : 8 caractères minimum");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/change-password", {
        current_password: form.current,
        new_password: form.next,
      });
      toast.success("Mot de passe modifié — vous restez connecté·e.");
      setForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erreur lors du changement");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div data-testid="admin-account" className="max-w-2xl space-y-8">
      <div>
        <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Mon compte</p>
        <h1 className="mt-2 font-serif text-3xl md:text-4xl">Profil & sécurité</h1>
      </div>

      <section className="rounded-3xl border border-[#E8E8E0] bg-white p-7">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#FDF1EC] text-[#C66545] grid place-items-center">
            <UserCircle size={26} />
          </div>
          <div>
            <p className="font-medium">{admin?.name || "Admin"}</p>
            <p className="text-sm text-[#7C8B74]">{admin?.email}</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[#E8E8E0] bg-white p-7">
        <div className="flex items-center gap-3 mb-4">
          <KeyRound size={18} className="text-[#C66545]" />
          <h2 className="font-serif text-xl">Changer mon mot de passe</h2>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="ac-cur">Mot de passe actuel</Label>
            <Input id="ac-cur" type="password" required data-testid="account-current-password" className="mt-1 rounded-xl"
              value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ac-new">Nouveau mot de passe</Label>
              <Input id="ac-new" type="password" required data-testid="account-new-password" className="mt-1 rounded-xl"
                value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="ac-conf">Confirmer</Label>
              <Input id="ac-conf" type="password" required data-testid="account-confirm-password" className="mt-1 rounded-xl"
                value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
            </div>
          </div>
          <Button type="submit" disabled={loading} data-testid="account-change-submit"
            className="rounded-full bg-[#C66545] hover:bg-[#A85235] px-7 py-6 text-[15px]">
            {loading ? <Loader2 className="animate-spin" size={16}/> : "Enregistrer le nouveau mot de passe"}
          </Button>
        </form>
      </section>

      <section className="rounded-3xl border border-[#E8E8E0] bg-white p-7">
        <h2 className="font-serif text-xl">Session</h2>
        <p className="mt-2 text-sm text-[#5C665D]">Vous serez déconnecté·e et redirigé·e vers la page de connexion.</p>
        <Button onClick={handleLogout} variant="outline"
          className="mt-4 rounded-full px-6 py-5 text-[14px] border-[#E8E8E0] hover:border-[#C66545] hover:text-[#C66545]">
          <LogOut size={14} className="mr-2" /> Se déconnecter
        </Button>
      </section>
    </div>
  );
}
