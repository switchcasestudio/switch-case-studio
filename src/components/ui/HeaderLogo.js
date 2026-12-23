import { useRef } from "react";
import { gsap } from "gsap";
import useIsomorphicLayoutEffect from "../../hooks/useIsomorphicLayoutEffect";
import { LOGO_LETTERS, LOGO_STAR } from "./brandMarkPaths";
import "../../styles/components/headerLogo.scss";

// The header logo (mark system v3: the wordmark, with the star as the dot of
// the i), inlined so each letter shape can move: on hover (tap on touch) a
// jelly wave runs left to right, each letter hops, squashes and springs back,
// and the star turns once as it hops. Paths come from brandMarkPaths.js, which
// scripts/cut-brand-marks.py cuts from the sheet; colors are CSS
// (headerLogo.scss). Reduced motion: no wave.
//
// The viewBox is the lettering's own box plus 10 units of air, not the logo's
// full box: the star stands 62 units above the lettering and overflows the
// top (about 3px at header size), so the lettering keeps the size and place
// the old mark had and the bar stays 78px.
const VIEWBOX = "-10 51.6 1726.24 987.84";

const HeaderLogo = ({ className = "" }) => {
  const ref = useRef(null);
  const busy = useRef(false);

  useIsomorphicLayoutEffect(() => {
    const pieces = [...ref.current.querySelectorAll(".headerLogo__l")];
    // Wave order = left edge of each piece.
    const order = pieces
      .map((el) => ({ el, x: el.getBBox().x }))
      .sort((a, b) => a.x - b.x)
      .map((o) => o.el);
    gsap.set(order, { transformOrigin: "50% 100%", x: 0, y: 0, scaleX: 1, scaleY: 1 });
    gsap.set(ref.current.querySelector(".headerLogo__star"), { transformOrigin: "50% 50%", rotation: 0 });
    ref.current.__order = order;
    return () => gsap.killTweensOf(order);
  }, []);

  const wave = () => {
    if (busy.current || !ref.current?.__order) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    busy.current = true;
    const tl = gsap.timeline({ onComplete: () => (busy.current = false) });
    ref.current.__order.forEach((el, i) => {
      const t = i * 0.035;
      if (el.classList.contains("headerLogo__star")) {
        // The star keeps its shape: it hops and makes one turn.
        tl.to(el, { y: -110, duration: 0.16, ease: "power2.out" }, t)
          .to(el, { y: 0, duration: 0.14, ease: "power2.in" }, t + 0.16)
          .fromTo(el, { rotation: 0 }, { rotation: 360, duration: 0.9, ease: "power2.out" }, t);
        return;
      }
      tl.to(el, { y: -110, scaleX: 0.9, scaleY: 1.15, duration: 0.16, ease: "power2.out" }, t)
        .to(el, { y: 0, scaleX: 1.18, scaleY: 0.82, duration: 0.14, ease: "power2.in" }, t + 0.16)
        .to(el, { scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1.1, 0.35)" }, t + 0.3);
    });
  };

  return (
    <svg
      ref={ref}
      className={`headerLogo ${className}`}
      viewBox={VIEWBOX}
      width="99"
      height="57"
      aria-hidden="true"
      focusable="false"
      onPointerEnter={wave}
      onTouchStart={wave}
    >
      {LOGO_LETTERS.map((d, i) => (
        <path className="headerLogo__l" d={d} key={i} />
      ))}
      <path className="headerLogo__l headerLogo__star" d={LOGO_STAR} />
    </svg>
  );
};

export default HeaderLogo;
