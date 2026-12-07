import { getCatalog } from "@/lib/data";
import { saveSettings } from "../../actions";

export const metadata = { title: "Réglages — 3E Admin" };

export default async function Reglages() {
  const { settings: st } = await getCatalog();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Réglages</h1>
      <form action={saveSettings} className="card grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Commandes livrées avant la gratuité</label>
          <input name="loyalty_threshold" type="number" min={1} defaultValue={st.loyalty_threshold} className="input" />
        </div>
        <div>
          <label className="label">Pièces de repassage offertes (maximum)</label>
          <input name="reward_max_pieces" type="number" min={0} defaultValue={st.reward_max_pieces} className="input" />
        </div>
        <div>
          <label className="label">Montant minimum pour gagner un tampon (FCFA)</label>
          <input name="loyalty_min_amount" type="number" min={0} defaultValue={st.loyalty_min_amount} className="input" />
        </div>
        <div>
          <label className="label">Livraison offerte à partir de (FCFA, vide = jamais)</label>
          <input name="free_delivery_from" type="number" min={0} defaultValue={st.free_delivery_from ?? ""} className="input" />
        </div>
        <div>
          <label className="label">Numéro WhatsApp de 3E (avec 226)</label>
          <input name="whatsapp_number" defaultValue={st.whatsapp_number} className="input" />
        </div>
        <div>
          <label className="label">Créneaux de ramassage (un par ligne)</label>
          <textarea name="pickup_slots" rows={4} defaultValue={st.pickup_slots.join("\n")} className="input" />
        </div>
        <button className="btn-navy sm:col-span-2">Enregistrer</button>
      </form>
    </div>
  );
}
