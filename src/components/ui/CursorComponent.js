import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import '../../styles/components/cursorComponent.scss';

/* The studio cursor (third version, 2026-12-11).

   Owner, on screenshots of the second version (a thin border wrap, a hollow
   ring, a small word chip, a big word disc): "the cursor has different
   behaviors. lets make it consistent. I love the bolder cursor. make sure it
   applies across the entire app". Then, on a white 60px circle floating
   over a list of links: "still acting a little different in places ... when
   hovering a link with another link nearby, its unclear what are we
   markering".

   So: ONE look and ONE rule. Over anything that can be clicked the cursor
   is solid lavender with dark words in it, and it LOCKS ONTO that thing, so
   there is never a doubt about what a click will hit:
   - rest    the 25px white circle in difference mode; it stretches along
             its direction of travel
   - hover   a link or a control with no word: the cursor becomes a lavender
             highlight the exact size of that element (the line of it under
             the pointer, for a link that wraps). The element's own text
             reads through it, dark on lavender, like the word in a disc.
             Something too big to highlight gets a plain 60px disc instead
   - label   an element (or ancestor) with data-cursor="View": a lavender
             disc with that one short word in it (View, Open, Read, Zoom,
             Drag, Next, Visit, Close). The disc is held INSIDE the element:
             on a row no taller than the disc it sits on the row's center
             line and slides along it
   - text    a text field: a caret bar, so the insertion point is exact
   - away    the pointer left the window or went into an iframe (the iframe
             draws its own cursor): hidden until the next move

   Which gets a word: a card, a row, a piece of media, a link that leaves
   the site. Which does not: a link in a sentence, a menu link, a button
   that already says what it does.

   What is under the pointer is read on every move, on scroll (the page
   moves under a still pointer), after a click and after a route change. */
const INTERACTIVE_SELECTOR =
  "a, button, [role='button'], [role='tab'], [role='checkbox'], [role='switch'], [role='menuitem'], select, input[type='button'], input[type='submit'], input[type='checkbox'], input[type='radio'], input[type='range'], summary";
const TEXT_FIELDS =
  "textarea, [contenteditable='true'], input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='range']):not([type='file']):not([type='color'])";
const DISABLED = ":disabled, [aria-disabled='true']";

const BASE = 25; // resting circle (owner, 2026-09-10: circle everywhere)
const HOVER = 60; // a control too big to highlight: a plain disc
// A highlight hugs anything up to this size; past it a filled shape would
// be a wall of lavender, not a marker.
const HUG_MAX_W = 560;
const HUG_MAX_H = 96;
const HUG_TEXT_PAD = [10, 6]; // around bare text (a link with no box)
const HUG_BOX_PAD = [3, 3]; // around a control that has its own box
const HUG_PRESS = 4; // a highlight closes in this much while pressed
// A surface lighter than this takes the lavender by multiply (dark text
// stays dark); a darker one by difference (light text turns dark).
const LIGHT_SURFACE = 0.3;
const ROUND = '50%';
const PRESSED = 17; // VE-12 press tighten, at rest
const HOVER_PRESSED = 46; // and as a plain disc
const CARET = [3, 28]; // the text-field bar
const LABEL_MIN = 84; // the word disc, and the room around its word
const LABEL_MAX = 150;
const LABEL_ROOM = 44;
// Rest circle: how far it stretches along its travel, and the speed (px per
// frame) that reaches it. First set at 0.28 / 55, which an ordinary hand
// never reached: the owner saw no difference. An unhurried move is 5 to
// 10px a frame and must already show.
const STRETCH_MAX = 0.42;
const STRETCH_SPEED = 24;
const SPRING = 'back.out(1.7)'; // a settle with a little overshoot

