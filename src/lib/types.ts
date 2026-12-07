export type OrderStatus =
  | "recue" | "ramassee" | "en_lavage" | "prete" | "en_livraison" | "livree" | "annulee";

export const STATUS_STEPS: { code: OrderStatus; label: string }[] = [
  { code: "recue", label: "Reçue" },
  { code: "ramassee", label: "Ramassée" },
  { code: "en_lavage", label: "En lavage" },
  { code: "prete", label: "Prête" },
  { code: "en_livraison", label: "En livraison" },
  { code: "livree", label: "Livrée" },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  recue: "Reçue", ramassee: "Ramassée", en_lavage: "En lavage", prete: "Prête",
  en_livraison: "En livraison", livree: "Livrée", annulee: "Annulée",
};

export const PAYMENT_LABEL: Record<string, string> = {
  especes: "Espèces", orange_money: "Orange Money", moov_money: "Moov Money",
};

export type Service = { code: string; name: string; sort: number; active: boolean };
export type Garment = { id: string; name: string; sort: number; active: boolean };
export type Price = { garment_id: string; service_code: string; price: number };
export type Zone = { id: string; name: string; delivery_fee: number; sort: number; active: boolean };
export type Settings = {
  loyalty_threshold: number;
  reward_max_pieces: number;
  loyalty_min_amount: number;
  free_delivery_from: number | null;
  whatsapp_number: string;
  pickup_slots: string[];
};

export type OrderLine = {
  garment_id: string; garment: string; service_code: string; service: string;
  qty: number; unit_price: number;
};

export type Order = {
  id: string; number: number; tracking_token: string; customer_id: string;
  zone_id: string | null; address: string; landmark: string | null;
  latitude: number | null; longitude: number | null;
  pickup_date: string; pickup_slot: string; notes: string | null;
  lines: OrderLine[]; piece_count: number; subtotal: number; delivery_fee: number;
  discount: number; total: number; final_total: number | null;
  reward_applied: boolean; loyalty_counted: boolean; status: OrderStatus;
  courier: "3e" | "uspress" | null; payment_status: "non_paye" | "paye";
  payment_method: string | null; paid_at: string | null;
  created_at: string; updated_at: string;
  voice_path: string | null; voice_seconds: number | null; location_accuracy: number | null;
};

export type Customer = { id: string; phone: string; name: string; loyalty_stamps: number; created_at: string };

export type Catalog = {
  services: Service[]; garments: Garment[]; prices: Price[]; zones: Zone[]; settings: Settings;
};
