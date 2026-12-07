// oxlint-disable unicorn/no-null -- foldService must return `null`, not `undefined`.
import { foldService } from "@codemirror/language";

import { sectionsOf } from "./sections-field";

export const markdownHeadingFold = foldService.of(
  (state, lineStart, lineEnd) => {
    const here = sectionsOf(state).find((sec) => sec.headingFrom === lineStart);
    if (!here) {
      return null;
    }
    if (here.sectionEnd <= lineEnd) {
      return null;
    }
    return { from: lineEnd, to: here.sectionEnd };
  },
);
