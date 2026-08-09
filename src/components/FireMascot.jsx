import { useState, useEffect, useRef } from 'react';

// Path data traced directly from the reference artwork's pixel silhouettes
// (viewBox matches the source image's native 384x591 space exactly).
const OUTER_RED =
  'M146,87 L125,105 L98,163 L86,169 L85,203 L99,249 L88,244 L80,232 L79,220 L75,219 L59,252 L60,310 L72,347 L52,345 L50,351 L70,387 L94,409 L115,420 L147,429 L227,439 L263,438 L293,422 L275,418 L313,389 L316,392 L311,400 L317,406 L338,383 L347,356 L347,316 L341,285 L332,265 L298,231 L289,194 L272,166 L256,155 L257,175 L250,191 L244,195 L231,192 L220,180 L218,156 L213,148 L199,141 L190,149 L158,90 Z';
const INNER_YELLOW =
  'M151,168 L146,174 L131,218 L114,220 L117,243 L131,268 L107,280 L94,279 L83,272 L79,274 L76,286 L78,313 L89,342 L99,358 L95,364 L88,365 L88,368 L116,398 L145,412 L214,425 L234,424 L253,419 L297,390 L314,367 L318,352 L318,331 L310,297 L260,216 L245,231 L241,231 L218,207 L207,210 L178,176 L163,168 Z';
const INNER_ORANGE_MAIN =
  'M212,242 L202,248 L177,287 L171,291 L163,290 L154,285 L147,285 L143,288 L138,306 L117,326 L112,336 L112,352 L122,375 L145,399 L171,411 L189,416 L227,418 L253,411 L270,400 L304,359 L307,351 L306,333 L299,317 L271,283 L256,268 L237,256 L227,246 L220,242 Z';
const INNER_ORANGE_TONGUE =
  'M161,201 L158,201 L157,202 L157,205 L156,206 L156,209 L154,212 L154,214 L152,217 L152,219 L146,225 L145,225 L140,228 L138,228 L137,229 L134,229 L132,231 L132,237 L133,238 L133,241 L134,242 L134,245 L135,246 L135,248 L136,249 L136,251 L137,252 L138,255 L140,257 L140,258 L146,263 L147,263 L148,264 L151,264 L152,265 L163,265 L164,264 L166,264 L167,263 L169,263 L170,262 L173,261 L173,260 L177,256 L178,256 L179,255 L179,254 L181,252 L181,251 L183,248 L183,246 L184,245 L184,232 L182,229 L182,227 L180,225 L178,220 L174,216 L174,215 L172,213 L172,212 L171,212 L169,210 L169,209 L165,205 L164,205 L162,203 L162,202 Z';
const BODY_CREAM =
  'M115,485 L115,497 L121,507 L128,510 L140,507 L147,499 L143,485 L145,463 L148,453 L153,454 L148,480 L150,489 L157,499 L158,528 L152,542 L165,547 L182,545 L189,539 L191,517 L176,513 L175,507 L202,513 L231,508 L230,513 L214,517 L217,540 L228,546 L247,546 L253,543 L254,538 L248,528 L249,497 L255,489 L257,480 L253,452 L258,456 L262,474 L259,497 L269,504 L278,504 L287,497 L289,490 L283,467 L261,440 L242,443 L150,432 L134,449 L121,469 Z';
const SHADOW_MAIN =
  'M230,554 L230,552 L219,550 L211,542 L208,530 L199,529 L193,545 L190,548 L177,553 L155,552 L146,544 L146,533 L99,540 L105,547 L128,551 L155,562 L175,562 Z';
const SHADOW_SECONDARY =
  'M256,550 L261,550 L264,548 L274,548 L275,547 L280,547 L281,546 L284,546 L285,545 L293,545 L294,544 L294,542 L293,542 L292,541 L289,541 L282,537 L278,537 L277,536 L271,536 L270,535 L265,535 L264,536 L260,536 L260,543 L259,544 L259,545 L256,548 Z';
const MOUTH_SMILE =
  'M185,385 L186,386 L186,388 L187,388 L188,390 L190,391 L193,395 L197,397 L205,399 L206,398 L209,398 L210,397 L213,397 L214,396 L216,396 L218,394 L219,394 L219,393 L221,392 L227,386 L227,382 L229,378 L228,377 L228,375 L220,375 L219,376 L216,376 L215,375 L214,376 L206,376 L205,375 L203,376 L202,375 L199,375 L198,376 L189,376 L187,378 L186,378 L185,380 Z';
const SPARK_1 =
  'M223,93 L223,98 L217,109 L217,119 L221,122 L226,118 L229,129 L231,129 L234,120 L228,100 Z';
const SPARK_2 =
  'M194,47 L189,56 L188,69 L192,76 L196,80 L203,81 L205,78 L205,71 L202,62 L198,56 L197,51 Z';

const EYE_L = { cx: 148, cy: 345, rx: 26, ry: 29 };
const EYE_R = { cx: 260, cy: 345.5, rx: 27, ry: 28.5 };
const PUPIL_L = { cx: 148, cy: 345, r: 18 };
const PUPIL_R = { cx: 260, cy: 345.5, r: 18 };
const FACE_CENTER = { x: 206, y: 347 };

