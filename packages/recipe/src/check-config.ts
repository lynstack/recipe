import type { ValueCheck } from "./kind.js";

type UncheckedRecord = Readonly<Record<string, unknown>>;

/** What the values of a kind's configs are named, and which it accepts. */
interface ConfigRules {
  /** The property that holds the value of a compound variant. */
  readonly valueName: string;
  /**
   * The check of a base, of an option's value, and of a compound variant's
   * value: for a slot recipe, of the values of its slots together. Without
   * it, every value is accepted, and a compound variant may leave it out.
   */
  readonly valueCheck: ValueCheck | undefined;
}

function isRecord(value: unknown): value is UncheckedRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Returns the check of the values of a slot recipe's slots together, from
 * the check of the value of one slot.
 */
function slotValuesCheck(check: ValueCheck | undefined): ValueCheck {
  if (check === undefined) {
    return {
      accepts: (values) => values === undefined || isRecord(values),
      expected: "an object of the value of each slot",
    };
  }
  return {
    accepts: (values) =>
      isRecord(values) &&
      Object.values(values).every(
        (value) => value === undefined || check.accepts(value),
      ),
    expected: `an object of slots, each with ${check.expected}`,
  };
}

function checkValue(
  value: unknown,
  check: ValueCheck | undefined,
  describe: () => string,
): void {
  if (check !== undefined && !check.accepts(value)) {
    throw new TypeError(`${describe()} needs ${check.expected}.`);
  }
}

function checkVariants(
  variants: unknown,
  check: ValueCheck | undefined,
): asserts variants is UncheckedRecord {
  if (!isRecord(variants)) {
    throw new TypeError(
      "A recipe's config needs `variants`, an object of the options of each variant. Use `variants: {}` for a recipe without variants.",
    );
  }
  for (const [name, options] of Object.entries(variants)) {
    if (!isRecord(options)) {
      throw new TypeError(
        `The variant "${name}" needs an object of its options.`,
      );
    }
    for (const [option, value] of Object.entries(options)) {
      checkValue(
        value,
        check,
        () => `The option "${option}" of the variant "${name}"`,
      );
    }
  }
}

/**
 * Returns a hint for a compound variant without a value, when it has one
 * property that is neither its condition nor a variant, which is then
 * probably its value under the name that another library gives it.
 */
function renameHint(
  compound: UncheckedRecord,
  variants: UncheckedRecord,
  valueName: string,
): string {
  const [misnamed, ...others] = Object.keys(compound).filter(
    (name) =>
      !["variants", valueName].includes(name) && !Object.hasOwn(variants, name),
  );
  return misnamed === undefined || others.length > 0
    ? ""
    : ` Rename \`${misnamed}\` to \`${valueName}\`.`;
}

/**
 * Checks one compound variant. A missing value is reported before a missing
 * condition, since a config of another library lacks both and its value is
 * then the property to rename first.
 */
function checkCompoundVariant(
  compound: UncheckedRecord,
  name: string,
  rules: ConfigRules & { readonly variants: UncheckedRecord },
): void {
  const { valueName, valueCheck, variants } = rules;
  const { [valueName]: value, variants: condition } = compound;
  if (value === undefined && valueCheck?.accepts(value) === false) {
    throw new TypeError(
      `Compound variant ${name} needs \`${valueName}\`, ${valueCheck.expected}.${renameHint(compound, variants, valueName)}`,
    );
  }
  checkValue(
    value,
    valueCheck,
    () => `The \`${valueName}\` of compound variant ${name}`,
  );
  if (!isRecord(condition)) {
    throw new TypeError(
      `Compound variant ${name} needs \`variants\`, an object of the options it matches.`,
    );
  }
}

function checkCompoundVariants(
  compoundVariants: unknown,
  variants: UncheckedRecord,
  rules: ConfigRules,
): void {
  if (compoundVariants === undefined) {
    return;
  }
  if (!Array.isArray(compoundVariants)) {
    throw new TypeError(
      "`compoundVariants` needs an array of compound variants.",
    );
  }
  for (const [index, compound] of compoundVariants.entries()) {
    const fields = isRecord(compound) ? compound : {};
    checkCompoundVariant(fields, String(index), { ...rules, variants });
  }
}

/**
 * Checks the shape of a recipe's config, which a config from untyped code
 * can get wrong.
 *
 * @throws {TypeError} When a part is missing or has the wrong type.
 */
function checkRecipeConfig(
  config: unknown,
  rules: ConfigRules,
): asserts config is UncheckedRecord {
  if (!isRecord(config)) {
    throw new TypeError("A recipe needs a config object.");
  }
  const { base, composes, variants, compoundVariants } = config;
  if (composes !== undefined && composes !== null && !Array.isArray(composes)) {
    throw new TypeError("`composes` needs an array of recipes.");
  }
  if (base !== undefined) {
    checkValue(base, rules.valueCheck, () => "`base`");
  }
  checkVariants(variants, rules.valueCheck);
  checkCompoundVariants(compoundVariants, variants, rules);
}

/**
 * Checks the shape of a slot recipe's config, as {@link checkRecipeConfig}
 * checks a recipe's.
 *
 * @throws {TypeError} When a part is missing or has the wrong type.
 */
function checkSlotRecipeConfig(config: unknown, rules: ConfigRules): void {
  checkRecipeConfig(config, rules);
  if (!Array.isArray(config["slots"])) {
    throw new TypeError(
      "A slot recipe's config needs `slots`, an array of the names of its slots.",
    );
  }
}

export { checkRecipeConfig, checkSlotRecipeConfig, slotValuesCheck };
