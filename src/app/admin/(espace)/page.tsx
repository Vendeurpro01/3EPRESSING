import Link from "next/link";
import { db } from "@/lib/supabase";
import { dateFr, dateTimeFr, fcfa } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { STATUS_LABEL, type Order, type Customer, type OrderStatus } from "@/lib/types";
import { logout } from "../actions";

export const metadata = { title: "Commandes — 3E Admin" };

const FILTERS: { code: string; label: string; statuses: OrderStatus[] }[] = [
  { code: "actives", label: "En cours", statuses: ["recue", "ramassee", "en_lavage", "prete", "en_livraison"] },
  { code: "recue", label: "À ramasser", statuses: ["recue"] },
  { code: "atelier", label: "À l'atelier", statuses: ["ramassee", "en_lavage"] },
  { code: "prete", label: "À livrer", statuses: ["prete", "en_livraison"] },
  { code: "livree", label: "Livrées", statuses: ["livree"] },
  { code: "annulee", label: "Annulées", statuses: ["annulee"] },
];

const BADGE: Record<OrderStatus, string> = {
  recue: "bg-amber-100 text-amber-800", ramassee: "bg-sky-100 text-sky-800", en_lavage: "bg-indigo-100 text-indigo-800",
  prete: "bg-emerald-100 text-emerald-800", en_livraison: "bg-violet-100 text-violet-800",
  livree: "bg-slate-100 text-slate-600", annulee: "bg-red-100 text-red-700",
};

export default async function AdminOrders({ searchParams }: PageProps<"/admin">) {
  const { f = "actives" } = await searchParams;
  const filter = FILTERS.find((x) => x.code === f) ?? FILTERS[0];
  const { data, error } = await db()
    .from("orders").select("*, customer:customers(name, phone)")
    .in("status", filter.statuses)
    .order(filter.code === "actives" || filter.code === "recue" ? "pickup_date" : "created_at", { ascending: filter.code === "actives" || filter.code === "recue" })
    .limit(200);
  if (error) throw error;
  const orders = data as (Order & { customer: Pick<Customer, "name" | "phone"> })[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Commandes</h1>
        <form action={logout}><button className="text-sm text-slate-500 underline">Déconnexion</button></form>
      </div>
      <div className="flex gap-2 overflow-x-auto">
        {FILTERS.map((x) => (
          <Link key={x.code} href={`/admin?f=${x.code}`}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${x.code === filter.code ? "bg-navy text-white" : "bg-white text-navy ring-1 ring-navy/20"}`}>
            {x.label}
          </Link>
        ))}
      </div>
      {orders.length === 0 && <p className="card text-slate-500">Aucune commande ici.</p>}
      <ul className="space-y-2">
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/admin/commandes/${o.id}`} className="card flex flex-wrap items-center gap-x-4 gap-y-1 hover:ring-navy/30">
              <span className="font-bold text-navy">n°{o.number}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
              {o.voice_path && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">Message vocal</span>}
              {o.latitude !== null && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">GPS</span>}
              <span className="font-medium">{o.customer.name}</span>
              <span className="text-sm text-slate-500">{formatPhone(o.customer.phone)}</span>
              <span className="text-sm text-slate-500">Ramassage {dateFr(o.pickup_date)} · {o.pickup_slot}</span>
              <span className="ml-auto text-right">
                <span className="block font-semibold">{fcfa(o.final_total ?? o.total)}</span>
                <span className="text-xs text-slate-500">
                  {o.piece_count} pièce(s) · {o.payment_status === "paye" ? "payé" : "non payé"} · {dateTimeFr(o.created_at)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
