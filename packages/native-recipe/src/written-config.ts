/**
 * The type of `compoundVariants`: the compound variants as written, each
 * intersected with `Checked`. While an editor completes them, TypeScript
 * may not have inferred them yet and takes `readonly []`, whose
 * intersection would make every element `never`; the type is then a list of
 * `Unchecked`. In a config that a function returns, TypeScript infers them
 * from the element being written, whose properties complete only through
 * the intersection with `Checked`.
 */
type WrittenCompounds<Compounds, Checked, Unchecked> = [Compounds] extends [
  readonly [],
]
  ? readonly Unchecked[]
  : Compounds & { readonly [Index in keyof Compounds]: Checked };

export type { WrittenCompounds };
