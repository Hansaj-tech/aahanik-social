/** The streak flame, redrawn in orange from the picture it was chosen from. */
export function StreakFlame({ className }: { className?: string }) {
  return (
    <svg viewBox="88 14 560 706" aria-hidden className={className}>
      <defs>
        <radialGradient id="streak-flame" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(370 690) scale(430 650)">
          <stop stopColor="#ffb443" />
          <stop offset=".38" stopColor="#ffa234" />
          <stop offset=".51" stopColor="#ff9426" />
          <stop offset=".6" stopColor="#ff861a" />
          <stop offset=".77" stopColor="#ff7410" />
          <stop offset="1" stopColor="#f55d00" />
        </radialGradient>
        <linearGradient id="streak-flame-inner" gradientUnits="userSpaceOnUse" x1="370" y1="265" x2="370" y2="700">
          <stop offset=".3" stopColor="#ffd98a" />
          <stop offset=".55" stopColor="#ffe6ac" />
          <stop offset=".8" stopColor="#fff4d6" />
          <stop offset=".9" stopColor="#fff4d6" />
          <stop offset="1" stopColor="#ffe9b8" />
        </linearGradient>
      </defs>
      <path fill="url(#streak-flame)" d="M303 22C424 26 508 112 508 222C508 268 494 296 494 330C494 356 508 373 530 373C552 373 562 358 568 342C573 328 586 326 594 336C622 368 638 410 638 462C638 610 526 712 382 712C216 712 95 594 95 435C95 350 130 270 183 226C193 218 204 224 204 236C200 285 206 325 219 354C221 290 250 240 290 200C325 165 333 140 333 112C333 80 318 56 298 42C290 34 293 22 303 22Z" />
      <path fill="url(#streak-flame-inner)" d="M412 265C418 262 423 266 421 273C405 320 400 365 420 410C445 460 508 500 508 580C508 650 450 698 372 698C292 698 233 645 233 575C233 540 243 510 258 489C261 485 265 486 267 490C275 515 288 535 303 540C315 542 320 530 316 518C290 440 300 330 412 265Z" />
    </svg>
  )
}
