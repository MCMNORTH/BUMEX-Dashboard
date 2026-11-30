import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateProfileSettingsAction } from '@/app/(app)/settings/profile/actions';
import { updateEmailNotificationsAction } from '@/app/(app)/settings/preferences/actions';
import { updatePasswordAction } from '@/lib/auth/actions';
import { avatarProblem, AVATAR_TYPES, PASSWORD_MIN } from '@/lib/auth/profile-rules';
import { canSee } from '@bumex/domain';
import { myAccountAction, setDefaultEntityAction, type MyAccount } from '@/lib/erp/vanguard/account-actions';
import { useStore } from '../store';
import { Field } from '../ui/common';
import { reload } from './Tasks';
import { MailIntakeCard } from './MailIntake';
import { useSay } from './say';
import { Select } from '../ui/Select';
import { Loading, SkForm, SkLines } from './skeleton';
import { invalidate, useCached } from './cache';
import { POLICY } from './policies';

// The Settings room's "Mon compte" tab: BUMEX One's profile, preferences and security pages, saved by BUMEX One's
// actions. Everyone's access is the Permissions tab's (Permissions.tsx).
// 2026-11-30 (the documentation's findings 50–55): the role shown by its name; every save says why it failed, the
// server unreachable too; a failed read says so with « Réessayer »; the photo is checked and previewed before it is
// sent, and the field is emptied once saved; the password asks the current one and ends the other sessions; the e-mail
// box waits for its save.

