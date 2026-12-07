import Link from "next/link";
import { cookies } from "next/headers";
import { Header } from "@/components/Header";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { forgetDevice } from "@/app/actions";
import { getCatalog, getCustomerByDevice, getOrdersForCustomer } from "@/lib/data";
import { DEVICE_COOKIE } from "@/lib/constants";
import { dateTimeFr, fcfa } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { STATUS_LABEL } from "@/lib/types";

export const metadata = { title: "Mes commandes — 3E Pressing", robots: { index: false } };

export default async function MesCommandes() {
  const jar = await cookies();
  const customer = await getCustomerByDevice(jar.get(DEVICE_COOKIE)?.value);

  if (!customer) {
    return (
      <>
        <Header />
        <main className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-8 text-center">
          <h1 className="text-xl font-bold text-navy">Mes commandes</h1>
          <p className="text-slate-600">
            Ce téléphone ne nous connaît pas encore. Passez une commande avec votre nom et votre numéro, ou ouvrez le lien de suivi que nous vous avons envoyé sur WhatsApp : vos commandes et vos points apparaîtront ici.
          </p>
          <Link href="/" className="btn-primary w-full">Commander</Link>
        </main>
      </>
    );
  }

  const [orders, { settings }] = await Promise.all([getOrdersForCustomer(customer.id), getCatalog()]);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-4">
        <div>
          <h1 className="text-xl font-bold text-navy">{customer.name}</h1>
          <p className="text-sm text-slate-500">{formatPhone(customer.phone)}</p>
        </div>
        <LoyaltyCard stamps={customer.loyalty_stamps} threshold={settings.loyalty_threshold} maxPieces={settings.reward_max_pieces} />
        <section className="card">
          <h2 className="font-bold text-navy">Mes commandes</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/suivi/${o.tracking_token}`} className="flex items-center justify-between py-3">
                  <span>
                    <span className="font-semibold">n°{o.number}</span>
                    <span className="block text-xs text-slate-500">{dateTimeFr(o.created_at)} · {o.piece_count} pièce(s)</span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block font-semibold">{fcfa(o.final_total ?? o.total)}</span>
                    <span className="text-xs text-slate-500">{STATUS_LABEL[o.status]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <Link href="/" className="btn-primary w-full">Nouvelle commande</Link>
        <form action={forgetDevice} className="text-center">
          <button className="text-sm text-slate-400 underline">Ce n&apos;est pas moi / oublier ce téléphone</button>
        </form>
      </main>
    </>
  );
}
