<template>
  <div class="auth-wrapper full-width">
    <!-- Segmented Tab Switcher -->
    <q-tabs
      v-model="tab"
      dense
      no-caps
      class="auth-tabs text-grey-4 rounded-borders bg-slate-800 q-pa-xs q-mb-lg"
      active-color="white"
      active-bg-color="primary"
      indicator-color="transparent"
      align="justify"
    >
      <q-tab name="login" label="Sign In" class="tab-pill" />
      <q-tab name="register" label="Create Account" class="tab-pill" />
    </q-tabs>

    <q-tab-panels v-model="tab" animated class="bg-transparent text-white">
      <!-- LOGIN PANEL -->
      <q-tab-panel name="login" class="q-pa-none">
        <div class="text-h5 text-weight-bold text-white q-mb-xs"
          >Welcome back</div
        >
        <div class="text-caption text-grey-4 q-mb-lg">
          Please enter your credentials to access your account.
        </div>

        <q-form @submit.prevent="handleLogin" class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Username</div
            >
            <q-input
              v-model="loginForm.email"
              dark
              outlined
              dense
              type="text"
              placeholder="name@company.com"
              lazy-rules
              :rules="[val => !!val || 'Email is required']"
              class="custom-field"
            >
              <template v-slot:prepend>
                <q-icon name="mail_outline" size="18px" color="grey-5" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="flex justify-between items-center q-mb-xs">
              <span class="text-caption text-weight-medium text-grey-3"
                >Password</span
              >
              <a
                href="#"
                class="text-caption text-primary text-none hover-underline"
                >Forgot password?</a
              >
            </div>
            <q-input
              v-model="loginForm.password"
              dark
              outlined
              dense
              :type="showPassword ? 'text' : 'password'"
              placeholder="••••••••"
              lazy-rules
              :rules="[val => !!val || 'Password is required']"
              class="custom-field"
            >
              <template v-slot:prepend>
                <q-icon name="lock_open" size="18px" color="grey-5" />
              </template>
              <template v-slot:append>
                <q-icon
                  :name="showPassword ? 'visibility_off' : 'visibility'"
                  size="18px"
                  class="cursor-pointer text-grey-5 hover-white"
                  @click="showPassword = !showPassword"
                />
              </template>
            </q-input>
          </div>

          <q-btn
            label="Sign In"
            type="submit"
            color="primary"
            class="full-width text-weight-bold q-py-sm rounded-btn"
            unelevated
            :loading="loading"
          />

          <div class="row items-center q-my-md">
            <q-separator class="col bg-slate-700" />
            <span class="q-px-sm text-caption text-grey-5"
              >or continue with</span
            >
            <q-separator class="col bg-slate-700" />
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-btn
                outline
                dark
                no-caps
                class="full-width btn-social"
                icon="g_mobiledata"
                label="Google"
                :loading="oauthLoadingProvider === 'google'"
                :disable="loading || !!oauthLoadingProvider"
                @click="startSocialOAuth('google')"
              />
            </div>
            <div class="col-6">
              <q-btn
                outline
                dark
                no-caps
                class="full-width btn-social"
                icon="code"
                label="GitHub"
                :loading="oauthLoadingProvider === 'github'"
                :disable="loading || !!oauthLoadingProvider"
                @click="startSocialOAuth('github')"
              />
            </div>
            <div class="col-6">
              <q-btn
                outline
                dark
                no-caps
                class="full-width btn-social"
                icon="account_tree"
                label="GitLab"
                :loading="oauthLoadingProvider === 'gitlab'"
                :disable="loading || !!oauthLoadingProvider"
                @click="startSocialOAuth('gitlab')"
              />
            </div>
            <div class="col-6">
              <q-btn
                outline
                dark
                no-caps
                class="full-width btn-social"
                icon="token"
                label="Bitbucket"
                :loading="oauthLoadingProvider === 'bitbucket'"
                :disable="loading || !!oauthLoadingProvider"
                @click="startSocialOAuth('bitbucket')"
              />
            </div>
          </div>

          <div class="row justify-end q-mt-xs">
            <q-btn
              flat
              dense
              no-caps
              size="sm"
              color="grey-5"
              icon="settings"
              label="OAuth Client Settings"
              @click="openOAuthSettings()"
            />
          </div>
        </q-form>
      </q-tab-panel>

      <!-- REGISTER PANEL -->
      <q-tab-panel name="register" class="q-pa-none">
        <div class="text-h5 text-weight-bold text-white q-mb-xs"
          >Create account</div
        >
        <div class="text-caption text-grey-4 q-mb-lg">
          Start your 30-day free trial. No credit card required.
        </div>

        <q-form @submit.prevent="handleRegister" class="q-gutter-y-sm">
          <div>
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Full Name</div
            >
            <q-input
              v-model="registerForm.fullName"
              dark
              outlined
              dense
              placeholder="John Doe"
              lazy-rules
              :rules="[val => !!val || 'Full Name is required']"
              class="custom-field"
            >
              <template v-slot:prepend>
                <q-icon name="person_outline" size="18px" color="grey-5" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Email Address</div
            >
            <q-input
              v-model="registerForm.email"
              dark
              outlined
              dense
              type="email"
              placeholder="name@company.com"
              lazy-rules
              :rules="[val => !!val || 'Email is required']"
              class="custom-field"
            >
              <template v-slot:prepend>
                <q-icon name="mail_outline" size="18px" color="grey-5" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Password</div
            >
            <q-input
              v-model="registerForm.password"
              dark
              outlined
              dense
              :type="showPassword ? 'text' : 'password'"
              placeholder="At least 6 characters"
              lazy-rules
              :rules="[
                val => !!val || 'Password is required',
                val =>
                  val.length >= 6 || 'Password must be at least 6 characters'
              ]"
              class="custom-field"
            >
              <template v-slot:prepend>
                <q-icon name="lock_open" size="18px" color="grey-5" />
              </template>
            </q-input>
          </div>

          <div>
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Confirm Password</div
            >
            <q-input
              v-model="registerForm.confirmPassword"
              dark
              outlined
              dense
              :type="showPassword ? 'text' : 'password'"
              placeholder="Confirm password"
              lazy-rules
              :rules="[
                val => !!val || 'Confirming password is required',
                val => val === registerForm.password || 'Passwords do not match'
              ]"
              class="custom-field"
            >
              <template v-slot:prepend>
                <q-icon name="lock_open" size="18px" color="grey-5" />
              </template>
            </q-input>
          </div>

          <q-btn
            label="Create Account"
            type="submit"
            color="primary"
            class="full-width text-weight-bold q-py-sm rounded-btn q-mt-md"
            unelevated
            :loading="loading"
          />
        </q-form>
      </q-tab-panel>
    </q-tab-panels>

    <!-- OAuth Client Settings Dialog -->
    <q-dialog v-model="showOAuthSettings" persistent>
      <q-card
        class="text-white"
        style="
          width: min(460px, 94vw);
          background: #0f172a;
          border: 1px solid rgba(255, 255, 255, 0.12);
        "
      >
        <q-card-section class="row items-center justify-between q-pb-sm">
          <div>
            <div class="text-subtitle1 text-weight-bold">
              OAuth Client Configuration
            </div>
            <div class="text-caption text-grey-4">
              Optional when your backend already configures OAuth providers.
            </div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-separator dark />

        <q-card-section class="q-gutter-y-sm">
          <q-input
            dark
            outlined
            dense
            readonly
            :model-value="oauthRedirectUri"
            label="Redirect / Callback URI"
            hint="Register this URL in Google Cloud Console, GitHub, GitLab, or Bitbucket."
          >
            <template #append>
              <q-btn
                flat
                round
                dense
                icon="content_copy"
                aria-label="Copy redirect URI"
                @click="copyRedirectUri"
              />
            </template>
          </q-input>

          <q-select
            v-model="oauthFlowMode"
            :options="[
              { label: 'Authorization Code (Backend Callback)', value: 'code' },
              {
                label: 'Browser Token / ID Token (Google, GitLab, Bitbucket)',
                value: 'token'
              }
            ]"
            dark
            outlined
            dense
            emit-value
            map-options
            label="OAuth Flow Mode"
          />

          <q-input
            v-model="oauthClientIds.google"
            dark
            outlined
            dense
            label="Google OAuth Client ID"
            placeholder="1234567890-abc.apps.googleusercontent.com"
          />

          <q-input
            v-model="oauthClientIds.github"
            dark
            outlined
            dense
            label="GitHub OAuth Client ID"
            placeholder="Ov23li..."
          />

          <q-input
            v-model="oauthClientIds.gitlab"
            dark
            outlined
            dense
            label="GitLab Application ID"
          />

          <q-input
            v-model="oauthClientIds.bitbucket"
            dark
            outlined
            dense
            label="Bitbucket OAuth Consumer Key"
          />
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn flat label="Cancel" color="grey-4" no-caps v-close-popup />
          <q-btn
            unelevated
            color="primary"
            label="Save"
            no-caps
            @click="saveOAuthSettings(true)"
          />
          <q-btn
            v-if="pendingOAuthProvider"
            unelevated
            color="positive"
            :label="`Continue with ${oauthProviderLabel(pendingOAuthProvider)}`"
            no-caps
            @click="continuePendingOAuth"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { api } from '@/boot/axios'
