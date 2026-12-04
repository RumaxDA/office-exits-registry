import { useEffect, useRef, useState } from "react";
import {
  NavLink,
  useLocation,
  type NavLinkRenderProps,
} from "react-router-dom";
import { ThemeToggle } from "../atoms/ThemeToggle";

interface NavLinkItem {
  to: string;
  label: string;
}

const TOP_NAV_ITEMS: NavLinkItem[] = [
  { to: "/converter", label: "Konwerter" },
  { to: "/work-logs", label: "Wyjścia" },
  { to: "/balances", label: "Bilans kwartalny" },
  { to: "/login", label: "Logowanie" },
];

const WORKER_SUB_ITEMS: NavLinkItem[] = [
  { to: "/worker/new", label: "Dodaj Pracownika" },
  { to: "/workers", label: "Lista Pracowników" },
];

function DoorExitIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8" />
      <path d="M10 12h11" />
      <path d="m17 8 4 4-4 4" />
    </svg>
  );
}

function ChevronDownIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function Navbar() {
  const { pathname } = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDesktopWorkersOpen, setIsDesktopWorkersOpen] = useState(false);
  const [isMobileWorkersOpen, setIsMobileWorkersOpen] = useState(
    pathname.startsWith("/workers"),
  );

  const workersDropdownRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  const isWorkersRouteActive = pathname.startsWith("/workers");

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsDesktopWorkersOpen(false);
    if (pathname.startsWith("/workers")) {
      setIsMobileWorkersOpen(true);
    }
  }, [pathname]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        workersDropdownRef.current &&
        !workersDropdownRef.current.contains(event.target as Node)
      ) {
        setIsDesktopWorkersOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDesktopWorkersOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const handleDesktopMouseEnter = () => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsDesktopWorkersOpen(true);
  };

  const handleDesktopMouseLeave = () => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsDesktopWorkersOpen(false);
    }, 120);
  };

  const renderUnderlineLabel = (label: string, isActive: boolean) => (
    <span className="relative inline-flex py-1">
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left rounded-full bg-slate-900 transition-transform duration-200 ease-out dark:bg-slate-100 ${
          isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        }`}
      />
    </span>
  );

  const desktopLinkClassName = ({ isActive }: NavLinkRenderProps) =>
    `group inline-flex items-center px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "text-slate-950 dark:text-white"
        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
    }`;

  const mobileLinkClassName = ({ isActive }: NavLinkRenderProps) =>
    `group flex w-full items-center px-2 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "text-slate-950 dark:text-white"
        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NavLink
          to="/converter"
          onClick={() => {
            setIsMobileMenuOpen(false);
            setIsDesktopWorkersOpen(false);
          }}
          className="inline-flex shrink-0 items-center gap-2 text-base font-bold tracking-tight sm:text-lg"
        >
          <DoorExitIcon className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          <span className="leading-none">
            <span className="text-slate-900 dark:text-white">Ewidencja</span>{" "}
            <span className="text-sky-600 dark:text-sky-400">Wyjść</span>
          </span>
        </NavLink>

        {/* Nawigacja na średnich i dużych ekranach */}
        <nav
          aria-label="Nawigacja główna"
          className="hidden items-center gap-2 md:flex"
        >
          <NavLink to="/converter" className={desktopLinkClassName}>
            {({ isActive }: NavLinkRenderProps) =>
              renderUnderlineLabel("Konwerter", isActive)
            }
          </NavLink>

          {/* Rozwijana zakładka Pracownicy */}
          <div
            ref={workersDropdownRef}
            onMouseEnter={handleDesktopMouseEnter}
            onMouseLeave={handleDesktopMouseLeave}
            className="relative"
          >
            <button
              type="button"
              aria-expanded={isDesktopWorkersOpen}
              aria-haspopup="menu"
              onClick={() => setIsDesktopWorkersOpen((prev) => !prev)}
              className={`group inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-sm font-medium transition-colors ${
                isWorkersRouteActive
                  ? "text-slate-950 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {renderUnderlineLabel("Pracownicy", isWorkersRouteActive)}
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  isDesktopWorkersOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              role="menu"
              aria-label="Opcje pracowników"
              className={`absolute left-0 top-full z-30 mt-1.5 w-52 origin-top rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg transition-all duration-150 ease-out dark:border-slate-800 dark:bg-slate-900 ${
                isDesktopWorkersOpen
                  ? "visible translate-y-0 scale-100 opacity-100"
                  : "pointer-events-none invisible -translate-y-1 scale-95 opacity-0"
              }`}
            >
              {WORKER_SUB_ITEMS.map((subItem) => (
                <NavLink
                  key={subItem.to}
                  to={subItem.to}
                  role="menuitem"
                  onClick={() => setIsDesktopWorkersOpen(false)}
                  className={({ isActive }: NavLinkRenderProps) =>
                    `flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-slate-100 text-slate-950 dark:bg-slate-800 dark:text-white"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                    }`
                  }
                >
                  {subItem.label}
                </NavLink>
              ))}
            </div>
          </div>

          {TOP_NAV_ITEMS.slice(1).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={desktopLinkClassName}
            >
              {({ isActive }: NavLinkRenderProps) =>
                renderUnderlineLabel(item.label, isActive)
              }
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {/* Przycisk hamburgera na małych ekranach */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={isMobileMenuOpen ? "Zamknij menu" : "Otwórz menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus:ring-slate-700 md:hidden"
          >
            {isMobileMenuOpen ? (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Rozsuwane menu na małych ekranach */}
      <div
        id="mobile-nav-menu"
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out md:hidden ${
          isMobileMenuOpen
            ? "grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0"
        }`}
      >
        <nav
          aria-label="Nawigacja mobilna"
          className="overflow-hidden border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            <NavLink
              to="/converter"
              onClick={() => setIsMobileMenuOpen(false)}
              className={mobileLinkClassName}
            >
              {({ isActive }: NavLinkRenderProps) =>
                renderUnderlineLabel("Konwerter", isActive)
              }
            </NavLink>

            {/* Akordeon Pracownicy w menu mobilnym */}
            <div className="flex flex-col">
              <button
                type="button"
                aria-expanded={isMobileWorkersOpen}
                onClick={() => setIsMobileWorkersOpen((prev) => !prev)}
                className={`group flex w-full items-center justify-between px-2 py-2 text-sm font-medium transition-colors ${
                  isWorkersRouteActive
                    ? "text-slate-950 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                {renderUnderlineLabel("Pracownicy", isWorkersRouteActive)}
                <ChevronDownIcon
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isMobileWorkersOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  isMobileWorkersOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "pointer-events-none grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="ml-3 flex flex-col gap-1 border-l border-slate-200 py-1 pl-3 dark:border-slate-800">
                    {WORKER_SUB_ITEMS.map((subItem) => (
                      <NavLink
                        key={subItem.to}
                        to={subItem.to}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={mobileLinkClassName}
                      >
                        {({ isActive }: NavLinkRenderProps) =>
                          renderUnderlineLabel(subItem.label, isActive)
                        }
                      </NavLink>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {TOP_NAV_ITEMS.slice(1).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileLinkClassName}
              >
                {({ isActive }: NavLinkRenderProps) =>
                  renderUnderlineLabel(item.label, isActive)
                }
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
