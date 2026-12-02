import { type ButtonHTMLAttributes, forwardRef } from "react";
import { Button, type ButtonProps } from "./button";

export type IconButtonProps = Omit<ButtonProps, "aria-label" | "size" | "children"> &
  Pick<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    /** Required: icon-only controls must have an accessible name. */
    label: string;
    size?: "icon" | "icon-sm";
  };

/** A button with a required accessible name, for icon-only actions. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = "icon", title, ...props },
  ref,
) {
  return <Button aria-label={label} ref={ref} size={size} title={title ?? label} {...props} />;
});
