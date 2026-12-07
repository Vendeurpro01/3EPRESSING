"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { ADMIN_COOKIE } from "@/lib/admin-auth";
import { requireAdmin } from "./auth";
import type { Order, OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["recue", "ramassee", "en_lavage", "prete", "en_livraison", "livree", "annulee"];
const int = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").replace(/\s/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
};

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

export async function setOrderStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as OrderStatus;
  if (!STATUSES.includes(status)) return;
  const s = db();
  const { data: order } = await s.from("orders").select("*").eq("id", id).single();
  if (!order) return;
  const o = order as Order;
  if (o.status === status) return;

  const patch: Partial<Order> & { updated_at: string } = { status, updated_at: new Date().toISOString() };
  const { data: settings } = await s.from("settings").select("*").eq("id", 1).single();
  const { data: customer } = await s.from("customers").select("loyalty_stamps").eq("id", o.customer_id).single();
  let stamps = customer?.loyalty_stamps ?? 0;

  // Fidélité : une commande livrée (non offerte, au-dessus du minimum) donne un tampon.
  if (status === "livree" && !o.loyalty_counted && !o.reward_applied
      && (o.final_total ?? o.total) >= (settings?.loyalty_min_amount ?? 0)) {
    stamps += 1;
    patch.loyalty_counted = true;
  }
  // Retour en arrière depuis "livrée" : on retire le tampon donné.
  if (o.status === "livree" && status !== "livree" && o.loyalty_counted) {
    stamps = Math.max(0, stamps - 1);
    patch.loyalty_counted = false;
  }
  // Annulation d'une commande offerte : on rend les tampons utilisés.
  if (status === "annulee" && o.reward_applied && o.status !== "annulee") {
    stamps += settings?.loyalty_threshold ?? 0;
  }
  if (stamps !== (customer?.loyalty_stamps ?? 0)) {
    await s.from("customers").update({ loyalty_stamps: stamps }).eq("id", o.customer_id);
  }
  await s.from("orders").update(patch).eq("id", id);
  await s.from("order_events").insert({ order_id: id, status });
  revalidatePath("/admin");
  revalidatePath(`/admin/commandes/${id}`);
}

export async function updateOrderDetails(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const courier = String(formData.get("courier") ?? "");
  const finalRaw = String(formData.get("final_total") ?? "").trim();
  const pieces = int(formData.get("piece_count"));
  await db().from("orders").update({
    courier: courier === "3e" || courier === "uspress" ? courier : null,
    final_total: finalRaw === "" ? null : int(finalRaw),
    ...(pieces !== null ? { piece_count: pieces } : {}),
    updated_at: new Date().toISOString(),
  }).eq("id", id);
  revalidatePath(`/admin/commandes/${id}`);
}

export async function setPayment(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const method = String(formData.get("method") ?? "");
  if (method === "annuler") {
    await db().from("orders").update({ payment_status: "non_paye", payment_method: null, paid_at: null }).eq("id", id);
  } else if (["especes", "orange_money", "moov_money"].includes(method)) {
    await db().from("orders").update({ payment_status: "paye", payment_method: method, paid_at: new Date().toISOString() }).eq("id", id);
  }
  revalidatePath(`/admin/commandes/${id}`);
  revalidatePath("/admin/caisse");
}

export async function savePrices(formData: FormData) {
  await requireAdmin();
  const rows: { garment_id: string; service_code: string; price: number }[] = [];
  for (const [k, v] of formData.entries()) {
    if (!k.startsWith("p|")) continue;
    const [, garment_id, service_code] = k.split("|");
    const price = int(v);
    if (price !== null) rows.push({ garment_id, service_code, price });
  }
  const s = db();
  if (rows.length) await s.from("prices").upsert(rows);
  for (const [k, v] of formData.entries()) {
    if (k.startsWith("name|")) await s.from("garments").update({ name: String(v).trim() }).eq("id", k.slice(5));
  }
  const { data: garments } = await s.from("garments").select("id");
  for (const g of garments ?? []) {
    await s.from("garments").update({ active: formData.get(`active|${g.id}`) === "on" }).eq("id", g.id);
  }
  revalidatePath("/", "layout");
}

export async function addGarment(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const s = db();
  const { count } = await s.from("garments").select("*", { count: "exact", head: true });
  const { data: g } = await s.from("garments").insert({ name, sort: (count ?? 0) + 1 }).select().single();
  const { data: services } = await s.from("services").select("code");
  if (g && services) {
    await s.from("prices").insert(services.map((sv) => ({ garment_id: g.id, service_code: sv.code, price: 0 })));
  }
  revalidatePath("/", "layout");
}

export async function saveZones(formData: FormData) {
  await requireAdmin();
  const s = db();
  const { data: zones } = await s.from("zones").select("id");
  for (const z of zones ?? []) {
    const fee = int(formData.get(`fee|${z.id}`));
    const name = String(formData.get(`name|${z.id}`) ?? "").trim();
    await s.from("zones").update({
      ...(fee !== null ? { delivery_fee: fee } : {}),
      ...(name ? { name } : {}),
      active: formData.get(`active|${z.id}`) === "on",
    }).eq("id", z.id);
  }
  const newName = String(formData.get("new_name") ?? "").trim();
  const newFee = int(formData.get("new_fee"));
  if (newName && newFee !== null) {
    await s.from("zones").insert({ name: newName, delivery_fee: newFee, sort: (zones?.length ?? 0) + 1 });
  }
  revalidatePath("/", "layout");
}

export async function saveSettings(formData: FormData) {
  await requireAdmin();
  const threshold = int(formData.get("loyalty_threshold"));
  const maxPieces = int(formData.get("reward_max_pieces"));
  const minAmount = int(formData.get("loyalty_min_amount"));
  const freeRaw = String(formData.get("free_delivery_from") ?? "").trim();
  const wa = String(formData.get("whatsapp_number") ?? "").replace(/\D/g, "");
  const slots = String(formData.get("pickup_slots") ?? "")
    .split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 8);
  await db().from("settings").update({
    ...(threshold ? { loyalty_threshold: threshold } : {}),
    ...(maxPieces !== null ? { reward_max_pieces: maxPieces } : {}),
    ...(minAmount !== null ? { loyalty_min_amount: minAmount } : {}),
    free_delivery_from: freeRaw === "" ? null : int(freeRaw),
    ...(wa.length >= 11 ? { whatsapp_number: wa } : {}),
    ...(slots.length ? { pickup_slots: slots } : {}),
  }).eq("id", 1);
  revalidatePath("/", "layout");
}
