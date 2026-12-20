import { tv } from "tailwind-variants";

export const button = tv({
  base: "px-4",
  variants: {
    isInGroup: { true: "border-s-0" },
  },
  // @ts-expect-error -- a condition on a prop that is not a variant
  compoundVariants: [{ isInGroup: true, isRounded: true, class: "shadow-sm" }],
});
