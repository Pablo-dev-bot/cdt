/**
 * Une clases CSS condicionales ignorando valores falsy.
 * @example cn('p-2', isActive && 'bg-brand') // 'p-2 bg-brand'
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
