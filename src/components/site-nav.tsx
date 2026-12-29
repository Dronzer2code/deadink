import { X } from "lucide-react";
import { useRef } from "react";
import { Link, NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { place } from "@/routes/landing/place";
import { ArrowLink } from "./arrow-button";
import { Mark } from "./brand";

const at = place(0, 0);
export const ROUTES = [
  { to: "/", label: "Home" },
  { to: "/counter", label: "Counter" },
  { to: "/receipt", label: "Receipt" },
  { to: "/books", label: "Books" },
  { to: "/audit", label: "Audit" },
] as const;

const MAIN = [
  { to: "/counter", label: "Counter", box: at(536, 46.2) },
  { to: "/books", label: "Books", box: at(652, 46.2) },
  { to: "/audit", label: "Audit", box: at(763, 46.2) },
];

/** Same header on every route. White on a dark ground, placed on the 1440 px canvas. */
export function SiteNav() {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  return (
    <header className="no-print on-dark relative z-20 text-white">
      <div className="canvas flex h-[72px] items-center gap-6 px-4 md:px-6 lg:h-[113px] lg:gap-10 lg:px-8 desk:block desk:p-0">
        <Link to="/" aria-label="DeadInk, home" className="flex items-center gap-2 desk:contents">
          <span className="abs block" style={at(40.7, 42.7, 33.3, 30)}><Mark className="h-[30px] w-[33.3px]" /></span>
          <span aria-hidden className="abs text-[30.6px] leading-10 font-semilight tracking-[-0.065em]" style={at(83.5, 40.3)}>DEADINK</span>
        </Link>
        <nav aria-label="Main" className="hidden gap-8 lg:flex lg:flex-1 lg:justify-center desk:contents">
          {MAIN.map(({ to, label, box }) => (
            <NavLink
              key={to} to={to} style={box}
              className={({ isActive }) => cn("abs text-ui underline-offset-8 hover:underline", isActive && "underline decoration-1")}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <span className="abs hidden lg:block" style={at(1156, 37.3, 140, 41.3)}>
          <ArrowLink to="/counter" variant="ghost" size="page" className="h-[41.3px] w-full min-w-[140px] gap-2 pr-[11px] pl-4">Get Started</ArrowLink>
        </span>
        <button
          type="button" aria-label="Open menu" onClick={() => menu.current?.showModal()}
          className="abs ml-auto grid size-11 place-items-center lg:ml-0" style={at(1351.3, 36.6, 44, 44)}
        >
          <svg viewBox="0 0 13.3 13.3" className="size-[13.3px]" fill="currentColor" aria-hidden="true">
            {[1.35, 6.65, 11.95].flatMap((y) => [1.35, 6.65, 11.95].map((x) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1.35" />))}
          </svg>
        </button>
      </div>

      <dialog
        ref={menu} aria-label="Menu" onClick={(event) => event.target === event.currentTarget && close()}
        className="on-dark m-0 h-dvh max-h-none w-full max-w-none bg-royal text-white lg:ml-auto lg:w-[400px]"
      >
        <div className="flex h-full flex-col p-4 lg:p-10">
          <button type="button" aria-label="Close menu" onClick={close} className="ml-auto grid size-11 place-items-center"><X /></button>
          <ul className="mt-10 space-y-6">
            {ROUTES.map(({ to, label }) => (
              <li key={to}><Link to={to} onClick={close} className="block text-[32px] leading-10 hover:underline">{label}</Link></li>
            ))}
          </ul>
        </div>
      </dialog>
    </header>
  );
}
