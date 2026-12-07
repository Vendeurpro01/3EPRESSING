export default function HorsLigne() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center p-8 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="3E Pressing" className="mb-6 h-32 w-32" />
      <h1 className="text-xl font-bold text-navy">Pas de connexion internet</h1>
      <p className="mt-2 text-slate-600">
        Vérifiez votre connexion puis réessayez. Vous pouvez aussi nous écrire sur WhatsApp au +226 79 04 68 56.
      </p>
    </main>
  );
}
