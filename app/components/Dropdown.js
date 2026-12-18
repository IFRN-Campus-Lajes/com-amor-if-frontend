import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  FiMenu,
  FiX,
  FiChevronDown,
  FiPlusCircle,
  FiCheckCircle,
  FiAward,
  FiLogOut,
  FiLogIn,
} from "react-icons/fi";
import { FaCrown } from "react-icons/fa";
import clsx from "clsx";
import { canManageOlympiads, isFromCategory } from "../../utils/role";
import { getIFRNUrl } from "../../utils/getIFRNUrl";
import { information, isCurrent } from "./Navbar";

function account(user) {
  const admin = isFromCategory(user, "Admin");
  const evaluator = isFromCategory(user, "Aval");
  const words = user.username.trim().split(/\s+/);
  return {
    name: words[0],
    initials: (
      words[0][0] + (words.length > 1 ? words.at(-1)[0] : "")
    ).toUpperCase(),
    role: admin
      ? "Administrador"
      : user.roles.includes("ROLE_COORDENADOR_CURSO")
        ? "Coordenação de curso"
        : evaluator
          ? "Avaliador"
          : isFromCategory(user, "General")
            ? "Aluno"
            : "Conectado",
    groups: [
      {
        title: "Pontuações",
        items: [
          (admin || evaluator) && {
            href: "/points",
            label: "Lançar pontos",
            Icon: FiPlusCircle,
          },
          admin && {
            href: "/validate",
            label: "Validar pontos",
            Icon: FiCheckCircle,
          },
        ].filter(Boolean),
      },
      {
        title: "Gestão",
        items: [
          canManageOlympiads(user) && {
            href: "/olympiads",
            label: "Olimpíadas",
            Icon: FiAward,
          },
          admin && {
            href: "/wizard-area",
            label: "Área do Mago",
            Icon: FaCrown,
            gold: true,
          },
        ].filter(Boolean),
      },
    ],
  };
}

const row =
  "flex w-full min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors motion-reduce:transition-none";
export default function Dropdown({ user, logout, pathname, active }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const profile = user && account(user);
  const items = profile?.groups.flatMap((group) => group.items) || [];
  const login = getIFRNUrl(pathname || "/profile");
  const MenuIcon = open ? FiX : FiMenu;
  function close() {
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (!root.current?.contains(e.target)) close();
    }
    function escape(e) {
      if (e.key === "Escape") {
        close();
        button.current?.focus();
      }
    }
    const desktop = window.matchMedia("(min-width: 1024px)");
    desktop.addEventListener("change", close);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function entry({ href, label, Icon, gold }) {
    const selected = isCurrent(active, href);
    return (
      <Link
        key={href}
        href={href}
        onClick={close}
        aria-current={
          selected ? (href.includes("#") ? "location" : "page") : undefined
        }
        className={clsx(
          row,
          gold
            ? "bg-amber-50 text-amber-900 hover:bg-amber-100"
            : selected
              ? "bg-emerald-50 text-primary-dark"
              : "text-slate-700 hover:bg-slate-100",
          selected && "ring-1 ring-inset ring-current",
        )}
      >
        <Icon
          aria-hidden
          size={18}
          className={gold ? "text-amber-600" : "text-primary-dark"}
        />
        {label}
      </Link>
    );
  }
  return (
    <div
      ref={root}
      className="col-start-2 row-start-1 justify-self-end lg:col-start-3"
    >
      {!profile && (
        <a
          href={login}
          className="hidden min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-primary-dark hover:bg-emerald-50 lg:flex"
        >
          <FiLogIn aria-hidden />
          Entrar
        </a>
      )}
      <button
        ref={button}
        type="button"
        aria-label={
          (open ? "Fechar menu" : "Abrir menu") +
          (profile ? " de " + user.username : "")
        }
        aria-expanded={open}
        aria-controls="account-panel"
        onClick={() => setOpen(!open)}
        className={clsx(
          "flex min-h-11 items-center gap-2 rounded-full border border-white/25 pl-1.5 pr-3 text-sm font-semibold hover:bg-white/20",
          !profile && "lg:hidden",
          open || items.some((item) => isCurrent(active, item.href))
            ? "bg-white/20"
            : "bg-white/10",
        )}
      >
        {profile ? (
          <>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-xs text-primary-dark">
              {profile.initials}
            </span>
            <span className="hidden max-w-28 truncate lg:block">
              {profile.name}
            </span>
            <FiChevronDown
              aria-hidden
              className={clsx(
                "hidden motion-safe:transition-transform lg:block",
                open && "rotate-180",
              )}
            />
          </>
        ) : (
          <span className="pl-2">Menu</span>
        )}
        <MenuIcon aria-hidden size={20} className="lg:hidden" />
      </button>
      {open && (
        <nav
          id="account-panel"
          aria-label="Menu da conta"
          className="account-panel absolute inset-x-3 top-full mt-2 max-h-[calc(100dvh-136px)] overflow-y-auto rounded-2xl bg-white p-2 text-slate-900 shadow-2xl ring-1 ring-black/10 sm:inset-x-6 lg:left-auto lg:w-72 lg:max-h-[calc(100dvh-92px)]"
        >
          {profile && (
            <>
              <div className="mb-2 flex items-center gap-3 border-b px-3 py-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-primary-dark">
                  {profile.initials}
                </span>
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">
                    {user.username}
                  </p>
                  <p className="text-xs text-primary-dark">{profile.role}</p>
                </div>
              </div>
              {profile.groups.map(
                (group) =>
                  group.items.length > 0 && (
                    <div key={group.title}>
                      {items.length > 1 && (
                        <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                          {group.title}
                        </p>
                      )}
                      {group.items.map(entry)}
                    </div>
                  ),
              )}
            </>
          )}
          <div
            className={clsx(
              "lg:hidden",
              items.length > 0 && "mt-2 border-t pt-2",
            )}
          >
            {information.map(entry)}
          </div>
          <div className="mt-2 border-t pt-2">
            {profile ? (
              <button
                type="button"
                onClick={() => {
                  close();
                  logout();
                }}
                className={row + " text-red-700 hover:bg-red-50"}
              >
                <FiLogOut aria-hidden size={18} />
                Sair
              </button>
            ) : (
              <a href={login} className={row + " bg-primary-dark text-white"}>
                <FiLogIn aria-hidden />
                Entrar
              </a>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
