import type { SlotValues } from "./slot-recipe-config.js";

/**
 * Rejects the slots of each option's values that neither `Slot` nor
 * `Inherited` names, unless the option's slot names are not known at
 * compile time. A library that wraps slot recipes intersects its variants
 * with it, as `KindSlotRecipeConfig` does, so that a value for an unknown
 * slot is a type error.
 *
 * It also lists every slot in each option, so that an editor completes
 * their names. It gives them no type: the constraint of the variants
 * completes their values, and comparing each value of a large config with a
 * union, such as that of React Native's styles, makes an editor several
 * times as slow. It leaves out a slot named after a property that
 * every object has, such as `toString`: an option that does not give it
 * would still have it, with another type.
 *
 * @typeParam Variants - The variants of a slot recipe's config.
 * @typeParam Slot - The names of the slots that the config lists. They are
 *   checked before the inherited ones, so that they are accepted even when
 *   the inherited slots are generic.
 * @typeParam Inherited - The slots of the slot recipes that the config
 *   composes, an `InheritedSlot`. Defaults to none.
 *
 * @example
 * ```ts
 * interface SlotConfig<Slot extends string, Variants> {
 *   readonly slots: readonly Slot[];
 *   readonly variants: Variants & NoUnknownSlots<Variants, NoInfer<Slot>>;
 * }
 * ```
 */
type NoUnknownSlots<
  Variants,
  Slot extends string,
  Inherited extends string = never,
> = {
  readonly [Name in keyof Variants]: {
    readonly [
      Option in keyof Variants[Name]
    ]: string extends keyof Variants[Name][Option]
      ? unknown
      : {
          readonly [
            Unknown in Exclude<
              Exclude<keyof Variants[Name][Option], Slot>,
              Inherited
            >
          ]?: UnknownSlot<Unknown, Slot | Inherited>;
        } & SlotValues<
          Exclude<Slot | Inherited, keyof typeof Object.prototype>,
          unknown
        >;
  };
};

/**
 * The type that {@link NoUnknownSlots} gives a key of an option that is not
 * one of the slots `Slot`. No value is assignable to it, so the error names
 * both the key and the slots, as `UnknownSlot<"lable", "label" | "root">`.
 *
 * @typeParam Name - The key that names no slot.
 * @typeParam Slot - The names of the slots.
 */
interface UnknownSlot<Name, Slot extends string> {
  readonly "~unknownSlot": Name;
  readonly "~slots": Slot;
}

export type { NoUnknownSlots, UnknownSlot };
