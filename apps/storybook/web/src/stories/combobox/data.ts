/**
 * The options of the combobox stories. nov-14's demos drew the people from
 * faker with a fixed seed; this story app has no faker, so a small seeded
 * generator builds the same kind of stable list.
 */

const FRAMEWORKS: readonly string[] = ["Solid", "React", "Vue", "Svelte"];

const FIRST_NAMES = [
  "Ada",
  "Alan",
  "Barbara",
  "Dennis",
  "Edsger",
  "Frances",
  "Grace",
  "Hedy",
  "John",
  "Ken",
  "Linus",
  "Margaret",
  "Radia",
  "Tim",
] as const;

const LAST_NAMES = [
  "Allen",
  "Berners-Lee",
  "Dijkstra",
  "Hamilton",
  "Hopper",
  "Lamarr",
  "Liskov",
  "Lovelace",
  "McCarthy",
  "Perlman",
  "Ritchie",
  "Thompson",
  "Torvalds",
  "Turing",
] as const;

const PEOPLE_COUNT = 5000;
const PEOPLE_SEED = 64;

// The constants of Numerical Recipes' generator, modulo 2^32.
const LCG_MULTIPLIER = 1_664_525;
const LCG_INCREMENT = 1_013_904_223;
const LCG_MODULUS = 4_294_967_296;

/**
 * A small deterministic generator (a linear congruential one), so the names
 * are the same on every load and play tests stay stable.
 *
 * @param seed - The starting state.
 * @returns A function that returns the next number in [0, 1).
 */
const seededRandom = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;
    return state / LCG_MODULUS;
  };
};

/**
 * Pick one entry of a list.
 *
 * @param list - The entries.
 * @param random - The generator.
 * @returns The entry.
 */
const pick = (list: readonly string[], random: () => number): string =>
  list[Math.floor(random() * list.length)] ?? "";

/**
 * Generate `count` people, each named `First Last #n`.
 *
 * @param count - How many.
 * @returns The names.
 */
const generatePeople = (count: number): string[] => {
  const random = seededRandom(PEOPLE_SEED);
  return Array.from(
    { length: count },
    (_, index) =>
      `${pick(FIRST_NAMES, random)} ${pick(LAST_NAMES, random)} #${String(index + 1)}`,
  );
};

const PEOPLE: readonly string[] = generatePeople(PEOPLE_COUNT);

export { FRAMEWORKS, PEOPLE, PEOPLE_COUNT, seededRandom };
