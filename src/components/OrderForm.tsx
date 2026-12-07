"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { createOrder } from "@/app/actions";
import { quote, type CartItem } from "@/lib/pricing";
import { fcfa } from "@/lib/format";
import type { Catalog } from "@/lib/types";

type Known = {
  name: string; phone: string; zone_id: string; address: string; landmark: string; rewardAvailable: boolean;
} | null;

const LS_KEY = "3e_client_info";

function nextDays(n: number): { value: string; label: string }[] {
  const out = [];
  const fmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Ouagadougou" });
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Ouagadougou" });
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.now() + i * 86400000);
    out.push({ value: iso.format(d), label: i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : fmt.format(d) });
  }
  return out;
}

export function OrderForm({ catalog, known }: { catalog: Catalog; known: Known }) {
  const [service, setService] = useState(catalog.services[catalog.services.length - 1]?.code ?? "");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [name, setName] = useState(known?.name ?? "");
  const [phone, setPhone] = useState(known?.phone ?? "");
  const [zoneId, setZoneId] = useState(known?.zone_id ?? "");
  const [address, setAddress] = useState(known?.address ?? "");
  const [landmark, setLandmark] = useState(known?.landmark ?? "");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoState, setGeoState] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const days = useMemo(() => nextDays(7), []);
  const [date, setDate] = useState(days[0].value);
  const [slot, setSlot] = useState(catalog.settings.pickup_slots[0] ?? "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  // Si ce navigateur n'est pas reconnu par le serveur, on reprend ce qu'il a gardé en mémoire.
  useEffect(() => {
    if (known) return;
    try {
      const saved = JSON.parse(localStorage.getItem(LS_KEY) ?? "null");
      if (saved) {
        /* eslint-disable react-hooks/set-state-in-effect */
        setName(saved.name ?? ""); setPhone(saved.phone ?? ""); setZoneId(saved.zone_id ?? "");
        setAddress(saved.address ?? ""); setLandmark(saved.landmark ?? "");
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch {}
  }, [known]);

  const items: CartItem[] = Object.entries(cart)
    .filter(([, q]) => q > 0)
    .map(([k, qty]) => { const [garment_id, service_code] = k.split("|"); return { garment_id, service_code, qty }; });
  const q = quote(catalog, items, zoneId || null, known?.rewardAvailable ?? false);

  const priceOf = (g: string) => catalog.prices.find((p) => p.garment_id === g && p.service_code === service)?.price;
  const change = (g: string, delta: number) => {
    const k = `${g}|${service}`;
    setCart((c) => ({ ...c, [k]: Math.max(0, Math.min(99, (c[k] ?? 0) + delta)) }));
  };
  const countFor = (code: string) =>
    Object.entries(cart).filter(([k, n]) => k.endsWith(`|${code}`) && n > 0).reduce((s, [, n]) => s + n, 0);

  function locate() {
    if (!navigator.geolocation) return setGeoState("error");
    setGeoState("loading");
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeoState("ok"); },
      () => setGeoState("error"),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function submit() {
    setError("");
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ name, phone, zone_id: zoneId, address, landmark }));
    } catch {}
    startTransition(async () => {
      try {
        const res = await createOrder({
          name, phone, zone_id: zoneId, address, landmark,
          latitude: coords?.lat ?? null, longitude: coords?.lng ?? null,
          pickup_date: date, pickup_slot: slot, notes, items,
        });
        if (res?.error) setError(res.error);
      } catch (e) {
        // redirect() lève une exception spéciale gérée par Next : on ne l'affiche pas.
        if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
        setError("Une erreur est survenue. Réessayez ou écrivez-nous sur WhatsApp.");
      }
    });
  }

  return (
    <div className="mt-6 space-y-5">
      <section className="card">
        <h2 className="text-lg font-bold text-navy">1. Vos vêtements</h2>
        <p className="text-sm text-slate-500">Choisissez le service, puis le nombre de pièces. Le compte exact est fait au ramassage.</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {catalog.services.map((s) => (
            <button
              key={s.code}
              type="button"
              onClick={() => setService(s.code)}
              className={`relative rounded-xl px-2 py-3 text-sm font-semibold ring-1 transition ${
                service === s.code ? "bg-navy text-white ring-navy" : "bg-white text-navy ring-navy/20"
              }`}
            >
              {s.name}
              {countFor(s.code) > 0 && (
                <span className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-red px-1 text-xs text-white">
                  {countFor(s.code)}
                </span>
              )}
            </button>
          ))}
        </div>
        <ul className="mt-4 divide-y divide-slate-100">
          {catalog.garments.map((g) => {
            const price = priceOf(g.id);
            if (price === undefined || price === 0) return null;
            const n = cart[`${g.id}|${service}`] ?? 0;
            return (
              <li key={g.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{g.name}</p>
                  <p className="text-sm text-slate-500">{fcfa(price)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label={`Retirer ${g.name}`} onClick={() => change(g.id, -1)}
                    className="h-9 w-9 rounded-full bg-slate-100 text-lg font-bold text-navy disabled:opacity-30" disabled={n === 0}>−</button>
                  <span className="w-6 text-center font-semibold">{n}</span>
                  <button type="button" aria-label={`Ajouter ${g.name}`} onClick={() => change(g.id, 1)}
                    className="h-9 w-9 rounded-full bg-navy text-lg font-bold text-white">+</button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-bold text-navy">2. Vos coordonnées</h2>
        <div>
          <label className="label" htmlFor="name">Nom</label>
          <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Awa Ouédraogo" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Téléphone (WhatsApp de préférence)</label>
          <input id="phone" className="input" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="70 12 34 56" />
        </div>
        <div>
          <label className="label" htmlFor="zone">Zone</label>
          <select id="zone" className="input" value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
            <option value="">Choisir…</option>
            {catalog.zones.map((z) => (
              <option key={z.id} value={z.id}>{z.name} — livraison {fcfa(z.delivery_fee)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="address">Adresse / quartier</label>
          <input id="address" className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ex. Patte d'Oie, secteur 15" />
        </div>
        <div>
          <label className="label" htmlFor="landmark">Repère (facultatif)</label>
          <input id="landmark" className="input" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Ex. à côté de la pharmacie, portail bleu" />
        </div>
        <button type="button" onClick={locate} className="btn-ghost w-full">
          {geoState === "ok" ? "Position enregistrée ✓" : geoState === "loading" ? "Recherche de la position…" : "Partager ma position (plus facile pour le livreur)"}
        </button>
        {geoState === "error" && <p className="text-sm text-brand-red">Position indisponible. Le repère suffira.</p>}
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-bold text-navy">3. Ramassage</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {days.map((d) => (
            <button key={d.value} type="button" onClick={() => setDate(d.value)}
              className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold ring-1 ${date === d.value ? "bg-navy text-white ring-navy" : "bg-white text-navy ring-navy/20"}`}>
              {d.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {catalog.settings.pickup_slots.map((s) => (
            <button key={s} type="button" onClick={() => setSlot(s)}
              className={`rounded-xl px-2 py-2 text-sm font-semibold ring-1 ${slot === s ? "bg-navy text-white ring-navy" : "bg-white text-navy ring-navy/20"}`}>
              {s}
            </button>
          ))}
        </div>
        <div>
          <label className="label" htmlFor="notes">Remarques (facultatif)</label>
          <textarea id="notes" className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex. tache sur la chemise blanche, appeler avant de venir" />
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="mx-auto max-w-3xl">
          {q.reward_applied && (
            <p className="mb-1 text-sm font-semibold text-green-700">Fidélité : − {fcfa(q.discount)} (repassage offert)</p>
          )}
          {error && <p className="mb-2 text-sm font-medium text-brand-red">{error}</p>}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {q.piece_count} pièce(s){zoneId ? ` · livraison ${fcfa(q.delivery_fee)}` : ""}
              </p>
              <p className="text-xl font-bold text-navy">{fcfa(q.total)}</p>
            </div>
            <button type="button" onClick={submit} disabled={pending || q.piece_count === 0} className="btn-primary flex-1 sm:flex-none">
              {pending ? "Envoi…" : "Commander"}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400">Prix estimé. Vous payez à la livraison (espèces, Orange Money ou Moov Money).</p>
        </div>
      </div>
    </div>
  );
}
