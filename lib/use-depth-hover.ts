"use client";

import { useEffect, useRef, type PointerEvent } from "react";

/** Decorative depth only: never required to discover or activate a control. */
export function useDepthHover(strength = 3) {
  const element = useRef<HTMLDivElement>(null);
  const bounds = useRef<DOMRect | null>(null);
  const frame = useRef<number | null>(null);

  function reset() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    bounds.current = null;
    element.current?.removeAttribute("data-tilting");
    for (const property of ["--tilt-x", "--tilt-y", "--light-x", "--light-y"]) {
      element.current?.style.removeProperty(property);
    }
  }

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    preference?.addEventListener("change", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("scroll", reset, true);
    return () => {
      preference?.removeEventListener("change", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("scroll", reset, true);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia?.("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)")?.matches) return;
    const node = element.current;
    if (!node) return;
    bounds.current ??= node.getBoundingClientRect();
    const box = bounds.current;
    const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      node.style.setProperty("--tilt-x", `${(0.5 - y) * strength}deg`);
      node.style.setProperty("--tilt-y", `${(x - 0.5) * strength}deg`);
      node.style.setProperty("--light-x", `${x * 100}%`);
      node.style.setProperty("--light-y", `${y * 100}%`);
      node.setAttribute("data-tilting", "true");
      frame.current = null;
    });
  }

  return { ref: element, onPointerMove, onPointerLeave: reset, onPointerCancel: reset };
}