import { useRouter } from 'vue-router'
import { Notify, copyToClipboard } from 'quasar'

import { getUserRole, parseJwt } from '../utils/auth'
const userRole = ref('')

const router = useRouter()

const tab = ref('login')
const showPassword = ref(false)
const loading = ref(false)
const oauthLoadingProvider = ref('')
const showOAuthSettings = ref(false)
const pendingOAuthProvider = ref('')

const OAUTH_SETTINGS_STORAGE_KEY = 'app_social_oauth_settings'
const OAUTH_PENDING_STORAGE_KEY = 'app_social_oauth_pending'

const oauthFlowMode = ref('code')
const oauthClientIds = reactive({
  google: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  github: import.meta.env.VITE_GITHUB_CLIENT_ID || '',
  gitlab: import.meta.env.VITE_GITLAB_CLIENT_ID || '',
  bitbucket: import.meta.env.VITE_BITBUCKET_CLIENT_ID || ''
})

const oauthRedirectUri = computed(() => {
  if (typeof window === 'undefined') return ''
  return `${window.location.origin}/`
})

const oauthProviderLabel = provider =>
  ({
    google: 'Google',
    github: 'GitHub',
    gitlab: 'GitLab',
    bitbucket: 'Bitbucket'
  })[provider] || provider

const loadOAuthSettings = () => {
  try {
    const raw = localStorage.getItem(OAUTH_SETTINGS_STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (saved.flowMode === 'code' || saved.flowMode === 'token') {
      oauthFlowMode.value = saved.flowMode
    }
    if (saved.clientIds) {
      for (const key of ['google', 'github', 'gitlab', 'bitbucket']) {
        if (saved.clientIds[key]) oauthClientIds[key] = saved.clientIds[key]
      }
    }
  } catch {
    // Ignore corrupted storage
  }
}

const saveOAuthSettings = (closeDialog = false) => {
  try {
    localStorage.setItem(
      OAUTH_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        flowMode: oauthFlowMode.value,
        clientIds: {
          google: oauthClientIds.google.trim(),
          github: oauthClientIds.github.trim(),
          gitlab: oauthClientIds.gitlab.trim(),
          bitbucket: oauthClientIds.bitbucket.trim()
        }
      })
    )
    if (closeDialog) {
      showOAuthSettings.value = false
      Notify.create({
        type: 'positive',
        message: 'OAuth client settings saved.',
        position: 'top'
      })
    }
  } catch {
    // Ignore storage errors
  }
}

