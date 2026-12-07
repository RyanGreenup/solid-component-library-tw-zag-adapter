/**
 * The accordions behind the stories, ported from nov-14's showcase demos.
 * comp-lib has no card or direction provider, so the card demo draws its
 * frame with the same token classes, and the right-to-left demo passes `dir`
 * to the accordion and its wrapper.
 */
import type { JSX } from "@solidjs/web";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@ryangreenup/zag-framework-adapter-accordion";
import { For } from "solid-js";

import type { FaqItem } from "./data";

import {
  basicItems,
  borderItems,
  cardItems,
  multipleItems,
  rtlItems,
} from "./data";

interface RowsProps {
  itemClass?: string;
  items: readonly FaqItem[];
}

const Rows = (props: RowsProps): JSX.Element => (
  <For each={props.items}>
    {(item) => (
      <AccordionItem class={props.itemClass} value={item.value}>
        <AccordionTrigger>{item.trigger}</AccordionTrigger>
        <AccordionContent>{item.content}</AccordionContent>
      </AccordionItem>
    )}
  </For>
);

/** The main demo at the top of the upstream page. */
const AccordionMainDemo = (): JSX.Element => (
  <Accordion class="w-full max-w-sm" defaultValue={["shipping"]}>
    <AccordionItem value="shipping">
      <AccordionTrigger>What are your shipping options?</AccordionTrigger>
      <AccordionContent>
        We offer standard (5-7 days), express (2-3 days), and overnight
        shipping. Free shipping on international orders.
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="returns">
      <AccordionTrigger>What is your return policy?</AccordionTrigger>
      <AccordionContent>
        Returns accepted within 30 days. Items must be unused and in original
        packaging. Refunds processed within 5-7 business days.
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="support">
      <AccordionTrigger>How can I contact customer support?</AccordionTrigger>
      <AccordionContent>
        Reach us via email, live chat, or phone. We respond within 24 hours
        during business days.
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);

/** One open at a time, with the password item open first. */
const AccordionBasicDemo = (): JSX.Element => (
  <Accordion class="w-full max-w-sm" defaultValue={["item-1"]}>
    <Rows items={basicItems} />
  </Accordion>
);

/** Several sections may stay open together. */
const AccordionMultipleDemo = (): JSX.Element => (
  <Accordion class="w-full max-w-sm" defaultValue={["notifications"]} multiple>
    <Rows items={multipleItems} />
  </Accordion>
);

/** The middle item is disabled. */
const AccordionDisabledDemo = (): JSX.Element => (
  <Accordion class="w-full max-w-sm">
    <AccordionItem value="item-1">
      <AccordionTrigger>Can I access my account history?</AccordionTrigger>
      <AccordionContent>
        Yes, you can view your complete account history including all
        transactions, plan changes, and support tickets in the Account History
        section of your dashboard.
      </AccordionContent>
    </AccordionItem>
    <AccordionItem disabled value="item-2">
      <AccordionTrigger>Premium feature information</AccordionTrigger>
      <AccordionContent>
        This section contains information about premium features. Upgrade your
        plan to access this content.
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="item-3">
      <AccordionTrigger>How do I update my email address?</AccordionTrigger>
      <AccordionContent>
        You can update your email address in your account settings. You'll
        receive a verification email at your new address to confirm the change.
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);

/** A bordered root with a divider under each item. */
const AccordionBordersDemo = (): JSX.Element => (
  <Accordion
    class="w-full max-w-sm rounded-lg border"
    defaultValue={["billing"]}
  >
    <Rows items={borderItems} itemClass="border-b px-4 last:border-b-0" />
  </Accordion>
);

/** The questions sit inside a card under a title and description. */
const AccordionCardDemo = (): JSX.Element => (
  <section
    aria-labelledby="accordion-card-title"
    class="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card py-6 text-card-foreground shadow-sm"
  >
    <header class="flex flex-col gap-1.5 px-6">
      <h2 class="leading-none font-semibold" id="accordion-card-title">
        Subscription & Billing
      </h2>
      <p class="text-sm text-muted-foreground">
        Common questions about your account, plans, payments and cancellations.
      </p>
    </header>
    <div class="px-6">
      <Accordion class="w-full" defaultValue={["plans"]}>
        <Rows items={cardItems} />
      </Accordion>
    </div>
  </section>
);

/** The same questions in Arabic, laid out right to left. */
const AccordionRtlDemo = (): JSX.Element => (
  <div dir="rtl" lang="ar">
    <Accordion class="w-full max-w-sm" defaultValue={["item-1"]} dir="rtl">
      <Rows items={rtlItems} />
    </Accordion>
  </div>
);

export {
  AccordionBasicDemo,
  AccordionBordersDemo,
  AccordionCardDemo,
  AccordionDisabledDemo,
  AccordionMainDemo,
  AccordionMultipleDemo,
  AccordionRtlDemo,
};
