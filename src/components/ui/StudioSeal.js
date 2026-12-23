import { useState } from 'react';
import { LOGO_LETTERS, LOGO_STAR, SEAL_BURST, SEAL_LINE, SEAL_LOGO_TRANSFORM, SEAL_VIEWBOX } from './brandMarkPaths';
import '../../styles/components/studioSeal.scss';

// The seal (mark system v3): the wordmark in the lilac burst over the services
// line. It needs 200px and up, so it lives in the footer; the header carries
// the bare logo. Paths come from brandMarkPaths.js (scripts/cut-brand-marks.py).
//
// Hover turns the burst behind the lettering (studioSeal.scss). Touch
// equivalent (mobile audit M6): a tap fires ONE 360° turn via .is-spinning;
// the class drops on animationend so the next tap can re-trigger. The hover
// spin is infinite and reduced motion has no animation, so neither ends: only
// the one-shot keyframe clears the flag.
const LETTERS = LOGO_LETTERS.join('');

const StudioSeal = ({ className = '', ariaLabel = 'Switch Case Studio' }) => {
  const [spinning, setSpinning] = useState(false);

  return (
    <span
      className={`studioSeal ${className}${spinning ? ' is-spinning' : ''}`}
      onTouchStart={() => setSpinning(true)}
      onAnimationEnd={(e) => {
        if (e.animationName === 'studioSeal-turnOnce') setSpinning(false);
      }}
    >
      <svg viewBox={SEAL_VIEWBOX} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={ariaLabel} className="studioSeal__svg">
        <path className="studioSeal__burst" d={SEAL_BURST} />
        <g transform={SEAL_LOGO_TRANSFORM}>
          <path className="studioSeal__ink" d={LETTERS} />
          <path className="studioSeal__star" d={LOGO_STAR} />
        </g>
        <path className="studioSeal__ink" d={SEAL_LINE} />
      </svg>
    </span>
  );
};

export default StudioSeal;
