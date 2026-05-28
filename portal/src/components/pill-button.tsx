/**
 * PillButton — 100px radius pill with 2px charcoal border, offset
 * solid shadow, and hover lift (translate -1,-1 + grow shadow).
 *
 * Renders as <button> by default. Pass `href` to render as <Link>.
 *
 * Variants:
 *   primary   coral bg, white text       (default in-flow CTA)
 *   secondary cream bg, charcoal text    (back, edit, "not now")
 *   dark      charcoal bg, white text    (utility action, e.g. "Copy & open")
 */

import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "dark";
type Size = "sm" | "md" | "lg";

type SharedProps = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
};

type ButtonProps = SharedProps & {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: () => void;
  name?: string;
  value?: string;
};

type LinkProps = SharedProps & {
  href: string;
  target?: "_blank" | "_self";
  rel?: string;
};

type Props = ButtonProps | LinkProps;

const VARIANT: Record<Variant, string> = {
  primary: "bg-[var(--coral)] text-white",
  secondary: "bg-[var(--cream)] text-[var(--charcoal)]",
  dark: "bg-[var(--charcoal)] text-white",
};

const SIZE: Record<Size, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-5 py-3 text-base",
  lg: "px-6 py-4 text-lg",
};

function classes(variant: Variant, size: Size, extra: string) {
  return [
    "inline-flex items-center justify-center gap-2",
    "font-medium",
    "border border-[rgba(229,74,98,0.18)] rounded-[100px]",
    "shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
    "transition-all duration-150",
    "hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
    "active:translate-x-0 active:translate-y-0 active:shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-[0_8px_20px_-4px_rgba(229,74,98,0.22),0_2px_6px_rgba(229,74,98,0.10)]",
    "cursor-pointer",
    VARIANT[variant],
    SIZE[size],
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

export function PillButton(props: Props) {
  const { children, variant = "primary", size = "md", className = "" } = props;
  const cls = classes(variant, size, className);

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} target={props.target} rel={props.rel} className={cls}>
        {children}
      </Link>
    );
  }

  const { type = "button", disabled, onClick, name, value } = props as ButtonProps;
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      name={name}
      value={value}
      className={cls}
    >
      {children}
    </button>
  );
}
