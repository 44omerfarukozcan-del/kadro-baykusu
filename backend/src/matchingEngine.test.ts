import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMissingSkillRadar,
  calculateExactAgeAtDate,
  evaluateAnnouncementMatch,
} from './matchingEngine.ts';
import { ANNOUNCEMENTS_DATA, QUALIFICATION_CODES, inferInstitutionCategory } from './announcementsData.ts';
import {
  buildLiveAnnouncementFromOfficialText,
  isTrustedTurkishPublicDomain,
} from './officialCrawler.ts';
import { KadroDatabase } from './db.ts';
import { dispatchMatchingPushNotifications } from './pushDispatcher.ts';
import { extractOfficialRecruitmentEntries } from './liveScraper.ts';
import {
  authenticateWithOAuth,
  getAuthenticatedUser,
  requestEmailOtp,
  verifyEmailOtp,
} from './authService.ts';
import crypto from 'node:crypto';
import {
  buildShopierPaymentHtml,
  createWebCheckoutOrActivate,
  handleRevenueCatWebhookEvent,
  handleShopierOsbNotification,
  verifyShopierCallbackSignature,
} from './billingService.ts';
import {
  askAboutAnnouncement,
  auditAiPreferences,
  evaluateInterviewAnswer,
  generateAiDraftPreferences,
  parseRawAnnouncementText,
} from './aiService.ts';
import type { UserProfile } from './types.ts';

const baseProfile: UserProfile = {
  fullName: 'Test Aday',
  educationLevel: 'lisans',
  departmentCode: '4431',
  departmentName: 'İşletme',
  examYear: 2026,
  scores: { P3: 84.6, P93: 82.0, P94: 80.0, P48: 81.5, EKPSS: 79.0 },
  isEkpssCandidate: false,
  isAGroupCandidate: true,
  birthDate: '1998-05-14',
  gender: 'erkek',
  militaryStatus: 'yapildi',
  residenceCity: 'Samsun',
  preferredCities: ['Samsun', 'Ankara'],
  hasCert6225: false,
  hasTranscriptComputerCourse: true,
  driverLicenses: ['B'],
  ydsScore: 65,
  currentlyWorking4B: false,
  placedViaCentralAtama: false,
  onboardingCompleted: true,
};

describe('Kadro Baykuşu Milimetrik Eşleştirme Motoru', () => {
  it('gün bazlı tam yaş hesabını doğru yapar (1 Ocak 2026 35 yaş sınırı)', () => {
    assert.equal(calculateExactAgeAtDate('1991-01-02', '2026-01-01'), 34);
    assert.equal(calculateExactAgeAtDate('1991-01-01', '2026-01-01'), 35);
    assert.equal(calculateExactAgeAtDate('1990-12-31', '2026-01-01'), 35);
  });

  it('6225 sertifikası olmadan transkript bilgisayar dersi eşdeğerliğini (warn) doğru tanır', () => {
    const adalet = ANNOUNCEMENTS_DATA.find((a) => a.id === 'adalet-4b-buro-2026')!;
    const evWithTranscript = evaluateAnnouncementMatch(adalet, baseProfile);
    const check6225 = evWithTranscript.checks.find((c) => c.id === 'cert6225');
    assert.equal(check6225?.status, 'warn');
    assert.equal(evWithTranscript.tier, 'perfect');

    const evWithoutAny = evaluateAnnouncementMatch(adalet, {
      ...baseProfile,
      hasTranscriptComputerCourse: false,
    });
    assert.equal(evWithoutAny.checks.find((c) => c.id === 'cert6225')?.status, 'fail');
    assert.equal(evWithoutAny.tier, 'almost');
  });

  it('4/B 1 yıl bekleme cezası kalkanını yalnızca 4/B ilanlarında tetikler (4/A kadroluda tetiklemez)', () => {
    const working4BProfile = { ...baseProfile, currentlyWorking4B: true };
    const adalet4B = ANNOUNCEMENTS_DATA.find((a) => a.id === 'adalet-4b-buro-2026')!;
    const saglik4A = ANNOUNCEMENTS_DATA.find((a) => a.id === 'saglik-merkezi-vhki-2026')!;

    assert.ok(evaluateAnnouncementMatch(adalet4B, working4BProfile).penalty4BWarning);
    assert.equal(evaluateAnnouncementMatch(saglik4A, working4BProfile).penalty4BWarning, null);
  });

  it('EKPSS ilanlarını normal KPSS adayından ayırır', () => {
    const ekpssJob = ANNOUNCEMENTS_DATA.find((a) => a.id === 'ekpss-merkezi-memur-2026')!;
    assert.equal(evaluateAnnouncementMatch(ekpssJob, baseProfile).tier, 'almost');
    assert.equal(
      evaluateAnnouncementMatch(ekpssJob, { ...baseProfile, isEkpssCandidate: true }).tier,
      'perfect'
    );
  });

  it('İŞKUR ikametgah şartını il bazında kontrol eder', () => {
    const omu = ANNOUNCEMENTS_DATA.find((a) => a.id === 'omu-iskur-surekli-isci-2026')!;
    assert.equal(evaluateAnnouncementMatch(omu, baseProfile).tier, 'perfect');
    assert.equal(
      evaluateAnnouncementMatch(omu, { ...baseProfile, residenceCity: 'Ankara' }).tier,
      'almost'
    );
  });

  it('Eksik Tamamlama Radarında tek şartla kaçan fırsatları gruplar', () => {
    const noComputerProfile = {
      ...baseProfile,
      hasCert6225: false,
      hasTranscriptComputerCourse: false,
    };
    const evals = Object.fromEntries(
      ANNOUNCEMENTS_DATA.map((a) => [a.id, evaluateAnnouncementMatch(a, noComputerProfile)])
    );
    const radar = buildMissingSkillRadar(ANNOUNCEMENTS_DATA, evals);
    const certItem = radar.find((r) => r.reason.includes('6225'));
    assert.ok(certItem && certItem.unlockedCount >= 2);
  });
});

