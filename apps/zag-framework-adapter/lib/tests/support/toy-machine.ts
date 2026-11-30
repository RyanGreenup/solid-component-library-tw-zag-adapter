import type { Machine, Service } from "@zag-js/core";

import { createMachine } from "@zag-js/core";

/**
 * The smallest machine that has every kind of prop an adapter must carry:
 *
 * - `value` / `defaultValue` / `onValueChange`: a controllable value;
 * - `disabled`: a prop the machine reads on demand;
 * - `max`: a prop the machine watches, and reacts to when it changes.
 *
 * `remaining` goes through Zag's `computed`, and `isAtMax` reads props when
 * it is called, not when the API is built: the two other ways a `connect`
 * reaches props.
 *
 * It has no DOM, so the adapter contract can be tested without rendering.
 */
interface CounterProps {
  /** Initial value when uncontrolled. */
  defaultValue?: number | undefined;
  /** While true, `INCREMENT` is ignored. */
  disabled?: boolean | undefined;
  id?: string | undefined;
  /** Upper bound. Lowering it below the value pulls the value down. */
  max?: number | undefined;
  onValueChange?: ((details: { value: number }) => void) | undefined;
  /** Controlled value. Leave undefined to let the machine own it. */
  value?: number | undefined;
}

type CounterEvent = { type: "INCREMENT" } | { type: "SET"; value: number };

interface CounterSchema {
  action: "clampToMax" | "increment" | "setValue";
  computed: { remaining: number };
  context: { value: number };
  defaultPropKey: "defaultValue" | "disabled" | "max";
  event: CounterEvent;
  guard: "isEnabled";
  props: CounterProps;
  state: "active";
}

interface CounterApi {
  readonly disabled: boolean;
  /** The id the adapter gave this instance. */
  readonly id: string | undefined;
  increment: () => void;
  /** Reads the props when called. */
  isAtMax: () => boolean;
  readonly max: number;
  /** How far the value is below `max`. */
  readonly remaining: number;
  setValue: (value: number) => void;
  readonly value: number;
}

const DEFAULT_MAX = 100;

const machine: Machine<CounterSchema> = createMachine<CounterSchema>({
  computed: {
    remaining: ({ context, prop }) => prop("max") - context.get("value"),
  },
  context: ({ bindable, prop }) => ({
    value: bindable<number>(() => ({
      defaultValue: prop("defaultValue"),
      onChange: (value) => {
        prop("onValueChange")?.({ value });
      },
      value: prop("value"),
    })),
  }),
  implementations: {
    actions: {
      clampToMax: ({ context, prop }) => {
        context.set("value", (value) => Math.min(value, prop("max")));
      },
      increment: ({ context, prop }) => {
        context.set("value", (value) => Math.min(value + 1, prop("max")));
      },
      setValue: ({ context, event, prop }) => {
        // The guard is for the compiler: only SET is routed here.
        if (event.type === "SET") {
          context.set("value", Math.min(event.value, prop("max")));
        }
      },
    },
    guards: {
      isEnabled: ({ prop }) => !prop("disabled"),
    },
  },
  initialState: () => "active",
  props: ({ props }) => ({
    defaultValue: 0,
    disabled: false,
    max: DEFAULT_MAX,
    ...props,
  }),
  states: {
    active: {
      on: {
        INCREMENT: { actions: ["increment"], guard: "isEnabled" },
        SET: { actions: ["setValue"] },
      },
    },
  },
  watch: ({ action, prop, track }) => {
    track([() => prop("max")], () => {
      action(["clampToMax"]);
    });
  },
});

/**
 * Turn the running counter into its API.
 *
 * @param service - The counter machine's service.
 * @returns The counter's values and the two ways to change it.
 */
const connect = (service: Service<CounterSchema>): CounterApi => ({
  disabled: service.prop("disabled"),
  id: service.scope.id,
  increment: () => {
    service.send({ type: "INCREMENT" });
  },
  isAtMax: () => service.context.get("value") >= service.prop("max"),
  max: service.prop("max"),
  remaining: service.computed("remaining"),
  setValue: (value) => {
    service.send({ type: "SET", value });
  },
  value: service.context.get("value"),
});

export { connect, machine };
export type { CounterApi, CounterProps, CounterSchema };
