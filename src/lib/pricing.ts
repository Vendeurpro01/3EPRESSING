import type { Catalog, OrderLine } from "./types";

export type CartItem = { garment_id: string; service_code: string; qty: number };

export type Quote = {
  lines: OrderLine[];
  piece_count: number;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  reward_applied: boolean;
};

/**
 * Calcule le prix d'une commande à partir du catalogue.
 * rewardAvailable : le client a assez de tampons pour une commande de repassage offerte.
 * La récompense offre la part "repassage" de chaque pièce, jusqu'à reward_max_pieces pièces.
 */
export function quote(
  catalog: Catalog, items: CartItem[], zoneId: string | null, rewardAvailable: boolean,
): Quote {
  const priceOf = (g: string, s: string) =>
    catalog.prices.find((p) => p.garment_id === g && p.service_code === s)?.price;

  const lines: OrderLine[] = [];
  for (const it of items) {
    const qty = Math.floor(it.qty);
    if (!(qty > 0) || qty > 500) continue;
    const garment = catalog.garments.find((g) => g.id === it.garment_id && g.active);
    const service = catalog.services.find((s) => s.code === it.service_code && s.active);
    const price = priceOf(it.garment_id, it.service_code);
    if (!garment || !service || price === undefined) continue;
    const existing = lines.find((l) => l.garment_id === garment.id && l.service_code === service.code);
    if (existing) existing.qty += qty;
    else lines.push({
      garment_id: garment.id, garment: garment.name, service_code: service.code,
      service: service.name, qty, unit_price: price,
    });
  }

  const piece_count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.qty * l.unit_price, 0);

  let discount = 0;
  let reward_applied = false;
  if (rewardAvailable) {
    let remaining = catalog.settings.reward_max_pieces;
    // On offre d'abord les pièces dont le repassage coûte le plus cher.
    const ironing = lines
      .filter((l) => l.service_code === "repassage" || l.service_code === "lavage_repassage")
      .map((l) => ({ qty: l.qty, iron: Math.min(priceOf(l.garment_id, "repassage") ?? 0, l.unit_price) }))
      .sort((a, b) => b.iron - a.iron);
    for (const l of ironing) {
      if (remaining <= 0) break;
      const n = Math.min(remaining, l.qty);
      discount += n * l.iron;
      remaining -= n;
    }
    reward_applied = discount > 0;
  }

  const zone = catalog.zones.find((z) => z.id === zoneId && z.active);
  let delivery_fee = zone?.delivery_fee ?? 0;
  const free = catalog.settings.free_delivery_from;
  if (free !== null && free !== undefined && subtotal - discount >= free) delivery_fee = 0;

  const total = Math.max(0, subtotal - discount) + delivery_fee;
  return { lines, piece_count, subtotal, delivery_fee, discount, total, reward_applied };
}
