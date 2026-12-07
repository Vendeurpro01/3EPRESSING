import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/supabase";
import { dateFr, dateTimeFr, fcfa } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { waLink, statusMessage } from "@/lib/whatsapp";
import { STATUS_STEPS, STATUS_LABEL, PAYMENT_LABEL, type Order, type Customer } from "@/lib/types";
import { setOrderStatus, setPayment, updateOrderDetails } from "../../../actions";

export const metadata = { title: "Commande — 3E Admin" };

async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `https://${h.get("host")}`;
}

export default async function AdminOrder({ params }: PageProps<"/admin/commandes/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = db();
  const { data } = await s.from("orders").select("*, customer:customers(*), zone:zones(name)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const o = data as Order & { customer: Customer; zone: { name: string } | null };
  const { data: events } = await s.from("order_events").select("*").eq("order_id", id).order("created_at");
  const { count: previousOrders } = await s.from("orders").select("*", { count: "exact", head: true }).eq("customer_id", o.customer_id);

  const idx = STATUS_STEPS.findIndex((x) => x.code === o.status);
  const next = o.status !== "annulee" ? STATUS_STEPS[idx + 1] : undefined;
  const message = statusMessage(o, o.customer.name.split(" ")[0], await siteUrl());
  const hasGps = o.latitude !== null && o.longitude !== null;
  const maps = hasGps ? `https://www.google.com/maps?q=${o.latitude},${o.longitude}` : null;
  const route = hasGps ? `https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}` : null;
  const voiceUrl = o.voice_path
    ? (await s.storage.from("vocaux").createSignedUrl(o.voice_path, 60 * 60)).data?.signedUrl ?? null
    : null;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Link href="/admin" className="text-sm text-navy">← Toutes les commandes</Link>
        <section className="card">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-bold text-navy">Commande n°{o.number}</h1>
            <span className="rounded-full bg-navy/10 px-3 py-1 text-sm font-semibold text-navy">{STATUS_LABEL[o.status]}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Passée le {dateTimeFr(o.created_at)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {next && (
              <form action={setOrderStatus}>
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="status" value={next.code} />
                <button className="btn-primary">Passer à « {next.label} »</button>
              </form>
            )}
            <a className="btn-ghost" href={waLink(o.customer.phone, message)} target="_blank" rel="noreferrer">
              Prévenir le client sur WhatsApp
            </a>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-slate-500">Changer le statut manuellement</summary>
            <div className="mt-2 flex flex-wrap gap-2">
              {[...STATUS_STEPS, { code: "annulee" as const, label: "Annuler" }].map((st) => (
                <form key={st.code} action={setOrderStatus}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="status" value={st.code} />
                  <button className={`rounded-lg px-3 py-1.5 ring-1 ${st.code === "annulee" ? "text-brand-red ring-brand-red/30" : "ring-slate-200"}`}
                    disabled={st.code === o.status}>{st.label}</button>
                </form>
              ))}
            </div>
          </details>
        </section>

        <section className="card">
          <h2 className="font-bold text-navy">Articles (estimation du client)</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {o.lines.map((l) => (
              <li key={l.garment_id + l.service_code} className="flex justify-between py-2">
                <span>{l.qty} × {l.garment} <span className="text-slate-400">({l.service}, {fcfa(l.unit_price)})</span></span>
                <span>{fcfa(l.qty * l.unit_price)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-sm">
            <div className="flex justify-between"><dt>Sous-total</dt><dd>{fcfa(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Livraison ({o.zone?.name ?? "—"})</dt><dd>{fcfa(o.delivery_fee)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between text-green-700"><dt>Fidélité</dt><dd>− {fcfa(o.discount)}</dd></div>}
            <div className="flex justify-between font-bold"><dt>Total estimé</dt><dd>{fcfa(o.total)}</dd></div>
            {o.final_total !== null && <div className="flex justify-between font-bold text-navy"><dt>Montant final</dt><dd>{fcfa(o.final_total)}</dd></div>}
          </dl>
          <form action={updateOrderDetails} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input type="hidden" name="id" value={o.id} />
            <div>
              <label className="label">Pièces comptées</label>
              <input name="piece_count" type="number" min={0} defaultValue={o.piece_count} className="input" />
            </div>
            <div>
              <label className="label">Montant final (FCFA)</label>
              <input name="final_total" type="number" min={0} defaultValue={o.final_total ?? ""} placeholder={String(o.total)} className="input" />
            </div>
            <div>
              <label className="label">Livreur</label>
              <select name="courier" defaultValue={o.courier ?? ""} className="input">
                <option value="">Non attribué</option>
                <option value="3e">Livreur 3E</option>
                <option value="uspress">USpress</option>
              </select>
            </div>
            <button className="btn-navy sm:col-span-3">Enregistrer</button>
          </form>
        </section>
      </div>

      <div className="space-y-4">
        <section className="card text-sm">
          <h2 className="font-bold text-navy">Client</h2>
          <p className="mt-2 text-base font-semibold">{o.customer.name}</p>
          <p><a className="text-navy" href={`tel:+${o.customer.phone}`}>{formatPhone(o.customer.phone)}</a></p>
          <p className="text-slate-500">{previousOrders} commande(s) · fidélité {o.customer.loyalty_stamps} tampon(s)</p>
          <h3 className="mt-3 font-semibold">Ramassage</h3>
          <p>{dateFr(o.pickup_date)} · {o.pickup_slot}</p>
          <p>{o.address}</p>
          {o.landmark && <p className="text-slate-500">Repère : {o.landmark}</p>}
          {voiceUrl && (
            <div className="mt-3 rounded-xl bg-orange-50 p-3 ring-1 ring-orange-200">
              <p className="font-semibold">Message vocal du client{o.voice_seconds ? ` (${Math.floor(o.voice_seconds / 60)}:${String(o.voice_seconds % 60).padStart(2, "0")})` : ""}</p>
              <audio controls src={voiceUrl} className="mt-2 w-full" />
              <p className="mt-1 text-xs text-slate-500">Écoutez puis complétez la commande (pièces, montant final).</p>
            </div>
          )}
          {hasGps ? (
            <div className="mt-3">
              <iframe title="Position du client" loading="lazy" className="h-44 w-full rounded-lg border-0"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${o.longitude! - 0.004},${o.latitude! - 0.003},${o.longitude! + 0.004},${o.latitude! + 0.003}&layer=mapnik&marker=${o.latitude},${o.longitude}`} />
              {o.location_accuracy && <p className="text-xs text-slate-500">Précision environ {o.location_accuracy} m</p>}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a className="btn-navy" href={route!} target="_blank" rel="noreferrer">Itinéraire</a>
                <a className="btn-ghost" href={maps!} target="_blank" rel="noreferrer">Google Maps</a>
              </div>
            </div>
          ) : <p className="mt-2 text-xs text-slate-500">Pas de position GPS : appeler le client.</p>}
          {o.notes && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-amber-900">« {o.notes} »</p>}
        </section>

        <section className="card text-sm">
          <h2 className="font-bold text-navy">Paiement</h2>
          {o.payment_status === "paye" ? (
            <p className="mt-2 font-semibold text-green-700">
              Payé — {PAYMENT_LABEL[o.payment_method ?? ""]} le {o.paid_at ? dateTimeFr(o.paid_at) : ""}
            </p>
          ) : (
            <p className="mt-2 font-semibold text-brand-red">Non payé : {fcfa(o.final_total ?? o.total)}</p>
          )}
          <div className="mt-3 grid grid-cols-1 gap-2">
            {o.payment_status !== "paye" ? (
              ["especes", "orange_money", "moov_money"].map((m) => (
                <form key={m} action={setPayment}>
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="method" value={m} />
                  <button className="btn-ghost w-full">Encaissé en {PAYMENT_LABEL[m]}</button>
                </form>
              ))
            ) : (
              <form action={setPayment}>
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="method" value="annuler" />
                <button className="text-slate-500 underline">Annuler l&apos;encaissement</button>
              </form>
            )}
          </div>
        </section>

        <section className="card text-sm">
          <h2 className="font-bold text-navy">Historique</h2>
          <ul className="mt-2 space-y-1">
            {events?.map((e) => (
              <li key={e.id} className="flex justify-between">
                <span>{STATUS_LABEL[e.status as Order["status"]] ?? e.status}</span>
                <span className="text-slate-400">{dateTimeFr(e.created_at)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 break-all text-xs text-slate-400">Lien client : /suivi/{o.tracking_token}</p>
        </section>
      </div>
    </div>
  );
}
