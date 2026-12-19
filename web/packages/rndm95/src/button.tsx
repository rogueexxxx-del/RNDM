import type { ButtonHTMLAttributes } from "react";

export type Button95Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  isDefault?: boolean;
  pressed?: boolean;
};

export function Button95({
  className = "",
  isDefault = false,
  pressed,
  type = "button",
  ...props
}: Button95Props) {
  return (
    <button
      type={type}
      className={`r95-button ${isDefault ? "r95-default" : ""} ${className}`}
      aria-pressed={pressed}
      {...props}
    />
  );
}
