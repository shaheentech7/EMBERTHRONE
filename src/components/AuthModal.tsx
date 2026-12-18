import React, { useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase';
import type { WorldPermissionId } from '../game/platformConfig';
import { apiFetch } from '../services/api';
import {
  AgeGroup,
  checkUsernameAvailability,
  deleteAllCloudUserData,
  PrivateAccountDoc,
  PublicProfile,
  saveCloudRecoverySettings,
  updateCloudProfile,
} from '../services/cloudSync';
import {
  computePasswordStrength,
  generateRecoveryCode,
  normalizeRecoveryCode,
  sha256Hex,
  usernameToInternalAuthEmail,
  validateAccountUsername,
} from '../utils/profanity';

interface AuthModalProps {
  isSignedIn: boolean;
  initialTab?: 'signin' | 'signup' | 'forgot';
  publicProfile: PublicProfile | null;
  privateAccount?: PrivateAccountDoc | null;
  hasLocalGuestProgress: boolean;
  onMigrateGuestProgress: () => Promise<void>;
  onProfileUpdated: () => Promise<void>;
  onPrepareSignIn?: (ageGroup: AgeGroup, usernameHint: string) => void;
  onPostSignInSetup: (ageGroup: AgeGroup, usernameHint: string) => Promise<void>;
  onClose: () => void;
}

function downloadRecoveryCardPng(username: string, recoveryCode: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Dark wood & gold parchment frame
  const grad = ctx.createLinearGradient(0, 0, 760, 420);
  grad.addColorStop(0, '#231710');
  grad.addColorStop(1, '#140d09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 760, 420);

  ctx.strokeStyle = '#d4a145';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 724, 384);

  ctx.fillStyle = '#f0c265';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('EMBERTHRONE RECOVERY CARD', 48, 76);

  ctx.fillStyle = '#cbb99b';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Ruler Name: ${username}`, 48, 122);

  // Code box
  ctx.fillStyle = '#120b07';
  ctx.fillRect(48, 152, 664, 96);
  ctx.strokeStyle = '#e2a944';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 152, 664, 96);

  ctx.fillStyle = '#ffe59e';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(recoveryCode, 380, 212);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#ffd2c4';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Without this code or your password we cannot recover your world.', 48, 294);

  ctx.fillStyle = '#cbb99b';
  ctx.font = '15px sans-serif';
  ctx.fillText('Keep this image in a safe folder or print it. Never share it with anyone.', 48, 330);
  ctx.fillText(`Generated ${new Date().toLocaleDateString()}`, 48, 366);

  const link = document.createElement('a');
  link.download = `emberthrone-recovery-${username.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isSignedIn,
  initialTab = 'signin',
  publicProfile,
  privateAccount,
  hasLocalGuestProgress,
  onMigrateGuestProgress,
  onProfileUpdated,
  onPrepareSignIn,
  onPostSignInSetup,
  onClose,
}) => {
  const [tab, setTab] = useState<'signin' | 'signup' | 'forgot'>(initialTab);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(true);
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('18_plus');

  // Live username availability check during Sign Up
  const [nameAvailability, setNameAvailability] = useState<{
    state: 'idle' | 'checking' | 'available' | 'taken' | 'invalid';
    message?: string;
  }>({ state: 'idle' });

  // Recovery code card shown immediately after signup (must confirm "I saved it")
  const [pendingRecoveryCard, setPendingRecoveryCard] = useState<{
    username: string;
    code: string;
  } | null>(null);
  const [savedCodeConfirmed, setSavedCodeConfirmed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Forgot password state
  const [recoveryInput, setRecoveryInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [recoverySnapshotJson, setRecoverySnapshotJson] = useState<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Signed-in profile edit state
  const [editUsername, setEditUsername] = useState(publicProfile?.username || '');
  const [editBio, setEditBio] = useState(publicProfile?.bio || '');
  const [editRecoveryEmail, setEditRecoveryEmail] = useState(privateAccount?.optionalRecoveryEmail || '');
  const [editVisibility, setEditVisibility] = useState<PublicProfile['profileVisibility']>(
    publicProfile?.profileVisibility || 'public',
  );
  const [editFriendMode, setEditFriendMode] = useState<PublicProfile['friendRequestsMode']>(
    publicProfile?.friendRequestsMode || 'everyone',
  );
  const [editSpectate, setEditSpectate] = useState<WorldPermissionId>(
    publicProfile?.spectateDefault || 'private',
  );
  const [editHideOnline, setEditHideOnline] = useState(Boolean(publicProfile?.hideOnlineStatus));
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setEditUsername(publicProfile?.username || '');
    setEditBio(publicProfile?.bio || '');
    setEditVisibility(publicProfile?.profileVisibility || 'public');
    setEditFriendMode(publicProfile?.friendRequestsMode || 'everyone');
    setEditSpectate(publicProfile?.spectateDefault || 'private');
    setEditHideOnline(Boolean(publicProfile?.hideOnlineStatus));
  }, [publicProfile]);

  useEffect(() => {
    if (privateAccount?.optionalRecoveryEmail !== undefined) {
      setEditRecoveryEmail(privateAccount.optionalRecoveryEmail || '');
    }
  }, [privateAccount?.optionalRecoveryEmail]);

  // Debounced live username check in Sign Up tab
  useEffect(() => {
    if (tab !== 'signup') return;
    const trimmed = username.trim();
    if (!trimmed) {
      setNameAvailability({ state: 'idle' });
      return;
    }
    const localCheck = validateAccountUsername(trimmed);
    if (!localCheck.ok) {
      setNameAvailability({ state: 'invalid', message: localCheck.error });
      return;
    }
    setNameAvailability({ state: 'checking', message: 'Checking availability...' });
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const res = await checkUsernameAvailability(trimmed);
      if (cancelled) return;
      if (res.available) {
        setNameAvailability({ state: 'available', message: 'Available!' });
      } else {
        setNameAvailability({ state: 'taken', message: res.error || 'Already taken.' });
      }
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tab, username]);

  const strength = computePasswordStrength(tab === 'forgot' ? newPassword : password);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    const check = validateAccountUsername(username);
    if (!check.ok) {
      setErrorMsg(check.error || 'Enter your 3–20 character ruler name.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const lockRes = await apiFetch<{
        ok: boolean;
        locked?: boolean;
        retryAfterSec?: number;
      }>('/api/auth/check-lockout', {
        method: 'POST',
        body: JSON.stringify({ username: check.lower }),
      });
      if (lockRes.locked) {
        const mins = Math.max(1, Math.ceil((lockRes.retryAfterSec ?? 60) / 60));
        setErrorMsg(`Too many failed attempts. Please wait ~${mins} min before trying again.`);
        return;
      }

      onPrepareSignIn?.('18_plus', check.cleaned);
      await setPersistence(auth, staySignedIn ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, usernameToInternalAuthEmail(check.lower), password);
      await apiFetch('/api/auth/reset-failure', {
        method: 'POST',
        body: JSON.stringify({ username: check.lower }),
      });
      await onPostSignInSetup('18_plus', check.cleaned);
      setStatusMsg('Signed in successfully.');
    } catch {
      const failRes = await apiFetch<{
        ok: boolean;
        locked?: boolean;
        remainingAttempts?: number;
      }>('/api/auth/record-failure', {
        method: 'POST',
        body: JSON.stringify({ username: check.lower }),
      });
      if (failRes.locked) {
        setErrorMsg('5 failed sign-in attempts. Account login temporarily locked for 10 minutes.');
      } else {
        const rem = failRes.remainingAttempts;
        setErrorMsg(
          rem !== undefined
            ? `Incorrect ruler name or password (${rem} ${rem === 1 ? 'try' : 'tries'} left before temporary lock).`
            : 'Incorrect ruler name or password.',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    const check = validateAccountUsername(username);
    if (!check.ok) {
      setErrorMsg(check.error || 'Invalid ruler name.');
      return;
    }
    if (!computePasswordStrength(password).meetsMin) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const avail = await checkUsernameAvailability(check.cleaned);
      if (!avail.available) {
        setErrorMsg(avail.error || 'That ruler name is already taken.');
        return;
      }

      onPrepareSignIn?.(ageGroup, check.cleaned);
      await setPersistence(auth, staySignedIn ? browserLocalPersistence : browserSessionPersistence);
      const cred = await createUserWithEmailAndPassword(
        auth,
        usernameToInternalAuthEmail(check.lower),
        password,
      );

      // Generate one-time recovery code & store SHA-256 hash only
      const code = generateRecoveryCode();
      const hash = await sha256Hex(normalizeRecoveryCode(code));

      await onPostSignInSetup(ageGroup, check.cleaned);
      await saveCloudRecoverySettings(cred.user.uid, { recoveryCodeHash: hash });
      await apiFetch('/api/account/register-recovery', {
        method: 'POST',
        body: JSON.stringify({ username: check.cleaned, recoveryCodeHash: hash }),
      });

      setSavedCodeConfirmed(false);
      setPendingRecoveryCard({ username: check.cleaned, code });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('email-already-in-use')) {
        setErrorMsg('That ruler name is already registered. Try Sign In or a different name.');
      } else if (msg.includes('operation-not-allowed')) {
        setErrorMsg('Sign-up is not yet enabled in Firebase Authentication Console (enable Email/Password provider).');
      } else {
        setErrorMsg('Could not create account. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAccountUsername(username);
    if (!check.ok) {
      setErrorMsg(check.error || 'Enter your ruler name.');
      return;
    }
    const cleanCode = normalizeRecoveryCode(recoveryInput);
    if (cleanCode.length !== 16) {
      setErrorMsg('Enter your full 16-character recovery code (XXXX-XXXX-XXXX-XXXX).');
      return;
    }
    if (!computePasswordStrength(newPassword).meetsMin) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setRecoverySnapshotJson(null);

    try {
      const codeHash = await sha256Hex(cleanCode);
      const res = await apiFetch<{
        ok: boolean;
        passwordUpdated?: boolean;
        message?: string;
        error?: string;
        recoverySnapshotJson?: string | null;
      }>('/api/account/recover-password', {
        method: 'POST',
        body: JSON.stringify({
          username: check.lower,
          recoveryCodeHash: codeHash,
          newPassword,
        }),
      });

      if (!res.ok) {
        setErrorMsg(res.error || 'Recovery failed.');
        return;
      }

      if (res.passwordUpdated) {
        setStatusMsg('Password updated! You can now sign in with your ruler name and new password.');
        setTab('signin');
        setPassword('');
      } else {
        setStatusMsg(
          res.message ||
            'Recovery code verified! Server-side password reset requires upgraded Identity Toolkit IAM on this project, so your latest verified world backup is ready to download below.',
        );
        if (res.recoverySnapshotJson) {
          setRecoverySnapshotJson(res.recoverySnapshotJson);
        }
      }
    } catch {
      setErrorMsg('Could not reach the recovery server.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!publicProfile || !auth?.currentUser) return;
    const check = validateAccountUsername(editUsername);
    if (!check.ok) {
      setErrorMsg(check.error || 'Invalid ruler name.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await updateCloudProfile(
        auth.currentUser.uid,
        {
          username: check.cleaned,
          bio: editBio.trim().slice(0, 180),
          profileVisibility: editVisibility,
          friendRequestsMode: editFriendMode,
          spectateDefault: editSpectate,
          hideOnlineStatus: editHideOnline,
        },
        publicProfile.usernameLower,
      );
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not update profile.');
      } else {
        await saveCloudRecoverySettings(auth.currentUser.uid, {
          optionalRecoveryEmail: editRecoveryEmail.trim(),
        });
        await apiFetch('/api/account/profile', {
          method: 'POST',
          body: JSON.stringify({ username: check.cleaned }),
        });
        await onProfileUpdated();
        setStatusMsg('Account & privacy settings saved.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!auth?.currentUser) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const uid = auth.currentUser.uid;
      await apiFetch('/api/account', { method: 'DELETE' });
      await deleteAllCloudUserData(uid);
      await deleteUser(auth.currentUser);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} (Sign out and sign back in if prompted to re-authenticate.)`
          : 'Delete failed.',
      );
    } finally {
      setBusy(false);
    }
  };

  const strengthColors = ['bg-[#55382e]', 'bg-[#e05647]', 'bg-[#e59a3a]', 'bg-[#a3cc49]', 'bg-[#56b85a]'];

  return (
    <div
      role="dialog"
      aria-label="Account and Sign In"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#d4a145]/55 bg-[#211711] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] wood-scroll">
        {/* Recovery Code Picture Card (mandatory right after creating account) */}
        {pendingRecoveryCard ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#f0c265]">
              <KeyRound className="w-5 h-5" />
              <h2 className="font-display text-xl font-bold text-[#f7ebd4]">Save Your Recovery Code</h2>
            </div>

            <div className="rounded-2xl border-2 border-[#e2a944] bg-gradient-to-br from-[#2b1d13] to-[#160f0a] p-4 space-y-3 shadow-xl">
              <div className="flex items-center justify-between text-xs text-[#cbb99b]">
                <span>Ruler: <strong className="text-[#f7ebd4]">{pendingRecoveryCard.username}</strong></span>
                <span className="uppercase tracking-wider text-[10px] text-[#f0c265]">Shown Once</span>
              </div>

              <div className="p-3 rounded-xl bg-[#110b07] border border-[#d4a145]/45 text-center font-mono text-lg sm:text-xl font-bold tracking-widest text-[#ffe59e] select-all">
                {pendingRecoveryCard.code}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(pendingRecoveryCard.code);
                    setCopiedCode(true);
                    window.setTimeout(() => setCopiedCode(false), 2000);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#33241b] hover:bg-[#463125] border border-[#d4a145]/40 text-xs font-bold text-[#f4ebd9] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-[#8ce072]" /> : <Copy className="w-3.5 h-3.5 text-[#f0c265]" />}
                  {copiedCode ? 'Copied Code!' : 'Copy Code'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadRecoveryCardPng(pendingRecoveryCard.username, pendingRecoveryCard.code)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#2a3b4a] hover:bg-[#364d61] border border-[#64b5f6]/45 text-xs font-bold text-[#dff4ff] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Save Card (PNG)
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-[#3d1c16] border border-[#e05a47]/50 text-xs text-[#ffd8d1] font-semibold">
                Without this code or your password we cannot recover your world.
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#18110c] border border-[#d4a145]/30 text-xs text-[#f4ebd9] cursor-pointer">
              <input
                type="checkbox"
                checked={savedCodeConfirmed}
                onChange={(e) => setSavedCodeConfirmed(e.target.checked)}
              />
              <span className="font-semibold">I saved it</span>
            </label>

            <button
              type="button"
              disabled={!savedCodeConfirmed}
              onClick={() => {
                setPendingRecoveryCard(null);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-bold text-[#1c130d] cursor-pointer"
            >
              Continue to Emberthrone
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-[#f4ebd9]">
                {isSignedIn ? 'Account & Cloud Save' : 'Sign In with Name & Password'}
              </h2>
              <button
                type="button"
                aria-label="Close Account Modal"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[#33241b] text-[#e6d5b8] hover:bg-[#4a3527] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isFirebaseConfigured ? (
              <div className="p-4 rounded-xl border border-[#d4a145]/30 bg-[#1a120d] text-sm text-[#e6d5b8] space-y-2">
                <div className="font-bold text-[#f0c265]">Unavailable offline — Playing Casually</div>
                <p className="text-xs text-[#cbb99b]">
                  Cloud services are unavailable in this offline environment. Your worlds are automatically saved locally
                  in browser storage and IndexedDB, and can be exported anytime.
                </p>
              </div>
            ) : isSignedIn && publicProfile ? (
              <div className="space-y-4">
                {hasLocalGuestProgress && (
                  <div className="p-3 rounded-xl border border-[#e2a944]/50 bg-[#2e2012] flex items-center justify-between gap-3">
                    <div className="text-xs text-[#f7ebd4]">
                      Local casual saves found on this device. Move them into your cloud account?
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onMigrateGuestProgress()}
                      className="px-3 py-1.5 rounded-lg bg-[#e2a944] text-[#1c130d] text-xs font-bold cursor-pointer shrink-0"
                    >
                      Move to Account
                    </button>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Unique Ruler Name</label>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Profile Visibility</label>
                    <select
                      value={editVisibility}
                      onChange={(e) => setEditVisibility(e.target.value as PublicProfile['profileVisibility'])}
                      className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                    >
                      <option value="public">Public</option>
                      <option value="friends">Friends Only</option>
                      <option value="private">Private</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">Ruler Bio</label>
                  <textarea
                    rows={2}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#cbb99b] mb-1">
                    Optional recovery email (optional — private only, never displayed)
                  </label>
                  <input
                    type="email"
                    placeholder="Optional (leave blank if you prefer)"
                    value={editRecoveryEmail}
                    onChange={(e) => setEditRecoveryEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Friend Requests</label>
                    <select
                      value={editFriendMode}
                      onChange={(e) => setEditFriendMode(e.target.value as PublicProfile['friendRequestsMode'])}
                      className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                    >
                      <option value="everyone">Anyone can send</option>
                      <option value="none">Block requests</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#cbb99b] mb-1">Default Spectating</label>
                    <select
                      value={editSpectate}
                      onChange={(e) => setEditSpectate(e.target.value as WorldPermissionId)}
                      className="w-full px-3 py-2 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                    >
                      <option value="private">Private (Off)</option>
                      <option value="friends">Friends</option>
                      <option value="group">Group</option>
                      <option value="invite">Ask / Invite</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#e6d5b8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editHideOnline}
                    onChange={(e) => setEditHideOnline(e.target.checked)}
                  />
                  <span>Appear offline (hide online status)</span>
                </label>

                {publicProfile.ageGroup === 'under13' && (
                  <div className="p-2.5 rounded-xl bg-[#1a2b22] border border-[#45b87c]/40 text-xs text-[#b9f2cf] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Junior Account Safety: Chat is locked to safe quick-chat phrases only.</span>
                  </div>
                )}

                {errorMsg && <p className="text-xs text-[#ff8770]">{errorMsg}</p>}
                {statusMsg && (
                  <p className="text-xs text-[#9df29d] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {statusMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#d4a145]/25">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => auth && signOut(auth)}
                      className="px-3.5 py-2 rounded-lg bg-[#33241b] hover:bg-[#463125] text-xs font-semibold text-[#f4ebd9] flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="px-3.5 py-2 rounded-lg bg-[#4d1e18] hover:bg-[#66271f] text-xs font-semibold text-[#ffd8d1] flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Account
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDeleteAccount}
                        className="px-3.5 py-2 rounded-lg bg-[#c93f32] text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Confirm Permanent Delete
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveProfile}
                    className="px-4 py-2 rounded-lg bg-[#e2a944] hover:bg-[#f0be5e] text-xs font-bold text-[#1c130d] cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-[#cbb99b]">
                  No email, no phone number, and no Google login required. Pick a Ruler Name and Password to save your
                  realm across devices forever.
                </p>

                <div className="flex gap-1.5 p-1 rounded-xl bg-[#160f0b] border border-[#d4a145]/25">
                  {(['signin', 'signup', 'forgot'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setTab(t);
                        setErrorMsg(null);
                        setStatusMsg(null);
                        setRecoverySnapshotJson(null);
                      }}
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        tab === t ? 'bg-[#e2a944] text-[#1c130d]' : 'text-[#e6d5b8] hover:bg-[#2b1e16]'
                      }`}
                    >
                      {t === 'signin' ? 'Sign In' : t === 'signup' ? 'Create Account' : 'Forgot Password'}
                    </button>
                  ))}
                </div>

                {tab === 'signin' && (
                  <form onSubmit={handleSignIn} className="space-y-3">
                    <div>
                      <label className="block text-xs text-[#cbb99b] mb-1">Ruler Name</label>
                      <input
                        type="text"
                        required
                        autoComplete="username"
                        placeholder="Letters, numbers, or _"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[#cbb99b] mb-1">Password</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          placeholder="Enter password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-3 py-2.5 pr-10 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#cbb99b] hover:text-[#f7ebd4] cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#e6d5b8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={staySignedIn}
                        onChange={(e) => setStaySignedIn(e.target.checked)}
                      />
                      <span>Stay signed in on this device</span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-sm font-bold text-[#1c130d] cursor-pointer"
                    >
                      {busy ? 'Signing in...' : 'Sign In'}
                    </button>
                  </form>
                )}

                {tab === 'signup' && (
                  <form onSubmit={handleSignUp} className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs text-[#cbb99b]">Unique Ruler Name (3–20 letters, numbers, or _)</label>
                        {nameAvailability.state !== 'idle' && (
                          <span
                            className={`text-[11px] font-semibold ${
                              nameAvailability.state === 'available'
                                ? 'text-[#8ce072]'
                                : nameAvailability.state === 'checking'
                                  ? 'text-[#f0c265]'
                                  : 'text-[#ff8770]'
                            }`}
                          >
                            {nameAvailability.message}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        required
                        autoComplete="username"
                        placeholder="e.g. Sunblade_9"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs text-[#cbb99b]">Password (minimum 8 characters)</label>
                        {password.length > 0 && (
                          <span className="text-[11px] font-semibold text-[#f0c265]">{strength.label}</span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          placeholder="At least 8 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-3 py-2.5 pr-10 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#cbb99b] hover:text-[#f7ebd4] cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-1 mt-1.5">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`h-1.5 rounded-full transition-colors ${
                              strength.score >= bar ? strengthColors[strength.score] : 'bg-[#2e2018]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#cbb99b] mb-1">Age Range (chat safety)</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { id: 'under13', label: 'Under 13' },
                          { id: '13_17', label: '13 to 17' },
                          { id: '18_plus', label: '18 Plus' },
                        ] as const).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAgeGroup(opt.id)}
                            className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                              ageGroup === opt.id
                                ? 'bg-[#e2a944] text-[#1c130d] border-[#e2a944]'
                                : 'bg-[#140d09] text-[#e6d5b8] border-[#d4a145]/25'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#e6d5b8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={staySignedIn}
                        onChange={(e) => setStaySignedIn(e.target.checked)}
                      />
                      <span>Stay signed in on this device</span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy || nameAvailability.state === 'taken' || nameAvailability.state === 'invalid'}
                      className="w-full py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] disabled:opacity-50 text-sm font-bold text-[#1c130d] cursor-pointer"
                    >
                      {busy ? 'Creating Account...' : 'Create Account & Get Recovery Code'}
                    </button>
                  </form>
                )}

                {tab === 'forgot' && (
                  <form onSubmit={handleForgotPassword} className="space-y-3">
                    <div>
                      <label className="block text-xs text-[#cbb99b] mb-1">Ruler Name</label>
                      <input
                        type="text"
                        required
                        placeholder="Your Ruler Name"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#cbb99b] mb-1">
                        16-Character Recovery Code (XXXX-XXXX-XXXX-XXXX)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="ABCD-EFGH-JKLM-NPQR"
                        value={recoveryInput}
                        onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm font-mono text-[#ffe59e]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs text-[#cbb99b]">New Password (8+ characters)</label>
                        {newPassword.length > 0 && (
                          <span className="text-[11px] font-semibold text-[#f0c265]">{strength.label}</span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          placeholder="Choose a new password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-3 py-2.5 pr-10 rounded-lg bg-[#140d09] border border-[#d4a145]/30 text-sm text-[#f4ebd9]"
                        />
                        <button
                          type="button"
                          aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowNewPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#cbb99b] hover:text-[#f7ebd4] cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 rounded-xl bg-[#e2a944] hover:bg-[#f0be5e] text-sm font-bold text-[#1c130d] cursor-pointer"
                    >
                      {busy ? 'Verifying...' : 'Recover Account'}
                    </button>

                    {recoverySnapshotJson && (
                      <button
                        type="button"
                        onClick={() => {
                          const blob = new Blob([recoverySnapshotJson], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `emberthrone-recovered-${username.toLowerCase() || 'world'}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="w-full py-2 rounded-xl bg-[#2a455a] hover:bg-[#375a75] text-xs font-bold text-[#dff4ff] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Download Verified World Backup (.json)
                      </button>
                    )}
                  </form>
                )}

                {errorMsg && <p className="text-xs text-[#ff8770]">{errorMsg}</p>}
                {statusMsg && <p className="text-xs text-[#9df29d]">{statusMsg}</p>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
