import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/api/supabase'
import type { User, Session } from '@supabase/supabase-js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const session = ref<Session | null>(null)
  const loading = ref(true)
  const error = ref<string | null>(null)
  let initializePromise: Promise<void> | null = null
  let authListenerRegistered = false

  const clearError = () => {
    error.value = null
  }

  const initialize = () => {
    if (initializePromise) return initializePromise

    initializePromise = (async () => {
      loading.value = true
      error.value = null

      // 監聽狀態變更 (優先綁定，確保不會遺漏，且重試時不重複註冊)
      if (!authListenerRegistered) {
        supabase.auth.onAuthStateChange((_event, newSession) => {
          session.value = newSession
          user.value = newSession?.user ?? null
          loading.value = false
        })
        authListenerRegistered = true
      }

      // 獲取初始 session
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError

      session.value = data.session
      user.value = data.session?.user ?? null
      loading.value = false
    })().catch((err) => {
      initializePromise = null
      loading.value = false
      error.value = '驗證狀態初始化失敗，請重新整理或再次登入'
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
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) {
      error.value = '登出失敗，請再試一次'
      throw signOutError
    }
    user.value = null
    session.value = null
  }

  return {
    user,
    session,
    loading,
    error,
    clearError,
    initialize,
    signInWithGoogle,
    signOut,
  }
})
