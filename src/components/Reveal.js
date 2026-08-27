"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Reveal
 * ------
 * One shared scroll-into-view transition used everywhere in the invitation
 * (section headings, cards, form blocks, blessing entries, etc.) so the
 * motion feels identical from section to section instead of every part of
 * the page having its own bespoke animation.
 *
 * - Fires once, the first time the element crosses into the viewport
 *   (stays visible afterwards - this is an entrance transition, not a
 *   repeating scroll effect).
 * - `delay` (ms) lets a group of items (e.g. the 4 event cards, or the
 *   countdown tiles) stagger in one after another while still sharing the
 *   exact same fade+rise transition/easing/duration.
 * - Respects prefers-reduced-motion via the global CSS rule in
 *   globals.css (`* { transition-duration: 0.01ms !important }`), so this
 *   never needs special-casing here.
 * - Falls back to visible immediately if IntersectionObserver isn't
 *   available (very old browsers / SSR safety net), so content is never
 *   hidden for users who can't get the animation.
 */
export default function Reveal({
  children,
  as: Tag = "div",
  className = "",
  delay = 0,
  once = true,
  style,
  ...rest
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once]);

  return (
    <Tag
      ref={ref}
      className={`reveal-on-scroll ${visible ? "reveal-visible" : ""} ${className}`}
      style={{ ...style, transitionDelay: visible ? `${delay}ms` : "0ms" }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
