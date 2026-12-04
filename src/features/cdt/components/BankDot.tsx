/** Punto con el color del banco (decorativo: el nombre siempre acompaña). */
export function BankDot({ color, size = 12 }: { color: string | undefined; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full border border-border"
      style={{ backgroundColor: color ?? 'transparent', width: size, height: size }}
    />
  )
}
