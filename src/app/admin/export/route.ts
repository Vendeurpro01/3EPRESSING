import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/supabase";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { STATUS_LABEL, PAYMENT_LABEL, type Order, type Customer } from "@/lib/types";

const csvCell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // évite l'injection de formules dans Excel
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: NextRequest) {
  if (!(await verifyAdminSession((await cookies()).get(ADMIN_COOKIE)?.value))) {
    return new NextResponse("Non autorisé", { status: 401 });
  }
  const du = req.nextUrl.searchParams.get("du") ?? "";
  const au = req.nextUrl.searchParams.get("au") ?? du;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(du) || !/^\d{4}-\d{2}-\d{2}$/.test(au)) {
    return new NextResponse("Dates invalides", { status: 400 });
  }
  const { data, error } = await db().from("orders").select("*, customer:customers(name, phone), zone:zones(name)")
    .gte("created_at", `${du}T00:00:00Z`).lte("created_at", `${au}T23:59:59.999Z`).order("created_at");
  if (error) return new NextResponse("Erreur", { status: 500 });

  const head = ["N°", "Date", "Client", "Téléphone", "Zone", "Statut", "Pièces", "Sous-total", "Livraison", "Remise", "Total estimé", "Montant final", "Paiement", "Moyen", "Payé le", "Livreur"];
  const rows = (data as (Order & { customer: Pick<Customer, "name" | "phone">; zone: { name: string } | null })[]).map((o) => [
    o.number, o.created_at, o.customer.name, o.customer.phone, o.zone?.name, STATUS_LABEL[o.status], o.piece_count,
    o.subtotal, o.delivery_fee, o.discount, o.total, o.final_total, o.payment_status === "paye" ? "Payé" : "Non payé",
    PAYMENT_LABEL[o.payment_method ?? ""] ?? "", o.paid_at, o.courier === "3e" ? "3E" : o.courier === "uspress" ? "USpress" : "",
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="3e-commandes-${du}-au-${au}.csv"`,
    },
  });
}
