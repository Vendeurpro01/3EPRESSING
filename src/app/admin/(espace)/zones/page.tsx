import { getCatalog } from "@/lib/data";
import { saveZones } from "../../actions";

export const metadata = { title: "Zones — 3E Admin" };

export default async function Zones() {
  const { zones } = await getCatalog(true);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Zones et frais de livraison</h1>
      <form action={saveZones} className="card space-y-3">
        {zones.map((z) => (
          <div key={z.id} className="grid grid-cols-[1fr_8rem_auto] items-center gap-3">
            <input name={`name|${z.id}`} defaultValue={z.name} className="input" />
            <input name={`fee|${z.id}`} type="number" min={0} step={50} defaultValue={z.delivery_fee} className="input" />
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" name={`active|${z.id}`} defaultChecked={z.active} className="h-5 w-5" /> Active</label>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_8rem_auto] items-center gap-3 border-t border-slate-100 pt-3">
          <input name="new_name" placeholder="Nouvelle zone (ex. Ouaga 2000)" className="input" />
          <input name="new_fee" type="number" min={0} step={50} placeholder="Frais" className="input" />
          <span />
        </div>
        <button className="btn-navy">Enregistrer</button>
      </form>
    </div>
  );
}
