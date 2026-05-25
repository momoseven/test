import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Pencil, Plus, Trash2, Eye, EyeOff, Star, Loader2 } from "lucide-react";

const EMPTY = { author: "", role: "", content: "", rating: 5, published: true };

export default function AdminTestimonials() {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null | { id?, ...fields }

  const load = () => api.get("/admin/testimonials").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing.author || !editing.content) {
      toast.error("Auteur et contenu requis");
      return;
    }
    try {
      const payload = {
        author: editing.author,
        role: editing.role || "",
        content: editing.content,
        rating: Number(editing.rating) || 5,
        published: !!editing.published,
      };
      if (editing.id) {
        await api.patch(`/admin/testimonials/${editing.id}`, payload);
        toast.success("Témoignage mis à jour");
      } else {
        await api.post("/admin/testimonials", payload);
        toast.success("Témoignage ajouté");
      }
      setEditing(null);
      load();
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Supprimer ce témoignage ?")) return;
    await api.delete(`/admin/testimonials/${id}`);
    toast.success("Témoignage supprimé");
    load();
  };

  const togglePublished = async (t) => {
    await api.patch(`/admin/testimonials/${t.id}`, { ...t, published: !t.published });
    load();
  };

  if (items === null) return <div className="py-16 text-center text-[#7C8B74]"><Loader2 className="animate-spin inline" /></div>;

  return (
    <div data-testid="admin-testimonials">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Gestion</p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">Témoignages</h1>
        </div>
        <Button onClick={() => setEditing({ ...EMPTY })} data-testid="add-testimonial"
          className="rounded-full bg-[#C66545] hover:bg-[#A85235] px-6">
          <Plus size={15} className="mr-1" /> Nouveau témoignage
        </Button>
      </div>

      {/* Editor modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm grid place-items-center px-4" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-3xl border border-[#E8E8E0] w-full max-w-xl p-7" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-serif text-2xl">{editing.id ? "Modifier" : "Nouveau"} témoignage</h2>
            <div className="mt-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label>Auteur *</Label>
                  <Input data-testid="form-author" className="mt-1 rounded-xl"
                    value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} />
                </div>
                <div>
                  <Label>Rôle / description</Label>
                  <Input data-testid="form-role" className="mt-1 rounded-xl"
                    placeholder="Patient depuis 2024"
                    value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Contenu *</Label>
                <Textarea data-testid="form-content" className="mt-1 rounded-xl min-h-[120px]"
                  value={editing.content} onChange={(e) => setEditing({ ...editing, content: e.target.value })} />
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <Label>Note</Label>
                  <select data-testid="form-rating"
                    className="mt-1 rounded-xl border border-[#E8E8E0] px-3 py-2 bg-white"
                    value={editing.rating} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}>
                    {[5,4,3,2,1].map((n) => <option key={n} value={n}>{n} étoile{n > 1 ? "s" : ""}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 mt-6 cursor-pointer">
                  <input type="checkbox" data-testid="form-published"
                    checked={!!editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })} />
                  <span className="text-sm">Publié sur le site</span>
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded-full px-5 py-2.5 text-sm border border-[#E8E8E0] hover:border-[#7C8B74]">Annuler</button>
              <Button onClick={save} data-testid="form-save" className="rounded-full bg-[#C66545] hover:bg-[#A85235] px-6">Enregistrer</Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {items.map((t) => (
          <article key={t.id} data-testid={`testimonial-${t.id}`}
            className={`rounded-3xl border bg-white p-6 transition-all ${t.published ? "border-[#E8E8E0]" : "border-dashed border-[#7C8B74]/40 opacity-70"}`}>
            <div className="flex justify-between items-start gap-4">
              <div>
                <p className="font-medium">{t.author}</p>
                {t.role && <p className="text-xs text-[#7C8B74]">{t.role}</p>}
              </div>
              <div className="flex gap-1 text-[#C66545]">
                {Array.from({ length: t.rating || 5 }).map((_, i) => <Star key={i} size={13} fill="currentColor" strokeWidth={0} />)}
              </div>
            </div>
            <p className="mt-3 text-sm text-[#5C665D] line-clamp-4">« {t.content} »</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button onClick={() => togglePublished(t)} data-testid={`toggle-${t.id}`}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-[#C66545] hover:text-[#C66545]">
                {t.published ? <><Eye size={12}/> Publié</> : <><EyeOff size={12}/> Masqué</>}
              </button>
              <button onClick={() => setEditing({ ...t })} data-testid={`edit-${t.id}`}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-[#C66545] hover:text-[#C66545]">
                <Pencil size={12}/> Modifier
              </button>
              <button onClick={() => remove(t.id)} data-testid={`delete-${t.id}`}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-red-500 hover:text-red-500">
                <Trash2 size={12}/>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
