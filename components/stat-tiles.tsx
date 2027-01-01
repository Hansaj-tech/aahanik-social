/** Three numbers in equal columns, each centred over its label. */
export function StatTiles({ items }: { items: { value: number; label: string }[] }) {
  return (
    <dl className="grid grid-cols-3 text-center">
      {items.map((it) => (
        <div key={it.label} className="flex flex-col-reverse justify-end">
          <dt className="text-caption text-muted-foreground">{it.label}</dt>
          <dd className="text-heading font-display tabular-nums">{it.value.toLocaleString('en-IN')}</dd>
        </div>
      ))}
    </dl>
  )
}
