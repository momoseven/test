import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

export default function AdminForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
      toast.success("Si un compte existe, un email vient de partir.");
    } catch {
      toast.error("Une erreur est survenue, réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen px-6 py-16 bg-[#FDFDF9] flex items-center justify-center" data-testid="admin-forgot-page">
      <div className="w-full max-w-md">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F5F5ED] text-[#C66545]">
            <Mail size={24} />
          </div>
          <p className="mt-6 text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Mot de passe oublié</p>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl leading-tight">Recevoir un lien</h1>
          <p className="mt-4 text-sm text-[#5C665D]">
            Indiquez l'email de votre compte administrateur. Vous recevrez un lien de réinitialisation valable 1 heure.
          </p>
        </div>

        {sent ? (
          <div className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-7 text-center" data-testid="forgot-sent">
            <p className="text-[15px] text-[#2B332C]">Vérifiez votre boîte mail.</p>
            <p className="mt-2 text-sm text-[#7C8B74]">
              Le lien n'est valable qu'une heure. S'il n'arrive pas, vérifiez les indésirables ou réessayez.
            </p>
            <Link to="/admin/login" className="mt-6 inline-flex items-center gap-2 text-sm text-[#C66545]">
              <ArrowLeft size={14} /> Retour à la connexion
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-10 rounded-3xl border border-[#E8E8E0] bg-white p-7 space-y-5">
            <div>
              <Label htmlFor="f-email">Email</Label>
              <Input id="f-email" type="email" required data-testid="forgot-email" className="mt-2 rounded-xl"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" disabled={loading} data-testid="forgot-submit"
              className="w-full rounded-full bg-[#C66545] hover:bg-[#A85235] py-6 text-[15px]">
              {loading ? <Loader2 className="animate-spin" size={16} /> : "Envoyer le lien"}
            </Button>
            <Link to="/admin/login" className="block text-center text-sm text-[#7C8B74] hover:text-[#C66545]">
              ← Retour à la connexion
            </Link>
          </form>
        )}
      </div>
    </section>
  );
}
