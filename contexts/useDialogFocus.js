"use client";

import { useEffect, useRef } from "react";

export function useDialogFocus(onClose, canClose) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const allowedRef = useRef(canClose);

  useEffect(() => {
    closeRef.current = onClose;
    allowedRef.current = canClose;
  }, [onClose, canClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previous = document.activeElement;
    const controls = () => Array.from(dialog.querySelectorAll(
      'a[href], button, input, select, textarea, [tabindex]'
    )).filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0);

    (controls()[0] || dialog).focus();
    function handleKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (allowedRef.current) closeRef.current();
      }
      if (event.key !== "Tab") return;
      const items = controls();
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!first) {
        event.preventDefault();
        dialog.focus();
      } else if (!items.includes(active) || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    function containFocus(event) {
      if (!dialog.contains(event.target)) (controls()[0] || dialog).focus();
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("focusin", containFocus);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("focusin", containFocus);
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  return dialogRef;
}
