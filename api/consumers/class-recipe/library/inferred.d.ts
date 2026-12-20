import type { ComposableKindRecipe, ComposedVariants, RecipeConfig, RecipeVariants, SlotRecipeConfig, SlotRecipeVariants } from "@lynstack/class-recipe";
/** Creates a recipe from its variants. */
declare function defineVariants<const Variants extends RecipeVariants>(variants: Variants): import("@lynstack/class-recipe").Recipe<import("@lynstack/class-recipe").VariantSelection<Variants, never> & {
    readonly className?: string | undefined;
} extends infer T ? { [Key in keyof T]: T[Key]; } : never, import("@lynstack/class-recipe").RecipeComposition<Variants, never, string, undefined>>;
/** Creates a recipe from any config. */
declare function defineRecipe<const Variants extends RecipeVariants, const DefaultedName extends keyof Variants = never>(config: RecipeConfig<Variants, DefaultedName>): import("@lynstack/class-recipe").Recipe<import("@lynstack/class-recipe").VariantSelection<Variants, NoInfer<DefaultedName>> & {
    readonly className?: string | undefined;
} extends infer T ? { [Key in keyof T]: T[Key]; } : never, import("@lynstack/class-recipe").RecipeComposition<Variants, NoInfer<DefaultedName>, string, undefined>>;
/** Creates a slot recipe from any config. */
declare function defineSlotRecipe<const Slot extends string, const Variants extends SlotRecipeVariants, const DefaultedName extends keyof Variants = never>(config: SlotRecipeConfig<Slot, Variants, DefaultedName>): NoInfer<import("@lynstack/class-recipe").SlotRecipe<Slot, (string extends keyof Variants ? Readonly<Record<string, string | import("@lynstack/class-recipe").SlotClasses<Slot> | undefined>> : import("@lynstack/class-recipe").VariantSelection<Variants, DefaultedName>) & {
    readonly classNames?: import("@lynstack/class-recipe").SlotClasses<Slot> | undefined;
} extends infer T ? { [Key in keyof T]: T[Key]; } : never, import("@lynstack/class-recipe").RecipeComposition<Variants, DefaultedName, string, readonly Slot[]>>>;
/** Creates a recipe from any config, which may compose others. */
declare function defineComposedRecipe<const Variants extends RecipeVariants, const DefaultedName extends keyof ComposedVariants<Composed, Variants> = never, const Composed extends readonly ComposableKindRecipe<string>[] = readonly []>(config: RecipeConfig<Variants, DefaultedName, Composed>): import("@lynstack/class-recipe").Recipe<import("@lynstack/class-recipe").VariantSelection<ComposedVariants<Composed, Variants>, NoInfer<DefaultedName> | Extract<(Composed[number] extends infer T_1 ? T_1 extends Composed[number] ? T_1 extends {
    readonly "~composition"?: infer Composition;
} ? Exclude<Composition, undefined> : never : never : never) extends infer T_2 ? T_2 extends (Composed[number] extends infer T_1 ? T_1 extends Composed[number] ? T_1 extends {
    readonly "~composition"?: infer Composition;
} ? Exclude<Composition, undefined> : never : never : never) ? T_2 extends unknown ? "defaultedName" extends infer T_3 ? T_3 extends "defaultedName" ? T_3 extends keyof T_2 ? T_2[T_3] : never : never : never : never : never : never, keyof ComposedVariants<Composed, Variants>>> & {
    readonly className?: string | undefined;
} extends infer T ? { [Key in keyof T]: T[Key]; } : never, import("@lynstack/class-recipe").RecipeComposition<ComposedVariants<Composed, Variants>, NoInfer<DefaultedName> | Extract<(Composed[number] extends infer T_1 ? T_1 extends Composed[number] ? T_1 extends {
    readonly "~composition"?: infer Composition;
} ? Exclude<Composition, undefined> : never : never : never) extends infer T_2 ? T_2 extends (Composed[number] extends infer T_1 ? T_1 extends Composed[number] ? T_1 extends {
    readonly "~composition"?: infer Composition;
} ? Exclude<Composition, undefined> : never : never : never) ? T_2 extends unknown ? "defaultedName" extends infer T_3 ? T_3 extends "defaultedName" ? T_3 extends keyof T_2 ? T_2[T_3] : never : never : never : never : never : never, keyof ComposedVariants<Composed, Variants>>, string, undefined>>;
export { defineComposedRecipe, defineRecipe, defineSlotRecipe, defineVariants };
