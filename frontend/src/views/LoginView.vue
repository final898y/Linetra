<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const isProcessing = ref(false)

const extractOAuthError = (search: string, hash: string): string | null => {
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

const localError = ref<string | null>(
  extractOAuthError(window.location.search, window.location.hash)
)

const displayError = computed(() => localError.value || authStore.error)

const handleLogin = async () => {
  localError.value = null
  authStore.clearError()
  isProcessing.value = true // 鎖定按鈕
  try {
    await authStore.signInWithGoogle()
  } catch (error) {
    isProcessing.value = false // 失敗才解鎖
    localError.value = authStore.error || '登入失敗，請再試一次'
    console.error('Login failed:', error)
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-cream-bg px-6">
    <div class="max-w-md w-full text-center">
      <!-- Added Logo -->
      <img src="/logo.svg" alt="Linetra Logo" class="w-24 h-24 mx-auto mb-8" />

      <h1 class="text-4xl font-extrabold tracking-tight text-cream-text mb-4">LINETRA</h1>
      <p class="text-lg text-cream-muted mb-12">標準化 LINE 通報格式，讓行政追蹤變得簡單而優雅。</p>

      <div
        v-if="displayError"
        role="alert"
        data-testid="login-error"
        class="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm font-medium text-rose-700"
      >
        {{ displayError }}
      </div>

      <button
        :disabled="isProcessing"
        @click="handleLogin"
        class="w-full flex items-center justify-center gap-3 bg-cream-text text-dark-text py-4 rounded-2xl font-bold text-lg hover:opacity-90 transition-all shadow-xl shadow-cream-text/10 disabled:opacity-70"
      >
        <svg v-if="!isProcessing" class="w-6 h-6" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="currentColor"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="currentColor"
            d="M5.84 14.09c-.22-.67-.35-1.39-.35-2.09s.13-1.42.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
          />
          <path
            fill="currentColor"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        {{ isProcessing ? '登入處理中...' : '以 Google 帳號登入' }}
      </button>

      <p class="mt-8 text-sm text-cream-muted italic">Design inspired by Throxy</p>
    </div>
  </div>
</template>
