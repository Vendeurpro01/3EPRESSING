import Link from "next/link";
import { db } from "@/lib/supabase";
import { fcfa, todayOuaga } from "@/lib/format";
import { PAYMENT_LABEL, type Order } from "@/lib/types";

export const metadata = { title: "Caisse — 3E Admin" };

export default async function Caisse({ searchParams }: PageProps<"/admin/caisse">) {
  const sp = await searchParams;
  const today = todayOuaga();
  const from = /^\d{4}-\d{2}-\d{2}$/.test(String(sp.du)) ? String(sp.du) : today;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(String(sp.au)) ? String(sp.au) : from;
  // Ouagadougou est en UTC+0 : les dates locales correspondent aux dates UTC.
  const start = `${from}T00:00:00Z`;
  const end = `${to}T23:59:59.999Z`;
  const s = db();

  const [{ data: paid }, { data: created }, { data: unpaid }] = await Promise.all([
    s.from("orders").select("*").eq("payment_status", "paye").gte("paid_at", start).lte("paid_at", end),
    s.from("orders").select("*").neq("status", "annulee").gte("created_at", start).lte("created_at", end),
    s.from("orders").select("*, customer:customers(name)").eq("payment_status", "non_paye").eq("status", "livree").order("updated_at", { ascending: false }).limit(100),
  ]);
  const amount = (o: Order) => o.final_total ?? o.total;
  const byMethod: Record<string, number> = { especes: 0, orange_money: 0, moov_money: 0 };
  for (const o of (paid ?? []) as Order[]) byMethod[o.payment_method ?? "especes"] += amount(o);
  const totalPaid = Object.values(byMethod).reduce((a, b) => a + b, 0);
  const createdOrders = (created ?? []) as Order[];
  const unpaidOrders = (unpaid ?? []) as (Order & { customer: { name: string } })[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Caisse</h1>
      <form className="card flex flex-wrap items-end gap-3">
        <div><label className="label">Du</label><input type="date" name="du" defaultValue={from} className="input" /></div>
        <div><label className="label">Au</label><input type="date" name="au" defaultValue={to} className="input" /></div>
        <button className="btn-navy">Afficher</button>
        <a className="btn-ghost" href={`/admin/export?du=${from}&au=${to}`}>Exporter (Excel / CSV)</a>
      </form>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="card"><p className="text-sm text-slate-500">Encaissé</p><p className="text-2xl font-bold text-navy">{fcfa(totalPaid)}</p></div>
        {Object.entries(byMethod).map(([m, v]) => (
          <div key={m} className="card"><p className="text-sm text-slate-500">{PAYMENT_LABEL[m]}</p><p className="text-xl font-bold">{fcfa(v)}</p></div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card"><p className="text-sm text-slate-500">Commandes passées</p><p className="text-xl font-bold">{createdOrders.length}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Pièces</p><p className="text-xl font-bold">{createdOrders.reduce((n, o) => n + o.piece_count, 0)}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Valeur des commandes</p><p className="text-xl font-bold">{fcfa(createdOrders.reduce((n, o) => n + amount(o), 0))}</p></div>
      </div>

      <section className="card">
        <h2 className="font-bold text-brand-red">Livrées mais pas encore encaissées ({unpaidOrders.length})</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {unpaidOrders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/commandes/${o.id}`} className="flex justify-between py-2">
                <span>n°{o.number} · {o.customer.name} {o.courier ? `· ${o.courier === "3e" ? "livreur 3E" : "USpress"}` : ""}</span>
                <span className="font-semibold">{fcfa(amount(o))}</span>
              </Link>
            </li>
          ))}
          {unpaidOrders.length === 0 && <li className="py-2 text-slate-500">Rien à encaisser.</li>}
        </ul>
      </section>
    </div>
  );
}