export default function FireMascot() {
  const svgRef = useRef(null);
  const timeoutRef = useRef(null);
  const [pupil, setPupil] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const [poked, setPoked] = useState(false);
  const [bounceKey, setBounceKey] = useState(0);

  useEffect(() => {
    const maxOffset = 8;

    function updatePupil(clientX, clientY) {
      const el = svgRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scaleX = 384 / rect.width;
      const scaleY = 591 / rect.height;
      const mx = (clientX - rect.left) * scaleX;
      const my = (clientY - rect.top) * scaleY;
      let dx = mx - FACE_CENTER.x;
      let dy = my - FACE_CENTER.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      if (dist > maxOffset) {
        dx = (dx / dist) * maxOffset;
        dy = (dy / dist) * maxOffset;
      }
      setPupil({ x: dx, y: dy });
    }

    function onMouseMove(e) {
      updatePupil(e.clientX, e.clientY);
    }
    function onTouchMove(e) {
      if (e.touches && e.touches[0]) {
        updatePupil(e.touches[0].clientX, e.touches[0].clientY);
      }
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('touchmove', onTouchMove);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  function handleClick() {
    setPoked(true);
    setBounceKey((k) => k + 1);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setPoked(false), 600);
  }

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        background: 'transparent',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <style>{`
        @keyframes idleBob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes flicker1 {
          0%, 100% { transform: rotate(-1.2deg) scale(1); }
          50% { transform: rotate(1.4deg) scale(1.015); }
        }
        @keyframes flicker2 {
          0%, 100% { transform: rotate(1deg) scale(1.01); }
          50% { transform: rotate(-1.3deg) scale(1); }
        }
        @keyframes sparkFloat {
          0% { transform: translateY(0px); opacity: 0.9; }
          100% { transform: translateY(-22px); opacity: 0; }
        }
        @keyframes clickBounce {
          0% { transform: scale(1, 1) translateY(0px); }
          30% { transform: scale(1.08, 0.9) translateY(6px); }
          55% { transform: scale(0.94, 1.08) translateY(-10px); }
          75% { transform: scale(1.04, 0.97) translateY(2px); }
          100% { transform: scale(1, 1) translateY(0px); }
        }
        @keyframes shadowPulse {
          0% { transform: scale(1); opacity: 0.75; }
          40% { transform: scale(0.88); opacity: 0.55; }
          100% { transform: scale(1); opacity: 0.75; }
        }
        .idle-bob {
          animation: idleBob 3.4s ease-in-out infinite;
          transform-origin: 200px 500px;
        }
        .hover-scale {
          transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
          transform-origin: 200px 500px;
        }
        .hover-scale.hovered {
          transform: scale(1.035);
        }
        .click-bounce {
          animation: clickBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
          transform-origin: 200px 500px;
        }
        .flame-flicker {
          animation: flicker1 2.6s ease-in-out infinite;
          transform-origin: 200px 430px;
        }
        .hover-scale.hovered .flame-flicker { animation-duration: 1.3s; }
        .spark {
          animation: sparkFloat linear infinite;
          transform-origin: center;
        }
        .shadow-pulse {
          animation: shadowPulse 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
          transform-origin: 200px 555px;
        }
        .pupil {
          transition: cx 0.09s ease-out, cy 0.09s ease-out;
        }
      `}</style>

      <svg
        ref={svgRef}
        viewBox="0 0 384 591"
        width="100%"
        style={{ maxWidth: 320, display: 'block', overflow: 'visible', cursor: 'pointer' }}
        onClick={handleClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >

        <g className="idle-bob">
          <g className={`hover-scale ${hovered ? 'hovered' : ''}`}>
            <g key={bounceKey} className="click-bounce">
              {/* sparks */}
              <g className="spark" style={{ animationDuration: '2.3s', animationDelay: '0s' }}>
                <path d={SPARK_1} fill="#ff9316" />
              </g>
              <g className="spark" style={{ animationDuration: '2.7s', animationDelay: '0.5s' }}>
                <path d={SPARK_2} fill="#ff9316" />
              </g>
              <g className="spark" style={{ animationDuration: '3.1s', animationDelay: '1s' }}>
                <circle cx="228.5" cy="63.5" r="4.5" fill="#f7a23b" />
              </g>

              {/* head: flame + face, flickers as one unit */}
              <g className="flame-flicker">
                <path d={OUTER_RED} fill="#e24c45" />
                <path d={INNER_YELLOW} fill="#ffc600" />
                <path d={INNER_ORANGE_MAIN} fill="#ff9316" />
                <path d={INNER_ORANGE_TONGUE} fill="#ff9316" />

                <ellipse cx={EYE_L.cx} cy={EYE_L.cy} rx={EYE_L.rx} ry={EYE_L.ry} fill="#ffffff" stroke="#972826" strokeWidth="3" />
                <ellipse cx={EYE_R.cx} cy={EYE_R.cy} rx={EYE_R.rx} ry={EYE_R.ry} fill="#ffffff" stroke="#972826" strokeWidth="3" />
                <circle className="pupil" cx={PUPIL_L.cx + pupil.x} cy={PUPIL_L.cy + pupil.y} r={PUPIL_L.r} fill="#972826" />
                <circle className="pupil" cx={PUPIL_R.cx + pupil.x} cy={PUPIL_R.cy + pupil.y} r={PUPIL_R.r} fill="#972826" />
                <circle className="pupil" cx={PUPIL_L.cx - 5 + pupil.x} cy={PUPIL_L.cy - 6 + pupil.y} r="4" fill="#ffffff" />
                <circle className="pupil" cx={PUPIL_R.cx - 5 + pupil.x} cy={PUPIL_R.cy - 6 + pupil.y} r="4" fill="#ffffff" />

                {poked ? (
                  <ellipse cx="206" cy="390" rx="14" ry="17" fill="#7a2f1d" stroke="#972826" strokeWidth="2.5" />
                ) : (
                  <path d={MOUTH_SMILE} fill="#ffffff" stroke="#972826" strokeWidth="3" strokeLinejoin="round" />
                )}
              </g>

              {/* body */}
              <path d={BODY_CREAM} fill="#ffe7a1" stroke="#e24c45" strokeWidth="4" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      </svg>


    </div>
  );
}