describe('Baykuş AI Motoru', () => {
  it('resmi madde referanslı ilan sorusunu yanıtlar', async () => {
    const adalet = ANNOUNCEMENTS_DATA.find((a) => a.id === 'adalet-4b-buro-2026')!;
    const ev = evaluateAnnouncementMatch(adalet, baseProfile);
    const ans = await askAboutAnnouncement(
      adalet,
      baseProfile,
      ev,
      'Transkriptteki bilgisayar dersi 6225 yerine geçer mi?'
    );
    assert.ok(ans.answer.includes('6225'));
    assert.ok(ans.citations.some((c) => c.includes('Madde 3.2')));
  });

  it('yapıştırılan ham belediye ilanını çözümleyip profille eşleştirir (sözlü mülakat yapılmaksızın dahil)', async () => {
    const draft = await parseRawAnnouncementText(
      'Samsun Büyükşehir Belediyesi 4/B Büro Personeli Alımı: 2026 KPSS P3 en az 72 puan, 4001 lisans, 35 yaşını doldurmamış, 6225 bilgisayar sertifikası, B sınıfı sürücü belgesi, sözlü mülakat yapılmaksızın alım yapılacaktır. Son tarih 15.01.2027.',
      baseProfile
    );
    assert.equal(draft.scoreType, 'P3');
    assert.equal(draft.minScore, 72);
    assert.equal(draft.maxAge, 35);
    assert.equal(draft.interview, false);
    assert.equal(draft.profileVerdict.compatible, true);
  });

  it('mülakat simülatöründe aday cevabını 0-100 arası değerlendirir', async () => {
    const res = await evaluateInterviewAnswer(
      'Tarım ve Orman Bakanlığı',
      'Büro Personeli',
      '657 DMK temel ilkeleri nelerdir?',
      '657 sayılı kanuna göre tarafsızlık, kariyer, liyakat ve kamu yararı temel ilkelerdir. Vatandaşa şeffaf hizmet sunulur.'
    );
    assert.ok(res.overallScore >= 50 && res.overallScore <= 100);
    assert.ok(res.modelAnswer.length > 30);
  });

  it('ÖSYM merkezi atama için Hayal -> Hedef -> Emniyet Kemeri taslak tercih listesi oluşturur', async () => {
    const evals = Object.fromEntries(
      ANNOUNCEMENTS_DATA.map((a) => [a.id, evaluateAnnouncementMatch(a, baseProfile)])
    );
    const plan = await generateAiDraftPreferences(baseProfile, ANNOUNCEMENTS_DATA, evals, {
      strategy: 'balanced',
      scope: 'central_osym',
    });
    assert.ok(plan.slots.length >= 5);
    assert.equal(plan.slots[0].riskBand, 'dream');
    assert.equal(plan.slots[plan.slots.length - 1].riskBand, 'safety');
    assert.ok(plan.slots[0].advisorReason.includes('1. sıraya'));
  });

  it('doğal dil talimatı ile tercih taslağını dinamik günceller ("TCDD\'yi üste al")', async () => {
    const evals = Object.fromEntries(
      ANNOUNCEMENTS_DATA.map((a) => [a.id, evaluateAnnouncementMatch(a, baseProfile)])
    );
    const plan = await generateAiDraftPreferences(baseProfile, ANNOUNCEMENTS_DATA, evals, {
      strategy: 'balanced',
      scope: 'central_osym',
      customInstruction: "TCDD'yi üste al",
    });
    assert.equal(plan.slots[0].announcementId, 'tcdd-4a-kit-memur-2026');
    assert.ok(plan.appliedInstructionNote?.includes('TCDD'));
  });

  it('ölü tercih / ters sıralama hatasını denetimde yakalar (KGM üstte, DHMİ altta)', () => {
    const evals = Object.fromEntries(
      ANNOUNCEMENTS_DATA.map((a) => [a.id, evaluateAnnouncementMatch(a, baseProfile)])
    );
    const audit = auditAiPreferences(
      ['kgm-4a-memur-merkezi-2026', 'dhmi-399-kit-memur-2026'],
      baseProfile,
      ANNOUNCEMENTS_DATA,
      evals
    );
    assert.ok(audit.issues.some((i) => i.title.includes('Ölü Tercih')));
    assert.equal(audit.recommendedOrderIds[0], 'dhmi-399-kit-memur-2026');
  });
});

describe('81 İl Yerel Kurum Kapsamı & 1 Kontenjan Canlı Radarı', () => {
  it('Valilik/SYDV, Adliye, Belediye ve İl Özel İdaresi kategorileri ile 1 kontenjanlı ilanları kapsar', () => {
    const cats = new Set(ANNOUNCEMENTS_DATA.map((a) => inferInstitutionCategory(a)));
    assert.ok(cats.has('valilik'));
    assert.ok(cats.has('adliye'));
    assert.ok(cats.has('belediye'));
    assert.ok(cats.has('il_ozel_idare'));
    assert.ok(cats.has('bakanlik'));
    const oneQuotaJobs = ANNOUNCEMENTS_DATA.filter((a) => a.quota === 1);
    assert.ok(oneQuotaJobs.length >= 4);
  });

  it('sahte/resmi olmayan domainleri reddeder, .gov.tr ve .bel.tr adreslerini doğrular', () => {
    assert.equal(isTrustedTurkishPublicDomain('https://www.bafra.bel.tr/ilan').ok, true);
    assert.equal(isTrustedTurkishPublicDomain('https://samsun.gov.tr').ok, true);
    assert.equal(isTrustedTurkishPublicDomain('https://sahte-kpss-basvuru.com').ok, false);
  });

  it('1 kontenjanlı yerel ilçe belediyesi metnini anında yapısal ilana dönüştürür', () => {
    const created = buildLiveAnnouncementFromOfficialText({
      rawText:
        'Bafra Belediyesi Başkanlığı 1 Adet 4/A Kadrolu Bilgisayar İşletmeni: 2026 KPSS P3 en az 65 puan, 4001 lisans, 35 yaşını doldurmamış, 6225 sertifika, mülakatsız alım. Samsun Bafra.',
      officialUrl: 'https://www.bafra.bel.tr',
    });
    assert.equal(created.quota, 1);
    assert.equal(created.institutionCategory, 'belediye');
    assert.equal(created.statusCode, '4a');
    assert.equal(created.interview, false);
    assert.equal(created.needs6225, true);
    assert.equal(created.cities[0], 'Samsun');
  });
});

