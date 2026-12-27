import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Image,
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  Announcement,
  AppNotification,
  AuthSession,
  EducationLevel,
  InstitutionNotice,
  MatchEvaluation,
  NotificationPrefs,
  PreferenceItem,
  TrackedApplication,
  UserProfile,
} from './src/types';
import { DARK_THEME, LIGHT_THEME } from './src/theme';
import {
  DEFAULT_USER_PROFILE,
  hasUserProfileData,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_INSTITUTION_NOTICES,
} from './src/data/announcements';
import { evaluateAnnouncementMatch, isProfileBlank } from './src/engine/matchingEngine';
import {
  clearStoredProfile,
  loadPersistedData,
  loadProfileForEmail,
  markYdsZeroMigrated,
  saveAuthSession,
  saveFeatureTourSeen,
  saveGuestAcknowledged,
  saveNotifications,
  saveNotifPrefs,
  savePreferences,
  saveProfile,
  saveProfileForEmail,
  saveSavedIds,
  saveSubscription,
  saveThemeMode,
  saveTrackedApps,
} from './src/services/storageService';
import {
  deleteAccountPermanently,
  fetchCurrentAuthUser,
  loginWithOAuthProvider,
  logoutAccount,
  startWebProCheckout,
  syncMobileProToServer,
  syncProfileToAccount,
} from './src/services/authClient';
import {
  fetchLiveStorePrices,
  initNativeBilling,
  purchaseNativeStorePlan,
  restoreNativeStorePurchases,
  syncBillingUserIdentity,
} from './src/services/iapService';
import {
  registerForRealPushToken,
  requestNotificationPermission,
  sendLocalPushNotification,
  subscribeToNotificationTap,
} from './src/services/notificationService';
import {
  LiveCrawlerSnapshot,
  registerPushTokenWithBackend,
  sendTestPushNotificationToDevice,
  submitScoreToBackendPool,
  syncWithBackend,
} from './src/services/apiClient';
import { LiveRadarModal } from './src/components/LiveRadarModal';
import {
  addAnnouncementToCalendar,
  addNoticeToCalendar,
  addTrackedProcessToCalendar,
} from './src/services/calendarService';
import {
  buildWidgetSnapshot,
  DEFAULT_WIDGET_CONFIG,
  loadWidgetConfig,
  saveWidgetConfig,
  syncWidgetSnapshotStorage,
  WidgetConfig,
} from './src/services/widgetBridge';
import { FeedScreen } from './src/screens/FeedScreen';
import { MatchedScreen } from './src/screens/MatchedScreen';
import { DetailScreen } from './src/screens/DetailScreen';
import { KadroAiScreen } from './src/screens/KadroAiScreen';
import { TrackScreen } from './src/screens/TrackScreen';
import { ToolsScreen, ToolTab } from './src/screens/ToolsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { NotificationsModal, PushStatusInfo } from './src/screens/NotificationsScreen';
import { CompareModal } from './src/components/CompareModal';
import { OnboardingModal } from './src/components/OnboardingModal';
import { AuthModal } from './src/components/AuthModal';
import { FEATURE_TOUR_STEPS, FeatureTourOverlay } from './src/components/FeatureTourOverlay';
import { PaywallModal, PlanOption, SubscriptionState } from './src/components/PaywallModal';

type MainTab = 'feed' | 'matched' | 'track' | 'tools' | 'profile' | 'ai';
type NavModalKey = 'notif' | 'compare' | 'radar' | 'paywall' | 'auth' | 'onboarding' | null;

const TAB_TO_PATH: Record<MainTab, string> = {
  feed: '/',
  matched: '/eslesenler',
  track: '/basvurular',
  tools: '/araclar',
  profile: '/profil',
  ai: '/ai',
};

function parseWebInitialRoute(): { tab: MainTab; jobId: string | null } {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return { tab: 'feed', jobId: null };
  }
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  if (pathname.startsWith('/ilan/')) {
    const id = decodeURIComponent(pathname.slice('/ilan/'.length)).trim();
    if (id) return { tab: 'feed', jobId: id };
  }
  const matchedEntry = (Object.entries(TAB_TO_PATH) as Array<[MainTab, string]>).find(
    ([, p]) => p === pathname
  );
  if (matchedEntry) {
    return { tab: matchedEntry[0], jobId: null };
  }
  return { tab: 'feed', jobId: null };
}

const DEMO_IDS_TO_CLEAN = new Set(INITIAL_ANNOUNCEMENTS.map((a) => a.id));
const INITIAL_NOTIFICATIONS: AppNotification[] = [];
const INITIAL_TRACKED: TrackedApplication[] = [];

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  instantMatch: true,
  reserveAndProcess: true,
  deadline48h: true,
  dailyDigest: true,
  quietHoursEnabled: true,
  quietStart: '23:00',
  quietEnd: '08:00',
};

const PLACEHOLDER_NAMES = new Set([
  'Ömer Yılmaz',
  'Apple Kullanıcısı',
  'Google Kullanıcısı',
  'Misafir Aday',
]);

function isRealUserName(name?: string | null): boolean {
  const trimmed = (name || '').trim();
  return trimmed.length > 0 && !PLACEHOLDER_NAMES.has(trimmed);
}

function sanitizeStoredProfile(p: UserProfile): UserProfile {
  return isRealUserName(p.fullName) ? p : { ...p, fullName: '' };
}

function isEmailPrefixName(name: string | undefined | null, email?: string | null): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n || !email) return false;
  const prefix = email.split('@')[0].replace(/[._-]+/g, ' ').trim().toLowerCase();
  const rawPrefix = email.split('@')[0].trim().toLowerCase();
  return n === prefix || n === rawPrefix;
}

function mergeProfileWithAuthUser(
  baseProfile: UserProfile,
  user: AuthSession['user'],
  emailBackup?: UserProfile
): UserProfile {
  const cloudProfile =
    user.profile && hasUserProfileData(user.profile) ? sanitizeStoredProfile(user.profile) : undefined;
  const backupProfile =
    emailBackup && hasUserProfileData(emailBackup) ? sanitizeStoredProfile(emailBackup) : undefined;
  const localProfile = hasUserProfileData(baseProfile)
    ? sanitizeStoredProfile(baseProfile)
    : { ...DEFAULT_USER_PROFILE };

  // Öncelik: 1) Sunucuda dolu kayıtlı profil  2) Bu e-posta için dolu cihaz yedeği  3) Mevcut dolu cihaz profili (yoksa tamamen boş profil!)
  const base = cloudProfile || backupProfile || localProfile;

  // Özel isim önceliği: Kullanıcının elle kaydettiği gerçek ad (e-posta ön eki olmayan) her zaman öndedir
  const candidates = [
    cloudProfile?.fullName,
    backupProfile?.fullName,
    localProfile.fullName,
    user.fullName,
  ];
  const preferredCustomName = candidates.find(
    (c) => isRealUserName(c) && !isEmailPrefixName(c, user.email)
  );
  if (preferredCustomName) {
    return { ...base, fullName: preferredCustomName.trim() };
  }
  const anyValidName = candidates.find((c) => isRealUserName(c));
  if (anyValidName) {
    return { ...base, fullName: anyValidName.trim() };
  }
  return base;
}

