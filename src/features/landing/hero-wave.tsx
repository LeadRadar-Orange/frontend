/**
 * Full-bleed translucent silk ribbon wave inspired by the editorial hero composition.
 * Combines warm amber/cream folds with cool azure highlights and fine stipple grain.
 */
export function HeroWave() {
  return (
    <div
      aria-hidden="true"
      className="relative w-full overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1440 300"
        preserveAspectRatio="xMidYMid slice"
        className="block h-[170px] w-full sm:h-[240px] lg:h-[290px]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="lr-warm-1" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#fde6b4" stopOpacity="0.92" />
            <stop offset="22%" stopColor="#f9d89c" stopOpacity="0.88" />
            <stop offset="42%" stopColor="#ffdfa3" stopOpacity="0.94" />
            <stop offset="68%" stopColor="#f7cc85" stopOpacity="0.85" />
            <stop offset="86%" stopColor="#ffe7bb" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#f7c87e" stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id="lr-warm-2" x1="0%" y1="20%" x2="100%" y2="80%">
            <stop offset="0%" stopColor="#ffebd0" stopOpacity="0.85" />
            <stop offset="30%" stopColor="#ffcf8c" stopOpacity="0.68" />
            <stop offset="56%" stopColor="#ff7900" stopOpacity="0.18" />
            <stop offset="78%" stopColor="#fae0ad" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#ffebca" stopOpacity="0.8" />
          </linearGradient>

          <linearGradient id="lr-blue-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5aa7ff" stopOpacity="0.72" />
            <stop offset="16%" stopColor="#2f7cf6" stopOpacity="0.58" />
            <stop offset="29%" stopColor="#4bb4e6" stopOpacity="0.78" />
            <stop offset="44%" stopColor="#cfe7ff" stopOpacity="0.22" />
            <stop offset="71%" stopColor="#58a4ff" stopOpacity="0.66" />
            <stop offset="85%" stopColor="#2d7cf6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#7cc6ff" stopOpacity="0.45" />
          </linearGradient>

          <linearGradient id="lr-blue-fold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2b7fff" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#6eb6ff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#e7f3ff" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="lr-cream-gloss" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff9ec" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#f9d89c" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f6b569" stopOpacity="0.16" />
          </linearGradient>

          <linearGradient id="lr-fade-v" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="12%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="88%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>

          <filter
            id="lr-soft-blur"
            x="-10%"
            y="-20%"
            width="120%"
            height="140%"
          >
            <feGaussianBlur stdDeviation="5" />
          </filter>

          <filter
            id="lr-silk-grain"
            x="-5%"
            y="-10%"
            width="110%"
            height="120%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.72"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.72  0 0 0 0 0.62  0 0 0 0 0.45  0 0 0 0.085 0"
              in="noise"
              result="tint"
            />
            <feComposite in="tint" in2="SourceGraphic" operator="atop" />
          </filter>
        </defs>

        {/* Soft ambient halo under the crossing silk folds */}
        <g filter="url(#lr-soft-blur)" opacity="0.65">
          <path
            d="M-60 198 C160 172, 260 228, 430 144 C595 62, 695 162, 855 152 C1005 142, 1085 88, 1265 158 C1355 192, 1425 215, 1500 185 L1500 228 C1365 256, 1235 208, 1085 152 C925 94, 815 215, 650 222 C495 230, 410 112, 240 218 C145 276, 30 226, -60 222 Z"
            fill="url(#lr-blue-1)"
          />
        </g>

        {/* Layer A: primary warm gold & cream silk ribbon */}
        <g className="landing-wave-layer-a">
          <path
            d="M-60 156 C95 148, 195 245, 345 192 C475 145, 492 52, 648 92 C805 132, 912 238, 1068 188 C1222 138, 1290 66, 1500 162 L1500 228 C1330 145, 1230 205, 1080 245 C922 288, 790 176, 635 124 C495 78, 425 202, 295 236 C165 270, 55 188, -60 184 Z"
            fill="url(#lr-warm-1)"
          />
          {/* Deep warm highlight crest */}
          <path
            d="M-60 168 C110 160, 210 232, 352 178 C472 132, 502 62, 654 102 C795 138, 895 224, 1052 178 C1198 135, 1295 92, 1500 178 L1500 206 C1312 128, 1208 180, 1064 218 C908 260, 792 162, 644 114 C508 72, 434 184, 304 214 C172 245, 58 178, -60 176 Z"
            fill="url(#lr-cream-gloss)"
          />
        </g>

        {/* Layer B: counter-twisted cool azure + warm translucent silk ribbon */}
        <g className="landing-wave-layer-b">
          <path
            d="M-60 202 C110 218, 232 108, 385 112 C540 116, 620 228, 775 182 C925 138, 1010 56, 1175 116 C1325 170, 1388 228, 1500 198 L1500 232 C1368 268, 1278 192, 1132 136 C985 80, 895 182, 745 218 C595 254, 520 142, 372 136 C228 130, 112 242, -60 224 Z"
            fill="url(#lr-warm-2)"
          />

          {/* Signature cobalt/azure twist pockets echoing the reference wave */}
          <path
            d="M278 198 C345 128, 432 86, 525 114 C462 150, 398 214, 315 224 Z"
            fill="url(#lr-blue-fold)"
          />
          <path
            d="M998 118 C1082 72, 1168 62, 1234 94 C1152 102, 1072 146, 1012 186 Z"
            fill="url(#lr-blue-fold)"
            opacity="0.82"
          />
          <path
            d="M-40 182 C48 188, 118 228, 198 206 C138 242, 48 232, -40 208 Z"
            fill="#4b9bff"
            opacity="0.62"
          />
          <path
            d="M-60 194 C135 218, 250 112, 405 116 C552 120, 622 214, 770 172 C912 130, 1005 72, 1165 126 C1305 174, 1388 222, 1500 194"
            stroke="#5ea8ff"
            strokeWidth="2.5"
            strokeOpacity="0.45"
            fill="none"
          />
          <path
            d="M-60 160 C98 152, 200 240, 350 186 C478 140, 496 58, 650 96 C806 134, 908 232, 1064 184 C1218 136, 1292 74, 1500 164"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeOpacity="0.72"
            fill="none"
          />
        </g>

        {/* Subtle fine stipple grain overlay */}
        <rect
          x="0"
          y="0"
          width="1440"
          height="300"
          fill="transparent"
          filter="url(#lr-silk-grain)"
          opacity="0.9"
        />

        {/* Smooth top/bottom fade into the pure white hero canvas */}
        <rect x="0" y="0" width="1440" height="300" fill="url(#lr-fade-v)" />
      </svg>
    </div>
  )
}
