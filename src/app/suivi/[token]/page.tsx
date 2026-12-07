import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { RememberDevice } from "@/components/RememberDevice";
import { db } from "@/lib/supabase";
import { getCatalog } from "@/lib/data";
import { dateFr, dateTimeFr, fcfa } from "@/lib/format";
import { STATUS_STEPS, STATUS_LABEL, PAYMENT_LABEL, type Order, type Customer } from "@/lib/types";

export const metadata = { title: "Suivi de commande — 3E Pressing", robots: { index: false } };

export default async function Suivi({ params, searchParams }: PageProps<"/suivi/[token]">) {
  const { token } = await params;
  const { nouveau } = await searchParams;
  if (!/^[a-f0-9]{32}$/.test(token)) notFound();

  const s = db();
  const { data: order } = await s.from("orders").select("*, customer:customers(*)").eq("tracking_token", token).maybeSingle();
  if (!order) notFound();
  const o = order as Order & { customer: Customer };
  const { data: events } = await s.from("order_events").select("*").eq("order_id", o.id).order("created_at");
  const { settings } = await getCatalog();

  const currentIndex = STATUS_STEPS.findIndex((st) => st.code === o.status);
  const amount = o.final_total ?? o.total;

  return (
    <>
      <Header right={<Link href="/mes-commandes" className="text-sm font-semibold text-navy">Mes commandes</Link>} />
      <RememberDevice token={token} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-4">
        {nouveau && (
          <div className="rounded-2xl bg-green-50 p-4 text-green-800 ring-1 ring-green-200">
            <p className="font-bold">Commande envoyée, merci {o.customer.name.split(" ")[0]} !</p>
            <p className="text-sm">Nous passons chercher votre linge le {dateFr(o.pickup_date)} ({o.pickup_slot}). Gardez cette page : elle montre où en est votre commande.</p>
          </div>
        )}

        <section className="card">
          <div className="flex items-baseline justify-between">
            <h1 className="text-xl font-bold text-navy">Commande n°{o.number}</h1>
            <span className="text-sm text-slate-500">{dateTimeFr(o.created_at)}</span>
          </div>
          {o.status === "annulee" ? (
            <p className="mt-3 font-semibold text-brand-red">Cette commande a été annulée.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {STATUS_STEPS.map((st, i) => {
                const done = i <= currentIndex;
                const ev = events?.find((e) => e.status === st.code);
                return (
                  <li key={st.code} className="flex items-center gap-3">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      i === currentIndex ? "bg-brand-red text-white" : done ? "bg-navy text-white" : "bg-slate-100 text-slate-400"}`}>
                      {done ? "✓" : i + 1}
                    </span>
                    <span className={done ? "font-semibold" : "text-slate-400"}>{st.label}</span>
                    {ev && <span className="ml-auto text-xs text-slate-400">{dateTimeFr(ev.created_at)}</span>}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="card">
          <h2 className="font-bold text-navy">Détail</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {o.lines.map((l) => (
              <li key={l.garment_id + l.service_code} className="flex justify-between py-2">
                <span>{l.qty} × {l.garment} <span className="text-slate-400">({l.service})</span></span>
                <span>{fcfa(l.qty * l.unit_price)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-sm">
            <div className="flex justify-between"><dt>Livraison</dt><dd>{fcfa(o.delivery_fee)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between text-green-700"><dt>Fidélité (repassage offert)</dt><dd>− {fcfa(o.discount)}</dd></div>}
            <div className="flex justify-between text-base font-bold text-navy">
              <dt>{o.final_total !== null ? "Montant final" : "Total estimé"}</dt><dd>{fcfa(amount)}</dd>
            </div>
            <div className="flex justify-between text-slate-500">
              <dt>Paiement</dt>
              <dd>{o.payment_status === "paye" ? `Payé (${PAYMENT_LABEL[o.payment_method ?? ""] ?? ""})` : "À la livraison"}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-slate-500">Ramassage : {o.address}{o.landmark ? ` — ${o.landmark}` : ""}</p>
          <p className="text-sm text-slate-500">Statut : {STATUS_LABEL[o.status]}</p>
        </section>

        <LoyaltyCard stamps={o.customer.loyalty_stamps} threshold={settings.loyalty_threshold} maxPieces={settings.reward_max_pieces} />

        <div className="grid grid-cols-2 gap-3">
          <a className="btn-ghost" href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(`Bonjour 3E Pressing, à propos de ma commande n°${o.number}`)}`}>
            Nous écrire
          </a>
          <Link href="/" className="btn-primary">Nouvelle commande</Link>
        </div>
      </main>
    </>
  );
}
