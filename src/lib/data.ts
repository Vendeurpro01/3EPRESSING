import "server-only";
import { db } from "./supabase";
import type { Catalog, Customer, Order, Settings } from "./types";

export async function getCatalog(includeInactive = false): Promise<Catalog> {
  const s = db();
  const [services, garments, prices, zones, settings] = await Promise.all([
    s.from("services").select("*").order("sort"),
    s.from("garments").select("*").order("sort"),
    s.from("prices").select("*"),
    s.from("zones").select("*").order("sort"),
    s.from("settings").select("*").eq("id", 1).single(),
  ]);
  for (const r of [services, garments, prices, zones, settings]) if (r.error) throw r.error;
  const keep = <T extends { active: boolean }>(rows: T[]) => (includeInactive ? rows : rows.filter((r) => r.active));
  return {
    services: keep(services.data!),
    garments: keep(garments.data!),
    prices: prices.data!,
    zones: keep(zones.data!),
    settings: settings.data as Settings,
  };
}

export async function getCustomerByDevice(token: string | undefined): Promise<Customer | null> {
  if (!token) return null;
  const { data } = await db()
    .from("customer_devices")
    .select("customer:customers(*)")
    .eq("token", token)
    .maybeSingle();
  const customer = (data?.customer ?? null) as unknown as Customer | null;
  if (customer) {
    await db().from("customer_devices").update({ last_seen_at: new Date().toISOString() }).eq("token", token);
  }
  return customer;
}

export async function getOrdersForCustomer(customerId: string, limit = 20): Promise<Order[]> {
  const { data, error } = await db()
    .from("orders").select("*").eq("customer_id", customerId)
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data as Order[];
}