describe('Faz A: Kalıcı SQLite Veritabanı, HTML Kazıyıcı, Push & AI Kota', () => {
  it('SQLite onay kuyruğundan ilan onaylayıp kalıcı listeye ekler', () => {
    const db = new KadroDatabase(':memory:');
    const initialCount = db.getStats().announcementsCount;
    const draft = buildLiveAnnouncementFromOfficialText({
      rawText: 'Atakum Belediyesi 1 Adet 4/A Memur Alımı: KPSS P3 en az 70, 4001 lisans, mülakatsız. Samsun.',
      officialUrl: 'https://www.atakum.bel.tr',
    });
    db.insertPending({
      id: 'pend-test-1',
      sourceChannel: 'atakum.bel.tr',
      officialUrl: 'https://www.atakum.bel.tr',
      rawText: draft.fullDescription,
      draftAnnouncement: draft,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    assert.equal(db.getStats().pendingCount, 1);
    const approved = db.approvePending('pend-test-1');
    assert.ok(approved);
    assert.equal(db.getStats().pendingCount, 0);
    assert.equal(db.getStats().announcementsCount, initialCount + 1);
  });

  it('yalnızca profili %100 uyuşan push abonelerini eşleştirir', async () => {
    const db = new KadroDatabase(':memory:');
    db.upsertPushSubscription({
      token: 'local-match-user',
      platform: 'android',
      profile: baseProfile,
      updatedAt: new Date().toISOString(),
    });
    db.upsertPushSubscription({
      token: 'local-nomatch-user',
      platform: 'ios',
      profile: { ...baseProfile, educationLevel: 'ortaogretim', departmentCode: '2001' },
      updatedAt: new Date().toISOString(),
    });
    const samsunValilik = ANNOUNCEMENTS_DATA.find((a) => a.id === 'samsun-valiligi-yikob-1-kontenjan')!;
    const summary = await dispatchMatchingPushNotifications(db, samsunValilik);
    assert.equal(summary.matchedSubscribers, 1);
  });

  it('resmi HTML sayfasından yalnızca .gov.tr/.bel.tr personel alım linklerini ayıklar', () => {
    const html = `
      <a href="/ilan-1">Samsun Valiliği 1 Sözleşmeli Büro Personeli Alım İlanı</a>
      <a href="https://sahte-site.com/kpss">KPSS Şartsız 50 Bin Personel Alım İlanı</a>
      <a href="/hakkimizda">Hakkımızda</a>
    `;
    const entries = extractOfficialRecruitmentEntries(html, 'https://www.samsun.gov.tr');
    assert.equal(entries.length, 1);
    assert.equal(entries[0].url, 'https://www.samsun.gov.tr/ilan-1');
  });

  it('günlük AI kota sayacını kullanıcı ve gün bazlı artırır', () => {
    const db = new KadroDatabase(':memory:');
    assert.equal(db.incrementAiUsage('device-1', '2026-12-26'), 1);
    assert.equal(db.incrementAiUsage('device-1', '2026-12-26'), 2);
    assert.equal(db.incrementAiUsage('device-2', '2026-12-26'), 1);
  });
});

describe('Kimlik Doğrulama: Apple, Google & E-posta 6 Haneli OTP', () => {
  it('yeni üyelikte e-postaya 6 haneli kod üretir, doğrular, çıkışta oturumu kapatır ve geri girişte yeni kod ister', async () => {
    const db = new KadroDatabase(':memory:');

    // 1. Yeni üyelik için kod gönder
    const signupReq = await requestEmailOtp(db, 'omer.aday@example.com', 'Ömer Aday', {
      skipEmailDispatch: true,
    });
    assert.equal(signupReq.isNewUser, true);
    assert.equal(signupReq.purpose, 'signup');
    assert.match(signupReq.devCode || '', /^\d{6}$/);

    // 2. Yanlış kodu reddet
    assert.throws(() => verifyEmailOtp(db, 'omer.aday@example.com', '000000'));

    // 3. Doğru kod ile üyeliği tamamla
    const signupRes = verifyEmailOtp(db, 'omer.aday@example.com', signupReq.devCode!, 'Ömer Aday');
    assert.equal(signupRes.isNewUser, true);
    assert.ok(signupRes.token.startsWith('kb_'));
    assert.equal(signupRes.user.email, 'omer.aday@example.com');

    // Aynı kod ikinci kez kullanılamaz
    assert.throws(() => verifyEmailOtp(db, 'omer.aday@example.com', signupReq.devCode!));

    // 4. Oturumu doğrula ve profil kaydet
    const me1 = getAuthenticatedUser(db, `Bearer ${signupRes.token}`);
    assert.ok(me1);
    db.updateUserProfile(me1.user.id, baseProfile);

    // 5. Çıkış yap -> token artık geçersiz olmalı
    db.deleteSession(signupRes.token);
    assert.equal(getAuthenticatedUser(db, `Bearer ${signupRes.token}`), null);

    // 6. Tekrar giriş için yeni 6 haneli kod gönder (mevcut üye -> purpose: 'login')
    const reloginReq = await requestEmailOtp(db, 'omer.aday@example.com', undefined, {
      skipCooldown: true,
      skipEmailDispatch: true,
    });
    assert.equal(reloginReq.isNewUser, false);
    assert.equal(reloginReq.purpose, 'login');
    assert.match(reloginReq.devCode || '', /^\d{6}$/);

    const reloginRes = verifyEmailOtp(db, 'omer.aday@example.com', reloginReq.devCode!);
    assert.equal(reloginRes.isNewUser, false);
    assert.equal(reloginRes.user.profile?.departmentCode, '4431');
  });

  it('Apple ve Google girişi ile hesap oluşturur ve hesap silmeyi eksiksiz yapar', async () => {
    const db = new KadroDatabase(':memory:');
    const appleRes = await authenticateWithOAuth(db, {
      provider: 'apple',
      email: 'apple.test@privaterelay.appleid.com',
      fullName: 'Apple Aday',
      providerSub: 'apple-sub-001',
    });
    assert.equal(appleRes.user.provider, 'apple');
    assert.ok(getAuthenticatedUser(db, `Bearer ${appleRes.token}`));

    const googleRes = await authenticateWithOAuth(db, {
      provider: 'google',
      email: 'google.test@gmail.com',
      fullName: 'Google Aday',
      providerSub: 'google-sub-002',
    });
    assert.equal(googleRes.user.provider, 'google');
    assert.equal(db.getStats().usersCount, 2);

    // Hesap silme (App Store 5.1.1 uyumu)
    db.deleteUserAccount(appleRes.user.id);
    assert.equal(getAuthenticatedUser(db, `Bearer ${appleRes.token}`), null);
    assert.equal(db.getStats().usersCount, 1);
  });

  it('Web ve Mobilde ortak 4 paketli Baykuş Pro üyeliğini hesaba bağlar ve doğrular', async () => {
    const db = new KadroDatabase(':memory:');
    const auth = await authenticateWithOAuth(db, {
      provider: 'google',
      email: 'pro.web@gmail.com',
      fullName: 'Pro Aday',
      providerSub: 'g-pro-1',
    });
    assert.equal(auth.user.subscription.active, false);

    const checkout = createWebCheckoutOrActivate(db, auth.user, 'semiannual', 'http://localhost:4000');
    assert.equal(checkout.ok, true);
    assert.equal(checkout.subscription?.active, true);
    assert.equal(checkout.subscription?.planId, 'semiannual');

    // Aynı token ile mobilde/webde /api/auth/me çağrıldığında Pro aktif görünmeli
    const me = getAuthenticatedUser(db, `Bearer ${auth.token}`);
    assert.equal(me?.user.subscription.active, true);
    assert.equal(me?.user.subscription.planId, 'semiannual');
  });

  it('Aynı e-posta ile E-posta Kodu, Google ve Apple girişleri tek hesapta birleşir', async () => {
    const db = new KadroDatabase(':memory:');
    // 1) İlk giriş: E-posta 6 haneli doğrulama kodu
    const otpReq = await requestEmailOtp(db, 'ortak.hesap@gmail.com', 'Ömer Faruk', {
      skipCooldown: true,
      skipEmailDispatch: true,
    });
    const emailLogin = verifyEmailOtp(db, 'ortak.hesap@gmail.com', otpReq.devCode || '', 'Ömer Faruk');
    assert.equal(emailLogin.user.fullName, 'Ömer Faruk');
    db.updateUserProfile(emailLogin.user.id, {
      ...baseProfile,
      fullName: 'Ömer Faruk',
      departmentCode: '4419',
      departmentName: 'Hukuk',
    });
    createWebCheckoutOrActivate(db, emailLogin.user, 'yearly', 'http://localhost:4000');

    // 2) Aynı maille Google girişi → birebir aynı hesap, profil, özel ad ve Pro üyelik korunur
    const googleLogin = await authenticateWithOAuth(db, {
      provider: 'google',
      email: 'ORTAK.HESAP@gmail.com',
      fullName: 'Google Farkli Isim',
      providerSub: 'g-same-mail',
    });
    assert.equal(googleLogin.user.id, emailLogin.user.id);
    assert.equal(googleLogin.user.fullName, 'Ömer Faruk');
    assert.equal(googleLogin.user.profile?.departmentName, 'Hukuk');
    assert.equal(googleLogin.user.subscription.active, true);
    assert.equal(googleLogin.user.subscription.planId, 'yearly');

    // 3) Aynı maille Apple girişi (isim göndermese bile!) → yine birebir aynı hesap ve özel ad korunur
    const appleLogin = await authenticateWithOAuth(db, {
      provider: 'apple',
      email: 'ortak.hesap@gmail.com',
      providerSub: 'a-same-mail',
    });
    assert.equal(appleLogin.user.id, emailLogin.user.id);
    assert.equal(appleLogin.user.fullName, 'Ömer Faruk');
    assert.equal(appleLogin.user.subscription.planId, 'yearly');

    // 4) Tekrar E-posta 6 haneli kodla giriş → yine aynı hesap, özel ad korunur ve tek kullanıcı kaydı
    const otpReq2 = await requestEmailOtp(db, 'ortak.hesap@gmail.com', undefined, {
      skipCooldown: true,
      skipEmailDispatch: true,
    });
    const emailLogin2 = verifyEmailOtp(db, 'ortak.hesap@gmail.com', otpReq2.devCode || '');
    assert.equal(emailLogin2.user.id, emailLogin.user.id);
    assert.equal(emailLogin2.user.fullName, 'Ömer Faruk');
    assert.equal(db.getStats().usersCount, 1);
  });

  it('Lise adayı KPSS A Grubu (P48) ilanıyla eşleşemez ve çoklu düzey ilanlarda P94 etiketiyle değerlendirilir', () => {
    const liseProfile: UserProfile = {
      ...baseProfile,
      educationLevel: 'ortaogretim',
      departmentCode: '2001',
      departmentName: 'Anadolu Lisesi',
      scores: { P3: 0, P93: 0, P94: 72.5, P48: 90.0, EKPSS: 0 },
      isAGroupCandidate: false,
      ydsScore: 0,
    };

    const aGroupJob = ANNOUNCEMENTS_DATA.find((a) => a.scoreType === 'P48')!;
    const aEval = evaluateAnnouncementMatch(aGroupJob, liseProfile);
    assert.equal(aEval.tier, 'ineligible');
    assert.equal(aEval.checks.find((c) => c.id === 'education')?.status, 'fail');
    assert.equal(aEval.checks.find((c) => c.id === 'score')?.status, 'fail');

    const multiLevelJob = {
      ...ANNOUNCEMENTS_DATA[0],
      eduReq: 'ortaogretim' as const,
      scoreType: 'P3' as const,
      minScore: 60,
      qualCodes: ['2001', '3001', '4001'],
      acceptedDeptCodes: ['2001', '3001', '4001'],
    };
    const multiEval = evaluateAnnouncementMatch(multiLevelJob, liseProfile);
    const scoreCheck = multiEval.checks.find((c) => c.id === 'score');
    assert.equal(scoreCheck?.status, 'pass');
    assert.ok(scoreCheck?.label.includes('P94'));
    assert.ok(scoreCheck?.detail.includes('P94'));
  });

  it('otomatik ilan taraması yalnızca yeni ilanları tespit eder, aynı cihaza çift bildirim atmaz ve bildirim tercihine uyar', async () => {
    const db = new KadroDatabase(':memory:');
    const firstJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'sbb-auto-1',
      deadlineDate: '2027-06-30',
    };
    const secondJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'sbb-auto-2',
      title: 'Yeni Açılan Destek Personeli',
      deadlineDate: '2027-06-30',
    };

    // 1) İlk kurulum (cold start): wasColdStart = true olmalı ki eski ilanlar için spam atılmasın
    const firstSync = await db.syncRealOfficialAnnouncements([firstJob], '2026-12-26');
    assert.equal(firstSync.wasColdStart, true);
    assert.equal(firstSync.addedAnnouncements.length, 1);

    // 2) Sonraki otomatik tarama: yalnızca sbb-auto-2 yeni ilan olarak yakalanır
    const secondSync = await db.syncRealOfficialAnnouncements([firstJob, secondJob], '2026-12-26');
    assert.equal(secondSync.wasColdStart, false);
    assert.equal(secondSync.addedAnnouncements.length, 1);
    assert.equal(secondSync.addedAnnouncements[0].id, 'sbb-auto-2');

    // 3) Cihazlar: biri bildirim açık, biri instantMatch kapalı
    db.upsertPushSubscription({
      token: 'device-active-1',
      platform: 'ios',
      profile: baseProfile,
      prefs: {
        instantMatch: true,
        reserveAndProcess: true,
        deadline48h: true,
        dailyDigest: true,
        quietHoursEnabled: false,
        quietStart: '23:00',
        quietEnd: '08:00',
      },
      updatedAt: new Date().toISOString(),
    });
    db.upsertPushSubscription({
      token: 'device-muted-2',
      platform: 'android',
      profile: baseProfile,
      prefs: {
        instantMatch: false,
        reserveAndProcess: true,
        deadline48h: true,
        dailyDigest: true,
        quietHoursEnabled: false,
        quietStart: '23:00',
        quietEnd: '08:00',
      },
      updatedAt: new Date().toISOString(),
    });

    const firstPush = await dispatchMatchingPushNotifications(db, secondJob);
    assert.equal(firstPush.matchedSubscribers, 1);
    assert.equal(firstPush.skippedByPrefs, 1);
    assert.equal(firstPush.skippedAlreadySent, 0);

    // 4) Aynı ilan tekrar taranırsa aynı cihaza ikinci kez bildirim atılmaz!
    const repeatPush = await dispatchMatchingPushNotifications(db, secondJob);
    assert.equal(repeatPush.matchedSubscribers, 0);
    assert.equal(repeatPush.skippedAlreadySent, 1);

    // 5) Açık Resmî Gazete ilanı tarama penceresinden çıksa bile süresi dolana kadar korunur; süresi geçince silinir!
    const openRgJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'rg-open-persist-1',
      amendmentNote: 'Resmî PDF şartları doğrulandı · Lisans (P3)',
      deadlineDate: '2027-01-20',
    };
    const expiredRgJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'rg-expired-clean-2',
      amendmentNote: 'Resmî PDF şartları doğrulandı · Lisans (P3)',
      deadlineDate: '2026-12-20',
    };
    const freshRgJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'rg-fresh-today-3',
      amendmentNote: 'Resmî PDF şartları doğrulandı · Lisans (P3)',
      deadlineDate: '2027-02-01',
    };
    await db.syncRealOfficialAnnouncements([openRgJob, expiredRgJob], '2026-12-19');
    assert.ok(db.getAnnouncementById('rg-open-persist-1'));
    assert.ok(db.getAnnouncementById('rg-expired-clean-2'));

    // Yeni günde (2026-12-26) yalnızca freshRgJob dönse bile açık olan rg-open-persist-1 korunur, süresi geçen rg-expired-clean-2 otomatik silinir!
    await db.syncRealOfficialAnnouncements([freshRgJob], '2026-12-26');
    assert.ok(db.getAnnouncementById('rg-open-persist-1'));
    assert.ok(db.getAnnouncementById('rg-fresh-today-3'));
    assert.equal(db.getAnnouncementById('rg-expired-clean-2'), null);
  });

  it('Özel Güvenlik (5188), Gemi Adamı/STCW ve kullanıcı özel sertifikalarını ilan eşleştirmesinde doğru kontrol eder', () => {
    const gemiJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'tarim-gemi-test',
      title: '2 Sözleşmeli Gemi Adamı Alımı',
      summary: 'Gemi Adamı Cüzdanı ve STCW sertifikası şartıyla personel alımı.',
      needs6225: false,
    };

    const withoutCert = evaluateAnnouncementMatch(gemiJob, {
      ...baseProfile,
      certificates: [],
      customCertificates: [],
    });
    const gemiCheckFail = withoutCert.checks.find((c) => c.id === 'cert_gemi');
    assert.ok(gemiCheckFail);
    assert.equal(gemiCheckFail.status, 'fail');

    const withCatalogCert = evaluateAnnouncementMatch(gemiJob, {
      ...baseProfile,
      certificates: ['cert_gemi_adami'],
    });
    assert.equal(withCatalogCert.checks.find((c) => c.id === 'cert_gemi')?.status, 'pass');

    const withCustomCert = evaluateAnnouncementMatch(gemiJob, {
      ...baseProfile,
      certificates: [],
      customCertificates: ['STCW Gemi Adamı Cüzdanı'],
    });
    assert.equal(withCustomCert.checks.find((c) => c.id === 'cert_gemi')?.status, 'pass');
  });

  it('Shopier 3D Secure imzalı form üretir, callback imzasını doğrular ve RevenueCat webhook ile Pro açıp kapatır', async () => {
    const db = new KadroDatabase(':memory:');
    const auth = await authenticateWithOAuth(db, {
      provider: 'google',
      email: 'odeme.test@kadrobaykusu.com',
      fullName: 'Ömer Özcan',
      providerSub: 'google-pay-1',
    });

    const prevKey = process.env.SHOPIER_API_KEY;
    const prevSecret = process.env.SHOPIER_API_SECRET;
    process.env.SHOPIER_API_KEY = 'test-shopier-key';
    process.env.SHOPIER_API_SECRET = 'test-shopier-secret-999';

    try {
      const checkout = createWebCheckoutOrActivate(db, auth.user, 'semiannual', 'https://kadrobaykusu.com');
      assert.equal(checkout.ok, true);
      assert.equal(checkout.mode, 'redirect');
      assert.equal(checkout.provider, 'shopier');
      assert.ok(checkout.checkoutUrl?.includes('/api/billing/shopier/pay/'));

      const order = db.getBillingOrder(checkout.orderRef);
      assert.ok(order);
      assert.equal(order.status, 'pending');
      assert.equal(order.amountTry, 449.99);

      const html = buildShopierPaymentHtml(order);
      assert.ok(html.includes('https://www.shopier.com/ShowProduct/api_pay4.php'));
      assert.ok(html.includes(order.orderRef));
      assert.ok(html.includes('449.99'));

      const randomNr = '543210';
      const validSig = crypto
        .createHmac('sha256', 'test-shopier-secret-999')
        .update(`${randomNr}${order.orderRef}`)
        .digest('base64');
      assert.equal(
        verifyShopierCallbackSignature({ randomNr, platformOrderId: order.orderRef, signature: validSig }),
        true
      );
      assert.equal(
        verifyShopierCallbackSignature({ randomNr, platformOrderId: order.orderRef, signature: 'sahte-imza' }),
        false
      );

      db.markBillingOrderPaid(order.orderRef, 'SHP-778899');
      assert.equal(db.getBillingOrder(order.orderRef)?.status, 'paid');

      // RevenueCat iOS/Android Webhook -> Aktif & İade/Bitiş -> Deaktif
      const futureMs = Date.now() + 90 * 24 * 60 * 60 * 1000;
      const rcAct = handleRevenueCatWebhookEvent(db, {
        type: 'INITIAL_PURCHASE',
        app_user_id: auth.user.id,
        product_id: 'com.kadrobaykusu.pro.quarterly',
        store: 'APP_STORE',
        expiration_at_ms: futureMs,
        transaction_id: 'APPLE-TX-1',
      });
      assert.equal(rcAct.ok, true);
      assert.equal(rcAct.action, 'activated');
      assert.equal(db.getUserSubscription(auth.user.id).active, true);
      assert.equal(db.getUserSubscription(auth.user.id).planId, 'quarterly');
      assert.equal(db.getUserSubscription(auth.user.id).provider, 'apple-iap');

      const rcExp = handleRevenueCatWebhookEvent(db, {
        type: 'EXPIRATION',
        app_user_id: auth.user.id,
        product_id: 'com.kadrobaykusu.pro.quarterly',
        store: 'APP_STORE',
      });
      assert.equal(rcExp.ok, true);
      assert.equal(rcExp.action, 'deactivated');
      assert.equal(db.getUserSubscription(auth.user.id).active, false);
    } finally {
      if (prevKey === undefined) delete process.env.SHOPIER_API_KEY;
      else process.env.SHOPIER_API_KEY = prevKey;
      if (prevSecret === undefined) delete process.env.SHOPIER_API_SECRET;
      else process.env.SHOPIER_API_SECRET = prevSecret;
    }
  });

  it('Meslek Lisesi (Hasta ve Yaşlı Hizmetleri 2053 / MTAL) şartı arayan ilanlar düz Anadolu Lisesi (2001) adayına uygun gösterilmez', () => {
    const anadoluLisesi: UserProfile = {
      ...baseProfile,
      educationLevel: 'ortaogretim',
      departmentCode: '2001',
      departmentName: 'Anadolu Lisesi',
      scores: { P3: 0, P93: 0, P94: 75, P48: 0, EKPSS: 0 },
    };
    const hastaBakimLisesi: UserProfile = {
      ...anadoluLisesi,
      departmentCode: '2053',
      departmentName: 'Meslek Lisesi — Hasta ve Yaşlı Hizmetleri',
    };
    const elektrikLisesi: UserProfile = {
      ...anadoluLisesi,
      departmentCode: '2033',
      departmentName: 'Meslek Lisesi — Elektrik-Elektronik Teknolojisi',
    };

    const ataturkUniJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'ataturk-hasta-bakim',
      title: '5 Sözleşmeli Personel Alımı',
      eduReq: 'ortaogretim' as const,
      allowsHigherEdu: true,
      scoreType: 'P3' as const,
      minScore: 60,
      needs6225: false,
      qualCodes: ['2001', '4001'],
      acceptedDeptCodes: ['2053', '4131'],
    };

    const evAnadolu = evaluateAnnouncementMatch(ataturkUniJob, anadoluLisesi);
    assert.equal(evAnadolu.checks.find((c) => c.id === 'department')?.status, 'fail');
    assert.equal(evAnadolu.tier, 'ineligible');
    assert.ok(evAnadolu.checks.find((c) => c.id === 'department')?.detail.includes('Hasta ve Yaşlı Hizmetleri'));

    const evHastaBakim = evaluateAnnouncementMatch(ataturkUniJob, hastaBakimLisesi);
    assert.equal(evHastaBakim.checks.find((c) => c.id === 'department')?.status, 'pass');
    assert.equal(evHastaBakim.tier, 'perfect');

    const kadikoyMtalJob = {
      ...ataturkUniJob,
      id: 'kadikoy-mtal',
      acceptedDeptCodes: ['2000-MTAL', '3001'],
    };
    assert.equal(evaluateAnnouncementMatch(kadikoyMtalJob, anadoluLisesi).tier, 'ineligible');
    assert.equal(evaluateAnnouncementMatch(kadikoyMtalJob, elektrikLisesi).tier, 'perfect');
  });

  it('Tercih Taslağı geçmiş kapanışı olmayan KPSS ilanlarına "noter kurası" demez ve Mülakat Prova alakasız cevaba dürüst düşük puan verir', async () => {
    const liveKpss4B = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'live-4b-kpss-test',
      isCentralAtama: false,
      statusCode: '4b' as const,
      statusType: '4/B Sözleşmeli',
      scoreType: 'P3' as const,
      minScore: 65,
      quota: 25,
      interview: false,
      historicalCutoffs: [],
      cities: ['Türkiye Geneli'],
    };
    const ev = evaluateAnnouncementMatch(liveKpss4B, baseProfile);
    const plan = await generateAiDraftPreferences(baseProfile, [liveKpss4B], { [liveKpss4B.id]: ev }, {
      strategy: 'balanced',
      scope: 'all_eligible',
    });
    assert.equal(plan.slots.length, 1);
    assert.ok(!plan.slots[0].advisorReason.includes('noter kurası'));
    assert.ok(plan.slots[0].advisorReason.includes('taban şartının'));
    assert.equal(plan.slots[0].recommendedCity, 'Samsun');
    assert.equal(plan.slots[0].riskBand, 'safety');
    assert.ok(plan.provider === 'baykus-ai-cloud' || plan.provider === 'baykus-ai-local');

    const badEval = await evaluateInterviewAnswer(
      'Adalet Bakanlığı',
      'Zabıt Kâtibi',
      'Mahkeme kaleminde duruşma zaptı tutarken gizlilik neden önemlidir?',
      'asdfghjkl bilmiyorum nabersiniz test'
    );
    assert.ok(badEval.overallScore <= 35, `Expected low score for gibberish, got ${badEval.overallScore}`);
    assert.ok(badEval.provider === 'baykus-ai-cloud' || badEval.provider === 'baykus-ai-local');
  });

  it('Ustalık Belgesi, Hijyen Eğitimi Belgesi ve Zorunlu SGK Mesleki Tecrübe şartları eksik adaya %100 uygun gösterilmez', () => {
    const plainLise: UserProfile = {
      ...baseProfile,
      educationLevel: 'ortaogretim',
      departmentCode: '2001',
      departmentName: 'Anadolu Lisesi',
      scores: { P3: 0, P93: 0, P94: 75, P48: 0, EKPSS: 0 },
      certificates: [],
      customCertificates: [],
    };
    const craftsmanJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'mardin-tespih-test',
      eduReq: 'ortaogretim' as const,
      allowsHigherEdu: false,
      scoreType: 'P94' as const,
      minScore: 70,
      needs6225: false,
      qualCodes: ['2001'],
      acceptedDeptCodes: ['2001'],
      specialConditions: [
        'MEB / MYK onaylı Ustalık Yeterlilik Belgesi şartı aranmaktadır.',
        'MEB onaylı Hijyen Eğitimi Belgesi şartı aranmaktadır.',
        'İlgili alanda barkodlu SGK mesleki tecrübe şartı aranmaktadır.',
      ],
    };
    const ev = evaluateAnnouncementMatch(craftsmanJob, plainLise);
    assert.equal(ev.tier, 'ineligible');
    assert.equal(ev.checks.find((c) => c.id === 'cert_ustalik')?.status, 'fail');
    assert.equal(ev.checks.find((c) => c.id === 'cert_hijyen')?.status, 'fail');
    assert.equal(ev.checks.find((c) => c.id === 'cert_sgk_tecrube')?.status, 'fail');
  });

  it('Doğrulanmamış yaş şartında yeşil onay ve %100 uyum vermez; boş aday havuzunda tahmini 1. sıra yazmaz', () => {
    const unverifiedJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'unverified-age-empty-pool',
      needs6225: false,
      maxAge: null,
      ageCutoffMode: 'none' as const,
      ageCutoffLabel: 'Resmî ilan metnindeki yaş şartını kontrol ediniz',
      historicalCutoffs: [],
      poolScores: [],
    };
    const ev = evaluateAnnouncementMatch(unverifiedJob, baseProfile);
    const ageCheck = ev.checks.find((c) => c.id === 'age');
    assert.equal(ageCheck?.status, 'warn');
    assert.ok(ev.matchPercentage < 100, `Expected <100% when age is unverified, got ${ev.matchPercentage}`);
    assert.equal(ev.chance.rankEstimate, null);
    assert.ok(!ev.chance.explanation.includes('1. sıra'));
    assert.ok(ev.chance.label.includes('Veri Yok'));

    // Mühendis ilanı İşletme (4431) adayına asla uygun gösterilmez
    const engineerJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'adalet-muhendis-test',
      title: '18 Sözleşmeli Mühendis Alımı',
      needs6225: false,
      acceptedDeptCodes: ['4531', '4611', '4639', '4669'],
      qualCodes: ['4531', '4611', '4639', '4669'],
    };
    const evEng = evaluateAnnouncementMatch(engineerJob, baseProfile);
    assert.equal(evEng.tier, 'ineligible');
    assert.equal(evEng.checks.find((c) => c.id === 'department')?.status, 'fail');

    // ÖSYM nitelik kodları resmi kılavuzla uyumlu olmalı
    const code6519 = QUALIFICATION_CODES.find((c) => c.code === '6519');
    const code6506 = QUALIFICATION_CODES.find((c) => c.code === '6506');
    const code7361 = QUALIFICATION_CODES.find((c) => c.code === '7361');
    const code4503 = QUALIFICATION_CODES.find((c) => c.code === '4503');
    assert.ok(code6519?.title.includes('5 Yıldır'));
    assert.ok(code6506?.title.includes('B Sınıfı'));
    assert.ok(code7361?.title.includes('Avukat'));
    assert.ok(code4503?.title.includes('Kamu Yönetimi'));

    // Görsel tablo (taranmış) PDF'lerde bölüm ve puan maddeleri yeşil onay değil sarı uyarı (warn) almalı
    const imageTableJob = {
      ...ANNOUNCEMENTS_DATA[0],
      id: 'scanned-pdf-test',
      needs6225: false,
      maxAge: null,
      ageCutoffMode: 'none' as const,
      ageCutoffLabel: 'Resmî Gazete PDF ilan metnindeki yaş şartını kontrol ediniz',
      amendmentNote: 'Resmî PDF görsel tablo formatında — bölüm, puan ve yaş şartlarını PDF belgesinden doğrula',
      specialConditions: [
        'Resmî PDF belgesi görsel tablo formatındadır — kesin eğitim, bölüm, KPSS puanı ve yaş şartlarını orijinal PDF belgesinden doğrulayınız.',
      ],
    };
    const evImg = evaluateAnnouncementMatch(imageTableJob, baseProfile);
    assert.equal(evImg.checks.find((c) => c.id === 'department')?.status, 'warn');
    assert.equal(evImg.checks.find((c) => c.id === 'score')?.status, 'warn');
    assert.equal(evImg.checks.find((c) => c.id === 'age')?.status, 'warn');
    assert.ok(evImg.matchPercentage < 95);

    // Boş (misafir / yeni üye) profil hiçbir ilanda sahte uygunluk/yüzde vermemeli
    const blankProfile: UserProfile = {
      fullName: '',
      educationLevel: 'lisans',
      departmentCode: '',
      departmentName: '',
      examYear: 2026,
      scores: { P3: 0, P93: 0, P94: 0, P48: 0, EKPSS: 0 },
      isEkpssCandidate: false,
      isAGroupCandidate: false,
      birthDate: '',
      gender: 'belirtilmedi',
      militaryStatus: 'ilgisiz',
      residenceCity: '',
      preferredCities: [],
      hasCert6225: false,
      hasTranscriptComputerCourse: false,
      driverLicenses: [],
      ydsScore: 0,
      currentlyWorking4B: false,
      placedViaCentralAtama: false,
      onboardingCompleted: false,
    };
    const evBlank = evaluateAnnouncementMatch(ANNOUNCEMENTS_DATA[0], blankProfile);
    assert.equal(evBlank.tier, 'ineligible');
    assert.equal(evBlank.matchPercentage, 0);
    assert.equal(evBlank.chance.label, 'Profil Gerekli');
    assert.equal(evBlank.chance.rankEstimate, null);
  });

  it('Shopier Otomatik Sipariş Bildirimi (OSB) imzasını doğrular, test bildirimini onaylar ve gerçek satışta Baykuş Pro açar', () => {
    const db = new KadroDatabase(':memory:');
    const prevUser = process.env.SHOPIER_OSB_USERNAME;
    const prevPass = process.env.SHOPIER_OSB_PASSWORD;
    const prevYearlyUrl = process.env.WEB_PAY_URL_YEARLY;
    process.env.SHOPIER_OSB_USERNAME = 'test_osb_user_123';
    process.env.SHOPIER_OSB_PASSWORD = 'test_osb_pass_456';
    process.env.WEB_PAY_URL_YEARLY = 'https://www.shopier.com/98765432';

    try {
      const signOsb = (payload: Record<string, unknown>) => {
        const resB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
        const hash = crypto
          .createHmac('sha256', process.env.SHOPIER_OSB_PASSWORD!)
          .update(`${resB64}${process.env.SHOPIER_OSB_USERNAME!}`)
          .digest('hex');
        return { resB64, hash };
      };

      // 1) Hatalı imza reddedilmeli
      const bad = handleShopierOsbNotification(db, 'e30=', '0000deadbeef');
      assert.equal(bad.ok, false);
      assert.equal(bad.status, 401);

      // 2) Shopier "Bildirim Testi" (istest=1) success dönmeli, sahte üyelik açmamalı
      const testSig = signOsb({
        email: 'shopier-test@example.com',
        orderid: '999999',
        price: '99.99',
        istest: 1,
      });
      const testRes = handleShopierOsbNotification(db, testSig.resB64, testSig.hash);
      assert.equal(testRes.ok, true);
      assert.equal(testRes.body, 'success');
      assert.equal(testRes.isTest, true);
      assert.equal(db.findUserByEmail('shopier-test@example.com'), null);

      // 3) Gerçek satış (istest=0) kullanıcıyı bulup/oluşturup Baykuş Pro (Yıllık) açmalı
      const realSig = signOsb({
        email: 'pro.aday@example.com',
        orderid: '55112233',
        price: '749.99',
        currency: 0,
        buyername: 'Zeynep',
        buyersurname: 'Kaya',
        productid: '98765432',
        istest: 0,
      });
      const realRes = handleShopierOsbNotification(db, realSig.resB64, realSig.hash);
      assert.equal(realRes.ok, true);
      assert.equal(realRes.body, 'success');
      assert.equal(realRes.planId, 'yearly');
      const user = db.findUserByEmail('pro.aday@example.com');
      assert.ok(user);
      const sub = db.getUserSubscription(user!.id);
      assert.equal(sub.active, true);
      assert.equal(sub.planId, 'yearly');
      assert.equal(sub.provider, 'shopier-osb');

      // 4) Aynı sipariş tekrar gelirse (retry) çift uzatma yapmadan idempotent success dönmeli
      const dupRes = handleShopierOsbNotification(db, realSig.resB64, realSig.hash);
      assert.equal(dupRes.ok, true);
      assert.equal(dupRes.alreadyProcessed, true);
      assert.equal(db.getUserSubscription(user!.id).expiresAt, sub.expiresAt);

      // 5) Protokolsüz girilen Shopier ürün linki ("shopier.com/..." veya salt ürün ID) otomatik https:// olarak normalleştirilmeli
      process.env.WEB_PAY_URL_YEARLY = 'shopier.com/98765432';
      const checkout = createWebCheckoutOrActivate(
        db,
        { id: user!.id, email: user!.email, fullName: user!.fullName },
        'yearly',
        'https://kadrobaykusu.com'
      );
      assert.equal(checkout.mode, 'redirect');
      assert.equal(checkout.checkoutUrl, 'https://shopier.com/98765432');

      // 6) Canlı domainde ödeme kapısı kapalıysa asla sahte web-sandbox Pro açılmamalı ve eski sandbox kayıtları temizlenmeli
      delete process.env.WEB_PAY_URL_YEARLY;
      const pendingCheckout = createWebCheckoutOrActivate(
        db,
        { id: 'usr-no-pay', email: 'odemesiz@example.com', fullName: 'Deneme' },
        'monthly',
        'https://kadrobaykusu.com'
      );
      assert.equal(pendingCheckout.ok, false);
      assert.equal(pendingCheckout.mode, 'gateway-pending');
      assert.equal(db.getUserSubscription('usr-no-pay').active, false);

      db.upsertUserSubscription('usr-old-sandbox', 'monthly', 'web-sandbox', 30, 'OLD-SB');
      const purged = db.purgeSandboxSubscriptions();
      assert.equal(purged, 1);
      assert.equal(db.getUserSubscription('usr-old-sandbox').active, false);
      // Gerçek Shopier OSB aboneliği korunmalı
      assert.equal(db.getUserSubscription(user!.id).active, true);
    } finally {
      if (prevUser === undefined) delete process.env.SHOPIER_OSB_USERNAME;
      else process.env.SHOPIER_OSB_USERNAME = prevUser;
      if (prevPass === undefined) delete process.env.SHOPIER_OSB_PASSWORD;
      else process.env.SHOPIER_OSB_PASSWORD = prevPass;
      if (prevYearlyUrl === undefined) delete process.env.WEB_PAY_URL_YEARLY;
      else process.env.WEB_PAY_URL_YEARLY = prevYearlyUrl;
    }
  });
});
