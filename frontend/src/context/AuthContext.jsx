import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../config/firebase';

const AuthContext = createContext(null);
const LOCAL_USER_KEY = 'bkc_demo_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      try {
        const saved = localStorage.getItem(LOCAL_USER_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setUser(parsed);
          setProfile(parsed);
        }
      } catch {
        // ignore
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser && db) {
        try {
          const ref = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(ref);
          if (snap.exists()) {
            setProfile({ uid: fbUser.uid, ...snap.data() });
          } else {
            const newProfile = {
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || 'Customer',
              photoURL: fbUser.photoURL || '',
              phone: '',
              role: 'customer',
              addresses: [],
              wishlist: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(ref, newProfile);
            setProfile({
              ...newProfile,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        } catch (err) {
          console.error('Error loading user profile:', err);
          setProfile({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName || 'Customer',
            role: 'customer',
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function signIn(email, password) {
    if (!isFirebaseConfigured || !auth) {
      const isAdminEmail = email.toLowerCase().includes('admin') || email.toLowerCase() === 'sheilah@blackmankidscollection.com';
      const demo = {
        uid: isAdminEmail ? 'demo-admin' : `demo-${Date.now()}`,
        email,
        displayName: isAdminEmail ? 'Sheilah Price (Admin)' : email.split('@')[0],
        phone: '0789111565',
        role: isAdminEmail ? 'admin' : 'customer',
        addresses: [
          {
            id: 'addr-1',
            label: 'Home — Kabalagala',
            recipient: isAdminEmail ? 'Sheilah Price' : email.split('@')[0],
            phone: '0789111565',
            zone: 'Kampala Central & Suburbs',
            details: 'Near KingsGate Mall, Kabalagala, Kampala',
          },
        ],
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(demo));
      setUser(demo);
      setProfile(demo);
      return demo;
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }

  async function signUp({ name, email, password, phone }) {
    if (!isFirebaseConfigured || !auth) {
      const demo = {
        uid: `demo-${Date.now()}`,
        email,
        displayName: name,
        phone: phone || '',
        role: 'customer',
        addresses: [],
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(demo));
      setUser(demo);
      setProfile(demo);
      return demo;
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    if (db) {
      const firestoreProfile = {
        uid: cred.user.uid,
        email,
        displayName: name || 'Customer',
        photoURL: '',
        phone: phone || '',
        role: 'customer',
        addresses: [],
        wishlist: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), firestoreProfile);
      setProfile({
        ...firestoreProfile,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    return cred.user;
  }

  async function signInWithGoogle() {
    if (!isFirebaseConfigured || !auth) {
      const demo = {
        uid: 'demo-google-user',
        email: 'parent@blackmankidscollection.com',
        displayName: 'Google Demo Parent',
        phone: '',
        role: 'customer',
        addresses: [],
      };
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(demo));
      setUser(demo);
      setProfile(demo);
      return demo;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  }

  async function resetPassword(email) {
    if (!isFirebaseConfigured || !auth) {
      return { ok: true, demo: true };
    }
    await sendPasswordResetEmail(auth, email);
    return { ok: true };
  }

  async function logout() {
    if (!isFirebaseConfigured || !auth) {
      localStorage.removeItem(LOCAL_USER_KEY);
      setUser(null);
      setProfile(null);
      return;
    }
    await signOut(auth);
  }

  async function updateUserProfile(updates) {
    const next = { ...profile, ...updates, updatedAt: new Date().toISOString() };
    setProfile(next);
    if (!isFirebaseConfigured || !db || !user?.uid) {
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(next));
      return;
    }
    const safeUpdates = { ...updates, updatedAt: serverTimestamp() };
    delete safeUpdates.role; // Never allow client self-promotion
    await updateDoc(doc(db, 'users', user.uid), safeUpdates);
  }

  const ADMIN_EMAILS = ['admin@blackmankidscollection.com', 'sheilah@blackmankidscollection.com'];
  const isAdmin =
    profile?.role === 'admin' ||
    ADMIN_EMAILS.includes(String(user?.email || '').toLowerCase());

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isFirebaseConfigured,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        logout,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