const openOAuthSettings = (provider = '') => {
  pendingOAuthProvider.value = provider
  showOAuthSettings.value = true
}

const copyRedirectUri = () => {
  copyToClipboard(oauthRedirectUri.value)
    .then(() =>
      Notify.create({
        type: 'positive',
        message: 'Redirect URI copied to clipboard.',
        position: 'top'
      })
    )
    .catch(() =>
      Notify.create({
        type: 'negative',
        message: 'Failed to copy redirect URI.',
        position: 'top'
      })
    )
}

const generateOAuthState = () => {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const persistAuthenticatedSession = (data, fallbackRole = null) => {
  const token = data?.token || data?.accessToken || data?.jwt
  if (!token) {
    throw new Error(
      data?.message || 'OAuth login did not return a session token.'
    )
  }

  localStorage.setItem('token', token)
  const decoded = parseJwt(token)
  const resolvedUserId =
    data?.userId || data?.user?.id || decoded?.userId || decoded?.id
  if (resolvedUserId != null) {
    localStorage.setItem('userId', String(resolvedUserId))
  }

  userRole.value =
    getUserRole() || fallbackRole || data?.role || data?.user?.role || ''
  if (userRole.value) {
    localStorage.setItem('role', userRole.value)
  }
}

const buildSocialAuthorizeUrl = (provider, clientId, state, nonce) => {
  const redirectUri = oauthRedirectUri.value
  const useImplicit = oauthFlowMode.value === 'token' && provider !== 'github'

  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: useImplicit ? 'token id_token' : 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account'
    })
    if (useImplicit) {
      params.set('nonce', nonce)
    } else {
      params.set('access_type', 'offline')
    }
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  }

  if (provider === 'github') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'read:user user:email',
      state
    })
    return `https://github.com/login/oauth/authorize?${params.toString()}`
  }

  if (provider === 'gitlab') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: useImplicit ? 'token' : 'code',
      scope: 'read_user email',
      state
    })
    return `https://gitlab.com/oauth/authorize?${params.toString()}`
  }

  if (provider === 'bitbucket') {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: useImplicit ? 'token' : 'code',
      state
    })
    return `https://bitbucket.org/site/oauth2/authorize?${params.toString()}`
  }

  return ''
}

