'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { auth } from '@/lib/firebase'
import styles from './AdminGate.module.scss'

type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'unauthorized'
  | 'authorized'
  | 'error'

// Firebase answers a wrong password and an unknown email the same way, so
// one message covers both. Anything unlisted shows its code.
const loginErrorMessage = (err: unknown): string => {
  const code = err instanceof FirebaseError ? err.code : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Wrong email or password.'
    case 'auth/invalid-email':
      return "That isn't a valid email address."
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a few minutes, or reset the password in the Firebase console.'
    case 'auth/user-disabled':
      return 'This account is turned off in the Firebase console.'
    case 'auth/network-request-failed':
      return "Couldn't reach Firebase. Check the connection and try again."
  }
  if (code.includes('referer') || code.includes('api-key')) {
    return "The Firebase key doesn't allow this site's address. Add it to the key's website list in Google Cloud Console."
  }
  return code ? `Login failed (${code}).` : 'Login failed.'
}

export const logout = () => {
  signOut(auth)
}

const AdminGate = ({ children }: { children: React.ReactNode }) => {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const verifyAdmin = useCallback(async (user: User | null) => {
    if (!user) {
      setStatus('unauthenticated')
      return
    }
    // Force-refresh so a freshly-granted custom claim is visible without
    // requiring the user to sign out and back in.
    try {
      const token = await user.getIdTokenResult(true)
      setStatus(token.claims.admin === true ? 'authorized' : 'unauthorized')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, verifyAdmin)
    return unsubscribe
  }, [verifyAdmin])

  const handleLogin = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (err) {
      setError(loginErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetry = () => {
    verifyAdmin(auth.currentUser)
  }

  if (status === 'loading') return null

  if (status === 'authorized') return <>{children}</>

  const canSubmit = email.length > 0 && password.length > 0 && !submitting

  return (
    <div className={styles.adminGate}>
      <div className={styles.loginBox}>
        <h1>Admin Login</h1>
        <label htmlFor='admin-email' className='visually-hidden'>
          Email
        </label>
        <input
          id='admin-email'
          type='email'
          placeholder='email'
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete='email'
        />
        <label htmlFor='admin-password' className='visually-hidden'>
          Password
        </label>
        <input
          id='admin-password'
          type='password'
          placeholder='password'
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete='current-password'
          onKeyDown={e => {
            if (e.key === 'Enter' && canSubmit) handleLogin()
          }}
        />
        <button onClick={handleLogin} disabled={!canSubmit}>
          {submitting ? 'Logging in…' : 'Login'}
        </button>
        <div role='alert' aria-live='polite' className={styles.message}>
          {error && <p>{error}</p>}
          {status === 'unauthorized' && (
            <p>
              This account is not authorized.{' '}
              <button onClick={logout}>Sign out</button>
            </p>
          )}
          {status === 'error' && (
            <p>
              Could not verify admin access.{' '}
              <button onClick={handleRetry}>Retry</button>{' '}
              <button onClick={logout}>Sign out</button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminGate
