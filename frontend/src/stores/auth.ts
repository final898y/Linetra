import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/api/supabase'
import type { User, Session } from '@supabase/supabase-js'
import { DEMO_GUEST_USER, isGuestModeStored, setGuestModeStored } from '@/mocks/demoData'

export const parseOAuthCallbackError = (search: string, hash: string): string | null => {
  const searchParams = new URLSearchParams(search)
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const errorCode = searchParams.get('error_code') || hashParams.get('error_code')
  const error = searchParams.get('error') || hashParams.get('error')
  const errorDescription =
    searchParams.get('error_description') || hashParams.get('error_description') || ''

  if (errorDescription.includes('此帳號不在允許登入名單內')) {
    return '登入失敗：此帳號不在允許登入名單內'
  }

  if (
    errorCode === 'signup_disabled' ||
    errorDescription.toLowerCase().includes('signups not allowed')
  ) {
    return '目前僅限授權帳號登入，尚未開放新帳號註冊'
  }

  if (!error && !errorCode) return null
  if (error === 'access_denied') {
    return '登入失敗：Google 授權未完成，請再試一次'
  }
  return '登入失敗：Google 授權失敗，請再試一次'
}

// 在 Supabase SDK 清除 URL hash 或路由重導至 /login 前，先同步擷取 OAuth 回調錯誤
let pendingInitialOAuthError: string | null =
  typeof window !== 'undefined'
    ? parseOAuthCallbackError(window.location.search, window.location.hash)
    : null

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const session = ref<Session | null>(null)
  const isGuest = ref(false)
  const loading = ref(true)
  const error = ref<string | null>(null)
  let initializePromise: Promise<void> | null = null
  let authListenerRegistered = false

  const clearError = () => {
    error.value = null
  }

  const enterGuestMode = () => {
    error.value = null
    session.value = null
    user.value = DEMO_GUEST_USER
    isGuest.value = true
    loading.value = false
    setGuestModeStored(true)
  }

  const exitGuestMode = () => {
    isGuest.value = false
    setGuestModeStored(false)
    if (!session.value) {
      user.value = null
    }
  }

  const initialize = () => {
    if (initializePromise) return initializePromise

    initializePromise = (async () => {
      loading.value = true
      const callbackError =
        pendingInitialOAuthError ||
        (typeof window !== 'undefined'
          ? parseOAuthCallbackError(window.location.search, window.location.hash)
          : null)
      pendingInitialOAuthError = null
      error.value = callbackError

      // 監聽狀態變更 (優先綁定，確保不會遺漏，且重試時不重複註冊)
      if (!authListenerRegistered) {
        supabase.auth.onAuthStateChange((_event, newSession) => {
          session.value = newSession
          if (newSession) {
            isGuest.value = false
            setGuestModeStored(false)
            user.value = newSession.user
            error.value = null
          } else if (!isGuest.value) {
            user.value = null
          }
          loading.value = false
        })
        authListenerRegistered = true
      }

      // 獲取初始 session
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError

      if (data.session) {
        isGuest.value = false
        setGuestModeStored(false)
        session.value = data.session
        user.value = data.session.user
        error.value = null
      } else if (!callbackError && isGuestModeStored()) {
        session.value = null
        isGuest.value = true
        user.value = DEMO_GUEST_USER
      } else {
        isGuest.value = false
        session.value = null
        user.value = null
      }
      loading.value = false
    })().catch((err) => {
      initializePromise = null
      loading.value = false
      error.value = error.value || '驗證狀態初始化失敗，請重新整理或再次登入'
      throw err
    })

    return initializePromise
  }

  const signInWithGoogle = async () => {
    error.value = null
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
    if (signInError) {
      error.value = '登入失敗，請再試一次'
      throw signInError
    }
  }

  const signOut = async () => {
    error.value = null
    if (isGuest.value && !session.value) {
      exitGuestMode()
      return
    }
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) {
      error.value = '登出失敗，請再試一次'
      throw signOutError
    }
    isGuest.value = false
    setGuestModeStored(false)
    user.value = null
    session.value = null
  }

  return {
    user,
    session,
    isGuest,
    loading,
    error,
    clearError,
    enterGuestMode,
    exitGuestMode,
    initialize,
    signInWithGoogle,
    signOut,
  }
})
