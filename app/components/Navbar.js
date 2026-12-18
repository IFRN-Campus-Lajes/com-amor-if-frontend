import { useState, useEffect } from "react";
import Link from "next/link";
import { FiBarChart2, FiInfo, FiBookOpen } from "react-icons/fi";
import { LuTrophy } from "react-icons/lu";
import clsx from "clsx";

const shortcuts = [
  { href: "/#ranking", label: "Ranking", Icon: LuTrophy },
  { href: "/reports", label: "Relatórios", Icon: FiBarChart2 },
];
export const information = [
  { href: "/#about", label: "Sobre", Icon: FiInfo },
  { href: "/#regiment", label: "Regulamento", Icon: FiBookOpen },
];
const sections = [shortcuts[0], ...information];

export function useActiveDestination(pathname) {
  const [section, setSection] = useState("");
  useEffect(() => {
    if (pathname !== "/") return;
    function update() {
      const line = window.innerHeight * 0.35;
      const current = sections.find(({ href }) => {
        const rect = document
          .getElementById(href.slice(2))
          ?.getBoundingClientRect();
        return rect && rect.top <= line && rect.bottom > 0;
      });
      setSection(current?.href || "");
    }
    update();
    // A página inicial carrega as seções depois da autenticação.
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);
  return pathname === "/" ? section : pathname;
}

export function isCurrent(active, href) {
  return active === href || active?.startsWith(href + "/");
}

export default function Navbar({ active }) {
  return (
    <nav
      aria-label="Principal"
      className="col-span-2 row-start-2 flex gap-1 rounded-2xl bg-black/10 p-1 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:bg-transparent lg:p-0"
    >
      {[...shortcuts, ...information].map(({ href, label, Icon }) => {
        const current = isCurrent(active, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={
              current ? (href.includes("#") ? "location" : "page") : undefined
            }
            className={clsx(
              "min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-2 text-sm transition-colors motion-reduce:transition-none lg:flex-none lg:px-4",
              information.some((item) => item.href === href)
                ? "hidden lg:flex"
                : "flex",
              current
                ? "bg-white font-semibold text-primary-dark shadow-sm"
                : "font-medium hover:bg-white/15",
            )}
          >
            <Icon
              aria-hidden
              size={19}
              className={
                information.some((item) => item.href === href)
                  ? "lg:hidden"
                  : ""
              }
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
