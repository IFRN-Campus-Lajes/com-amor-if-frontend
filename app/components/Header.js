"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../../providers/AuthProvider";
import Navbar, { useActiveDestination } from "./Navbar";
import Dropdown from "./Dropdown";

export default function Header() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const active = useActiveDestination(pathname);
  return (
    <header
      id="home"
      className="relative z-50 bg-primary-dark text-white shadow-md print:hidden"
    >
      <div className="relative mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-y-2 px-3 py-2.5 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:py-4">
        <Link
          href="/"
          aria-label="Com Amor, IF — Início"
          className="flex min-h-11 w-fit items-center gap-2 rounded-lg text-xl font-bold tracking-tight lg:text-2xl"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            width="32"
            height="32"
            className="h-6 w-6 shrink-0 lg:h-8 lg:w-8"
            shapeRendering="crispEdges"
          >
            <path
              fill="#510f25"
              d="M2 1h5v1h2V1h5v1h1v1h1v6h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3v-1H2v-1H1V9H0V3h1V2h1Z"
            />
            <path
              fill="#ff3044"
              d="M2 3h1V2h3v1h1v1h2V3h1V2h3v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3V9H2V8H1V4h1Z"
            />
            <path
              fill="#cc1032"
              d="M14 5h1v3h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1h3v-1h1v-1h1V9h1V8h1V7h1Z"
            />
            <path fill="#fff" d="M4 3h2v1H4v1H3v2H2V4h2Z" />
          </svg>
          Com Amor, IF
        </Link>
        <Navbar active={active} />
        <Dropdown
          key={pathname}
          active={active}
          user={user?.username ? user : null}
          logout={logout}
          pathname={pathname}
        />
      </div>
    </header>
  );
}
