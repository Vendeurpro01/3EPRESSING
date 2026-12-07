import { db } from "@/lib/supabase";
import { dateTimeFr } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { Customer } from "@/lib/types";

export const metadata = { title: "Clients — 3E Admin" };

export default async function Clients({ searchParams }: PageProps<"/admin/clients">) {
  const { q = "" } = await searchParams;
  const term = String(q).replace(/[^\p{L}\p{N} ]/gu, "").trim();
  let query = db().from("customers").select("*, orders(count)").order("created_at", { ascending: false }).limit(200);
  if (term) query = query.or(`name.ilike.%${term}%,phone.ilike.%${term.replace(/\s/g, "")}%`);
  const { data, error } = await query;
  if (error) throw error;
  const customers = data as (Customer & { orders: { count: number }[] })[];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Clients</h1>
      <form className="flex gap-2">
        <input name="q" defaultValue={term} placeholder="Nom ou numéro" className="input" />
        <button className="btn-navy">Chercher</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500"><th className="py-2">Nom</th><th>Téléphone</th><th>Commandes</th><th>Tampons</th><th>Depuis</th></tr></thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className="py-2 font-medium">{c.name}</td>
                <td><a className="text-navy" href={`https://wa.me/${c.phone}`}>{formatPhone(c.phone)}</a></td>
                <td>{c.orders[0]?.count ?? 0}</td>
                <td>{c.loyalty_stamps}</td>
                <td className="text-slate-500">{dateTimeFr(c.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
