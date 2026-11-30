import type { Id } from '@bumex/domain';
import type { Room } from '../i18n';
import { useStore } from '../store';
import { goBack, useCanGoBack } from './back';
import { useSay } from './say';

// [bumex-one] A room the person may not open on this floor (one/room-access.ts, 2026-11-29): its title and why, never its
// screen, whichever way it was reached (a link, the search, a notification); Back, or the floor's overview.
export function RoomClosed({ room, entityId }: { room: Room; entityId: Id }) {
  const { state, t, openRoom } = useStore();
  const say = useSay();
  const canBack = useCanGoBack();
  const name = t(`room_${room}`) === `room_${room}` ? t(`nav_${room}`) : t(`room_${room}`);
  const floor = state.entities.find((e) => e.id === entityId)?.name ?? '';
  return (
    <>
      <div className="sheet-head"><h1>{name}</h1></div>
      <div className="sheet-body">
        <div className="banner warn room-closed" role="note">
          <span>
            <b>{say('Accès non autorisé', 'Access not authorised')}</b>
            {' · '}
            {say(`Le module « ${name} » ne vous est pas ouvert dans cette entité (${floor}) : son contenu n'est pas affiché.`, `The “${name}” module is not open to you in this entity (${floor}): its content is not shown.`)}
            {' '}
            {say("Si vous en avez besoin, demandez l'accès à un administrateur.", 'If you need it, ask an administrator for access.')}
          </span>
        </div>
        <div className="actions" style={{ marginTop: 10 }}>
          {canBack && <button className="btn sm primary" onClick={goBack}>{say('Retour', 'Back')}</button>}
          <button className={`btn sm ${canBack ? '' : 'primary'}`} onClick={() => openRoom('overview')}>{t('nav_overview')}</button>
        </div>
      </div>
    </>
  );
}