const startSocialOAuth = async provider => {
  try {
    oauthLoadingProvider.value = provider
    saveOAuthSettings(false)
    const configuredClientId = oauthClientIds[provider]?.trim()

    if (!configuredClientId) {
      const apiBaseUrl = `${window.location.origin}/api/v1`
      const authorizeUrl = new URL(`${apiBaseUrl}/auth/oauth/authorize`)
      authorizeUrl.searchParams.set('provider', provider)
      authorizeUrl.searchParams.set('redirectUri', oauthRedirectUri.value)

      const probe = await fetch(authorizeUrl.toString(), {
        method: 'GET',
        redirect: 'manual'
      })

      if (
        probe.type === 'opaqueredirect' ||
        (probe.status >= 300 && probe.status < 400)
      ) {
        window.location.assign(authorizeUrl.toString())
        return
      }

      if (probe.ok) {
        const contentType = probe.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
          const data = await probe.json()
          const targetUrl = data?.url || data?.authorizeUrl || data?.redirectUrl
          if (targetUrl) {
            window.location.assign(targetUrl)
            return
          }
        }
        window.location.assign(authorizeUrl.toString())
        return
      }

      Notify.create({
        type: 'warning',
        message: `${oauthProviderLabel(provider)} backend OAuth returned ${probe.status}. Enter a Client ID in OAuth Client Settings or enable /api/v1/auth/oauth/authorize on the server.`,
        position: 'top',
        timeout: 6000
      })
      openOAuthSettings(provider)
      return
    }

    const state = generateOAuthState()
    const nonce = generateOAuthState()
    sessionStorage.setItem(
      OAUTH_PENDING_STORAGE_KEY,
      JSON.stringify({
        provider,
        state,
        nonce,
        clientId: configuredClientId,
        redirectUri: oauthRedirectUri.value,
        createdAt: Date.now()
      })
    )

    const authorizeUrl = buildSocialAuthorizeUrl(
      provider,
      configuredClientId,
      state,
      nonce
    )
    window.location.assign(authorizeUrl)
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.message ||
        `Could not start ${oauthProviderLabel(provider)} login.`,
      position: 'top'
    })
  } finally {
    oauthLoadingProvider.value = ''
  }
}

const continuePendingOAuth = () => {
  const provider = pendingOAuthProvider.value
  saveOAuthSettings(true)
  pendingOAuthProvider.value = ''
  if (provider) {
    startSocialOAuth(provider)
  }
}