function KadroBaykusuApp() {
  const initialWebRoute = useMemo(() => parseWebInitialRoute(), []);
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  const [activeTab, setActiveTab] = useState<MainTab>(initialWebRoute.tab);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(initialWebRoute.jobId);
  const [aiInitialMode, setAiInitialMode] = useState<'draft_pref' | 'coach' | 'interview' | 'parser'>('draft_pref');
  const [aiInterviewJobId, setAiInterviewJobId] = useState<string | null>(null);
  const [toolsInitialTab, setToolsInitialTab] = useState<ToolTab | null>(null);
  const [toolsLaunchTick, setToolsLaunchTick] = useState(0);
  const [widgetConfig, setWidgetConfig] = useState<WidgetConfig>(DEFAULT_WIDGET_CONFIG);

  const [profile, setProfile] = useState<UserProfile>({
    ...DEFAULT_USER_PROFILE,
    onboardingCompleted: false,
  });
  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [tourVisible, setTourVisible] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const tourSeenRef = useRef(false);
  const pendingProfileAfterTourRef = useRef(false);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [authCompleting, setAuthCompleting] = useState<boolean>(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    const h = window.location.hash || '';
    return h.includes('id_token=') || h.includes('session_token=');
  });
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authReasonMessage, setAuthReasonMessage] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionState>({
    planId: 'free',
    active: false,
  });
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState<string | null>(null);
  const [paywallStatus, setPaywallStatus] = useState<string | null>(null);
  const [paywallLoading, setPaywallLoading] = useState(false);
  const [liveStorePrices, setLiveStorePrices] = useState<Partial<Record<PlanOption['id'], string>>>({});

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [notices, setNotices] = useState<InstitutionNotice[]>([]);
  const [trackedApps, setTrackedApps] = useState<TrackedApplication[]>(INITIAL_TRACKED);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalVisible, setCompareModalVisible] = useState(false);
  const [preferences, setPreferences] = useState<PreferenceItem[]>([]);

  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIF_PREFS);
  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [pushStatus, setPushStatus] = useState<PushStatusInfo>({
    registered: false,
    isRealDevicePush: false,
    permissionGranted: false,
  });

  const pushTokenRef = useRef<string | null>(null);
  const knownAnnouncementIdsRef = useRef<Set<string>>(new Set());
  const lastSyncMsRef = useRef<number>(0);
  const profileRef = useRef<UserProfile>(profile);
  const notifPrefsRef = useRef<NotificationPrefs>(notifPrefs);
  profileRef.current = profile;
  notifPrefsRef.current = notifPrefs;

  // Tarayıcı geri tuşu (Web/Safari/Chrome) & Android donanım geri tuşu yönetimi
  const isRestoringHistoryRef = useRef(false);
  const historyReadyRef = useRef(false);
  const lastNavKeyRef = useRef<string>(
    `${initialWebRoute.tab}|${initialWebRoute.jobId || ''}|`
  );

  const [backendConnected, setBackendConnected] = useState(false);
  const [aiModeLabel, setAiModeLabel] = useState<'baykus-ai-cloud' | 'baykus-ai-local'>('baykus-ai-local');
  const [lastSyncedAt, setLastSyncedAt] = useState('Yükleniyor…');
  const [crawlerSnapshot, setCrawlerSnapshot] = useState<LiveCrawlerSnapshot | null>(null);
  const [radarModalVisible, setRadarModalVisible] = useState(false);

  const navStateRef = useRef({
    activeTab,
    selectedJobId,
    notifModalVisible,
    compareModalVisible,
    radarModalVisible,
    paywallVisible,
    authModalVisible,
    onboardingVisible,
    tourVisible,
  });
  navStateRef.current = {
    activeTab,
    selectedJobId,
    notifModalVisible,
    compareModalVisible,
    radarModalVisible,
    paywallVisible,
    authModalVisible,
    onboardingVisible,
    tourVisible,
  };

  const startFeatureTour = (openProfileAfter = false) => {
    pendingProfileAfterTourRef.current = openProfileAfter;
    setSelectedJobId(null);
    setToolsInitialTab(null);
    setTourStep(0);
    setActiveTab(FEATURE_TOUR_STEPS[0].tab);
    setTourVisible(true);
  };

  const handleTourStepChange = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(FEATURE_TOUR_STEPS.length - 1, nextIdx));
    const step = FEATURE_TOUR_STEPS[clamped];
    setTourStep(clamped);
    setSelectedJobId(null);
    if (step.tab === 'tools') {
      setToolsInitialTab(null);
    } else if (step.tab === 'ai') {
      setAiInitialMode('coach');
    }
    setActiveTab(step.tab);
  };

  // Uygulama içi canlı push bildirim bandı (Toast)
  const [toast, setToast] = useState<{
    title: string;
    body: string;
    tone: 'success' | 'danger' | 'primary';
    announcementId?: string;
  } | null>(null);

  const { width: windowWidth } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && windowWidth >= 960;

  const theme = themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;

  // İlk açılışta ilanları, kayıtlı verileri ve oturumu paralel yükle (sıralı gecikme yok)
  useEffect(() => {
    // İlan akışını OAuth/push/storage bekletmeden 0. milisaniyede paralel başlat
    handleSyncBackend(false);

    (async () => {
      const saved = await loadPersistedData();
      const applyLegacyYdsCleanup = (p: UserProfile): UserProfile => {
        if (!saved.ydsZeroMigrated && p.ydsScore === 65) {
          return { ...p, ydsScore: 0 };
        }
        return p;
      };
      if (!saved.ydsZeroMigrated) {
        markYdsZeroMigrated();
      }
      const hasSavedAuth = Boolean(saved.authSession);
      const loadedProfile =
        hasSavedAuth && saved.profile
          ? applyLegacyYdsCleanup(sanitizeStoredProfile(saved.profile))
          : { ...DEFAULT_USER_PROFILE, onboardingCompleted: false };
      if (hasSavedAuth && saved.profile) {
        setProfile(loadedProfile);
        if (
          loadedProfile.fullName !== saved.profile.fullName ||
          loadedProfile.ydsScore !== saved.profile.ydsScore
        ) {
          saveProfile(loadedProfile);
        }
      } else if (!hasSavedAuth && saved.profile) {
        // Üye olmadan (misafir) girişte önceki oturum/sürümden kalan yerel profili temizle
        clearStoredProfile();
      }
      if (saved.trackedApps) setTrackedApps(saved.trackedApps);
      if (saved.savedIds) setSavedIds(saved.savedIds);
      if (saved.notifications) {
        const cleanedNotifs = hasSavedAuth
          ? saved.notifications
          : saved.notifications.filter((n) => n.tier !== 'match');
        setNotifications(cleanedNotifs);
        if (!hasSavedAuth && cleanedNotifs.length !== saved.notifications.length) {
          saveNotifications(cleanedNotifs);
        }
      }
      if (saved.notifPrefs) setNotifPrefs(saved.notifPrefs);
      if (saved.preferences) setPreferences(saved.preferences);
      if (saved.themeMode) setThemeMode(saved.themeMode);
      if (hasSavedAuth && saved.subscription) {
        setSubscription(saved.subscription);
      } else if (!hasSavedAuth && saved.subscription?.active) {
        saveSubscription({ planId: 'free', active: false });
      }
      const alreadySawTour = Boolean(saved.featureTourSeen);
      tourSeenRef.current = alreadySawTour;
      // Web OAuth dönüş yakalayıcı: Google (#id_token) veya Apple form_post (#session_token)
      let oauthHandled = false;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const returnedIdToken = hashParams.get('id_token');
        const returnedSessionToken = hashParams.get('session_token');
        const returnedAuthError = hashParams.get('auth_error');
        const oauthState = hashParams.get('state');
        if (returnedSessionToken) {
          try {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
            const liveUser = await fetchCurrentAuthUser(returnedSessionToken);
            if (liveUser) {
              const newSess: AuthSession = { token: returnedSessionToken, user: liveUser };
              setAuthSession(newSess);
              saveAuthSession(newSess);
              saveGuestAcknowledged(true);
              setAuthModalVisible(false);
              oauthHandled = true;
              const emailBackup = await loadProfileForEmail(liveUser.email);
              const isNewOauthUser = hashParams.get('is_new') === '1';
              const syncedProfile = mergeProfileWithAuthUser(
                isNewOauthUser ? { ...DEFAULT_USER_PROFILE } : loadedProfile,
                liveUser,
                emailBackup
              );
              const needsProfileSetup = isNewOauthUser || !hasUserProfileData(syncedProfile);
              setProfile(syncedProfile);
              saveProfile(syncedProfile);
              saveProfileForEmail(liveUser.email, syncedProfile);
              if (
                hasUserProfileData(syncedProfile) &&
                (!liveUser.profile ||
                  !isRealUserName(liveUser.profile.fullName) ||
                  syncedProfile.fullName !== liveUser.profile.fullName)
              ) {
                syncProfileToAccount(newSess, syncedProfile);
              }
              if (liveUser.subscription) {
                setSubscription(liveUser.subscription);
                saveSubscription(liveUser.subscription);
              }
              if (isNewOauthUser || !alreadySawTour) {
                startFeatureTour(needsProfileSetup);
              } else if (needsProfileSetup) {
                setActiveTab('profile');
                setOnboardingVisible(true);
              }
              showInAppBanner(
                isNewOauthUser
                  ? 'Kadro Baykuşu’na hoş geldin'
                  : 'Tekrar hoş geldin',
                needsProfileSetup
                  ? 'Üyeliğin tamamlandı — tanıtım bulutlarıyla özellikleri gezebilir veya Geç tuşuna basıp profilini hemen doldurabilirsin.'
                  : `${syncedProfile.fullName || liveUser.email} ile giriş yapıldı.`,
                'success'
              );
            }
          } catch {
            // Doğrulama başarısız olursa standart akışa devam et
          }
        } else if (returnedAuthError) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          if (returnedAuthError !== 'apple_cancelled') {
            setAuthReasonMessage(decodeURIComponent(returnedAuthError));
            setAuthModalVisible(true);
          }
        } else if (returnedIdToken) {
          try {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
            const provider = oauthState === 'apple_oauth' ? 'apple' : 'google';
            const res = await loginWithOAuthProvider({
              provider,
              ...(provider === 'apple'
                ? { identityToken: returnedIdToken }
                : { idToken: returnedIdToken }),
            });
            const newSess: AuthSession = { token: res.token, user: res.user };
            setAuthSession(newSess);
            saveAuthSession(newSess);
            saveGuestAcknowledged(true);
            setAuthModalVisible(false);
            oauthHandled = true;
            const emailBackup = await loadProfileForEmail(res.user.email);
            const syncedProfile = mergeProfileWithAuthUser(
              res.isNewUser ? { ...DEFAULT_USER_PROFILE } : loadedProfile,
              res.user,
              emailBackup
            );
            const needsProfileSetup = res.isNewUser || !hasUserProfileData(syncedProfile);
            setProfile(syncedProfile);
            saveProfile(syncedProfile);
            saveProfileForEmail(res.user.email, syncedProfile);
            if (
              hasUserProfileData(syncedProfile) &&
              (!res.user.profile ||
                !isRealUserName(res.user.profile.fullName) ||
                syncedProfile.fullName !== res.user.profile.fullName)
            ) {
              syncProfileToAccount(newSess, syncedProfile);
            }
            if (res.user.subscription) {
              setSubscription(res.user.subscription);
              saveSubscription(res.user.subscription);
            }
            if (res.isNewUser || !alreadySawTour) {
              startFeatureTour(needsProfileSetup);
            } else if (needsProfileSetup) {
              setActiveTab('profile');
              setOnboardingVisible(true);
            }
            showInAppBanner(
              res.isNewUser ? 'Kadro Baykuşu’na hoş geldin' : 'Tekrar hoş geldin',
              needsProfileSetup
                ? 'Üyeliğin tamamlandı — tanıtım bulutlarıyla özellikleri gezebilir veya Geç tuşuna basıp profilini hemen doldurabilirsin.'
                : `${syncedProfile.fullName || res.user.email} ile giriş yapıldı.`,
              'success'
            );
          } catch {
            // Doğrulama başarısız olursa standart akışa devam et
          }
        }
      }
      setAuthCompleting(false);

      const webPaymentParam =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('payment')
          : null;

      if (!oauthHandled && saved.authSession) {
        const initialSess = saved.authSession;
        setAuthSession(initialSess);
        if (!alreadySawTour && !initialWebRoute.jobId) {
          startFeatureTour(false);
        }
        // Sunucu oturum tazelemesini UI'ı bekletmeden arka planda yap
        (async () => {
          const liveUser = await fetchCurrentAuthUser(initialSess.token);
          if (!liveUser) return;
          const refreshed: AuthSession = { token: initialSess.token, user: liveUser };
          setAuthSession(refreshed);
          saveAuthSession(refreshed);
          const emailBackup = await loadProfileForEmail(liveUser.email);
          const syncedProfile = applyLegacyYdsCleanup(
            mergeProfileWithAuthUser(loadedProfile, liveUser, emailBackup)
          );
          setProfile(syncedProfile);
          profileRef.current = syncedProfile;
          saveProfile(syncedProfile);
          saveProfileForEmail(liveUser.email, syncedProfile);
          if (
            hasUserProfileData(syncedProfile) &&
            (!liveUser.profile ||
              !isRealUserName(liveUser.profile.fullName) ||
              syncedProfile.fullName !== liveUser.profile.fullName ||
              syncedProfile.ydsScore !== liveUser.profile.ydsScore)
          ) {
            syncProfileToAccount(refreshed, syncedProfile);
          }
          if (liveUser.subscription) {
            setSubscription(liveUser.subscription);
            saveSubscription(liveUser.subscription);
          }
        })().catch(() => {});
      } else if (!oauthHandled && !saved.guestAcknowledged) {
        setAuthModalVisible(true);
      } else if (!oauthHandled && !alreadySawTour && !initialWebRoute.jobId) {
        startFeatureTour(false);
      }

      if (webPaymentParam === 'success') {
        showInAppBanner(
          '👑 Baykuş Pro Aktif Edildi!',
          'Ödemen onaylandı — tüm deneme sınavları, klavye metinleri ve Baykuş AI özellikleri açıldı.',
          'success'
        );
      } else if (webPaymentParam === 'failed' || webPaymentParam === 'invalid') {
        showInAppBanner(
          'Ödeme Tamamlanamadı',
          'Kart ödemesi onaylanmadı veya iptal edildi. Dilersen tekrar deneyebilirsin.',
          'danger'
        );
      }

      if (Platform.OS !== 'web') {
        initNativeBilling(saved.authSession?.user?.id).then((ok) => {
          if (ok) {
            fetchLiveStorePrices().then((prices) => {
              if (Object.keys(prices).length > 0) setLiveStorePrices(prices);
            });
          }
        });
      }

      // Widget ve push bildirim kaydını ana akışı bloklamadan arka planda çalıştır
      (async () => {
        const wCfg = await loadWidgetConfig();
        setWidgetConfig(wCfg);

        const effectivePrefs = saved.notifPrefs || DEFAULT_NOTIF_PREFS;
        const pushReg = await registerForRealPushToken();
        if (pushReg.token) {
          pushTokenRef.current = pushReg.token;
        }
        const regToken = pushReg.token || (Platform.OS !== 'web' ? `local-device-${Platform.OS}` : null);
        let serverRegistered = false;
        if (regToken) {
          const regRes = await registerPushTokenWithBackend(
            regToken,
            Platform.OS,
            profileRef.current,
            effectivePrefs
          );
          serverRegistered = regRes.ok;
        }
        setPushStatus({
          registered: serverRegistered,
          isRealDevicePush: pushReg.isRealDevicePush,
          permissionGranted: pushReg.granted,
          statusNote: pushReg.reason,
        });
      })().catch(() => {});
    })();
  }, []);

  // Web tarayıcı geçmişi (geri kaydırma / geri tuşu siteden atmasın!) & Android donanım geri tuşu
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const hasOAuthHash =
        window.location.hash.includes('id_token=') ||
        window.location.hash.includes('session_token=') ||
        window.location.hash.includes('auth_error=');
      if (!hasOAuthHash) {
        const initPath = initialWebRoute.jobId
          ? `/ilan/${encodeURIComponent(initialWebRoute.jobId)}`
          : TAB_TO_PATH[initialWebRoute.tab];
        window.history.replaceState(
          { kbNav: true, tab: initialWebRoute.tab, jobId: initialWebRoute.jobId, modal: null },
          '',
          initPath
        );
      }
      historyReadyRef.current = true;

      const handlePopState = (ev: PopStateEvent) => {
        isRestoringHistoryRef.current = true;
        const st = ev.state as
          | { kbNav?: boolean; tab?: MainTab; jobId?: string | null; modal?: NavModalKey }
          | null;
        if (st && st.kbNav) {
          const nextTab: MainTab = st.tab || 'feed';
          const nextJobId = st.jobId || null;
          const nextModal: NavModalKey = st.modal || null;
          lastNavKeyRef.current = `${nextTab}|${nextJobId || ''}|${nextModal || ''}`;
          setNotifModalVisible(nextModal === 'notif');
          setCompareModalVisible(nextModal === 'compare');
          setRadarModalVisible(nextModal === 'radar');
          setPaywallVisible(nextModal === 'paywall');
          setAuthModalVisible(nextModal === 'auth');
          setOnboardingVisible(nextModal === 'onboarding');
          setSelectedJobId(nextJobId);
          setActiveTab(nextTab);
        } else {
          // URL'den oku (örn. kullanıcı doğrudan /ilan/... sonrası geri bastı)
          const parsed = parseWebInitialRoute();
          lastNavKeyRef.current = `${parsed.tab}|${parsed.jobId || ''}|`;
          setNotifModalVisible(false);
          setCompareModalVisible(false);
          setRadarModalVisible(false);
          setPaywallVisible(false);
          setAuthModalVisible(false);
          setOnboardingVisible(false);
          setSelectedJobId(parsed.jobId);
          setActiveTab(parsed.tab);
        }
      };

      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }

    if (Platform.OS === 'android') {
      const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
        const s = navStateRef.current;
        if (s.tourVisible) {
          setTourVisible(false);
          tourSeenRef.current = true;
          saveFeatureTourSeen(true);
          if (pendingProfileAfterTourRef.current) {
            pendingProfileAfterTourRef.current = false;
            setActiveTab('profile');
          }
          return true;
        }
        if (s.authModalVisible) {
          setAuthModalVisible(false);
          return true;
        }
        if (s.paywallVisible) {
          setPaywallVisible(false);
          return true;
        }
        if (s.notifModalVisible) {
          setNotifModalVisible(false);
          return true;
        }
        if (s.compareModalVisible) {
          setCompareModalVisible(false);
          return true;
        }
        if (s.radarModalVisible) {
          setRadarModalVisible(false);
          return true;
        }
        if (s.onboardingVisible) {
          setOnboardingVisible(false);
          return true;
        }
        if (s.selectedJobId) {
          setSelectedJobId(null);
          return true;
        }
        if (s.activeTab !== 'feed') {
          setActiveTab('feed');
          return true;
        }
        return false;
      });
      return () => backSub.remove();
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !historyReadyRef.current) return;
    // OAuth hash henüz işlenmediyse URL'yi bozma
    if (
      window.location.hash.includes('id_token=') ||
      window.location.hash.includes('session_token=')
    ) {
      return;
    }

    const activeModal: NavModalKey = paywallVisible
      ? 'paywall'
      : notifModalVisible
        ? 'notif'
        : compareModalVisible
          ? 'compare'
          : radarModalVisible
            ? 'radar'
            : onboardingVisible
              ? 'onboarding'
              : null;
    const prevParts = lastNavKeyRef.current.split('|');
    const prevTabJob = `${prevParts[0] || ''}|${prevParts[1] || ''}`;
    const currTabJob = `${activeTab}|${selectedJobId || ''}`;
    const navKey = `${currTabJob}|${activeModal || ''}`;

    if (isRestoringHistoryRef.current) {
      isRestoringHistoryRef.current = false;
      lastNavKeyRef.current = navKey;
      return;
    }

    if (navKey !== lastNavKeyRef.current) {
      lastNavKeyRef.current = navKey;
      const targetPath = selectedJobId
        ? `/ilan/${encodeURIComponent(selectedJobId)}`
        : TAB_TO_PATH[activeTab];
      const stateObj = { kbNav: true, tab: activeTab, jobId: selectedJobId, modal: activeModal };
      // Sadece bir modal X tuşuyla kapandıysa veya tanıtım turu aktifse yeni ileri kayıt ekleme (replaceState ile temiz tut)
      if (tourVisible || (prevTabJob === currTabJob && activeModal === null)) {
        window.history.replaceState(stateObj, '', targetPath);
      } else {
        window.history.pushState(stateObj, '', targetPath);
      }
    }
  }, [
    activeTab,
    selectedJobId,
    notifModalVisible,
    compareModalVisible,
    radarModalVisible,
    paywallVisible,
    authModalVisible,
    onboardingVisible,
  ]);

  const handleBackFromDetail = () => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      window.history.state?.kbNav &&
      window.history.state?.jobId &&
      window.history.length > 1
    ) {
      window.history.back();
      return;
    }
    setSelectedJobId(null);
  };

  // Bildirime dokunulduğunda ilgili ilanı aç + 5 dakikada bir ve uygulamaya dönüldüğünde otomatik yenile
  useEffect(() => {
    const unsubscribeTap = subscribeToNotificationTap((announcementId) => {
      setSelectedJobId(announcementId);
    });

    const autoRefreshTimer = setInterval(() => {
      handleSyncBackend(false);
    }, 5 * 60 * 1000);

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && Date.now() - lastSyncMsRef.current > 60 * 1000) {
        handleSyncBackend(false);
      }
    });

    const onWebVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncMsRef.current > 60 * 1000
      ) {
        handleSyncBackend(false);
      }
    };
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onWebVisibility);
    }

    return () => {
      unsubscribeTap();
      clearInterval(autoRefreshTimer);
      appStateSub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onWebVisibility);
      }
    };
  }, []);

  const syncDevicePushSubscription = async (
    nextProfile: UserProfile,
    nextPrefs: NotificationPrefs
  ) => {
    let token = pushTokenRef.current;
    let isReal = Boolean(
      token && (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
    );
    if (!token && Platform.OS !== 'web') {
      const reg = await registerForRealPushToken();
      if (reg.token) {
        token = reg.token;
        pushTokenRef.current = reg.token;
        isReal = reg.isRealDevicePush;
      }
      setPushStatus((prev) => ({
        ...prev,
        permissionGranted: reg.granted,
        isRealDevicePush: reg.isRealDevicePush,
        statusNote: reg.reason,
      }));
    }
    if (!token) return;
    const res = await registerPushTokenWithBackend(token, Platform.OS, nextProfile, nextPrefs);
    setPushStatus((prev) => ({
      ...prev,
      registered: res.ok,
      isRealDevicePush: isReal || Boolean(res.isRealExpoPush),
    }));
  };

  const showInAppBanner = (
    title: string,
    body: string,
    tone: 'success' | 'danger' | 'primary' = 'success',
    announcementId?: string
  ) => {
    setToast({ title, body, tone, announcementId });
    sendLocalPushNotification(title, body, announcementId);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Tüm ilanlar için canlı milimetrik uygunluk hesaplama
  const evaluations = useMemo<Record<string, MatchEvaluation>>(() => {
    const map: Record<string, MatchEvaluation> = {};
    for (const ann of announcements) {
      map[ann.id] = evaluateAnnouncementMatch(ann, profile);
    }
    return map;
  }, [announcements, profile]);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  // Canlı Ana Ekran & Kilit Ekranı Widget Köprüsü Senkronizasyonu
  const widgetSnapshot = useMemo(
    () =>
      buildWidgetSnapshot(
        profile,
        announcements,
        evaluations,
        trackedApps,
        widgetConfig.pinnedAnnouncementId
      ),
    [profile, announcements, evaluations, trackedApps, widgetConfig.pinnedAnnouncementId]
  );

  useEffect(() => {
    syncWidgetSnapshotStorage(widgetSnapshot);
  }, [widgetSnapshot]);

  const handleQuickAddAnnouncementCalendar = async (ann: Announcement) => {
    const msg = await addAnnouncementToCalendar(ann);
    showInAppBanner('📅 Takvime Eklendi!', msg, 'success', ann.id);
  };

  // --- EYLEMLER ---
  const handleSyncBackend = async (announceUser = true) => {
    lastSyncMsRef.current = Date.now();
    const res = await syncWithBackend();
    setBackendConnected(res.connected);
    setLastSyncedAt(res.lastSyncedAt);
    if (res.aiMode) setAiModeLabel(res.aiMode);
    const liveList = res.announcements && res.announcements.length > 0 ? res.announcements : announcements;
    if (res.announcements && res.announcements.length > 0) {
      const activeProfile = profileRef.current;
      const activePrefs = notifPrefsRef.current;
      const prevIds = knownAnnouncementIdsRef.current;

      // Arka plan otomatik taramada yepyeni uygun ilan yakalandıysa anında bildir!
      if (prevIds.size > 0) {
        const brandNewMatching = res.announcements.filter(
          (a) =>
            !prevIds.has(a.id) &&
            evaluateAnnouncementMatch(a, activeProfile).tier === 'perfect'
        );
        if (brandNewMatching.length > 0 && activePrefs.instantMatch) {
          const freshNotifs: AppNotification[] = brandNewMatching.slice(0, 5).map((ann) => ({
            id: `n-live-${ann.id}`,
            tier: 'match',
            title: `⚡ Yeni %100 Uygun İlan: ${ann.institutionShort}`,
            body: `${ann.title} (${ann.quota} kontenjan) · Son başvuru: ${ann.deadlineDate}`,
            createdAt: 'Az önce',
            announcementId: ann.id,
            unread: true,
          }));
          setNotifications((prev) => {
            const existingIds = new Set(prev.map((n) => n.id));
            const uniqueNew = freshNotifs.filter((n) => !existingIds.has(n.id));
            if (uniqueNew.length === 0) return prev;
            const merged = [...uniqueNew, ...prev].slice(0, 40);
            saveNotifications(merged);
            return merged;
          });
          const top = brandNewMatching[0];
          showInAppBanner(
            `⚡ Sana Uygun Yeni İlan: ${top.institutionShort}`,
            `${top.title} (${top.quota} kontenjan) · Detaylar için dokun!`,
            'success',
            top.id
          );
        }
      }
      knownAnnouncementIdsRef.current = new Set(res.announcements.map((a) => a.id));

      setAnnouncements(res.announcements);
      // Eski demo ilan kimliklerini kayıtlı/takip/tercih/bildirim listelerinden temizle
      const validIds = new Set(res.announcements.map((a) => a.id));
      setSavedIds((prev) => {
        const cleaned = prev.filter((id) => !DEMO_IDS_TO_CLEAN.has(id) && validIds.has(id));
        if (cleaned.length !== prev.length) saveSavedIds(cleaned);
        return cleaned;
      });
      setTrackedApps((prev) => {
        const cleaned = prev.filter(
          (t) => !DEMO_IDS_TO_CLEAN.has(t.announcementId) && validIds.has(t.announcementId)
        );
        if (cleaned.length !== prev.length) saveTrackedApps(cleaned);
        return cleaned;
      });
      setPreferences((prev) => {
        const cleaned = prev.filter(
          (p) => !DEMO_IDS_TO_CLEAN.has(p.announcementId) && validIds.has(p.announcementId)
        );
        if (cleaned.length !== prev.length) savePreferences(cleaned);
        return cleaned;
      });
      setNotifications((prev) => {
        const cleaned = prev.filter(
          (n) => !n.id.startsWith('n-init-') && (!n.announcementId || !DEMO_IDS_TO_CLEAN.has(n.announcementId))
        );
        if (cleaned.length !== prev.length) saveNotifications(cleaned);
        return cleaned;
      });
    }
    if (res.notices) {
      setNotices(res.notices);
    }
    if (res.crawler) {
      setCrawlerSnapshot(res.crawler);
    }
    if (announceUser) {
      const matchingCount = isProfileBlank(profileRef.current)
        ? 0
        : liveList.filter(
            (a) => evaluateAnnouncementMatch(a, profileRef.current).tier === 'perfect'
          ).length;
      showInAppBanner(
        res.connected ? 'Resmî ilanlar güncellendi' : 'Bağlantı kontrol edildi',
        isProfileBlank(profileRef.current)
          ? `${liveList.length} güncel resmî ilan yüklendi. Eşleştirme için Profilim sekmesinden bilgilerini gir.`
          : `${liveList.length} gerçek resmî ilandan profiline uyan ${matchingCount} ilan var.`,
        'primary'
      );
    }
  };

  const profileSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleUpdateProfile = (next: UserProfile) => {
    const confirmed: UserProfile = { ...next, onboardingCompleted: true };
    setProfile(confirmed);
    profileRef.current = confirmed;
    if (authSession) {
      saveProfile(confirmed);
      saveProfileForEmail(authSession.user.email, confirmed);
      if (profileSyncTimerRef.current) {
        clearTimeout(profileSyncTimerRef.current);
      }
      const activeSession = authSession;
      profileSyncTimerRef.current = setTimeout(() => {
        syncProfileToAccount(activeSession, confirmed);
      }, 350);
    }
    syncDevicePushSubscription(confirmed, notifPrefsRef.current).catch(() => {});
  };

  const handleSkipTour = () => {
    setTourVisible(false);
    tourSeenRef.current = true;
    saveFeatureTourSeen(true);
    if (pendingProfileAfterTourRef.current) {
      pendingProfileAfterTourRef.current = false;
      setActiveTab('profile');
      showInAppBanner(
        'Tanıtım turu geçildi',
        'Sana uyan ilanları görmek için profil bilgilerini buradan istediğin zaman doldurabilirsin.',
        'primary'
      );
    }
  };

  const handleCompleteTour = (openProfileSetup: boolean) => {
    setTourVisible(false);
    tourSeenRef.current = true;
    saveFeatureTourSeen(true);
    const shouldPromptProfile = openProfileSetup || pendingProfileAfterTourRef.current;
    pendingProfileAfterTourRef.current = false;
    if (shouldPromptProfile) {
      setActiveTab('profile');
      setOnboardingVisible(true);
    }
  };

  const handleAuthSuccess = async (session: AuthSession, isNewUser: boolean) => {
    setAuthSession(session);
    setAuthModalVisible(false);
    setAuthReasonMessage(null);
    saveAuthSession(session);
    saveGuestAcknowledged(true);

    if (session.user.subscription) {
      setSubscription(session.user.subscription);
      saveSubscription(session.user.subscription);
    }

    // Sunucu profili zaten geldiyse anında ekrana bas (bekleme veya boş profil sıçraması olmasın)
    if (!isNewUser && session.user.profile && hasUserProfileData(session.user.profile)) {
      const immediateProfile = mergeProfileWithAuthUser(profile, session.user);
      setProfile(immediateProfile);
      profileRef.current = immediateProfile;
    }

    const emailBackup = await loadProfileForEmail(session.user.email);
    const syncedProfile = mergeProfileWithAuthUser(
      isNewUser ? { ...DEFAULT_USER_PROFILE } : profile,
      session.user,
      emailBackup
    );
    const needsProfileSetup = isNewUser || !hasUserProfileData(syncedProfile);
    setProfile(syncedProfile);
    profileRef.current = syncedProfile;
    saveProfile(syncedProfile);
    saveProfileForEmail(session.user.email, syncedProfile);
    syncDevicePushSubscription(syncedProfile, notifPrefsRef.current).catch(() => {});
    if (
      hasUserProfileData(syncedProfile) &&
      (!session.user.profile ||
        !isRealUserName(session.user.profile.fullName) ||
        syncedProfile.fullName !== session.user.profile.fullName)
    ) {
      syncProfileToAccount(session, syncedProfile);
    }

    if (isNewUser || !tourSeenRef.current) {
      startFeatureTour(needsProfileSetup);
    } else if (needsProfileSetup) {
      setActiveTab('profile');
      setOnboardingVisible(true);
    }

    showInAppBanner(
      isNewUser ? 'Kadro Baykuşu’na hoş geldin' : 'Tekrar hoş geldin',
      needsProfileSetup
        ? 'Hesabın oluşturuldu — tanıtım bulutlarıyla özellikleri gezebilir veya Geç tuşuna basıp profilini doldurabilirsin.'
        : `${syncedProfile.fullName || session.user.email} ile giriş yapıldı. Bilgilerin yüklendi.`,
      'success'
    );
  };

  // Mobil oturum değiştiğinde Apple/Google RevenueCat müşteri kimliğini eşitle
  useEffect(() => {
    if (Platform.OS !== 'web') {
      syncBillingUserIdentity(authSession?.user?.id || null, authSession?.user?.email || null);
    }
  }, [authSession?.user?.id, authSession?.user?.email]);

  // Web'de Shopier yeni sekmede açıldıktan sonra kullanıcı Kadro Baykuşu sekmesine dönünce Pro durumunu otomatik tazele
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !paywallVisible || !authSession) {
      return;
    }
    let checking = false;
    const checkReturnedSubscription = async () => {
      if (checking) return;
      checking = true;
      try {
        const liveUser = await fetchCurrentAuthUser(authSession.token);
        const liveSub = liveUser?.subscription;
        if (
          liveSub?.active &&
          (!subscription.active ||
            liveSub.planId !== subscription.planId ||
            liveSub.expiresAt !== subscription.expiresAt)
        ) {
          setSubscription(liveSub);
          saveSubscription(liveSub);
          setPaywallVisible(false);
          setPaywallFeature(null);
          setPaywallStatus(null);
          showInAppBanner(
            '👑 Baykuş Pro Aktif Edildi!',
            'Ödemen onaylandı — tüm deneme sınavları, klavye metinleri ve Baykuş AI özellikleri açıldı.',
            'success'
          );
        }
      } catch {
        // Ağ geçici erişilemezse sessizce geç
      } finally {
        checking = false;
      }
    };
    const onFocus = () => {
      checkReturnedSubscription();
    };
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        checkReturnedSubscription();
      }
    };
    window.addEventListener('focus', onFocus);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    return () => {
      window.removeEventListener('focus', onFocus);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [paywallVisible, authSession, subscription.active, subscription.planId, subscription.expiresAt]);

  const handleOpenPaywall = (featureLabel?: string) => {
    setPaywallFeature(featureLabel || null);
    setPaywallStatus(null);
    setPaywallVisible(true);
    if (Platform.OS !== 'web' && Object.keys(liveStorePrices).length === 0) {
      fetchLiveStorePrices().then((prices) => {
        if (Object.keys(prices).length > 0) setLiveStorePrices(prices);
      });
    }
  };

  const handleActivatePlan = async (plan: PlanOption) => {
    setPaywallStatus(null);

    // WEB SİTESİ ÖDEME AKIŞI (Shopier 3D Secure • Aynı hesapla Web + iOS + Android ortak Pro!)
    if (Platform.OS === 'web') {
      if (!authSession) {
        setPaywallVisible(false);
        setAuthReasonMessage(
          `${plan.title} (${plan.priceTotal}) paketini hesabına tanımlamak için önce giriş yapman gerekiyor.`
        );
        setAuthModalVisible(true);
        return;
      }
      setPaywallLoading(true);
      // Tarayıcı popup engelleyicisine takılmadan yeni sekme açabilmek için tıklama anında sekmeyi hazırla
      const checkoutTab =
        typeof window !== 'undefined' ? window.open('about:blank', '_blank') : null;
      try {
        const res = await startWebProCheckout(authSession.token, plan.id);
        if (res.mode === 'redirect' && res.checkoutUrl) {
          const safeUrl =
            /^https?:\/\//i.test(res.checkoutUrl) || res.checkoutUrl.startsWith('/')
              ? res.checkoutUrl
              : `https://${res.checkoutUrl.replace(/^\/+/, '')}`;
          setPaywallStatus(
            `Shopier ödeme sayfası yeni sekmede açıldı. Ödemeyi ${authSession.user.email} adresinle tamamladıktan sonra bu sekmeye döndüğünde Baykuş Pro otomatik aktif olur.`
          );
          if (checkoutTab && !checkoutTab.closed) {
            checkoutTab.location.href = safeUrl;
          } else if (typeof window !== 'undefined') {
            const opened = window.open(safeUrl, '_blank', 'noopener,noreferrer');
            if (!opened) {
              window.location.href = safeUrl;
            }
          } else {
            Linking.openURL(safeUrl);
          }
          return;
        }
        if (checkoutTab && !checkoutTab.closed) {
          checkoutTab.close();
        }
        if (res.mode === 'sandbox-activated' && res.subscription) {
          setSubscription(res.subscription);
          saveSubscription(res.subscription);
          setPaywallVisible(false);
          setPaywallFeature(null);
          showInAppBanner(
            `👑 Baykuş Pro Aktif (${plan.title})!`,
            res.message,
            'success'
          );
          return;
        }
        setPaywallStatus(res.message);
      } catch (err) {
        if (checkoutTab && !checkoutTab.closed) {
          checkoutTab.close();
        }
        setPaywallStatus((err as Error).message || 'Ödeme başlatılamadı.');
      } finally {
        setPaywallLoading(false);
      }
      return;
    }

    // iOS & ANDROID GERÇEK MAĞAZA İÇİ ABONELİK AKIŞI (Apple StoreKit / Google Play Billing — RevenueCat)
    setPaywallLoading(true);
    try {
      const storeRes = await purchaseNativeStorePlan(plan, authSession?.user?.id || null);
      if (storeRes.ok && storeRes.subscription) {
        setSubscription(storeRes.subscription);
        saveSubscription(storeRes.subscription);
        if (authSession) {
          await syncMobileProToServer(
            authSession.token,
            plan.id,
            Platform.OS === 'ios' ? 'apple-iap' : 'google-play'
          );
        }
        setPaywallVisible(false);
        setPaywallFeature(null);
        showInAppBanner(
          `👑 Baykuş Pro Aktif (${plan.title})!`,
          'Tüm toplu mülakat sınavları, sınırsız AI soru üretici ve Adliye Katiplik Pro açıldı.',
          'success'
        );
      } else if (!storeRes.cancelled) {
        setPaywallStatus(storeRes.message);
      }
    } catch (err) {
      setPaywallStatus((err as Error).message || 'Mağaza ödemesi başlatılamadı.');
    } finally {
      setPaywallLoading(false);
    }
  };

  const handleRestorePurchases = async () => {
    setPaywallLoading(true);
    try {
      // 1) Mobilde önce Apple App Store / Google Play satın alımlarını geri yükle
      if (Platform.OS !== 'web') {
        const nativeRes = await restoreNativeStorePurchases();
        if (nativeRes.ok && nativeRes.subscription?.active) {
          setSubscription(nativeRes.subscription);
          saveSubscription(nativeRes.subscription);
          if (authSession && nativeRes.subscription.planId !== 'free') {
            await syncMobileProToServer(
              authSession.token,
              nativeRes.subscription.planId,
              Platform.OS === 'ios' ? 'apple-iap' : 'google-play'
            );
          }
          setPaywallVisible(false);
          showInAppBanner('👑 Baykuş Pro Geri Yüklendi!', nativeRes.message, 'success');
          return;
        }
      }

      // 2) Ortak Kadro Baykuşu hesabını (Web Shopier veya diğer cihazdaki Pro) sunucudan kontrol et
      if (authSession) {
        const liveUser = await fetchCurrentAuthUser(authSession.token);
        if (liveUser?.subscription?.active) {
          setSubscription(liveUser.subscription);
          saveSubscription(liveUser.subscription);
          setPaywallVisible(false);
          showInAppBanner(
            '👑 Baykuş Pro Doğrulandı!',
            'Hesabına tanımlı aktif Baykuş Pro üyeliği geri yüklendi.',
            'success'
          );
          return;
        }
      }

      if (subscription.active) {
        setPaywallVisible(false);
        showInAppBanner('Satın Alımlar Geri Yüklendi', 'Aktif Baykuş Pro üyeliğin doğrulandı.', 'success');
      } else {
        setPaywallStatus(
          Platform.OS === 'web'
            ? 'Bu hesapta henüz aktif bir Baykuş Pro paketi görünmüyor. Ödeme yaptıysanız 1 dk içinde güncellenir.'
            : 'Bu Apple / Google hesabında veya Kadro Baykuşu hesabında aktif bir Baykuş Pro aboneliği bulunamadı.'
        );
      }
    } finally {
      setPaywallLoading(false);
    }
  };

  const handleSignOut = () => {
    if (profileSyncTimerRef.current) {
      clearTimeout(profileSyncTimerRef.current);
      profileSyncTimerRef.current = null;
    }
    const prevSession = authSession;
    const prevProfile = profile;

    // 0 ms anlık çıkış: Arayüzü ağ isteğini bekletmeden hemen sıfırla
    const resetEmpty = { ...DEFAULT_USER_PROFILE };
    setAuthSession(null);
    setSubscription({ planId: 'free', active: false });
    setProfile(resetEmpty);
    profileRef.current = resetEmpty;
    setAuthReasonMessage(
      'Hesaptan çıkış yaptın. İstediğin yöntemle tekrar giriş yapabilirsin.'
    );
    setAuthModalVisible(true);

    // Yerel depolama temizliği + sunucu yedekleme/oturum kapatma arka planda paralel çalışsın
    void Promise.all([
      saveAuthSession(null),
      saveSubscription({ planId: 'free', active: false }),
      clearStoredProfile(),
    ]).catch(() => {});

    if (prevSession) {
      void (async () => {
        if (hasUserProfileData(prevProfile)) {
          await saveProfileForEmail(prevSession.user.email, prevProfile);
          await syncProfileToAccount(prevSession, prevProfile);
        }
        await logoutAccount(prevSession.token);
      })().catch(() => {});
    }
  };

  const handleDeleteAccount = async () => {
    if (authSession) {
      await deleteAccountPermanently(authSession.token);
    }
    setAuthSession(null);
    await saveAuthSession(null);
    setSubscription({ planId: 'free', active: false });
    saveSubscription({ planId: 'free', active: false });
    const resetAfterDelete = { ...DEFAULT_USER_PROFILE };
    setProfile(resetAfterDelete);
    profileRef.current = resetAfterDelete;
    await clearStoredProfile();
    setAuthReasonMessage('Hesabınız ve bulut kaydınız kalıcı olarak silindi.');
    setAuthModalVisible(true);
  };

  const handleToggleTheme = () => {
    const next = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(next);
    saveThemeMode(next);
  };

  const handleToggleSave = (id: string) => {
    const next = savedIds.includes(id) ? savedIds.filter((x) => x !== id) : [id, ...savedIds];
    setSavedIds(next);
    saveSavedIds(next);
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleToggleDocCheck = (announcementId: string, docId: string) => {
    const existing = trackedApps.find((t) => t.announcementId === announcementId);
    let next: TrackedApplication[];
    if (existing) {
      const checked = existing.checkedDocIds.includes(docId)
        ? existing.checkedDocIds.filter((d) => d !== docId)
        : [...existing.checkedDocIds, docId];
      next = trackedApps.map((t) =>
        t.announcementId === announcementId ? { ...t, checkedDocIds: checked } : t
      );
    } else {
      next = [
        {
          announcementId,
          stage: 1,
          appliedAt: 'Belge Hazırlığında',
          checkedDocIds: [docId],
          watchReserveList: true,
          personalNote: '',
        },
        ...trackedApps,
      ];
    }
    setTrackedApps(next);
    saveTrackedApps(next);
  };

  const handleMarkApplied = (announcementId: string) => {
    const ann = announcements.find((a) => a.id === announcementId);
    if (!ann) return;
    const exists = trackedApps.some((t) => t.announcementId === announcementId);
    if (!exists) {
      const next: TrackedApplication[] = [
        {
          announcementId,
          stage: 1,
          appliedAt: 'Bugün • Az önce',
          checkedDocIds: ann.documents.map((d) => d.id),
          watchReserveList: true,
          personalNote: '',
        },
        ...trackedApps,
      ];
      setTrackedApps(next);
      saveTrackedApps(next);
      showInAppBanner(
        'Yedek takibi açıldı',
        `${ann.institutionShort} başvurunuz takibe alındı. Mülakat veya yedek çağrısında alarm alacaksınız.`,
        'success',
        announcementId
      );
    }
    setSelectedJobId(null);
    setActiveTab('track');
  };

  const handleAdvanceStage = (announcementId: string) => {
    const next = trackedApps.map((t) => {
      if (t.announcementId !== announcementId) return t;
      const nextStage = (t.stage >= 5 ? 1 : t.stage + 1) as 1 | 2 | 3 | 4 | 5;
      return { ...t, stage: nextStage };
    });
    setTrackedApps(next);
    saveTrackedApps(next);
  };

  const handleToggleReserveWatch = (announcementId: string) => {
    const next = trackedApps.map((t) =>
      t.announcementId === announcementId ? { ...t, watchReserveList: !t.watchReserveList } : t
    );
    setTrackedApps(next);
    saveTrackedApps(next);
  };

  const handleRemoveTracked = (announcementId: string) => {
    const next = trackedApps.filter((t) => t.announcementId !== announcementId);
    setTrackedApps(next);
    saveTrackedApps(next);
  };

  const handleSimulateReserveCall = () => {
    const targetApp = trackedApps[0];
    const ann = announcements.find(
      (a) => a.id === (targetApp?.announcementId || 'tarim-4b-istatistik-2026')
    );
    if (!ann) return;

    const newNotice: InstitutionNotice = {
      id: `res-${Date.now()}`,
      announcementId: ann.id,
      institution: ann.institution,
      noticeType: 'yedek',
      title: '🚨 2. Yedek Aday Çağrısı Yayınlandı! (SON 3 GÜN)',
      body: `${ann.institution} resmi duyurularında 2. yedek çağrı listesi yakalandı. Evrak teslimi için 3 iş günü süreniz var!`,
      deadlineDays: 3,
      officialUrl: ann.officialPdfUrl,
      publishedAt: 'Şimdi',
      isCritical: true,
    };

    setNotices((prev) => [newNotice, ...prev]);

    const nextTracked = trackedApps.map((t) =>
      t.announcementId === ann.id
        ? { ...t, stage: 4 as const, latestNotice: newNotice }
        : t
    );
    setTrackedApps(nextTracked);
    saveTrackedApps(nextTracked);

    const newNotif: AppNotification = {
      id: `n-res-${Date.now()}`,
      tier: 'process',
      title: `🚨 YEDEK ÇAĞRISI: ${ann.institutionShort}`,
      body: newNotice.body,
      createdAt: 'Şimdi',
      announcementId: ann.id,
      unread: true,
    };
    const nextNotifs = [newNotif, ...notifications];
    setNotifications(nextNotifs);
    saveNotifications(nextNotifs);

    showInAppBanner(
      `🚨 YEDEK ÇAĞRISI: ${ann.institutionShort}`,
      'Resmi duyuru sayfasında 2. yedek listesi yakalandı! Evrak teslimi için SON 3 GÜN!',
      'danger',
      ann.id
    );
  };

  const handleRequestPushEnable = async () => {
    if (Platform.OS === 'web') {
      const granted = await requestNotificationPermission();
      setPushStatus((prev) => ({
        ...prev,
        permissionGranted: granted,
        statusNote: granted
          ? 'Tarayıcı bildirimleri açıldı.'
          : 'Tarayıcı bildirim izni reddedildi.',
      }));
      showInAppBanner(
        granted ? 'Tarayıcı Bildirimleri Açıldı' : 'Bildirim İzni Verilmedi',
        granted
          ? 'Yeni uygun ilan geldiğinde tarayıcında da bildirim göreceksin.'
          : 'Tarayıcı adres çubuğundaki kilit simgesinden bildirim izni verebilirsin.',
        granted ? 'success' : 'primary'
      );
      return;
    }

    const reg = await registerForRealPushToken();
    if (reg.token) {
      pushTokenRef.current = reg.token;
      const res = await registerPushTokenWithBackend(
        reg.token,
        Platform.OS,
        profileRef.current,
        notifPrefsRef.current
      );
      setPushStatus({
        registered: res.ok,
        isRealDevicePush: reg.isRealDevicePush || Boolean(res.isRealExpoPush),
        permissionGranted: reg.granted,
        statusNote: reg.reason,
      });
      if (reg.isRealDevicePush && res.ok) {
        showInAppBanner(
          'Telefon Bildirimleri Aktif',
          'Profiline uyan yeni ilan açıldığı an telefonuna bildirim gelecek!',
          'success'
        );
        return;
      }
    } else {
      setPushStatus({
        registered: false,
        isRealDevicePush: false,
        permissionGranted: reg.granted,
        statusNote: reg.reason,
      });
    }
    showInAppBanner(
      'Bildirim Durumu',
      reg.reason || 'Telefon ayarlarından Kadro Baykuşu bildirimlerine izin verin.',
      'primary'
    );
  };

  const handleSendTestPush = async () => {
    const token = pushTokenRef.current;
    if (
      Platform.OS !== 'web' &&
      token &&
      (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
    ) {
      const res = await sendTestPushNotificationToDevice(token, profileRef.current);
      if (res.ok) {
        showInAppBanner(
          'Test Bildirimi Gönderildi',
          'Birkaç saniye içinde telefonunun üst çubuğuna bildirim düşecek.',
          'success'
        );
        return;
      }
    }
    // Web veya yerel cihaz testi: anlık yerel / tarayıcı bildirimi tetikle
    const perfectJobs = announcements.filter((a) => evaluations[a.id]?.tier === 'perfect');
    const pick = perfectJobs[0];
    showInAppBanner(
      '🦉 Kadro Baykuşu Test Bildirimi',
      pick
        ? `Profiline %100 uyan örnek ilan: ${pick.institutionShort} — ${pick.title}`
        : 'Otomatik 10 dakikalık tarama aktif. Profiline uyan ilan açıldığı an bildirim gelecek!',
      'success',
      pick?.id
    );
  };

  const handleTriggerSmartScan = () => {
    handleSyncBackend(true);
  };

  const handleContributePoolScore = async (announcementId: string, score: number) => {
    const updatedRemote = await submitScoreToBackendPool(announcementId, score);
    setAnnouncements((prev) =>
      prev.map((a) => {
        if (a.id !== announcementId) return a;
        const pool = updatedRemote || [...a.poolScores, score].sort((x, y) => y - x);
        return { ...a, poolScores: pool };
      })
    );
    showInAppBanner(
      'Anonim Puan Havuzu Güncellendi',
      'Puanın gizli olarak eklendi ve tahmini sıralaman yeniden hesaplandı.',
      'primary'
    );
  };

  const handleAddCommunityNote = (
    announcementId: string,
    text: string,
    category: 'mulakat' | 'kurum' | 'evrak'
  ) => {
    setAnnouncements((prev) =>
      prev.map((a) => {
        if (a.id !== announcementId) return a;
        return {
          ...a,
          communityNotes: [
            {
              id: `cn-${Date.now()}`,
              author: profile.fullName.trim() || authSession?.user.fullName || 'KPSS Adayı',
              verifiedRole: 'Doğrulanmış KPSS Adayı',
              date: 'Az önce',
              category,
              text,
              helpfulCount: 1,
            },
            ...a.communityNotes,
          ],
        };
      })
    );
  };

  const handleTogglePreference = (announcementId: string) => {
    const exists = preferences.some((p) => p.announcementId === announcementId);
    let next: PreferenceItem[];
    if (exists) {
      next = preferences.filter((p) => p.announcementId !== announcementId);
    } else {
      if (preferences.length >= 30) return;
      next = [
        ...preferences,
        { announcementId, city: profile.residenceCity, addedAt: '2026-12-26' },
      ];
    }
    setPreferences(next);
    savePreferences(next);
  };

  const handleMovePreference = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= preferences.length) return;
    const next = [...preferences];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setPreferences(next);
    savePreferences(next);
  };

  const handleApplyDraftToPreferences = (items: PreferenceItem[]) => {
    setPreferences(items);
    savePreferences(items);
    showInAppBanner(
      'AI Taslak Tercih Listesi Aktarıldı',
      `${items.length} sıralık akıllı taslak Araçlar > 30'lu Tercih listene kaydedildi.`,
      'success'
    );
  };

  const handleReorderPreferencesByIds = (orderedIds: string[]) => {
    const byId = new Map(preferences.map((p) => [p.announcementId, p]));
    const next = orderedIds
      .map((id) => byId.get(id))
      .filter((x): x is PreferenceItem => Boolean(x));
    setPreferences(next);
    savePreferences(next);
    showInAppBanner(
      'Tercih Sıralaması Optimize Edildi',
      'Baykuş AI ölü tercih riskini kaldırıp listeni yeniden sıraladı.',
      'success'
    );
  };

  const selectedAnnouncement = selectedJobId
    ? announcements.find((a) => a.id === selectedJobId) || null
    : null;

  const compareItems = compareIds
    .map((id) => {
      const announcement = announcements.find((a) => a.id === id);
      const evaluation = evaluations[id];
      return announcement && evaluation ? { announcement, evaluation } : null;
    })
    .filter((x): x is { announcement: Announcement; evaluation: MatchEvaluation } => Boolean(x));

  const matchingCount = useMemo(
    () => announcements.filter((a) => evaluations[a.id]?.tier === 'perfect').length,
    [announcements, evaluations]
  );

  const mobileNavTabs: Array<{ key: MainTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
    { key: 'feed', label: 'İlanlar', icon: 'document-text-outline' },
    { key: 'matched', label: 'Eşleşenler', icon: 'shield-checkmark-outline' },
    { key: 'track', label: 'Başvurularım', icon: 'clipboard-outline' },
    { key: 'tools', label: 'Araçlar', icon: 'grid-outline' },
    { key: 'profile', label: 'Profil', icon: 'person-outline' },
  ];

  const desktopNavTabs: Array<{ key: MainTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
    { key: 'feed', label: 'İlanlar', icon: 'document-text-outline' },
    { key: 'matched', label: 'Eşleşenler', icon: 'shield-checkmark-outline' },
    { key: 'track', label: 'Başvurularım', icon: 'clipboard-outline' },
    { key: 'tools', label: 'Araçlar', icon: 'grid-outline' },
    { key: 'ai', label: 'Baykuş AI', icon: 'sparkles-outline' },
    { key: 'profile', label: 'Profil', icon: 'person-outline' },
  ];

  return (
    <SafeAreaView style={[styles.safeRoot, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'} />

      {/* Masaüstünde tam genişlik modern web düzeni; telefonda tam ekran mobil uygulama */}
      <View
        style={[
          styles.appShell,
          isDesktopWeb && styles.appShellDesktop,
          {
            backgroundColor: theme.bg,
            borderColor: theme.border,
          },
        ]}
      >
        {/* Canlı Uygulama İçi Push Bildirim Bandı */}
        {toast && (
          <Pressable
            onPress={() => {
              const targetId = toast.announcementId;
              setToast(null);
              if (targetId) setSelectedJobId(targetId);
            }}
            style={[
              styles.toastBanner,
              isDesktopWeb && styles.toastBannerDesktop,
              {
                backgroundColor:
                  toast.tone === 'danger'
                    ? theme.danger
                    : toast.tone === 'success'
                      ? theme.success
                      : theme.primary,
              },
            ]}
          >
            <Ionicons name="notifications" size={18} color="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <Text style={styles.toastTitle} numberOfLines={1}>
                {toast.title}
              </Text>
              <Text style={styles.toastBody} numberOfLines={2}>
                {toast.body}
              </Text>
            </View>
            <Pressable onPress={() => setToast(null)} style={{ padding: 4 }}>
              <Ionicons name="close" size={16} color="#FFFFFF" />
            </Pressable>
          </Pressable>
        )}

        {/* Üst Uygulama Barı (Detay ekranında detayın kendi üst barı görünür) */}
        {!selectedAnnouncement && (
          <View
            style={[
              styles.topHeaderOuter,
              { backgroundColor: theme.surface, borderBottomColor: theme.border },
            ]}
          >
            <View style={[styles.topHeader, isDesktopWeb && styles.topHeaderDesktop]}>
              <Pressable onPress={() => setActiveTab('feed')} style={styles.brandRow}>
                <Image
                  source={require('./assets/icon.png')}
                  style={[
                    styles.logoBadge,
                    { borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(245,183,0,0.65)' },
                  ]}
                />
                <View>
                  <Text style={[styles.brandName, { color: theme.text }]}>Kadro Baykuşu</Text>
                  <Text style={[styles.brandTag, { color: theme.textMuted }]}>
                    KPSS ve Kamu İlanları
                  </Text>
                </View>
              </Pressable>

              {/* Masaüstü Web Üst Menü Sekmeleri */}
              {isDesktopWeb && (
                <View style={styles.desktopNavRow}>
                  {desktopNavTabs.map((t) => {
                    const active = activeTab === t.key;
                    const badgeVal =
                      t.key === 'matched'
                        ? matchingCount
                        : t.key === 'track'
                          ? trackedApps.length
                          : 0;
                    return (
                      <Pressable
                        key={t.key}
                        onPress={() => {
                          if (t.key === 'tools') {
                            setToolsInitialTab(null);
                            setToolsLaunchTick((n) => n + 1);
                          }
                          setActiveTab(t.key);
                        }}
                        style={[
                          styles.desktopNavBtn,
                          active && {
                            backgroundColor:
                              t.key === 'ai'
                                ? theme.goldSoft
                                : theme.primarySoft,
                          },
                        ]}
                      >
                        {t.key === 'ai' ? (
                          <Image
                            source={require('./assets/owl-mascot.png')}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 10,
                              borderWidth: active ? 1.8 : 1,
                              borderColor: active ? '#F5B700' : theme.border,
                            }}
                          />
                        ) : (
                          <Ionicons
                            name={t.icon}
                            size={17}
                            color={active ? theme.primary : theme.textMuted}
                          />
                        )}
                        <Text
                          style={[
                            styles.desktopNavLabel,
                            {
                              color:
                                t.key === 'ai' && active
                                  ? theme.goldText
                                  : active
                                    ? theme.primary
                                    : theme.textMuted,
                              fontWeight: active ? '800' : '600',
                            },
                          ]}
                        >
                          {t.label}
                        </Text>
                        {badgeVal > 0 && (
                          <View
                            style={[
                              styles.desktopNavBadge,
                              { backgroundColor: theme.success },
                            ]}
                          >
                            <Text style={styles.tabBadgeText}>{badgeVal}</Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <View style={styles.headerActions}>
                {!isDesktopWeb && (
                  <Pressable
                    onPress={() => {
                      setAiInitialMode('coach');
                      setActiveTab('ai');
                    }}
                    style={[
                      styles.aiHeaderPill,
                      {
                        backgroundColor: activeTab === 'ai' ? theme.primary : theme.surfaceAlt,
                        borderColor: activeTab === 'ai' ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Image
                      source={require('./assets/owl-mascot.png')}
                      style={{ width: 18, height: 18, borderRadius: 9 }}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: activeTab === 'ai' ? '#FFD966' : theme.text,
                      }}
                    >
                      AI
                    </Text>
                  </Pressable>
                )}

                {!authSession && isDesktopWeb && (
                  <Pressable
                    disabled={authCompleting}
                    onPress={() => {
                      setAuthReasonMessage(null);
                      setAuthModalVisible(true);
                    }}
                    style={[
                      styles.loginHeaderPill,
                      { backgroundColor: '#0B2545', opacity: authCompleting ? 0.8 : 1 },
                    ]}
                  >
                    <Ionicons
                      name={authCompleting ? 'sync-outline' : 'person-add-outline'}
                      size={14}
                      color="#FFD966"
                    />
                    <Text style={styles.loginHeaderPillText}>
                      {authCompleting ? 'Giriş yapılıyor…' : 'Giriş Yap'}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => setNotifModalVisible(true)}
                  style={[
                    styles.headerIconBtn,
                    { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
                  ]}
                  accessibilityLabel="Bildirimler"
                >
                  <Ionicons name="notifications-outline" size={19} color={theme.text} />
                  {unreadNotifCount > 0 && (
                    <View style={[styles.notifDot, { backgroundColor: theme.danger }]}>
                      <Text style={styles.notifDotText}>{unreadNotifCount}</Text>
                    </View>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* Ana Ekran Alanı (Masaüstünde 1240px ortalı geniş içerik) */}
        <View style={[styles.mainContentArea, isDesktopWeb && styles.mainContentDesktop]}>
          {selectedAnnouncement ? (
            <DetailScreen
              announcement={selectedAnnouncement}
              evaluation={evaluations[selectedAnnouncement.id]}
              profile={profile}
              trackedApp={trackedApps.find((t) => t.announcementId === selectedAnnouncement.id)}
              isSaved={savedIds.includes(selectedAnnouncement.id)}
              isInPreferences={preferences.some((p) => p.announcementId === selectedAnnouncement.id)}
              theme={theme}
              onBack={handleBackFromDetail}
              onToggleSave={() => handleToggleSave(selectedAnnouncement.id)}
              onTogglePreference={() => handleTogglePreference(selectedAnnouncement.id)}
              onToggleDocCheck={(docId) => handleToggleDocCheck(selectedAnnouncement.id, docId)}
              onMarkApplied={() => handleMarkApplied(selectedAnnouncement.id)}
              onContributePoolScore={(s) => handleContributePoolScore(selectedAnnouncement.id, s)}
              onAddCommunityNote={(txt, cat) =>
                handleAddCommunityNote(selectedAnnouncement.id, txt, cat)
              }
              onLaunchInterviewSim={(annId) => {
                setSelectedJobId(null);
                setAiInitialMode('interview');
                setAiInterviewJobId(annId);
                setActiveTab('ai');
              }}
              onOpenKeyboardTest={() => {
                setSelectedJobId(null);
                setToolsInitialTab('keyboard');
                setToolsLaunchTick((n) => n + 1);
                setActiveTab('tools');
              }}
              onOpenProfile={() => {
                setSelectedJobId(null);
                setActiveTab('profile');
              }}
            />
          ) : activeTab === 'feed' ? (
            <FeedScreen
              profile={profile}
              announcements={announcements}
              evaluations={evaluations}
              savedIds={savedIds}
              trackedIds={trackedApps.map((t) => t.announcementId)}
              compareIds={compareIds}
              theme={theme}
              backendConnected={backendConnected}
              lastSyncedAt={lastSyncedAt}
              onSelectAnnouncement={(id) => setSelectedJobId(id)}
              onToggleSave={handleToggleSave}
              onToggleCompare={handleToggleCompare}
              onAddToCalendar={handleQuickAddAnnouncementCalendar}
              onOpenCompare={() => setCompareModalVisible(true)}
              onClearCompare={() => setCompareIds([])}
              onSyncNow={() => handleSyncBackend(true)}
              onOpenLiveRadar={() => setRadarModalVisible(true)}
              onOpenMatched={() => setActiveTab('matched')}
              onOpenAiCoach={() => {
                setAiInitialMode('coach');
                setActiveTab('ai');
              }}
              onOpenProfile={() => setActiveTab('profile')}
              onOpenTool={(tool) => {
                if (tool === 'ai_pref') {
                  setAiInitialMode('draft_pref');
                  setActiveTab('ai');
                } else {
                  setToolsInitialTab(tool);
                  setToolsLaunchTick((n) => n + 1);
                  setActiveTab('tools');
                }
              }}
            />
          ) : activeTab === 'matched' ? (
            <MatchedScreen
              profile={profile}
              announcements={announcements}
              evaluations={evaluations}
              savedIds={savedIds}
              trackedIds={trackedApps.map((t) => t.announcementId)}
              compareIds={compareIds}
              theme={theme}
              isPro={subscription.active}
              onSelectAnnouncement={(id) => setSelectedJobId(id)}
              onToggleSave={handleToggleSave}
              onToggleCompare={handleToggleCompare}
              onAddToCalendar={handleQuickAddAnnouncementCalendar}
              onOpenProfile={() => setActiveTab('profile')}
              onOpenPaywall={handleOpenPaywall}
              onOpenFeed={() => setActiveTab('feed')}
            />
          ) : activeTab === 'ai' ? (
            <KadroAiScreen
              profile={profile}
              announcements={announcements}
              evaluations={evaluations}
              theme={theme}
              initialMode={aiInitialMode}
              initialAnnouncementId={aiInterviewJobId}
              aiModeLabel={aiModeLabel}
              onOpenAnnouncement={(id) => setSelectedJobId(id)}
              onApplyDraftToPreferences={handleApplyDraftToPreferences}
            />
          ) : activeTab === 'track' ? (
            <TrackScreen
              trackedApps={trackedApps}
              announcements={announcements}
              notices={notices}
              theme={theme}
              onOpenAnnouncement={(id) => setSelectedJobId(id)}
              onAdvanceStage={handleAdvanceStage}
              onToggleReserveWatch={handleToggleReserveWatch}
              onRemoveTracked={handleRemoveTracked}
              onSimulateReserveCall={handleSimulateReserveCall}
              onAddProcessToCalendar={async (ann, stageLbl) => {
                const msg = await addTrackedProcessToCalendar(ann, stageLbl);
                showInAppBanner('📅 Süreç Takvime Eklendi!', msg, 'success', ann.id);
              }}
              onAddNoticeToCalendar={async (notice) => {
                const msg = await addNoticeToCalendar(notice);
                showInAppBanner('📅 Duyuru Takvime Eklendi!', msg, 'success', notice.announcementId);
              }}
              onOpenFeed={() => setActiveTab('feed')}
            />
          ) : activeTab === 'tools' ? (
            <ToolsScreen
              profile={profile}
              announcements={announcements}
              evaluations={evaluations}
              preferences={preferences}
              widgetSnapshot={widgetSnapshot}
              widgetConfig={widgetConfig}
              theme={theme}
              isPro={subscription.active}
              initialTab={toolsInitialTab}
              launchTick={toolsLaunchTick}
              onOpenPaywall={handleOpenPaywall}
              onApplyCalculatedScore={(lvl: EducationLevel, score: number) => {
                const key = lvl === 'lisans' ? 'P3' : lvl === 'onlisans' ? 'P93' : 'P94';
                handleUpdateProfile({
                  ...profile,
                  educationLevel: lvl,
                  scores: { ...profile.scores, [key]: score },
                });
                showInAppBanner(
                  'Puan Profiline Uygulandı',
                  `${key} puanın ${score.toFixed(2)} olarak güncellendi. İlanlar yeniden eşleştirildi!`,
                  'success'
                );
              }}
              onMovePreference={handleMovePreference}
              onRemovePreference={handleTogglePreference}
              onAddPreference={handleTogglePreference}
              onOpenAnnouncement={(id) => setSelectedJobId(id)}
              onOpenAiPreferenceBuilder={() => {
                setAiInitialMode('draft_pref');
                setActiveTab('ai');
              }}
              onOpenAiInterviewSim={() => {
                setAiInitialMode('interview');
                setActiveTab('ai');
              }}
              onReorderPreferencesByIds={handleReorderPreferencesByIds}
              onUpdateWidgetConfig={(cfg) => {
                setWidgetConfig(cfg);
                saveWidgetConfig(cfg);
              }}
              onSyncWidgetNow={() => {
                syncWidgetSnapshotStorage(widgetSnapshot);
                showInAppBanner(
                  '📱 Widget Verisi Güncellendi',
                  `Ana ekran ve kilit ekranı widget bilgilerin (${widgetSnapshot.matchingCount} ilan) güncellendi.`,
                  'primary'
                );
              }}
              onQuickAddAnnouncementCalendar={handleQuickAddAnnouncementCalendar}
              onCalendarToast={(msg) => showInAppBanner('📅 Takvim Güncellendi!', msg, 'success')}
            />
          ) : (
            <ProfileScreen
              profile={profile}
              authSession={authSession}
              subscription={subscription}
              theme={theme}
              onUpdateProfile={handleUpdateProfile}
              onToggleTheme={handleToggleTheme}
              onOpenOnboarding={() => setOnboardingVisible(true)}
              onOpenAuth={() => {
                setAuthReasonMessage(null);
                setAuthModalVisible(true);
              }}
              onOpenPaywall={() => handleOpenPaywall()}
              onSignOut={handleSignOut}
              onDeleteAccount={handleDeleteAccount}
              onOpenNotifications={() => setNotifModalVisible(true)}
              onStartFeatureTour={() => startFeatureTour(false)}
            />
          )}
        </View>

        {/* Alt Navigasyon (Yumuşak Pill Aktif Göstergeli Modern 5'li Bar) */}
        {!selectedAnnouncement && !isDesktopWeb && (
          <View style={[styles.bottomNav, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
            {mobileNavTabs.map((t) => {
              const active = activeTab === t.key;
              const badgeVal =
                t.key === 'matched'
                  ? matchingCount
                  : t.key === 'track'
                    ? trackedApps.length
                    : 0;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => {
                    if (t.key === 'tools') {
                      setToolsInitialTab(null);
                      setToolsLaunchTick((n) => n + 1);
                    }
                    setActiveTab(t.key);
                  }}
                  style={styles.navItem}
                >
                  <View
                    style={[
                      styles.navPillWrap,
                      active && { backgroundColor: theme.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name={t.icon}
                      size={21}
                      color={active ? theme.primary : theme.textMuted}
                    />
                    {badgeVal > 0 && (
                      <View style={[styles.tabBadge, { backgroundColor: theme.success }]}>
                        <Text style={styles.tabBadgeText}>{badgeVal}</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.navLabel,
                      {
                        color: active ? theme.primary : theme.textMuted,
                        fontWeight: active ? '800' : '600',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* İlk Giriş & Kayıt Tanıtım Bulutları (Geç Tuşlu Adım Adım Rehber) */}
        <FeatureTourOverlay
          visible={tourVisible && !authModalVisible && !onboardingVisible}
          stepIndex={tourStep}
          isDesktop={isDesktopWeb}
          isProfileBlank={isProfileBlank(profile)}
          theme={theme}
          onStepChange={handleTourStepChange}
          onSkip={handleSkipTour}
          onComplete={handleCompleteTour}
        />
      </View>

      {/* Modallar */}
      <NotificationsModal
        visible={notifModalVisible}
        notifications={notifications}
        prefs={notifPrefs}
        pushStatus={pushStatus}
        theme={theme}
        onClose={() => setNotifModalVisible(false)}
        onMarkAllRead={() => {
          const next = notifications.map((n) => ({ ...n, unread: false }));
          setNotifications(next);
          saveNotifications(next);
        }}
        onPressNotification={(n) => {
          const next = notifications.map((x) => (x.id === n.id ? { ...x, unread: false } : x));
          setNotifications(next);
          saveNotifications(next);
          setNotifModalVisible(false);
          if (n.announcementId) setSelectedJobId(n.announcementId);
        }}
        onUpdatePrefs={(p) => {
          setNotifPrefs(p);
          notifPrefsRef.current = p;
          saveNotifPrefs(p);
          syncDevicePushSubscription(profileRef.current, p).catch(() => {});
        }}
        onTriggerSmartScan={handleTriggerSmartScan}
        onRequestPushEnable={handleRequestPushEnable}
        onSendTestPush={handleSendTestPush}
      />

      <CompareModal
        visible={compareModalVisible}
        items={compareItems}
        theme={theme}
        onClose={() => setCompareModalVisible(false)}
        onOpenDetail={(id) => setSelectedJobId(id)}
      />

      <OnboardingModal
        visible={onboardingVisible}
        initialProfile={profile}
        theme={theme}
        onDismiss={() => setOnboardingVisible(false)}
        onComplete={(p) => {
          handleUpdateProfile(p);
          setOnboardingVisible(false);
          setActiveTab('matched');
          showInAppBanner(
            'Profilin hazır',
            'Sana uyan ilanları en üste sıraladık.',
            'success'
          );
        }}
      />

      <PaywallModal
        visible={paywallVisible}
        theme={theme}
        currentPlan={subscription}
        livePrices={liveStorePrices}
        contextFeature={paywallFeature}
        statusMessage={paywallStatus}
        loading={paywallLoading}
        onClose={() => {
          setPaywallVisible(false);
          setPaywallFeature(null);
          setPaywallStatus(null);
        }}
        onActivatePlan={handleActivatePlan}
        onRestorePurchases={handleRestorePurchases}
      />

      <AuthModal
        visible={authModalVisible}
        theme={theme}
        reasonMessage={authReasonMessage}
        onAuthSuccess={handleAuthSuccess}
        onContinueAsGuest={() => {
          saveGuestAcknowledged(true);
          setAuthModalVisible(false);
          setAuthReasonMessage(null);
          if (!tourSeenRef.current) {
            startFeatureTour(false);
          }
        }}
      />

      <LiveRadarModal
        visible={radarModalVisible}
        snapshot={crawlerSnapshot}
        totalAnnouncements={announcements.length}
        microQuotaCount={announcements.filter((a) => a.quota <= 5).length}
        theme={theme}
        onClose={() => setRadarModalVisible(false)}
        onScanComplete={(snap, freshAnns) => {
          setCrawlerSnapshot(snap);
          setLastSyncedAt(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
          if (freshAnns && freshAnns.length > 0) setAnnouncements(freshAnns);
          showInAppBanner(
            '7 Resmi Kanal Tarandı!',
            `${snap.totalAnnouncementsInFeed} ilan ve ${snap.microQuotaCount} mikro-kontenjanlı fırsat güncel.`,
            'primary'
          );
        }}
        onAnnouncementAdded={(created) => {
          setAnnouncements((prev) => [created, ...prev]);
          const ev = evaluateAnnouncementMatch(created, profile);
          const notif: AppNotification = {
            id: `n-live-${Date.now()}`,
            tier: ev.tier === 'perfect' ? 'match' : 'digest',
            title:
              ev.tier === 'perfect'
                ? `⚡ Yeni ${created.quota} Kontenjanlı Uygun İlan: ${created.institutionShort}`
                : `Yeni Yerel İlan Eklendi: ${created.institutionShort}`,
            body: `${created.title} • Uyum: %${ev.matchPercentage} • Hemen incele ve başvur!`,
            createdAt: 'Şimdi',
            announcementId: created.id,
            unread: true,
          };
          const nextNotifs = [notif, ...notifications];
          setNotifications(nextNotifs);
          saveNotifications(nextNotifs);
          showInAppBanner(
            notif.title,
            notif.body,
            ev.tier === 'perfect' ? 'success' : 'primary',
            created.id
          );
        }}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <KadroBaykusuApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    alignItems: 'center',
  },
  appShell: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 760 : undefined,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    overflow: 'hidden',
  },
  appShellDesktop: {
    maxWidth: '100%',
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  toastBanner: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    zIndex: 99,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 8,
  },
  toastBannerDesktop: {
    maxWidth: 520,
    left: undefined,
    right: 24,
    top: 76,
  },
  toastTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  toastBody: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 11.5,
    marginTop: 1,
  },
  topHeaderOuter: {
    width: '100%',
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  topHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  topHeaderDesktop: {
    maxWidth: 1240,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  desktopNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  desktopNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 11,
  },
  desktopNavLabel: {
    fontSize: 13.5,
  },
  desktopNavBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  mainContentArea: {
    flex: 1,
    width: '100%',
  },
  mainContentDesktop: {
    maxWidth: 1240,
    alignSelf: 'center',
    paddingHorizontal: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 11,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  loginHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  loginHeaderPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notifDotText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 7,
    paddingBottom: 9,
    paddingHorizontal: 6,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navPillWrap: {
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  navLabel: {
    fontSize: 11,
  },
  tabBadge: {
    position: 'absolute',
    top: -3,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
});
