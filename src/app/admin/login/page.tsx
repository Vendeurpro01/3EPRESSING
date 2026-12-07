import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, checkAdminPassword, createAdminSession } from "@/lib/admin-auth";

export const metadata = { title: "Admin — 3E Pressing", robots: { index: false } };

async function login(formData: FormData) {
  "use server";
  const password = String(formData.get("password") ?? "");
  if (!checkAdminPassword(password)) redirect("/admin/login?erreur=1");
  const { value, maxAge } = await createAdminSession();
  (await cookies()).set(ADMIN_COOKIE, value, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge });
  redirect("/admin");
}

export default async function Login({ searchParams }: PageProps<"/admin/login">) {
  const { erreur } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="3E Pressing" className="mx-auto h-28 w-28" />
      <form action={login} className="card mt-4 space-y-4">
        <h1 className="text-lg font-bold text-navy">Espace admin</h1>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        </div>
        {erreur && <p className="text-sm text-brand-red">Mot de passe incorrect.</p>}
        <button className="btn-navy w-full">Se connecter</button>
      </form>
    </main>
  );
}