const handleOAuthCallback = async () => {
  if (typeof window === 'undefined') return

  const queryParams = new URLSearchParams(window.location.search)
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  const hashParams = new URLSearchParams(hashRaw)

  const oauthError = queryParams.get('error') || hashParams.get('error')
  const oauthErrorDesc =
    queryParams.get('error_description') || hashParams.get('error_description')
  const directJwt = queryParams.get('token') || hashParams.get('token')
  const authCode = queryParams.get('code')
  const accessToken =
    hashParams.get('access_token') || queryParams.get('access_token')
  const idToken = hashParams.get('id_token') || queryParams.get('id_token')
  const returnedState = queryParams.get('state') || hashParams.get('state')

  if (!oauthError && !directJwt && !authCode && !accessToken && !idToken) {
    return
  }

  window.history.replaceState({}, document.title, window.location.pathname)

  const pendingRaw = sessionStorage.getItem(OAUTH_PENDING_STORAGE_KEY)
  sessionStorage.removeItem(OAUTH_PENDING_STORAGE_KEY)
  let pending = null
  if (pendingRaw) {
    try {
      pending = JSON.parse(pendingRaw)
    } catch {
      pending = null
    }
  }

  if (oauthError) {
    Notify.create({
      type: 'negative',
      message: oauthErrorDesc || `OAuth sign-in failed: ${oauthError}`,
      position: 'top'
    })
    return
  }

  if (pending?.state && returnedState && pending.state !== returnedState) {
    Notify.create({
      type: 'negative',
      message: 'OAuth state verification failed. Please try signing in again.',
      position: 'top'
    })
    return
  }

  const provider =
    queryParams.get('provider') ||
    pending?.provider ||
    (idToken ? 'google' : 'github')

  try {
    loading.value = true

    if (directJwt) {
      persistAuthenticatedSession(
        {
          token: directJwt,
          userId: queryParams.get('userId'),
          role: queryParams.get('role')
        },
        queryParams.get('role')
      )
      Notify.create({
        type: 'positive',
        message: `${oauthProviderLabel(provider)} sign-in successful!`,
        position: 'top'
      })
      router.push('/dashboard')
      return
    }

    const endpoint = authCode ? '/auth/oauth/callback' : '/auth/oauth/login'
    const payload = {
      provider,
      code: authCode || undefined,
      accessToken: accessToken || undefined,
      idToken: idToken || undefined,
      redirectUri: pending?.redirectUri || oauthRedirectUri.value,
      clientId:
        pending?.clientId || oauthClientIds[provider]?.trim() || undefined
    }

    let responseData = null
    try {
      const { data } = await api.post(endpoint, payload)
      responseData = data
    } catch (primaryError) {
      if (!authCode) {
        const { data } = await api.post('/auth/oauth/callback', payload)
        responseData = data
      } else {
        throw primaryError
      }
    }

    persistAuthenticatedSession(responseData)
    Notify.create({
      type: 'positive',
      message: `${oauthProviderLabel(provider)} sign-in successful!`,
      position: 'top'
    })
    router.push('/dashboard')
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        `${oauthProviderLabel(provider)} OAuth login failed.`,
      position: 'top'
    })
  } finally {
    loading.value = false
  }
}

const loginForm = reactive({
  email: '',
  password: ''
})

const registerForm = reactive({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const handleLogin = async () => {
  loading.value = true
  try {
    const response = await api.post('/auth/login', {
      username: loginForm.email,
      password: loginForm.password
    })

    persistAuthenticatedSession(response.data)
    console.log('User role after login:', userRole.value) // Debugging line
    Notify.create({
      type: 'positive',
      message: 'Login successful!',
      position: 'top'
    })

    router.push('/dashboard')
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Authentication failed',
      position: 'top'
    })
  } finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  loading.value = true
  try {
    await api.post('/auth/register', {
      firstName: registerForm.fullName.split(' ')[0],
      lastName: registerForm.fullName.split(' ').slice(1).join(' '),
      username: registerForm.email,
      password: registerForm.password
    })

    Notify.create({
      type: 'positive',
      message: 'Registration successful! Please sign in.',
      position: 'top'
    })

    tab.value = 'login'
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message || 'Registration failed. chaeck again',
      position: 'top'
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadOAuthSettings()
  handleOAuthCallback()
})
</script>

<style scoped>
.auth-wrapper {
  max-width: 380px;
  margin: 0 auto;
}

/* Tab Switcher Styling */
.auth-tabs {
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.tab-pill {
  border-radius: 8px;
  min-height: 36px;
  font-weight: 500;
}

/* Form Input Override Fix */
.custom-field :deep(.q-field__control) {
  background: #0f172a !important;
  border-radius: 8px !important;
}
.custom-field :deep(.q-field__native),
.custom-field :deep(.q-field__input) {
  color: #ffffff !important;
}

/* Button Formatting */
.rounded-btn {
  border-radius: 8px;
}
.btn-social {
  border-radius: 8px;
  border-color: rgba(255, 255, 255, 0.15);
}
.bg-slate-700 {
  background-color: rgba(255, 255, 255, 0.1);
}
.bg-slate-800 {
  background-color: #0f172a;
}
.hover-underline:hover {
  text-decoration: underline;
}
</style>
