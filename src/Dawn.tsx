import { memo } from "react";
const wood = (
  n: number,
  x: number,
  step: number,
  y: (i: number) => number,
  h: number,
) =>
  Array.from({ length: n }, (_, i) => (
    <use
      key={i}
      href="#pine"
      transform={
        "translate(" +
        (x + i * step) +
        " " +
        y(i) +
        ") scale(" +
        h * (0.5 + 0.52 * Math.sin(i * 32) ** 2) +
        ")"
      }
    />
  ));
export const Dawn = memo(function Dawn() {
  return (
    <svg
      className="land"
      viewBox="0 0 610 170"
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ff963c" />
          <stop offset=".85" stopColor="#ffdf86" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="#ffde91" />
          <stop offset="1" stopColor="#96bfa7" />
        </linearGradient>
        <path
          id="pine"
          d="M0 -47L-6 -31L-3 -32L-9 -21L-5 -22L-12 -10L-7 -12L-14 -1L-1 -3V4H1V-3L14 -1L7 -12L12 -10L5 -22L9 -21L3 -32L6 -31Z"
        />
        <filter id="grain">
          <feTurbulence
            baseFrequency=".67"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <linearGradient id="mist">
          <stop stopColor="#fff4d8" />
          <stop offset="1" stopColor="#fff4d8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="355" cy="93" r="88" fill="#ffce72" opacity=".22" />
      <circle cx="355" cy="93" r="70" fill="#ffd782" opacity=".48" />
      <circle cx="355" cy="93" r="55" fill="url(#sun)" />
      <path
        fill="#fff8de"
        opacity=".86"
        d="M171 72h107q-4 -6 -33 -6q-13 -17 -32 -4q-12 -3 -21 5ZM391 57h93q-3 -4 -18 -5q-14 -12 -30 -3q-15 0 -16 5Z"
      />
      <g stroke="#885733" strokeWidth="1.7" strokeLinecap="round" fill="none">
        <path d="M187 42q8 -1 12 5q2 -8 10 -9M227 26q5 -1 8 3q2 -5 8 -6M244 47q6 -1 10 3q1 -5 7 -6" />
      </g>
      <path
        d="M40 163L165 99L184 102L235 82L263 90L296 78L335 99L365 106L425 81L442 84L497 54L530 65L610 33V170H40"
        fill="#e6bd7c"
      />
      <path
        d="M70 166L123 117L165 110L202 92L238 107L256 105L330 122H391L468 93L516 80L537 85L610 44V170H70"
        fill="#a6b994"
      />
      <path
        fill="#679284"
        d="M88 161Q155 87 231 117L308 132H399L459 104L513 101L610 69V170H88"
      />
      <path fill="url(#water)" d="M152 130H523V170H152Z" />
      <path
        stroke="#fff0ab"
        strokeLinecap="round"
        strokeWidth="2"
        d="M320 132h69m-60 4h31m6 0h13m-40 5h34m-35 5h26m-14 5h21m-89 -14h22m-10 5h20m83 -8h21"
      />
      <g fill="#477b68">
        {wood(32, 70, 6, (i) => 133 - 12 * Math.sin(i / 10), 0.49)}
        <path d="M0 170L72 129L141 115L199 119L269 135L313 147L255 150L279 170Z" />
      </g>
      <g fill="#316457">
        {wood(37, 431, 5, (i) => 129 - i * 0.72, 0.5)}
        <path d="M336 170L467 114L610 78V170Z" />
      </g>
      <g
        fill="#183f38"
        stroke="#183f38"
        strokeLinejoin="round"
        transform="translate(489 77)"
      >
        <path
          strokeWidth="2.6"
          fill="none"
          d="M-12 0L-20 54L15 4L-15 4L20 54L12 0M-16 28H16"
        />
        <path d="M-19 0H19V4H-19ZM-14 0V-16H14V0ZM-20 -15L0 -25L20 -15Z" />
        <path
          fill="#ffdb7f"
          d="M-12 -13H-5V-5H-12ZM-4 -13H3V-5H-4ZM4 -13H11V-5H4Z"
        />
        <path fill="none" d="M0 -23V-40L12 -36L0 -33M-19 0V-5H19V0" />
      </g>
      <g fill="#18493c">
        <path d="M0 170Q112 103 240 164L267 170ZM362 170Q480 104 610 98V170Z" />
        {wood(12, 48, 11, (i) => 155 - 10 * Math.sin(i / 5), 0.7)}
        {wood(15, 457, 11, (i) => 142 - i * 2.6, 0.75)}
      </g>
      <g fill="#103a34">
        {wood(7, 533, 14, (i) => 145 - i * 4, 1.9)}
        <path d="M443 170L610 122V170Z" />
      </g>
      <rect
        width="610"
        height="170"
        filter="url(#grain)"
        opacity=".085"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
});
