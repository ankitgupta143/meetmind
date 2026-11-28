"use client";

import { useEffect, useRef } from "react";

const focusableSelector = "a[href], button, input, select, textarea, summary, [tabindex]";

export default function ResponsiveDialogPanel({ as: Panel = "div", label, ...props }) {
  const panelRef = useRef(null);

  useEffect(() => {
    const panel = panelRef.current;
    const previousFocus = document.activeElement;
    panel.focus({ preventScroll: true });

    function trapTab(event) {
      if (event.key !== "Tab") return;
      const controls = [...panel.querySelectorAll(focusableSelector)].filter(
        (element) => !element.matches(":disabled, [tabindex='-1']") && element.getClientRects().length,
      );
      if (!controls.length) {
        event.preventDefault();
        return;
      }
      const first = controls[0];
      const last = controls.at(-1);
      const active = document.activeElement;
      if (event.shiftKey ? active === first || active === panel : active === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }

    panel.addEventListener("keydown", trapTab);
    return () => {
      panel.removeEventListener("keydown", trapTab);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected &&
          (document.activeElement === document.body || panel.contains(document.activeElement))) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <Panel {...props} ref={panelRef} data-modal-panel role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} />
  );
}
