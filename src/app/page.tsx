import Link from "next/link";
import { cookies } from "next/headers";
import { Header } from "@/components/Header";
import { OrderForm } from "@/components/OrderForm";
import { getCatalog, getCustomerByDevice, getOrdersForCustomer } from "@/lib/data";
import { DEVICE_COOKIE } from "@/lib/constants";
import { formatPhone } from "@/lib/phone";

export default async function Home() {
  const jar = await cookies();
  const [catalog, customer] = await Promise.all([
    getCatalog(),
    getCustomerByDevice(jar.get(DEVICE_COOKIE)?.value),
  ]);
  const lastOrder = customer ? (await getOrdersForCustomer(customer.id, 1))[0] : undefined;
  const { loyalty_threshold } = catalog.settings;

  return (
    <>
      <Header
        right={customer ? (
          <Link href="/mes-commandes" className="text-sm font-semibold text-navy underline-offset-4 hover:underline">
            Mes commandes
          </Link>
        ) : null}
      />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-40">
        <section className="relative mt-4 overflow-hidden rounded-3xl bg-navy px-6 py-8 text-white">
          <div className="absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-brand-red/80" />
          <p className="relative text-sm font-medium text-white/80">
            {customer ? `Bon retour, ${customer.name.split(" ")[0]} !` : "Pressing à domicile à Ouagadougou"}
          </p>
          <h1 className="relative mt-1 text-2xl leading-tight font-bold sm:text-3xl">
            Vous portez,<br />nous prenons soin.
          </h1>
          <p className="relative mt-3 max-w-md text-white/85">
            On vient chercher votre linge, on le lave et on le repasse, puis on vous le ramène. Pas besoin de compte.
          </p>
          {customer && (
            <div className="relative mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">
              Fidélité : {Math.min(customer.loyalty_stamps, loyalty_threshold)} / {loyalty_threshold}
              {customer.loyalty_stamps >= loyalty_threshold
                ? " — votre prochain repassage est offert !"
                : ` — encore ${loyalty_threshold - customer.loyalty_stamps} commande(s) avant un repassage offert`}
            </div>
          )}
        </section>

        <ol className="mt-5 grid grid-cols-3 gap-2 text-center text-xs text-slate-600">
          {["Vous commandez", "On ramasse et on traite", "On vous livre"].map((t, i) => (
            <li key={t} className="rounded-xl bg-white p-3 ring-1 ring-black/5">
              <span className="mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand-red text-sm font-bold text-white">
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>

        <OrderForm
          catalog={catalog}
          known={customer ? {
            name: customer.name,
            phone: formatPhone(customer.phone),
            zone_id: lastOrder?.zone_id ?? "",
            address: lastOrder?.address ?? "",
            landmark: lastOrder?.landmark ?? "",
            rewardAvailable: customer.loyalty_stamps >= loyalty_threshold,
          } : null}
        />

        <footer className="mt-10 text-center text-sm text-slate-500">
          3E Pressing — Patte d&apos;Oie, Ouagadougou
          <br />
          WhatsApp : <a className="text-navy" href="https://wa.me/22679046856">+226 79 04 68 56</a>
        </footer>
      </main>
    </>
  );
}
