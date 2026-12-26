import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { ThemePalette } from '../theme';
import { AuthSession as KadroAuthSession } from '../types';
import {
  AuthProvidersConfig,
  fetchAuthProvidersConfig,
  loginWithOAuthProvider,
  sendEmailAuthCode,
  SendOtpResponse,
  verifyEmailAuthCode,
} from '../services/authClient';

WebBrowser.maybeCompleteAuthSession();

interface AuthModalProps {
  visible: boolean;
  theme: ThemePalette;
  reasonMessage?: string | null;
  onAuthSuccess: (session: KadroAuthSession, isNewUser: boolean) => void;
  onContinueAsGuest: () => void;
}

type AuthStep = 'choose' | 'email-enter' | 'email-otp' | 'social-preview';

interface AppleIdSignInResponse {
  authorization?: {
    code?: string;
    id_token?: string;
    state?: string;
  };
  user?: {
    email?: string;
    name?: { firstName?: string; lastName?: string };
  };
}

interface GsiPromptNotification {
  isDisplayed?: () => boolean;
  isNotDisplayed?: () => boolean;
  isSkippedMoment?: () => boolean;
  isDismissedMoment?: () => boolean;
  getDismissedReason?: () => string;
}

interface WebAuthWindow {
  AppleID?: {
    auth?: {
      init: (config: {
        clientId: string;
        scope: string;
        redirectURI: string;
        state: string;
        nonce?: string;
        usePopup: boolean;
      }) => void;
      signIn: () => Promise<AppleIdSignInResponse>;
    };
  };
  google?: {
    accounts?: {
      id?: {
        initialize: (config: {
          client_id: string;
          use_fedcm_for_prompt?: boolean;
          auto_select?: boolean;
          cancel_on_tap_outside?: boolean;
          callback: (resp: { credential?: string }) => void;
        }) => void;
        prompt: (cb?: (notification: GsiPromptNotification) => void) => void;
      };
    };
  };
}

