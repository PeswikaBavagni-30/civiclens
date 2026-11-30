import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import api, { errorText } from "../lib/api";
import { homeOf, useAuth } from "../lib/auth";
import { LanguageSelect } from "../components/Layout";
import { Logo } from "../components/ui";

export default function AuthPage({ signup }) {
  const { t } = useTranslation();
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={homeOf(user)} replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (signup) {
        await api.post("/users/register", f);
        toast.success(t("registered"));
        nav("/login");
      } else await login(f.email, f.password);
    } catch (err) {
      toast.error(errorText(err));
      setBusy(false);
    }
  };
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-between gap-8 bg-peacock-900 p-8 text-white md:p-14">
        <Logo light />
        <div>
          <h1 className="max-w-md text-3xl font-bold leading-tight md:text-5xl">{t("hero")}</h1>
          <div className="mt-6 h-1.5 w-24 rounded bg-leaf-400" />
        </div>
        <p className="text-sm text-peacock-100">{t("independent")}</p>
      </section>
      <section className="flex flex-col p-6 md:p-14">
        <div className="self-end"><LanguageSelect /></div>
        <form onSubmit={submit} className="m-auto w-full max-w-sm space-y-4 py-8">
          <h2 className="text-2xl font-bold">{t(signup ? "register" : "login")}</h2>
          {signup && <label className="block"><span className="label">{t("name")}</span><input className="field" required minLength={2} maxLength={80} autoComplete="name" value={f.name} onChange={set("name")} /></label>}
          <label className="block"><span className="label">{t("email")}</span><input className="field" type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></label>
          <label className="block"><span className="label">{t("password")}</span>
            <input className="field" type="password" required minLength={signup ? 8 : 1} autoComplete={signup ? "new-password" : "current-password"} value={f.password} onChange={set("password")} />
            {signup && <span className="text-xs text-peacock-700">{t("pwHint")}</span>}</label>
          <button className="btn w-full" disabled={busy}>{t(signup ? "register" : "login")}</button>
          <p className="text-center text-sm">{t(signup ? "haveAccount" : "noAccount")}{" "}
            <Link className="font-semibold text-leaf-700 underline" to={signup ? "/login" : "/register"}>{t(signup ? "login" : "register")}</Link></p>
        </form>
      </section>
    </div>
  );
}
