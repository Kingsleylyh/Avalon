import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from './firebase';

// Firebase accounts need an email, so each username gets a placeholder one that can never receive mail.
// URL parsing turns any script into plain ASCII (加拉哈德 -> xn--yfr03c65q15c) and ignores upper/lower case.
export const validName = (name) => /^[\p{L}\p{M}\p{N}]{2,12}$/u.test(name);

export function usernameToEmail(username) {
  if (!validName(username)) return null;
  try {
    return `${new URL(`http://${username}.avalon.debate`).hostname.split('.')[0]}@avalon.debate`;
  } catch {
    return null;
  }
}

const MESSAGES = {
  'auth/invalid-credential':      'wrongLogin',
  'auth/wrong-password':          'wrongLogin',
  'auth/user-not-found':          'wrongLogin',
  'auth/email-already-in-use':    'usernameTaken',
  'auth/weak-password':           'passwordShort',
  'auth/too-many-requests':       'tooManyTries',
  'auth/network-request-failed':  'noConnection',
  'auth/configuration-not-found': 'authOff',
  'auth/operation-not-allowed':   'authOff',
  'auth/admin-restricted-operation': 'signupsClosed',
};

// Resolves to { user } or { error: translation key }
export async function enterWithPassword(username, password, isNew) {
  const email = usernameToEmail(username);
  if (!email) return { error: 'usernameInvalid' };
  if (password.length < 6) return { error: 'passwordShort' };
  try {
    const { user } = await (isNew ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email, password);
    // Also repairs an account whose sign-up was cut off before the name was saved
    if (!user.displayName) await updateProfile(user, { displayName: username });
    return { user: toPlayer(user) };
  } catch (e) {
    console.error(e);
    return { error: MESSAGES[e.code] || 'authFailed' };
  }
}

// The avatar lives in the account's photo URL; only our own pictures are accepted
const avatarOf = (url) => {
  try {
    const path = new URL(url).pathname;
    if (/^\/avatars\/\d+\.png$/.test(path)) return path;
  } catch { /* no photo yet */ }
  return '/avatars/Avatar.png';
};

export const toPlayer = (user) => (user?.displayName ? { uid: user.uid, name: user.displayName, avatar: avatarOf(user.photoURL) } : null);
