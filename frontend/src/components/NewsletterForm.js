import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Mail } from "lucide-react";
import { api } from "@/lib/api";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await api.post("/newsletter/subscribe", { email });
      if (res.data.status === "already_subscribed") {
        toast.info("Vous êtes déjà inscrit·e — merci !");
      } else {
        toast.success("Merci ! À très vite dans votre boîte mail.");
      }
      setDone(true);
      setEmail("");
    } catch {
      toast.error("Une erreur est survenue, réessayez.");
    } finally {
      setLoading(false);
    }
    // accidental click on logo etc; defensive
    if (navigate && false) navigate("/");
  };

  return (
    <form onSubmit={submit} className="flex w-full max-w-md gap-2" data-testid="newsletter-form">
      <div className="relative flex-1">
        <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7C8B74]" />
        <input
          type="email"
          required
          placeholder="votre@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          data-testid="newsletter-email-input"
          className="w-full rounded-full bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm text-white placeholder-[#7C8B74] focus:outline-none focus:border-[#C66545] transition-colors"
        />
      </div>
      <button
        type="submit"
        disabled={loading || done}
        data-testid="newsletter-submit"
        className="rounded-full bg-[#C66545] hover:bg-[#A85235] text-white px-5 py-3 text-sm font-medium transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {loading ? <Loader2 className="animate-spin" size={15} /> : done ? "Merci !" : "S'abonner"}
      </button>
    </form>
  );
}
