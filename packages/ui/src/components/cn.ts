import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Join conditional class names and resolve Tailwind conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
