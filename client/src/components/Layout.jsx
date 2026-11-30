import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BarChart3, ClipboardList, Home, List, LogOut, Map, Menu, Phone, PlusCircle, Users } from "lucide-react";
import { useAuth, homeOf } from "../lib/auth";
import { Logo } from "./ui";

export function LanguageSelect() {
  const { t, i18n } = useTranslation();
  return (
    <select aria-label={t("language")} className="rounded-lg border border-peacock-200 bg-white px-2 py-1 text-sm text-peacock-900"
      value={i18n.language} onChange={(e) => i18n.changeLanguage(e.target.value)}>
      <option value="en">English</option><option value="hi">हिंदी</option><option value="te">తెలుగు</option>
    </select>
  );
}
export default function Layout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const home = homeOf(user);
  const links = {
    user: [[home, "dashboard", Home], ["/report", "report", PlusCircle], ["/my-reports", "mine", ClipboardList], ["/issues", "public", List], ["/map", "map", Map], ["/helpdesk", "helpdesk", Phone]],
    officer: [[home, "assignedMe", ClipboardList], ["/issues", "public", List], ["/map", "map", Map]],
    admin: [[home, "dashboard", Home], ["/issues", "public", List], ["/analytics", "analytics", BarChart3], ["/map", "map", Map], ["/officers", "officers", Users]],
  }[user.role];
  return (
    <div className="min-h-screen md:flex">
      <aside className={`${open ? "block" : "hidden"} bg-peacock-900 text-white md:sticky md:top-0 md:block md:h-screen md:w-60 md:shrink-0`}>
        <div className="hidden p-5 md:block"><Logo light /></div>
        <nav className="space-y-1 p-3">
          {links.map(([to, key, Icon]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 ${isActive ? "bg-leaf-600 font-semibold" : "hover:bg-peacock-800"}`}>
              <Icon size={18} aria-hidden />{t(key)}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-3 border-b border-peacock-100 px-4 py-3 md:px-8">
          <button className="btn-light px-2 md:hidden" aria-label={t("menu")} aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={20} /></button>
          <span className="md:hidden"><Logo /></span>
          <span className="ml-auto hidden text-sm sm:block">{user.name} · {t(`r_${user.role}`)}</span>
          <span className="ml-auto sm:ml-0"><LanguageSelect /></span>
          <button className="btn-light px-3 py-1 text-sm" onClick={logout}><LogOut size={16} aria-hidden /><span className="hidden sm:inline">{t("logout")}</span></button>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
        <footer className="px-8 pb-6 text-center text-xs text-peacock-700">{t("independent")}</footer>
      </div>
    </div>
  );
}
