import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import api, { errorText } from "../lib/api";
import { useApi } from "../lib/auth";
import { CATEGORIES } from "../lib/constants";
import { Select, State } from "../components/ui";
const EMPTY = { name: "", email: "", password: "", department: "Roads" };
export default function Officers() {
  const { t } = useTranslation();
  const r = useApi("/users/officers");
  const [f, setF] = useState(EMPTY);
  const submit = async (e) => {
    e.preventDefault();
    try { await api.post("/users/officers", f); setF(EMPTY); toast.success(t("saved")); r.reload(); }
    catch (err) { toast.error(errorText(err)); }
  };
  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">{t("officers")}</h1>
      <form onSubmit={submit} className="mb-6 grid gap-3 rounded-xl bg-peacock-50 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        {[["name", "text"], ["email", "email"], ["password", "password"]].map(([k, type]) => (
          <label key={k} className="block"><span className="label">{t(k)}</span>
            <input className="field" type={type} required minLength={k === "password" ? 8 : 2} autoComplete="off" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>))}
        <Select label={t("department")} value={f.department} onChange={(department) => setF({ ...f, department })} options={CATEGORIES} prefix="c_" />
        <button className="btn-green">{t("addOfficer")}</button>
      </form>
      <State {...r} empty={!r.data?.officers.length} />
      <ul className="divide-y divide-peacock-100">{r.data?.officers.map((o) => (
        <li key={o._id} className="flex flex-wrap justify-between gap-2 py-3"><span><b>{o.name}</b> · {o.email}</span><span>{t(`c_${o.department}`)}</span></li>))}</ul>
    </>
  );
}
