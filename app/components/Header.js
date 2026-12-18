"use client";

import Link from "next/link";
import { FaHeart } from "react-icons/fa";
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
          <FaHeart aria-hidden className="text-amber-300" />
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
