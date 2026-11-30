import { useStore } from './store';
import { Header } from './ui/Header';
import { Sidebar } from './ui/Sidebar';
import { FlatLayout } from './ui/Rooms';
import { DeleteDialog } from './ui/common';
import { AskHost } from './one/ask'; // [bumex-one] the questions in Fluent's dialog, not the browser's (2026-11-20)
import { TicketMenuHost } from './one/TicketMenu'; // [bumex-one] a ticket's menu on a right click, anywhere (2026-11-22)
import { useRoomHistory } from './one/back'; // [mobile] Back goes back one screen
import { PhoneNav } from './one/PhoneNav'; // [mobile]
import { useScreen } from './one/screen'; // [mobile]

function Toast() {
  const toast = useStore((s) => s.ui.toast);
  if (!toast) return null;
  return (
    <div className={`toast ${toast.kind}`} role="status">
      {toast.text}
    </div>
  );
}

// [bumex-one] Entering or leaving the test floor reads the state again in the other mode (store.ts, 0013)
function ModeSwitch() {
  const switching = useStore((s) => s.ui.switching);
  const fr = useStore((s) => s.ui.lang === 'fr');
  if (!switching) return null;
  return (
    <div className="mode-switch" role="status" aria-live="polite">
      <div>
        <i />
        {switching === 'test' ? (fr ? "Passage à l'entité de test…" : 'Going to the test entity…') : fr ? "Retour aux entités réelles…" : 'Back to the real entities…'}
      </div>
    </div>
  );
}

// [bumex-one] The pages only: the 3D building (the tower, the floors, the command bar, the shelf mode) was retired on
// 2026-11-28, kept under the git tag vault/3d-building; what only it showed is on the Overview page.
export function App() {
  useRoomHistory();
  const { phone } = useScreen();
  return (
    <div className="app">
      <Header />
      <div className="main">
        <Sidebar />
        <FlatLayout />
      </div>
      {phone && <PhoneNav />}
      <DeleteDialog />
      <AskHost />
      <TicketMenuHost />
      <ModeSwitch />
      <Toast />
    </div>
  );
}
