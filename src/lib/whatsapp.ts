import { fcfa } from "./format";
import { STATUS_LABEL, type Order } from "./types";

/** Lien wa.me qui ouvre WhatsApp avec un message prérempli (aucun coût, aucun compte API). */
export function waLink(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function statusMessage(order: Order, customerName: string, siteUrl: string): string {
  const link = `${siteUrl}/suivi/${order.tracking_token}`;
  const amount = fcfa(order.final_total ?? order.total);
  const base = `Bonjour ${customerName}, ici 3E Pressing.`;
  switch (order.status) {
    case "recue":
      return `${base} Nous avons bien reçu votre commande n°${order.number}. Nous passons la chercher le ${order.pickup_date} (${order.pickup_slot}). Suivi : ${link}`;
    case "ramassee":
      return `${base} Votre linge (commande n°${order.number}, ${order.piece_count} pièces) est bien arrivé à l'atelier. Suivi : ${link}`;
    case "prete":
      return `${base} Votre commande n°${order.number} est prête. Montant : ${amount}. Nous vous la livrons bientôt. Suivi : ${link}`;
    case "en_livraison":
      return `${base} Votre commande n°${order.number} est en route. Montant à régler : ${amount}. Suivi : ${link}`;
    case "livree":
      return `${base} Votre commande n°${order.number} a été livrée. Merci pour votre confiance ! Vous portez, nous prenons soin.`;
    default:
      return `${base} Votre commande n°${order.number} : ${STATUS_LABEL[order.status]}. Suivi : ${link}`;
  }
}
