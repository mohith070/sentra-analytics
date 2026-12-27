import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

export const firebaseConfigured = Object.values(firebaseConfig).every(Boolean)

const firebaseApp = firebaseConfigured
  ? getApps().length ? getApp() : initializeApp(firebaseConfig)
  : null

export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null

export async function signInWithGoogle() {
  if (!firebaseAuth) throw new Error('Google sign-in is not configured yet. Add the Firebase web config to .env.')
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  return signInWithPopup(firebaseAuth, provider)
}

export async function signInWithEmail(email: string, password: string) {
  if (!firebaseAuth) throw new Error('Email sign-in is not configured yet. Add the Firebase web config to .env.')
  return signInWithEmailAndPassword(firebaseAuth, email, password)
}

export async function createEmailAccount(email: string, password: string, username: string) {
  if (!firebaseAuth) throw new Error('Account creation is not configured yet. Add the Firebase web config to .env.')
  const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password)
  await updateProfile(credential.user, { displayName: username.trim() })
  return credential
}

export async function signInAsGuest() {
  if (!firebaseAuth) throw new Error('Firebase is not configured.')
  return signInAnonymously(firebaseAuth)
}

export async function signOutUser() {
  if (!firebaseAuth) return
  await signOut(firebaseAuth)
}