export const AuthModal: React.FC<AuthModalProps> = ({
  visible,
  theme,
  reasonMessage,
  onAuthSuccess,
  onContinueAsGuest,
}) => {
  const [step, setStep] = useState<AuthStep>('choose');
  const [loadingProvider, setLoadingProvider] = useState<'apple' | 'google' | 'email' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // E-posta & 6 haneli OTP durumu
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpMeta, setOtpMeta] = useState<SendOtpResponse | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Web/Geliştirme ortamında Google/Apple önizleme formu
  const [socialPreviewProvider, setSocialPreviewProvider] = useState<'apple' | 'google'>('google');
  const [socialEmail, setSocialEmail] = useState('');
  const [socialName, setSocialName] = useState('');
  const [serverProviders, setServerProviders] = useState<AuthProvidersConfig | null>(null);

  // Açılışta sunucu OAuth yapılandırmasını önceden yükle (iOS Safari user-gesture korunumu için)
  useEffect(() => {
    fetchAuthProvidersConfig().then(setServerProviders).catch(() => {});
  }, []);

  useEffect(() => {
    if (!visible) {
      setErrorMsg(null);
      setLoadingProvider(null);
      return;
    }
    setStep('choose');
    setOtpCode('');
    setOtpMeta(null);
    setErrorMsg(null);
    fetchAuthProvidersConfig().then(setServerProviders).catch(() => {});
  }, [visible]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  // 1) Apple ile Giriş Yap (iOS Native Sign in with Apple + Web/Android fallback)
  const handleApplePress = async () => {
    setErrorMsg(null);
    setLoadingProvider('apple');
    try {
      if (Platform.OS === 'ios') {
        const available = await AppleAuthentication.isAvailableAsync();
        if (available) {
          const cred = await AppleAuthentication.signInAsync({
            requestedScopes: [
              AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
              AppleAuthentication.AppleAuthenticationScope.EMAIL,
            ],
          });
          const assembledName = [cred.fullName?.givenName, cred.fullName?.familyName]
            .filter(Boolean)
            .join(' ')
            .trim();
          const res = await loginWithOAuthProvider({
            provider: 'apple',
            identityToken: cred.identityToken || undefined,
            email: cred.email || undefined,
            fullName: assembledName || undefined,
            providerSub: cred.user,
          });
          onAuthSuccess({ token: res.token, user: res.user }, res.isNewUser);
          return;
        }
      }

      // Web'de Apple Services ID tanımlıysa önce Apple JS SDK (usePopup: true — iOS Safari & PWA'da
      // Face ID doğrudan sayfa içinde tamamlanır, iCloud web girişine atmaz), yoksa form_post fallback
      const appleServiceId =
        serverProviders?.appleServiceId || process.env.EXPO_PUBLIC_APPLE_SERVICE_ID;
      if (Platform.OS === 'web' && appleServiceId && typeof window !== 'undefined') {
        const redirectUri = `${window.location.origin}/api/auth/apple/callback`;
        const nonce = String(Date.now());
        const appleSdk = (window as unknown as WebAuthWindow).AppleID?.auth;
        if (appleSdk) {
          try {
            appleSdk.init({
              clientId: appleServiceId,
              scope: 'name email',
              redirectURI: redirectUri,
              state: 'apple_oauth',
              nonce,
              usePopup: true,
            });
            const data = await appleSdk.signIn();
            const idToken = data?.authorization?.id_token;
            if (!idToken) {
              throw new Error('Apple kimlik belirteci alınamadı.');
            }
            const assembledName = [data.user?.name?.firstName, data.user?.name?.lastName]
              .filter(Boolean)
              .join(' ')
              .trim();
            const res = await loginWithOAuthProvider({
              provider: 'apple',
              identityToken: idToken,
              email: data.user?.email || undefined,
              fullName: assembledName || undefined,
            });
            onAuthSuccess({ token: res.token, user: res.user }, res.isNewUser);
            return;
          } catch (appleErr) {
            const errCode = (appleErr as { error?: string })?.error;
            if (errCode === 'popup_closed_by_user' || errCode === 'user_cancelled_authorize') {
              return;
            }
            // Tarayıcı popup'ı desteklemezse form_post yönlendirmesine geç
          }
        }
        const appleUrl =
          `https://appleid.apple.com/auth/authorize` +
          `?client_id=${encodeURIComponent(appleServiceId)}` +
          `&redirect_uri=${encodeURIComponent(redirectUri)}` +
          `&response_type=${encodeURIComponent('code id_token')}` +
          `&scope=${encodeURIComponent('name email')}` +
          `&response_mode=form_post` +
          `&state=apple_oauth` +
          `&nonce=${encodeURIComponent(nonce)}`;
        window.location.href = appleUrl;
        return;
      }

      // Yerel geliştirme ortamında (localhost) test önizlemesi; canlı web'de açık bilgilendirme
      const isLocalWeb =
        Platform.OS === 'web' &&
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      if (Platform.OS === 'web' && !isLocalWeb) {
        setErrorMsg(
          'Web tarayıcısında Apple ile giriş için Apple Services ID ayarı bekleniyor. Aynı e-posta adresinle Google Hesabı veya 6 haneli e-posta kodu kullanarak hesabına anında girebilirsin.'
        );
        return;
      }

      // Yerel geliştirme önizlemesi
      setSocialPreviewProvider('apple');
      setSocialEmail('aday@icloud.com');
      setSocialName('');
      setStep('social-preview');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'ERR_REQUEST_CANCELED') {
        setErrorMsg((err as Error).message || 'Apple ile giriş yapılamadı.');
      }
    } finally {
      setLoadingProvider(null);
    }
  };

  // 2) Google Hesabı ile Giriş Yap (Gerçek Google Hesap Seçici OAuth + yerel test önizlemesi)
  const handleGooglePress = async () => {
    setErrorMsg(null);
    setLoadingProvider('google');
    try {
      const googleClientId =
        (Platform.OS === 'ios'
          ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
            process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
          : Platform.OS === 'android'
            ? process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ||
              process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
            : process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) ||
        serverProviders?.googleClientId ||
        undefined;

      if (googleClientId) {
        const nonce = String(Date.now());

        // WEB: Önce Google Identity Services (Chrome / Android'de kayıtlı hesapları tek tıkla açar),
        // desteklenmezse standart accounts.google.com hesap seçiciye yönlendir
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          const redirectUri = window.location.origin;
          const fallbackToRedirect = () => {
            const authUrl =
              `https://accounts.google.com/o/oauth2/v2/auth` +
              `?client_id=${encodeURIComponent(googleClientId)}` +
              `&redirect_uri=${encodeURIComponent(redirectUri)}` +
              `&response_type=id_token` +
              `&scope=${encodeURIComponent('openid email profile')}` +
              `&prompt=select_account` +
              `&state=google_oauth` +
              `&nonce=${encodeURIComponent(nonce)}`;
            window.location.href = authUrl;
          };

          const gsi = (window as unknown as WebAuthWindow).google?.accounts?.id;
          if (gsi) {
            const handledByPopup = await new Promise<boolean>((resolve) => {
              let settled = false;
              const finish = (ok: boolean) => {
                if (!settled) {
                  settled = true;
                  resolve(ok);
                }
              };
              const safetyTimer = setTimeout(() => finish(false), 1800);
              try {
                gsi.initialize({
                  client_id: googleClientId,
                  use_fedcm_for_prompt: true,
                  auto_select: false,
                  cancel_on_tap_outside: true,
                  callback: async (resp: { credential?: string }) => {
                    clearTimeout(safetyTimer);
                    if (!resp?.credential) {
                      finish(false);
                      return;
                    }
                    try {
                      const res = await loginWithOAuthProvider({
                        provider: 'google',
                        idToken: resp.credential,
                      });
                      onAuthSuccess({ token: res.token, user: res.user }, res.isNewUser);
                      finish(true);
                    } catch (e) {
                      setErrorMsg((e as Error).message || 'Google ile giriş yapılamadı.');
                      finish(true);
                    }
                  },
                });
                gsi.prompt((notification: GsiPromptNotification) => {
                  if (notification.isDisplayed?.()) {
                    clearTimeout(safetyTimer);
                    return;
                  }
                  if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
                    clearTimeout(safetyTimer);
                    finish(false);
                  } else if (notification.isDismissedMoment?.()) {
                    clearTimeout(safetyTimer);
                    if (notification.getDismissedReason?.() !== 'credential_returned') {
                      finish(true);
                    }
                  }
                });
              } catch {
                clearTimeout(safetyTimer);
                finish(false);
              }
            });
            if (handledByPopup) {
              return;
            }
          }
          fallbackToRedirect();
          return;
        }

        // MOBİL (iOS / Android): Sistem tarayıcısı üzerinden Google Hesap Seçici
        const redirectUri = AuthSession.makeRedirectUri({ scheme: 'kadrobaykusu' });
        const authUrl =
          `https://accounts.google.com/o/oauth2/v2/auth` +
          `?client_id=${encodeURIComponent(googleClientId)}` +
          `&redirect_uri=${encodeURIComponent(redirectUri)}` +
          `&response_type=id_token` +
          `&scope=${encodeURIComponent('openid email profile')}` +
          `&prompt=select_account` +
          `&nonce=${encodeURIComponent(nonce)}`;

        const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
        if (result.type === 'success' && result.url) {
          const hash = result.url.split('#')[1] || '';
          const params = new URLSearchParams(hash);
          const idToken = params.get('id_token');
          if (!idToken) {
            throw new Error('Google oturum belirteci alınamadı.');
          }
          const res = await loginWithOAuthProvider({
            provider: 'google',
            idToken,
          });
          onAuthSuccess({ token: res.token, user: res.user }, res.isNewUser);
          return;
        }
        return;
      }

      // Google OAuth Client ID henüz tanımlanmadıysa test akışı ekranını aç
      setSocialPreviewProvider('google');
      setSocialEmail('omer.aday@gmail.com');
      setSocialName('Google Kullanıcısı');
      setStep('social-preview');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Google ile giriş yapılamadı.');
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleConfirmSocialPreview = async () => {
    setErrorMsg(null);
    if (!socialEmail.trim() || !socialEmail.includes('@')) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    setLoadingProvider(socialPreviewProvider);
    try {
      const res = await loginWithOAuthProvider({
        provider: socialPreviewProvider,
        email: socialEmail.trim(),
        fullName: socialName.trim() || undefined,
      });
      onAuthSuccess({ token: res.token, user: res.user }, res.isNewUser);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Giriş tamamlanamadı.');
    } finally {
      setLoadingProvider(null);
    }
  };

  // 3) E-posta ile 6 Haneli Doğrulama Kodu Gönder
  const handleSendOtp = async () => {
    setErrorMsg(null);
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi girin (örn. ad@gmail.com).');
      return;
    }
    setLoadingProvider('email');
    try {
      const res = await sendEmailAuthCode(cleanEmail, fullName);
      setOtpMeta(res);
      setOtpCode('');
      setCooldown(res.cooldownSec || 45);
      setStep('email-otp');
    } catch (err) {
      setErrorMsg((err as Error).message || 'Doğrulama kodu gönderilemedi.');
    } finally {
      setLoadingProvider(null);
    }
  };

  // 4) 6 Haneli Kodu Doğrula ve Oturum Aç
  const handleVerifyOtp = async (overrideCode?: string) => {
    setErrorMsg(null);
    const cleanCode = (overrideCode ?? otpCode).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setErrorMsg('Lütfen e-postanıza gelen 6 haneli doğrulama kodunu eksiksiz girin.');
      return;
    }
    setLoadingProvider('email');
    try {
      const res = await verifyEmailAuthCode(email.trim(), cleanCode, fullName);
      onAuthSuccess({ token: res.token, user: res.user }, res.isNewUser);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Kod doğrulanamadı.');
    } finally {
      setLoadingProvider(null);
    }
  };

  const isDark = theme.mode === 'dark';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: theme.bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Üst Marka Başlığı */}
          <View style={styles.brandHeader}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.brandLogo}
            />
            <Text style={[styles.brandTitle, { color: theme.text }]}>Kadro Baykuşu</Text>
            <Text style={[styles.brandSub, { color: theme.textMuted }]}>
              KPSS, valilik, adliye ve belediye ilanlarını tek yerden takip et.
            </Text>
          </View>

          {reasonMessage && (
            <View
              style={[
                styles.infoBanner,
                { backgroundColor: theme.primarySoft, borderColor: theme.primary },
              ]}
            >
              <Ionicons name="information-circle" size={18} color={theme.primary} />
              <Text style={[styles.infoBannerText, { color: theme.text }]}>{reasonMessage}</Text>
            </View>
          )}

          {errorMsg && (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
              ]}
            >
              <Ionicons name="alert-circle" size={18} color={theme.danger} />
              <Text style={[styles.errorBannerText, { color: theme.danger }]}>{errorMsg}</Text>
            </View>
          )}

          {/* ADIM 1: 3 GİRİŞ / ÜYELİK SEÇENEĞİ */}
          {step === 'choose' && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.cardHeading, { color: theme.text }]}>
                Üye Ol veya Giriş Yap
              </Text>
              <Text style={[styles.cardDesc, { color: theme.textMuted }]}>
                Nasıl devam etmek istersin? E-posta ile girersen her seferinde mailine 6 haneli tek kullanımlık kod gönderiyoruz.
              </Text>

              {/* 1. Apple ile Giriş Yap */}
              <Pressable
                onPress={handleApplePress}
                disabled={loadingProvider !== null}
                style={({ pressed }) => [
                  styles.authBtn,
                  {
                    backgroundColor: isDark ? '#FFFFFF' : '#000000',
                    opacity: pressed || loadingProvider ? 0.88 : 1,
                  },
                ]}
              >
                {loadingProvider === 'apple' ? (
                  <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} size="small" />
                ) : (
                  <Ionicons name="logo-apple" size={21} color={isDark ? '#000000' : '#FFFFFF'} />
                )}
                <Text style={[styles.authBtnText, { color: isDark ? '#000000' : '#FFFFFF' }]}>
                  Apple ile Giriş Yap
                </Text>
              </Pressable>

              {/* 2. Google Hesabı ile Giriş Yap */}
              <Pressable
                onPress={handleGooglePress}
                disabled={loadingProvider !== null}
                style={({ pressed }) => [
                  styles.authBtn,
                  {
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderWidth: 1.4,
                    borderColor: isDark ? '#334155' : '#CBD5E1',
                    opacity: pressed || loadingProvider ? 0.88 : 1,
                  },
                ]}
              >
                {loadingProvider === 'google' ? (
                  <ActivityIndicator color={theme.text} size="small" />
                ) : (
                  <Ionicons name="logo-google" size={19} color="#EA4335" />
                )}
                <Text style={[styles.authBtnText, { color: theme.text }]}>
                  Google Hesabı ile Giriş Yap
                </Text>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
                <Text style={[styles.dividerText, { color: theme.textMuted }]}>veya</Text>
                <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
              </View>

              {/* 3. E-posta ile Giriş Yap / Üye Ol */}
              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setStep('email-enter');
                }}
                disabled={loadingProvider !== null}
                style={({ pressed }) => [
                  styles.authBtn,
                  {
                    backgroundColor: '#0B2545',
                    opacity: pressed || loadingProvider ? 0.88 : 1,
                  },
                ]}
              >
                <Ionicons name="mail-outline" size={20} color="#FFD966" />
                <Text style={[styles.authBtnText, { color: '#FFFFFF' }]}>
                  E-posta ile Giriş Yap / Üye Ol
                </Text>
              </Pressable>

              <Text style={[styles.securityFoot, { color: theme.textMuted }]}>
                Şifre ezberlemene gerek yok; T.C. kimlik numaran veya ücret istenmez.
              </Text>
            </View>
          )}

          {/* ADIM 2: E-POSTA ADRESİ GİRİŞİ */}
          {step === 'email-enter' && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setStep('choose');
                }}
                style={styles.backLink}
              >
                <Ionicons name="arrow-back" size={16} color={theme.primary} />
                <Text style={[styles.backLinkText, { color: theme.primary }]}>
                  Tüm giriş seçeneklerine dön
                </Text>
              </Pressable>

              <Text style={[styles.cardHeading, { color: theme.text }]}>
                E-posta ile Giriş / Üyelik
              </Text>
              <Text style={[styles.cardDesc, { color: theme.textMuted }]}>
                Hem yeni üyelikte hem hesaptan çıkıp tekrar girerken e-postana 6 haneli doğrulama kodu gönderilir.
              </Text>

              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>E-posta Adresin</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="ornek@gmail.com"
                placeholderTextColor={theme.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>
                Ad Soyad (İlk kez üye oluyorsan — opsiyonel)
              </Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Adın Soyadın"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              <Pressable
                onPress={handleSendOtp}
                disabled={loadingProvider === 'email'}
                style={[styles.authBtn, { backgroundColor: '#0B2545', marginTop: 6 }]}
              >
                {loadingProvider === 'email' ? (
                  <ActivityIndicator color="#FFD966" size="small" />
                ) : (
                  <Ionicons name="paper-plane-outline" size={18} color="#FFD966" />
                )}
                <Text style={[styles.authBtnText, { color: '#FFFFFF' }]}>
                  {loadingProvider === 'email'
                    ? 'Kod Gönderiliyor...'
                    : '6 Haneli Doğrulama Kodu Gönder'}
                </Text>
              </Pressable>
            </View>
          )}

          {/* ADIM 3: 6 HANELİ E-POSTA DOĞRULAMA KODU */}
          {step === 'email-otp' && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setStep('email-enter');
                }}
                style={styles.backLink}
              >
                <Ionicons name="arrow-back" size={16} color={theme.primary} />
                <Text style={[styles.backLinkText, { color: theme.primary }]}>
                  E-posta adresini değiştir
                </Text>
              </Pressable>

              <View
                style={[
                  styles.purposeBadge,
                  {
                    backgroundColor: otpMeta?.isNewUser ? theme.successSoft : theme.primarySoft,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: otpMeta?.isNewUser ? theme.success : theme.primary,
                  }}
                >
                  {otpMeta?.isNewUser
                    ? '✨ Yeni Üyelik Doğrulaması'
                    : '🔑 Tekrar Hoş Geldin — Güvenli Giriş'}
                </Text>
              </View>

              <Text style={[styles.cardHeading, { color: theme.text }]}>
                6 Haneli Kodu Gir
              </Text>
              <Text style={[styles.cardDesc, { color: theme.textMuted }]}>
                <Text style={{ fontWeight: '800', color: theme.text }}>{email.trim()}</Text>{' '}
                adresine 6 haneli tek kullanımlık doğrulama kodu gönderdik. (10 dk geçerlidir.)
              </Text>

              {/* Yerel test modu: SMTP şifresi girilmeden de akışı anında test edebilmek için */}
              {otpMeta?.deliveryMode === 'dev-preview' && otpMeta.devCode && (
                <View
                  style={[
                    styles.devOtpBox,
                    { backgroundColor: theme.warningSoft, borderColor: theme.warning },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.warning }}>
                      🛠️ Yerel Test Modu (SMTP henüz bağlı değil)
                    </Text>
                    <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 2 }}>
                      Üretilen doğrulama kodu:{' '}
                      <Text style={{ fontWeight: '900', letterSpacing: 2 }}>{otpMeta.devCode}</Text>
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setOtpCode(otpMeta.devCode || '')}
                    style={[styles.fillCodeBtn, { backgroundColor: theme.warning }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>
                      Kodu Doldur
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Görsel 6 Hane Kutucukları + Giriş */}
              <View style={styles.otpBoxesRow}>
                {[0, 1, 2, 3, 4, 5].map((idx) => {
                  const char = otpCode[idx] || '';
                  const active = otpCode.length === idx;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.otpDigitBox,
                        {
                          backgroundColor: theme.surfaceAlt,
                          borderColor: active
                            ? theme.primary
                            : char
                              ? theme.success
                              : theme.border,
                        },
                      ]}
                    >
                      <Text style={[styles.otpDigitText, { color: theme.text }]}>{char}</Text>
                    </View>
                  );
                })}
              </View>

              <TextInput
                value={otpCode}
                onChangeText={(val) => setOtpCode(val.replace(/\D/g, '').slice(0, 6))}
                placeholder="6 haneli kodu yazın (örn. 482910)"
                placeholderTextColor={theme.textMuted}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                style={[
                  styles.otpInput,
                  {
                    backgroundColor: theme.surfaceAlt,
                    borderColor: theme.primary,
                    color: theme.text,
                  },
                ]}
              />

              <Pressable
                onPress={() => handleVerifyOtp()}
                disabled={loadingProvider === 'email' || otpCode.length !== 6}
                style={[
                  styles.authBtn,
                  {
                    backgroundColor: otpCode.length === 6 ? theme.success : theme.border,
                    marginTop: 6,
                  },
                ]}
              >
                {loadingProvider === 'email' ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                )}
                <Text style={[styles.authBtnText, { color: '#FFFFFF' }]}>
                  {loadingProvider === 'email' ? 'Doğrulanıyor...' : 'Kodu Doğrula ve Giriş Yap'}
                </Text>
              </Pressable>

              <View style={styles.resendRow}>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Kod gelmedi mi?</Text>
                <Pressable
                  onPress={handleSendOtp}
                  disabled={cooldown > 0 || loadingProvider === 'email'}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '800',
                      color: cooldown > 0 ? theme.textMuted : theme.primary,
                    }}
                  >
                    {cooldown > 0 ? `Tekrar gönder (${cooldown} sn)` : 'Yeni Kod Gönder'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* ADIM 4: WEB / GELİŞTİRME APPLE & GOOGLE ÖNİZLEME ONAYI */}
          {step === 'social-preview' && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Pressable
                onPress={() => {
                  setErrorMsg(null);
                  setStep('choose');
                }}
                style={styles.backLink}
              >
                <Ionicons name="arrow-back" size={16} color={theme.primary} />
                <Text style={[styles.backLinkText, { color: theme.primary }]}>Geri dön</Text>
              </Pressable>

              <Text style={[styles.cardHeading, { color: theme.text }]}>
                {socialPreviewProvider === 'apple'
                  ? 'Apple ile Giriş Onayı'
                  : 'Google Hesabı ile Giriş Onayı'}
              </Text>
              <Text style={[styles.cardDesc, { color: theme.textMuted }]}>
                {socialPreviewProvider === 'apple'
                  ? 'iPhone/iPad mağaza derlemesinde yerel Sign in with Apple penceresi otomatik açılır. Web önizlemesinde test için hesabını onayla:'
                  : 'Google OAuth Client ID bağlandığında tek dokunuşla Google hesap penceresi açılır. Şu an önizlemede test etmek için hesabını onayla:'}
              </Text>

              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Hesap E-postası</Text>
              <TextInput
                value={socialEmail}
                onChangeText={setSocialEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Ad Soyad</Text>
              <TextInput
                value={socialName}
                onChangeText={setSocialName}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceAlt,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              <Pressable
                onPress={handleConfirmSocialPreview}
                disabled={loadingProvider !== null}
                style={[
                  styles.authBtn,
                  {
                    backgroundColor: socialPreviewProvider === 'apple' ? '#000000' : '#0B2545',
                    marginTop: 6,
                  },
                ]}
              >
                {loadingProvider ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Ionicons
                    name={socialPreviewProvider === 'apple' ? 'logo-apple' : 'logo-google'}
                    size={19}
                    color="#FFFFFF"
                  />
                )}
                <Text style={[styles.authBtnText, { color: '#FFFFFF' }]}>
                  {socialPreviewProvider === 'apple'
                    ? 'Apple Hesabıyla Devam Et'
                    : 'Google Hesabıyla Devam Et'}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Misafir Gezinme (App Store 5.1.1 uyumu) */}
          <Pressable onPress={onContinueAsGuest} style={styles.guestBtn}>
            <Text style={[styles.guestBtnText, { color: theme.textMuted }]}>
              Üye olmadan devam et →
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    paddingBottom: 36,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 4,
  },
  brandLogo: {
    width: 78,
    height: 78,
    borderRadius: 22,
    marginBottom: 10,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  brandSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 4,
    paddingHorizontal: 10,
  },
  infoBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 17,
  },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    gap: 11,
  },
  cardHeading: {
    fontSize: 18,
    fontWeight: '900',
  },
  cardDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 4,
  },
  authBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  authBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  securityFoot: {
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 4,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  backLinkText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: -4,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  purposeBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  devOtpBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fillCodeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  otpBoxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  otpDigitBox: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpDigitText: {
    fontSize: 22,
    fontWeight: '900',
  },
  otpInput: {
    height: 46,
    borderWidth: 1.4,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  guestBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  guestBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
