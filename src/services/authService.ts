import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { CONSTRAINTS } from '../domain/constraints';
import { sanitizeDisplayName } from '../domain/boardLogic';
import { requireAuth, requireDb, googleProvider, handleFirestoreError, OperationType } from './firebase';

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(requireAuth(), googleProvider);
  await upsertPrivateProfile(credential.user);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(requireAuth());
}

export async function upsertPrivateProfile(user: User): Promise<void> {
  const path = `users/${user.uid}/private/profile`;
  const ref = doc(requireDb(), 'users', user.uid, 'private', 'profile');
  const displayName = sanitizeDisplayName(user.displayName, user.email?.split('@')[0] ?? 'Team Member');
  const email = (user.email ?? '').slice(0, CONSTRAINTS.EMAIL_MAX);
  const photoURL = (user.photoURL ?? '').slice(0, CONSTRAINTS.PHOTO_URL_MAX);

  if (email.length < CONSTRAINTS.EMAIL_MIN) {
    return;
  }

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email,
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
