/** small engraved rose used by the chapter indicator */
export function RoseIcon({ c, size = 22 }: { c: string; size?: number }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"><g fill={c} stroke="rgba(20,6,14,.45)" strokeWidth="1.1" strokeLinejoin="round">
    <path d="M24 5c7-3 14 1 15 8 5 4 5 11 1 15-1 8-8 12-14 11-7 3-14-1-16-8-6-4-6-12-1-16 1-6 8-11 15-10z" opacity=".78" /><path d="M39 13c1 9-3 14-10 16 6 3 5 8-3 10M9 15c1 8 5 12 12 12-6 3-9 2-11 4" fill="none" />
    <path d="M24 10c7-1 12 4 11 10-1 7-6 11-12 10-7 0-11-5-10-11 1-6 5-9 11-9z" /><path d="M33 15c-1 7-5 10-10 9M14 20c3 5 9 7 14 4" fill="none" /><path d="M24 14c4-1 7 2 6 5-1 4-4 6-7 5-4-1-6-3-5-6 1-3 3-4 6-4z" /><path d="M21 19c1-3 6-3 6 0 0 2-3 3-4 1" fill="none" /></g></svg>
}
