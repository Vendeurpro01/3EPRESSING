import { getCatalog } from "@/lib/data";
import { addGarment, savePrices } from "../../actions";

export const metadata = { title: "Prix — 3E Admin" };

export default async function Prix() {
  const { services, garments, prices } = await getCatalog(true);
  const price = (g: string, s: string) => prices.find((p) => p.garment_id === g && p.service_code === s)?.price ?? 0;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Prix</h1>
      <p className="text-sm text-slate-500">
        Prix en FCFA par pièce. Un prix à 0 masque la pièce pour ce service. Les changements s&apos;appliquent aux nouvelles commandes seulement.
      </p>
      <form action={savePrices} className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-2 pr-2">Pièce</th>
              {services.map((s) => <th key={s.code} className="px-2 py-2">{s.name}</th>)}
              <th className="px-2 py-2">Visible</th>
            </tr>
          </thead>
          <tbody>
            {garments.map((g) => (
              <tr key={g.id} className="border-t border-slate-100">
                <td className="py-2 pr-2"><input name={`name|${g.id}`} defaultValue={g.name} className="input py-2" /></td>
                {services.map((s) => (
                  <td key={s.code} className="px-2 py-2">
                    <input name={`p|${g.id}|${s.code}`} type="number" min={0} step={25} defaultValue={price(g.id, s.code)} className="input w-28 py-2" />
                  </td>
                ))}
                <td className="px-2 py-2 text-center">
                  <input type="checkbox" name={`active|${g.id}`} defaultChecked={g.active} className="h-5 w-5" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn-navy mt-4">Enregistrer les prix</button>
      </form>
      <form action={addGarment} className="card flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <label className="label" htmlFor="name">Nouvelle pièce</label>
          <input id="name" name="name" className="input" placeholder="Ex. Rideau" />
        </div>
        <button className="btn-ghost">Ajouter</button>
      </form>
    </div>
  );
}