export function MyAccountPanel() {
  const say = useSay();
  const { state, t, toast, ui, setLang } = useStore();
  const router = useRouter();
  // kept between visits; only the person's own saves change it (one/policies.ts)
  const account = useCached<MyAccount>(['account'], () => myAccountAction(), POLICY.account);
  const me = account.data ?? null;
  const [profile, setProfile] = useState({ full_name: '', phone: '', job_title: '' });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileKey, setFileKey] = useState(0); // a new key empties the file field
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [savingEmails, setSavingEmails] = useState(false);
  // the profile's fields filled once, from the first account read: a later read (behind what is shown) leaves what the
  // person is typing alone
  const [filled, setFilled] = useState(false);
  if (me && !filled) {
    setFilled(true);
    setProfile({ full_name: me.fullName, phone: me.phone, job_title: me.jobTitle });
  }
  // the chosen photo shown in place of the current one until saved; each preview's object URL let go once replaced
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const choosePhoto = (file: File | null) => {
    setAvatar(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  const unreachable = say('Serveur injoignable.', 'Server unreachable.');
  if (!me) {
    if (account.error) {
      return (
        <div className="banner warn" style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{say("Votre compte n'a pas pu être lu. Vérifiez la connexion, puis réessayez.", 'Your account could not be read. Check the connection, then try again.')}</span>
          <button className="btn sm" onClick={() => void account.refresh()}>{say('Réessayer', 'Try again')}</button>
        </div>
      );
    }
    return <Loading><div className="card sk-card"><SkForm fields={4} cols={2} /></div><div className="card sk-card"><SkLines n={3} /></div></Loading>;
  }
  const pickAvatar = (file: File | null) => {
    const problem = file ? avatarProblem(file, ui.lang) : null;
    if (problem) {
      toast('error', problem);
      choosePhoto(null);
      setFileKey((k) => k + 1);
      return;
    }
    choosePhoto(file);
  };
  const saveProfile = async () => {
    const form = new FormData();
    for (const [k, v] of Object.entries(profile)) form.set(k, v);
    if (avatar) form.set('avatar_file', avatar);
    setBusy(true);
    try {
      const result = await updateProfileSettingsAction({}, form).catch(() => ({ error: unreachable }));
      if (result.error) { toast('error', result.error); return; }
      toast('ok', say('Profil enregistré', 'Profile saved'));
      choosePhoto(null);
      setFileKey((k) => k + 1);
      // what the save moved (the store's people, the sync), then the account read again once (its photo), stale
      // wherever else it shows
      const changedAt = Date.now();
      await reload();
      await Promise.all([invalidate(['account'], changedAt), account.refresh(changedAt)]);
    } finally {
      setBusy(false);
    }
  };
  const toggleEmails = async () => {
    if (savingEmails) return;
    const next = !me.emailNotifications;
    setSavingEmails(true);
    try {
      const result = await updateEmailNotificationsAction(next).catch(() => ({ error: unreachable }));
      if (result.error) toast('error', result.error);
      else account.set({ ...me, emailNotifications: next });
    } finally {
      setSavingEmails(false);
    }
  };
  const changePassword = async () => {
    if (password.next !== password.confirm) { toast('error', say('Les deux mots de passe diffèrent.', 'The two passwords differ.')); return; }
    setBusy(true);
    try {
      const result = await updatePasswordAction(password.current, password.next).catch(() => ({ error: unreachable, signedOut: false }));
      if (result.signedOut) {
        toast('ok', say('Mot de passe mis à jour. Reconnectez-vous avec le nouveau.', 'Password updated. Sign in again with the new one.'));
        router.replace('/login');
        return;
      }
      if (result.error) toast('error', result.error);
      else {
        toast('ok', say('Mot de passe mis à jour. Vos autres sessions sont fermées.', 'Password updated. Your other sessions are closed.'));
        setPassword({ current: '', next: '', confirm: '' });
      }
    } finally {
      setBusy(false);
    }
  };

  const photo = preview ?? me.avatarUrl;
  return (
    <div className="cols">
      <div className="grow">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0 }}>{say('Profil', 'Profile')}</h2>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {photo
              ? <span role="img" aria-label={preview ? say('Aperçu de la nouvelle photo', 'Preview of the new photo') : me.fullName} style={{ width: 56, height: 56, borderRadius: 2, background: `center / cover url("${photo}")`, flex: 'none' }} />
              : <span style={{ width: 56, height: 56, borderRadius: 2, background: 'var(--blue-pale)', display: 'grid', placeItems: 'center', fontWeight: 600, flex: 'none' }}>{me.fullName.split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}</span>}
            <Field label={say('Photo (PNG, JPG ou WebP, 512 Ko au plus)', 'Photo (PNG, JPG or WebP, 512 KB at most)')}>
              <input key={fileKey} className="in" type="file" accept={AVATAR_TYPES.join(',')} aria-label={say('Photo', 'Photo')} onChange={(e) => pickAvatar(e.target.files?.[0] ?? null)} />
              {avatar && <span className="small muted">{say("Nouvelle photo : elle remplace l'actuelle à l'enregistrement du profil.", 'New photo: it replaces the current one when the profile is saved.')}</span>}
            </Field>
          </div>
          <div className="grid3">
            <Field label={say('Nom complet', 'Full name')}><input className="in" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} /></Field>
            <Field label={say('Téléphone', 'Phone')}><input className="in" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
            <Field label={say('Fonction', 'Job title')}><input className="in" value={profile.job_title} onChange={(e) => setProfile({ ...profile, job_title: e.target.value })} /></Field>
          </div>
          <div className="kv">
            <span className="k">E-mail</span><span>{me.email}</span>
            <span className="k">{say('Rôle', 'Role')}</span><span>{t(state.session.role)} <span className="small muted">· {say("fixé par l'administrateur", 'set by the administrator')}</span></span>
          </div>
          <div className="actions"><button className="btn sm primary" disabled={busy || profile.full_name.trim().length < 3} onClick={saveProfile}>{say('Enregistrer le profil', 'Save the profile')}</button></div>
        </div>
        <MailIntakeCard />
      </div>
      <div className="side">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0 }}>{say('Préférences', 'Preferences')}</h2>
          <Field label={say('Langue', 'Language')}>
            <div className="seg">
              <button className={`btn sm ${ui.lang === 'fr' ? 'on' : ''}`} onClick={() => setLang('fr')}>Français</button>
              <button className={`btn sm ${ui.lang === 'en' ? 'on' : ''}`} onClick={() => setLang('en')}>English</button>
            </div>
          </Field>
          <label className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={me.emailNotifications} disabled={savingEmails} aria-busy={savingEmails} onChange={() => void toggleEmails()} /> {say('Recevoir les notifications par e-mail', 'Receive the notifications by e-mail')}</label>
          <DefaultEntity />
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0 }}>{say('Sécurité', 'Security')}</h2>
          <Field label={say('Mot de passe actuel', 'Current password')}><input className="in" type="password" autoComplete="current-password" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} /></Field>
          <Field label={say('Nouveau mot de passe (8 caractères au moins)', 'New password (at least 8 characters)')}><input className="in" type="password" autoComplete="new-password" value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} /></Field>
          <Field label={say('Confirmer le nouveau mot de passe', 'Confirm the new password')}><input className="in" type="password" autoComplete="new-password" value={password.confirm} onChange={(e) => setPassword({ ...password, confirm: e.target.value })} /></Field>
          <span className="small muted">{say('Vos autres sessions (autre navigateur, téléphone) seront fermées.', 'Your other sessions (another browser, a phone) will be closed.')}</span>
          <div className="actions"><button className="btn sm primary" disabled={busy || !password.current || password.next.length < PASSWORD_MIN} onClick={changePassword}>{say('Changer le mot de passe', 'Change the password')}</button></div>
        </div>
      </div>
    </div>
  );
}

// the floor the app opens on and the logo leads back to (0015); their home entity until they choose
function DefaultEntity() {
  const { state, toast } = useStore();
  const say = useSay();
  const [busy, setBusy] = useState(false);
  const floors = state.entities.filter((e) => !e.isTest && canSee(state, e.id));
  if (floors.length < 2) return null;
  const pick = async (id: string) => {
    setBusy(true);
    const result = await setDefaultEntityAction(id).catch(() => ({ error: say('Serveur injoignable.', 'Server unreachable.') }));
    setBusy(false);
    if (result.error) { toast('error', result.error); return; }
    toast('ok', say("Entité par défaut enregistrée : l'application s'ouvrira dessus.", 'Default entity saved: the app will open on it.'));
    await reload();
  };
  return (
    <Field label={say('Entité par défaut', 'Default entity')}>
      <Select className="in" value={state.session.defaultEntityId ?? ''} disabled={busy} onChange={(e) => void pick(e.target.value)} aria-label={say('Entité par défaut', 'Default entity')}>
        {!state.session.defaultEntityId && <option value="">—</option>}
        {floors.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
      </Select>
      <span className="small muted">{say("L'application s'ouvre sur elle, et le logo y ramène.", 'The app opens on it, and the logo leads back to it.')}</span>
    </Field>
  );
}
