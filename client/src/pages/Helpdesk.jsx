import { useTranslation } from "react-i18next";
import { Phone } from "lucide-react";
export default function Helpdesk() {
  const { t } = useTranslation();
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{t("helpdesk")}</h1><p className="mb-6">{t("helpIntro")}</p>
      <div className="grid gap-4 sm:grid-cols-3">{[["emergency", "112"], ["fire", "101"], ["power", "1912"]].map(([k, n]) => (
        <a key={k} href={`tel:${n}`} className="card hover:border-peacock-500"><Phone className="text-leaf-600" aria-hidden /><p className="mt-2">{t(k)}</p><p className="text-2xl font-bold text-peacock-700">{n}</p></a>))}</div>
    </>
  );
}
