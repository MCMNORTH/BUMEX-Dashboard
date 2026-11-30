// A moment as the screens show it, « yyyy-mm-dd hh:mm », in the person's own time: the database gives its timestamps
// in UTC ("2026-11-29T09:05:00+00:00"), and cutting that string showed UTC (a comment posted at 10:05 in Paris read
// 09:05). A date alone ("2026-11-29") is shown as it is: it is a day, not a moment.

const two = (n: number) => String(n).padStart(2, '0');

export function when(iso: string | null | undefined): string {
  if (!iso) return '';
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(iso)) return iso.slice(0, 10);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace('T', ' ');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

// A moment as French and the history write it, « dd/mm/yyyy hh:mm », in the person's own time (the History tab, an
// invitation's validity: audit of 2026-11-30, defects 59 and 66). A date alone stays a day: « dd/mm/yyyy ».
export function stamp(iso: string | null | undefined): string {
  if (!iso) return '';
  const local = when(iso);
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(local);
  if (!m) return local;
  return `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` ${m[4]}` : ''}`;
}