const CursorComponent = () => {
  const dotRef = useRef(null);
  const labelRef = useRef(null);
  const recheckRef = useRef(null);
  const { pathname } = useLocation();

  // Pointer detection lives in an effect, not at module scope: the SSG render
  // has no window (server output = null, same as the first client render —
  // no hydration divergence), and the portal target (document.body) must not
  // be touched until we're mounted in a real browser.
  const [isPointerDevice, setIsPointerDevice] = useState(false);

  useEffect(() => {
    setIsPointerDevice(
      window.matchMedia('(hover: hover) and (pointer: fine)').matches,
    );
  }, []);

  useEffect(() => {
    if (!isPointerDevice) return;

    // Native cursor off everywhere while the custom circle exists (class-
    // gated so touch / non-mounting environments keep the OS cursor).
    document.body.classList.add('has-custom-cursor');

    const dot = dotRef.current;
    const labelEl = labelRef.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let parked = true; // VE-12: hidden until the first real mousemove
    let away = false; // pointer outside the window or inside an iframe
    let mode = 'rest';
    let box = null; // the element a hover or a label belongs to
    let label = '';
    let pressed = false;
    let lastX = 0;
    let lastY = 0;
    let lastEl = null;
    let xTo, yTo;
    // What the locked cursor last sent, so a frame only tweens a change.
    let sentX = 0;
    let sentY = 0;
    let sentW = 0;
    let sentH = 0;
    let sentR = '';
    let fresh = false; // first frame on a new target: settle with a bounce
    let free = false; // a target with no usable box: ride the pointer
    // Read once per target, not per frame.
    let boxPad = HUG_BOX_PAD;
    let boxRadius = 0; // the target's own corner radius, -1 for bare text

    // JS owns ALL cursor geometry (position + size). CSS transitions on
    // width/height stay out of the stylesheet: they'd re-animate every
    // per-frame write and turn the size change to mush.
    const makeSetters = () => {
      xTo = gsap.quickTo(dot, 'x', { duration: 0.16, ease: 'power2.out' });
      yTo = gsap.quickTo(dot, 'y', { duration: 0.16, ease: 'power2.out' });
    };

    // One tween owns width, height and radius.
    const shape = (w, h, radius, spring = false) => {
      const bouncy = spring && !calm;
      gsap.to(dot, {
        width: w,
        height: h,
        borderRadius: radius,
        duration: calm ? 0.15 : bouncy ? 0.5 : 0.28,
        ease: bouncy ? SPRING : 'power3.out',
        overwrite: 'auto',
      });
    };

    /* ── Rest: the circle leans into its travel ──
       Reads how far GSAP moved the dot since the last frame, so the stretch
       follows the eased position, not the raw pointer. Runs only while the
       dot is moving: it removes itself once the dot has been still. */
    let px = 0;
    let py = 0;
    let stretch = 0;
    let still = 0;
    let stretching = false;
    const stretchTick = () => {
      const x = gsap.getProperty(dot, 'x');
      const y = gsap.getProperty(dot, 'y');
      const dx = x - px;
      const dy = y - py;
      px = x;
      py = y;
      const speed = Math.hypot(dx, dy);
      const want = mode === 'rest' ? Math.min(speed / STRETCH_SPEED, 1) * STRETCH_MAX : 0;
      stretch += (want - stretch) * 0.3;
      if (stretch < 0.004) stretch = 0;
      const set = { scaleX: 1 + stretch, scaleY: 1 - stretch * 0.55 };
      if (speed > 0.6 && mode === 'rest') set.rotation = (Math.atan2(dy, dx) * 180) / Math.PI;
      gsap.set(dot, set);
      still = speed < 0.05 && stretch === 0 ? still + 1 : 0;
      if (still > 6) stopStretch();
    };
    const startStretch = () => {
      if (calm || stretching || mode !== 'rest') return;
      stretching = true;
      still = 0;
      px = gsap.getProperty(dot, 'x');
      py = gsap.getProperty(dot, 'y');
      gsap.ticker.add(stretchTick);
    };
    const stopStretch = () => {
      if (stretching) gsap.ticker.remove(stretchTick);
      stretching = false;
      stretch = 0;
      gsap.set(dot, { scaleX: 1, scaleY: 1, rotation: 0 });
    };

    /* ── Lock: the cursor sits ON its target, every frame ──
       Position and size come from the target's box, not from the pointer,
       so the cursor survives scrolling, a magnetic button's drift and a
       hover lift, and there is no doubt which of two neighbors it is on. */
    const inside = (r, pad = 1) =>
      lastX >= r.left - pad && lastX <= r.right + pad && lastY >= r.top - pad && lastY <= r.bottom + pad;

    // The box the pointer is really in. A link that wraps has one box per
    // line: take the line under the pointer. A stretched link (its ::after
    // covers a whole card) is hit outside its own box: take the nearest
    // ancestor the pointer IS inside, which is the card.
    const hitRect = (el) => {
      const rects = el.getClientRects();
      if (rects.length > 1) {
        for (const r of rects) if (inside(r, 2)) return r;
      }
      let node = el;
      for (let i = 0; node && node !== document.body && i < 6; i += 1, node = node.parentElement) {
        const r = node.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && inside(r)) return r;
      }
      return null;
    };

    // Hold a disc inside a box: centered on an axis the box is too short
    // for, stopped at the edges on an axis it is not.
    const hold = (p, min, max, half) => {
      const room = Math.min(half, (max - min) / 2);
      return Math.min(max - room, Math.max(min + room, p));
    };

    const lockTick = () => {
      if (!box || !box.isConnected) {
        recheck();
        return;
      }
      const r = free ? null : hitRect(box);
      if (!r) {
        // The target moved out from under a still pointer (the header
        // hiding, a menu closing), or it has no box to hold on to.
        if (!free) {
          const was = box;
          recheck();
          if (box !== was || (mode !== 'hover' && mode !== 'label')) return;
          free = true;
        }
      }
      let x = lastX;
      let y = lastY;
      let w;
      let h;
      let radius = ROUND;
      if (mode === 'label') {
        w = h = labelSize;
        if (r) {
          x = hold(lastX, r.left, r.right, w / 2);
          y = hold(lastY, r.top, r.bottom, h / 2);
        }
      } else if (r && r.width <= HUG_MAX_W && r.height <= HUG_MAX_H) {
        // A highlight the size of the element.
        const squeeze = pressed ? HUG_PRESS : 0;
        w = r.width + boxPad[0] * 2 - squeeze;
        h = r.height + boxPad[1] * 2 - squeeze;
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
        radius = `${boxRadius < 0 ? Math.min(h / 2, 18) : Math.max(boxRadius + boxPad[0], 4)}px`;
      } else {
        // Too big to highlight: a plain disc, held inside it.
        w = h = pressed ? HOVER_PRESSED : HOVER;
        if (r) {
          x = hold(lastX, r.left, r.right, w / 2);
          y = hold(lastY, r.top, r.bottom, h / 2);
        }
      }
      if (Math.abs(x - sentX) > 0.25 || Math.abs(y - sentY) > 0.25) {
        xTo(x);
        yTo(y);
        sentX = x;
        sentY = y;
      }
      if (Math.abs(w - sentW) > 0.5 || Math.abs(h - sentH) > 0.5 || radius !== sentR) {
        // A bounce on arrival and on release, not while sliding from one
        // menu link to the next.
        shape(w, h, radius, fresh || Math.abs(w - sentW) <= 2 * HUG_PRESS);
        sentW = w;
        sentH = h;
        sentR = radius;
      }
      fresh = false;
    };
    let labelSize = LABEL_MIN;
    let locked = false;
    const lock = (on) => {
      if (on === locked) return;
      locked = on;
      if (on) gsap.ticker.add(lockTick);
      else gsap.ticker.remove(lockTick);
    };

    // The first painted surface behind an element: light or dark?
    const onLight = (el) => {
      for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor;
        if (!color.startsWith('rgb')) continue;
        const [red, green, blue, alpha = 1] = color.match(/[\d.]+/g).map(Number);
        if (alpha < 0.5) continue;
        return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 > LIGHT_SURFACE;
      }
      return false;
    };

    /* ── What is under the pointer ── */
    const describe = (el) => {
      if (!(el instanceof Element)) return { mode: 'rest' };
      if (el.tagName === 'IFRAME') return { mode: 'away' };
      if (el.closest(TEXT_FIELDS)) return { mode: 'text' };

      const target = el.closest(INTERACTIVE_SELECTOR);
      let labeled = el.closest('[data-cursor]');
      // A button inside a labeled panel gets the button's cursor, not the
      // panel's word (the Pause button inside the reviews carousel).
      if (labeled && target && !target.contains(labeled)) labeled = null;
      if (labeled && !labeled.matches(DISABLED)) {
        const word = labeled.getAttribute('data-cursor');
        if (word) return { mode: 'label', box: labeled, label: word };
      }
      if (!target || target.matches(DISABLED)) return { mode: 'rest' };
      return { mode: 'hover', box: target };
    };

    const apply = (next) => {
      if (next.mode === 'away') {
        away = true;
        dot.classList.add('is-away');
        return;
      }
      if (next.mode === mode && (next.box || null) === box && (next.label || '') === label) return;

      const wasLocked = mode === 'hover' || mode === 'label';
      if (mode === 'rest' && next.mode !== 'rest') stopStretch();
      if (mode === 'label' && next.mode !== 'label') gsap.to(dot, { scale: 1, duration: 0.2, overwrite: 'auto' });

      mode = next.mode;
      box = next.box || null;
      label = next.label || '';
      free = false;

      dot.classList.toggle('is-hovering', mode === 'hover');
      dot.classList.toggle('is-labeled', mode === 'label');
      dot.classList.toggle('is-text', mode === 'text');

      if (mode === 'hover' || mode === 'label') {
        if (mode === 'label') {
          labelEl.textContent = label;
          labelSize = Math.min(LABEL_MAX, Math.max(LABEL_MIN, labelEl.offsetWidth + LABEL_ROOM));
          if (pressed) gsap.to(dot, { scale: 0.9, duration: 0.15, overwrite: 'auto' });
        } else {
          // Bare text gets room around its letters and a pill; a control
          // with its own box is covered edge to edge, on its own corners.
          const cs = getComputedStyle(box);
          const boxed =
            parseFloat(cs.paddingLeft) >= 4 ||
            parseFloat(cs.borderTopWidth) > 0 ||
            (cs.backgroundColor.startsWith('rgb') && !/, 0\)$/.test(cs.backgroundColor) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)');
          boxPad = boxed ? HUG_BOX_PAD : HUG_TEXT_PAD;
          boxRadius = boxed ? parseFloat(cs.borderTopLeftRadius) || 0 : -1;
          dot.classList.toggle('is-on-light', onLight(box));
        }
        fresh = !wasLocked;
        // Force the next frame to send a size: the look may have changed
        // (a word to a highlight) while the numbers did not.
        sentW = 0;
        sentH = 0;
        sentR = '';
        if (!wasLocked) {
          sentX = Infinity;
          sentY = Infinity;
        }
        lock(true);
        lockTick();
        return;
      }

      // Rest and text ride the pointer.
      lock(false);
      xTo(lastX);
      yTo(lastY);
      if (mode === 'text') {
        shape(CARET[0], CARET[1], '2px');
      } else {
        const size = pressed ? PRESSED : BASE;
        shape(size, size, ROUND, true);
      }
    };

    // Look again at what is under a pointer that has not moved.
    const recheck = () => {
      if (parked || away) return;
      lastEl = document.elementFromPoint(lastX, lastY);
      apply(describe(lastEl));
    };
    recheckRef.current = recheck;

    const onMove = (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (parked) {
        // First move: snap into place (no tween from 0,0) and claim the
        // -50% centering in GSAP terms — the CSS translate parses into a
        // pixel matrix that the x/y tweens would otherwise discard,
        // leaving the dot anchored by its corner.
        parked = false;
        gsap.set(dot, {
          x: e.clientX,
          y: e.clientY,
          xPercent: -50,
          yPercent: -50,
          width: BASE,
          height: BASE,
          borderRadius: ROUND,
        });
        makeSetters();
        dot.classList.remove('is-parked');
      }
      if (away) {
        // Back from outside: appear where the pointer is, not fly in. The
        // second value is the START: without it a quickTo carries on from
        // where ITS last tween stood, not from where the element is.
        away = false;
        xTo(e.clientX, e.clientX);
        yTo(e.clientY, e.clientY);
        dot.classList.remove('is-away');
      }
      if (e.target !== lastEl) {
        lastEl = e.target;
        apply(describe(lastEl));
      } else if (mode === 'label' && box && box.getAttribute('data-cursor') !== label) {
        // The word changed under a pointer that stayed on the same element
        // (the reviews carousel: Prev on its left half, Next on its right).
        apply(describe(lastEl));
      }
      if (locked) return; // lockTick owns position and size
      xTo(e.clientX);
      yTo(e.clientY);
      startStretch();
    };

    // The page moves under a still pointer: look again, once per frame.
    let scrollQueued = false;
    const onScroll = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        recheck();
      });
    };

    // VE-12: physical press feedback. Every state tightens and springs back.
    const onDown = () => {
      pressed = true;
      if (mode === 'rest') shape(PRESSED, PRESSED, ROUND);
      else if (mode === 'label') gsap.to(dot, { scale: 0.9, duration: 0.15, overwrite: 'auto' });
    };
    const onUp = () => {
      if (!pressed) return;
      pressed = false;
      if (mode === 'rest') shape(BASE, BASE, ROUND, true);
      else if (mode === 'label') {
        gsap.to(dot, { scale: 1, duration: calm ? 0.15 : 0.45, ease: calm ? 'power2.out' : SPRING, overwrite: 'auto' });
      }
    };
    // A click can change what is under the pointer without moving it (the
    // image viewer opening, a tab's pane, a menu closing, an FAQ row whose
    // word goes from Open to Close).
    let clickTimers = [];
    const onClick = () => {
      clickTimers.forEach(clearTimeout);
      clickTimers = [60, 400].map((ms) => setTimeout(recheck, ms));
    };

    const onLeaveWindow = (e) => {
      if (e.relatedTarget) return;
      apply({ mode: 'away' });
    };
    // An iframe draws its own cursor and sends no moves to this page.
    const onOver = (e) => {
      if (e.target.tagName === 'IFRAME') apply({ mode: 'away' });
    };
    const onBlur = () => {
      onUp();
      apply({ mode: 'away' });
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('pointerover', onOver, true);
    document.addEventListener('mouseout', onLeaveWindow);
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('mouseup', onUp, true);
    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('blur', onBlur);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      gsap.ticker.remove(stretchTick);
      gsap.ticker.remove(lockTick);
      clickTimers.forEach(clearTimeout);
      recheckRef.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('pointerover', onOver, true);
      document.removeEventListener('mouseout', onLeaveWindow);
      document.removeEventListener('mousedown', onDown, true);
      document.removeEventListener('mouseup', onUp, true);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('blur', onBlur);
    };
  }, [isPointerDevice]);

  // A route change swaps the page under a still pointer: look again once the
  // new page is in (a word like "Zoom" must not ride onto the next page).
  useEffect(() => {
    const timers = [0, 250, 700].map((ms) => setTimeout(() => recheckRef.current?.(), ms));
    return () => timers.forEach(clearTimeout);
  }, [pathname]);

  if (!isPointerDevice) return null;

  return createPortal(
    <div id="cursor-dot" className="is-parked" ref={dotRef} aria-hidden="true">
      <span className="cursor-dot__label" ref={labelRef} />
    </div>,
    document.body,
  );
};

export default CursorComponent;
