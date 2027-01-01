/** Six pins around the Aarti one, set by their centre, in % of the square. Only pins without a number. */
const PINS = [
  { id: 'aarti-7', x: 50, y: 49, size: 48, turn: 0 },
  { id: 'mansi-21', x: 21, y: 22, size: 34, turn: -10 },
  { id: 'vachnamrut-30', x: 79, y: 22, size: 34, turn: 10 },
  { id: 'chesta-30', x: 86, y: 60, size: 32, turn: 8 },
  { id: 'gun-1', x: 66, y: 87, size: 31, turn: 6 },
  { id: 'super-day', x: 33, y: 87, size: 32, turn: -8 },
  { id: 'shravan-21', x: 14, y: 60, size: 32, turn: -8 },
]

/** The app's enamel medals, landing one after the other when the page opens. */
export function SignInArt() {
  return (
    <div aria-hidden className="relative aspect-square w-[min(100%,38dvh)]">
      {PINS.map(({ id, x, y, size, turn }, i) => (
        <span key={id} className="absolute aspect-square -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, rotate: `${turn}deg` }}>
          <img src={`/medals/${id}-large.webp`} alt="" draggable={false} className="pin-land h-full w-full" style={{ animationDelay: `${i * 60}ms` }} />
        </span>
      ))}
    </div>
  )
}
