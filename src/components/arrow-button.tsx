import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";
import { ArrowIcon } from "./brand";

const VARIANTS = {
  ghost: { button: "border border-white text-white", box: "bg-white text-ink" },
  white: { button: "bg-white text-[#0b0b0b]", box: "bg-ink text-white" },
  ink: { button: "bg-ink text-white font-semibold", box: "bg-white text-ink" },
  outline: { button: "border border-control bg-white text-ink font-semibold", box: "bg-ink text-white" },
  danger: { button: "bg-danger text-white font-semibold", box: "bg-white text-danger" },
} as const;

type Look = { variant: keyof typeof VARIANTS; size?: "page" | "app"; children: ReactNode; className?: string; busy?: boolean };

const shape = ({ variant, size = "app", className }: Look) =>
  cn(
    "group relative inline-flex items-center justify-between gap-4 text-left text-ui transition-opacity",
    // The page buttons look 40 px high, but take taps over 48 px.
    size === "page" ? "h-10 min-w-[154.7px] pr-2 pl-[13px] before:absolute before:inset-x-0 before:-inset-y-1" : "h-12 min-w-[155px] pr-3 pl-5",
    "disabled:opacity-50",
    VARIANTS[variant].button,
    className,
  );

function Inside({ variant, busy, children }: Look) {
  return (
    <>
      <span className="whitespace-nowrap">{children}</span>
      <span className={cn("grid size-6 shrink-0 place-items-center", VARIANTS[variant].box)}>
        {busy ? (
          <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
        ) : (
          <ArrowIcon className="transition-transform duration-[160ms] ease-out group-hover:translate-x-[3px] group-focus-visible:translate-x-[3px] motion-reduce:transform-none" />
        )}
      </span>
    </>
  );
}

export function ArrowButton({ variant, size, busy, className, children, ...rest }: Look & Omit<ComponentProps<"button">, "children">) {
  const look = { variant, size, className, busy, children };
  return (
    <button type="button" {...rest} disabled={rest.disabled || busy} className={shape(look)}>
      <Inside {...look} />
    </button>
  );
}

export function ArrowLink({ variant, size, className, children, ...rest }: Look & Omit<ComponentProps<typeof Link>, "children">) {
  const look = { variant, size, className, children };
  return (
    <Link {...rest} className={shape(look)}>
      <Inside {...look} />
    </Link>
  );
}
