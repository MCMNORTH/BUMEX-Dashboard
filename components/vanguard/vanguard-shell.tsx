"use client";

import { Suspense, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";

import "@/vanguard/vanguard.css";
import "@/vanguard/select.css";
import "@/vanguard/work.css";
import "@/vanguard/responsive.css"; // last: phones and tablets (docs/plans/mobile-tablet.md)
import { AccountMenu } from "@/components/layout/account-menu";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { VanguardLoading } from "@/components/vanguard/vanguard-loading";
import { ROOM_KEYS, type Room } from "@/vanguard/i18n";
import { openLink } from "@/vanguard/one/back";
import { mailOutcomeMessage } from "@/vanguard/one/mail-outcome";
import { OneRoleContext } from "@/vanguard/one/one-role";
import { roomClosed } from "@/vanguard/one/room-access";
import { roomOfLink } from "@/vanguard/one/room-link";
import { MODULE_ONLY, useStore } from "@/vanguard/store";
import type { AppRole } from "@/types/auth";

// Vanguard reads the browser (WebGL, storage, the URL) as it loads: it only ever renders in the browser.
const VanguardApp = dynamic(() => import("@/components/vanguard/vanguard-app"), { ssr: false, loading: () => <VanguardLoading /> });

const ROOMS: readonly string[] = [...ROOM_KEYS, ...MODULE_ONLY];

// /vanguard?room=…&tab=…: a room opened from a link (BUMEX One's old addresses lead here, next.config.ts), as Vanguard's
// rail opens it (vanguard/ui/Sidebar.tsx); the address is then cleaned. The link's screen takes the place of the entry it
// arrived on, and a detail page (mission:…, client:…) opens over its room's list, so Back and Escape lead to that list
// (vanguard/one/back.ts openLink); a room closed to the person says so (vanguard/one/RoomClosed.tsx), with no list under it.
function RoomLink() {
  const params = useSearchParams();
  const pathname = usePathname();
  const loaded = useStore((s) => s.loadedAt > 0);
  const room = pathname === "/vanguard" ? params.get("room") : null;
  const tab = params.get("tab");
  const mail = params.get("mail");

  useEffect(() => {
    if (!loaded || !room) return;
    const { ui, toast } = useStore.getState();
    // the address cleaned; the screen this entry shows, if any, kept (one/back.ts: a link followed inside the app arrives
    // on a new entry, one place further)
    const shown = window.history.state?.vg;
    window.history.replaceState(shown ? { vg: shown } : null, "", "/vanguard");
    // back from connecting Outlook (lib/mail): what came of it
    const outcome = mail ? mailOutcomeMessage(mail, (fr, en) => (ui.lang === "fr" ? fr : en)) : null;
    if (outcome) toast(outcome.kind, outcome.text);
    // a board's settings (mission:<id>:rules) open the Tasks room's "Statuts et règles", on that mission's floor
    const link = roomOfLink(room, tab);
    if (!ROOMS.includes(link.room)) return;
    const { state } = useStore.getState();
    let entityId = ui.entityId;
    // the holding's page is the holding floor's: the rail then shows that floor (as the floor menu and the Reports card do)
    if (link.room === "penthouse") entityId = state.entities.find((e) => e.isHolding)?.id ?? entityId;
    if (link.projectId) {
      const mission = state.engagements.find((e) => e.id === link.projectId || (e as { projectId?: string }).projectId === link.projectId);
      if (mission) entityId = mission.entityId;
    }
    openLink(link.room as Room, link.tab, { entityId, list: !entityId || !roomClosed(state, entityId, link.room as Room) });
  }, [loaded, room, tab, mail]);
  return null;
}

// BUMEX Vanguard, the app (/vanguard), with two of BUMEX One's controls in its header: the notifications' bell and the
// person's menu (vanguard/ui/Header.tsx keeps room for them). The floor is chosen from Vanguard's rail only.
// userId: who is signed in, for the app to check its memory is theirs (vanguard-app.tsx); role: their BUMEX One role,
// for the rooms that follow BUMEX One's routes (vanguard/one/one-role.ts: My work is not a shareholder's)
export function VanguardShell({ children, userId, role = null }: { children: React.ReactNode; userId: string; role?: AppRole | null }) {
  const frame = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);

  // Vanguard's header keeps as much room as the controls take
  useEffect(() => {
    const element = tools.current;
    if (!element) return;
    const observer = new ResizeObserver(() => frame.current?.style.setProperty("--bumex-tools", `${element.offsetWidth}px`));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <OneRoleContext.Provider value={role}>
      <Suspense fallback={null}>
        <NavigationProgress />
        <RoomLink />
      </Suspense>
      <div ref={frame} className="vanguard">
        <VanguardApp userId={userId} />
        {children}
        {/* the theme is the page's (lib/theme.ts): <html class="dark"> in the dark, as for the menus these open */}
        <div ref={tools} className="bumex-page bumex-tools text-foreground">
          <NotificationBell />
          <AccountMenu />
        </div>
      </div>
    </OneRoleContext.Provider>
  );
}
