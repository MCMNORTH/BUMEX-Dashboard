import type { KeyboardEvent } from 'react';

// A table row or a word that opens something when clicked (tr.click, span.click) opens it from the keyboard too: Tab
// reaches it, Enter or Space opens it. A row keeps its row role (its cells are read as they are); a word becomes a link.
// A button or a field inside the row keeps its own keys.
//   <tr className="click" {...pressable(() => open(id))}>…</tr>
//   <span className="click" {...pressable(() => open(id), 'link')}>…</span>

export function pressable(open: () => void, as: 'row' | 'link' = 'row') {
  return {
    tabIndex: 0,
    ...(as === 'link' ? { role: 'link' as const } : {}),
    onClick: open,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    },
  };
}
