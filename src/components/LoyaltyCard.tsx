export function LoyaltyCard({ stamps, threshold, maxPieces }: { stamps: number; threshold: number; maxPieces: number }) {
  const filled = Math.min(stamps, threshold);
  return (
    <section className="card">
      <h2 className="font-bold text-navy">Ma carte de fidélité</h2>
      <div className="mt-3 flex gap-2">
        {Array.from({ length: threshold }).map((_, i) => (
          <span key={i} className={`flex h-12 flex-1 items-center justify-center rounded-xl text-sm font-bold ${
            i < filled ? "bg-brand-red text-white" : "bg-slate-100 text-slate-400"}`}>
            {i < filled ? "✓" : i + 1}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600">
        {stamps >= threshold
          ? `Bravo ! Votre prochaine commande de repassage est offerte (jusqu'à ${maxPieces} pièces).`
          : `Encore ${threshold - stamps} commande(s) livrée(s) et votre repassage suivant est offert (jusqu'à ${maxPieces} pièces).`}
      </p>
    </section>
  );
}
