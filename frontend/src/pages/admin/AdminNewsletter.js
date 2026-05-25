import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Trash2, Download, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminNewsletter() {
  const [items, setItems] = useState(null);

  const load = () => api.get("/admin/newsletter").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!window.confirm("Supprimer cet abonné ?")) return;
    await api.delete(`/admin/newsletter/${id}`);
    toast.success("Abonné supprimé");
    load();
  };

  const exportCsv = () => {
    if (!items?.length) return;
    const header = "email,subscribed_at\n";
    const rows = items.map((s) => `${s.email},${s.subscribed_at}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `newsletter-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (items === null) return <div className="py-16 text-center text-[#7C8B74]"><Loader2 className="animate-spin inline"/></div>;

  return (
    <div data-testid="admin-newsletter">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#7C8B74]">Audience</p>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">Abonnés newsletter</h1>
          <p className="mt-2 text-sm text-[#7C8B74]">{items.length} inscrit{items.length > 1 ? "s" : ""}</p>
        </div>
        <Button onClick={exportCsv} disabled={!items.length} data-testid="export-csv"
          className="rounded-full bg-[#2B332C] hover:bg-[#1f2521] px-6">
          <Download size={14} className="mr-2" /> Exporter en CSV
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#E8E8E0] p-10 text-center text-[#7C8B74]">
          Aucun abonné pour l'instant.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[#E8E8E0] bg-white">
          <table className="w-full text-sm" data-testid="subscribers-table">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[0.18em] text-[#7C8B74] border-b border-[#E8E8E0]">
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Inscrit le</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id} className="border-b border-[#F5F5ED] last:border-0">
                  <td className="px-5 py-4 flex items-center gap-2"><Mail size={13} className="text-[#C66545]"/> {s.email}</td>
                  <td className="px-5 py-4 text-[#5C665D]">{new Date(s.subscribed_at).toLocaleDateString("fr-FR")}</td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => remove(s.id)} data-testid={`delete-sub-${s.id}`}
                      className="inline-flex items-center rounded-full px-3 py-1.5 text-xs border border-[#E8E8E0] hover:border-red-500 hover:text-red-500">
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
