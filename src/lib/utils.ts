import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** The theme's own text sizes, so that they are not mistaken for text colours. */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "hero-1", "hero-2", "wordmark", "h2", "statement", "subhead", "card", "name",
            "count", "bullet", "body", "ui", "small", "caption", "micro", "nano",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
