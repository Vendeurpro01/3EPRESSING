"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/supabase";
import { getCatalog } from "@/lib/data";
import { normalizePhone } from "@/lib/phone";
import { quote, type CartItem } from "@/lib/pricing";
import { todayOuaga } from "@/lib/format";

import { DEVICE_COOKIE } from "@/lib/constants";

export type OrderInput = {
  name: string;
  phone: string;
  zone_id: string;
  address: string;
  landmark?: string;
  latitude?: number | null;
  longitude?: number | null;
  pickup_date: string;
  pickup_slot: string;
  notes?: string;
  items: CartItem[];
};

export async function createOrder(input: OrderInput): Promise<{ error: string }> {
  const name = (input.name ?? "").trim().slice(0, 80);
  const phone = normalizePhone(input.phone ?? "");
  const address = (input.address ?? "").trim().slice(0, 300);
  if (name.length < 2) return { error: "Indiquez votre nom." };
  if (!phone) return { error: "Numéro de téléphone invalide (8 chiffres, ex. 70 12 34 56)." };
  if (address.length < 3) return { error: "Indiquez votre adresse ou votre quartier." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.pickup_date) || input.pickup_date < todayOuaga()) {
    return { error: "Choisissez une date de ramassage valide." };
  }

  const catalog = await getCatalog();
  if (!catalog.settings.pickup_slots.includes(input.pickup_slot)) {
    return { error: "Choisissez un créneau de ramassage." };
  }
  if (!catalog.zones.some((z) => z.id === input.zone_id)) return { error: "Choisissez votre zone." };

  const s = db();

  // Le numéro de téléphone identifie le client : on le retrouve ou on le crée.
  const { data: existing, error: findErr } = await s
    .from("customers").select("*").eq("phone", phone).maybeSingle();
  if (findErr) throw findErr;
  let customer = existing;
  if (!customer) {
    const { data, error } = await s.from("customers").insert({ phone, name }).select().single();
    if (error) throw error;
    customer = data;
  } else if (customer.name !== name) {
    await s.from("customers").update({ name }).eq("id", customer.id);
  }

  const rewardAvailable = customer.loyalty_stamps >= catalog.settings.loyalty_threshold;
  const q = quote(catalog, input.items ?? [], input.zone_id, rewardAvailable);
  if (q.piece_count === 0) return { error: "Ajoutez au moins une pièce à votre commande." };

  const lat = typeof input.latitude === "number" && Number.isFinite(input.latitude) ? input.latitude : null;
  const lng = typeof input.longitude === "number" && Number.isFinite(input.longitude) ? input.longitude : null;

  const { data: order, error: orderErr } = await s.from("orders").insert({
    customer_id: customer.id,
    zone_id: input.zone_id,
    address,
    landmark: input.landmark?.trim().slice(0, 200) || null,
    latitude: lat,
    longitude: lng,
    pickup_date: input.pickup_date,
    pickup_slot: input.pickup_slot,
    notes: input.notes?.trim().slice(0, 500) || null,
    lines: q.lines,
    piece_count: q.piece_count,
    subtotal: q.subtotal,
    delivery_fee: q.delivery_fee,
    discount: q.discount,
    total: q.total,
    reward_applied: q.reward_applied,
  }).select("id, tracking_token").single();
  if (orderErr) throw orderErr;

  await s.from("order_events").insert({ order_id: order.id, status: "recue" });
  if (q.reward_applied) {
    await s.from("customers")
      .update({ loyalty_stamps: customer.loyalty_stamps - catalog.settings.loyalty_threshold })
      .eq("id", customer.id);
  }

  // On reconnaît ce navigateur la prochaine fois.
  const jar = await cookies();
  let token = jar.get(DEVICE_COOKIE)?.value;
  const { data: device } = token
    ? await s.from("customer_devices").select("customer_id").eq("token", token).maybeSingle()
    : { data: null };
  if (!device || device.customer_id !== customer.id) {
    token = randomBytes(24).toString("hex");
    await s.from("customer_devices").insert({ token, customer_id: customer.id });
  }
  jar.set(DEVICE_COOKIE, token!, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 730,
  });

  redirect(`/suivi/${order.tracking_token}?nouveau=1`);
}

/** Lien de suivi ouvert depuis un autre navigateur : on reconnaît ce navigateur aussi. */
export async function rememberDeviceFromTracking(trackingToken: string): Promise<void> {
  const s = db();
  const { data: order } = await s.from("orders").select("customer_id").eq("tracking_token", trackingToken).maybeSingle();
  if (!order) return;
  const jar = await cookies();
  const current = jar.get(DEVICE_COOKIE)?.value;
  if (current) {
    const { data } = await s.from("customer_devices").select("customer_id").eq("token", current).maybeSingle();
    if (data?.customer_id === order.customer_id) return;
  }
  const token = randomBytes(24).toString("hex");
  await s.from("customer_devices").insert({ token, customer_id: order.customer_id });
  jar.set(DEVICE_COOKIE, token, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 730,
  });
}

export async function forgetDevice(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(DEVICE_COOKIE)?.value;
  if (token) await db().from("customer_devices").delete().eq("token", token);
  jar.delete(DEVICE_COOKIE);
  redirect("/");
}
