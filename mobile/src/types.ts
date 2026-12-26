export type EducationLevel = 'ortaogretim' | 'onlisans' | 'lisans';
export type StatusCode = '4a' | '4b' | 'iskur' | 'akademik' | 'a_grubu';
export type InstitutionCategory =
  | 'bakanlik'
  | 'valilik'
  | 'adliye'
  | 'belediye'
  | 'il_ozel_idare'
  | 'universite'
  | 'kit_kurum';
export type ScoreType = 'P3' | 'P93' | 'P94' | 'P1' | 'P48' | 'EKPSS' | 'KPSS_SIZ';
export type GenderOption = 'belirtilmedi' | 'kadin' | 'erkek';
export type MilitaryStatus = 'ilgisiz' | 'yapildi' | 'muaf' | 'tecilli';

export interface UserProfile {
  fullName: string;
  educationLevel: EducationLevel;
  departmentCode: string;
  departmentName: string;
  examYear: number;
  scores: {
    P3: number;
    P93: number;
    P94: number;
    P48: number;
    EKPSS: number;
  };
  isEkpssCandidate: boolean;
  isAGroupCandidate: boolean;
  birthDate: string; // YYYY-MM-DD
  gender: GenderOption;
  militaryStatus: MilitaryStatus;
  residenceCity: string;
  preferredCities: string[];
  hasCert6225: boolean;
  hasTranscriptComputerCourse: boolean;
  certificates?: string[];
  customCertificates?: string[];
  driverLicenses: string[];
  ydsScore: number;
  currentlyWorking4B: boolean;
  placedViaCentralAtama: boolean;
  onboardingCompleted: boolean;
}

export interface AnnouncementDocumentItem {
  id: string;
  name: string;
  edevletPath: string;
  mandatory: boolean;
}

export interface HistoricalCutoff {
  term: string;
  minScore: number;
  maxScore: number;
  isEkpss: boolean;
}

export interface CommunityNote {
  id: string;
  author: string;
  verifiedRole: string;
  date: string;
  category: 'mulakat' | 'kurum' | 'evrak';
  text: string;
  helpfulCount: number;
}

export interface AnnouncementClause {
  clauseRef: string;
  keywords: string[];
  text: string;
}

export interface Announcement {
  id: string;
  institution: string;
  institutionShort: string;
  institutionCategory?: InstitutionCategory;
  title: string;
  positionCode: string;
  statusType: string;
  statusCode: StatusCode;
  isCentralAtama: boolean;
  isEkpss: boolean;
  eduReq: EducationLevel;
  allowsHigherEdu: boolean;
  acceptedDeptCodes: string[];
  qualCodes: string[];
  scoreType: ScoreType;
  minScore: number;
  quota: number;
  interview: boolean;
  interviewMultiplier: number;
  maxAge: number | null;
  ageCutoffMode: 'jan1_exam_year' | 'deadline_date' | 'none';
  ageCutoffLabel: string;
  needs6225: boolean;
  allowsTranscriptFor6225: boolean;
  requiredLicenses: string[];
  minYds: number | null;
  genderReq: 'any' | 'kadin' | 'erkek';
  requiresMilitaryDoneOrExempt: boolean;
  residenceCityReq: string | null;
  cities: string[];
  publishDate: string;
  deadlineDate: string;
  deadlineTime: string;
  salaryMinNet: number;
  salaryMaxNet: number;
  salaryNote: string;
  workMode: string;
  sourceLabel: string;
  sourceDomain: string;
  officialApplyUrl: string;
  officialPdfUrl: string;
  verifiedAtIso: string;
  pdfSchemaVersion?: string;
  amendmentNote: string;
  hasTekzip: boolean;
  summary: string;
  fullDescription: string;
  generalConditions: string[];
  specialConditions: string[];
  documents: AnnouncementDocumentItem[];
  historicalCutoffs: HistoricalCutoff[];
  poolScores: number[];
  clauses: AnnouncementClause[];
  institutionRating: number;
  perks: string[];
  sampleInterviewQuestions: string[];
  communityNotes: CommunityNote[];
}

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface RequirementCheck {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  actionTip?: string;
}

export interface ChanceEstimate {
  level: 'high' | 'medium' | 'low' | 'lottery' | 'ineligible';
  label: string;
  rankEstimate: number | null;
  callLimit: number;
  lastNormalCutoff: number | null;
  scoreDiffFromLastCutoff: number | null;
  explanation: string;
}

export interface MatchEvaluation {
  announcementId: string;
  matchPercentage: number;
  tier: 'perfect' | 'almost' | 'ineligible';
  failCount: number;
  warnCount: number;
  passCount: number;
  missingSingleReason: string | null;
  checks: RequirementCheck[];
  penalty4BWarning: string | null;
  centralAtamaWarning: string | null;
  daysLeft: number;
  isUrgent48h: boolean;
  chance: ChanceEstimate;
}

export interface InstitutionNotice {
  id: string;
  announcementId: string;
  institution: string;
  noticeType: 'yedek' | 'mulakat' | 'evrak' | 'tekzip' | 'sonuc';
  title: string;
  body: string;
  deadlineDays?: number;
  officialUrl: string;
  publishedAt: string;
  isCritical: boolean;
}

export interface TrackedApplication {
  announcementId: string;
  stage: 1 | 2 | 3 | 4 | 5;
  appliedAt: string;
  checkedDocIds: string[];
  watchReserveList: boolean;
  personalNote: string;
  latestNotice?: InstitutionNotice;
}

export type NotificationTier = 'match' | 'process' | 'deadline' | 'digest';

export interface AppNotification {
  id: string;
  tier: NotificationTier;
  title: string;
  body: string;
  createdAt: string;
  announcementId?: string;
  unread: boolean;
}

export interface NotificationPrefs {
  instantMatch: boolean;
  reserveAndProcess: boolean;
  deadline48h: boolean;
  dailyDigest: boolean;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
}

export interface PreferenceItem {
  announcementId: string;
  city: string;
  addedAt: string;
  advisorNote?: string;
  riskBand?: 'dream' | 'target' | 'safety';
}

export type PreferenceStrategy = 'balanced' | 'city_first' | 'salary_kit_first' | 'safe_first';
export type PreferenceScope = 'central_osym' | 'all_eligible' | 'ekpss';
export type RiskBand = 'dream' | 'target' | 'safety';

export interface DraftPreferenceSlot {
  rank: number;
  announcementId: string;
  institutionShort: string;
  title: string;
  recommendedCity: string;
  statusType: string;
  salaryRange: string;
  lastCutoff: number | null;
  riskBand: RiskBand;
  riskLabel: string;
  advisorReason: string;
  warningNote?: string;
}

export interface DraftPreferencePlan {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  strategyLabel: string;
  scopeLabel: string;
  advisorIntro: string;
  slots: DraftPreferenceSlot[];
  portfolioStats: {
    dreamCount: number;
    targetCount: number;
    safetyCount: number;
  };
  keyRules: string[];
  appliedInstructionNote?: string;
}

export interface PreferenceAuditIssue {
  severity: 'error' | 'warning' | 'tip';
  title: string;
  detail: string;
  suggestedAction: string;
}

export interface PreferenceAuditReport {
  score: number;
  summary: string;
  issues: PreferenceAuditIssue[];
  recommendedOrderIds: string[];
}

export interface MissingSkillInsight {
  reason: string;
  unlockedCount: number;
  announcementTitles: string[];
  recommendation: string;
}

export interface AiAnswerResponse {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  answer: string;
  citations: string[];
  suggestedFollowUps: string[];
}

export interface CareerCoachReport {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  headline: string;
  topPicks: Array<{
    id: string;
    title: string;
    institution: string;
    reason: string;
    urgency: string;
  }>;
  strategicAdvice: string[];
  missingSkillSummary: string;
}

export interface InterviewEvalResponse {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  overallScore: number;
  breakdown: {
    mevzuatDogrulugu: number;
    yapiVeNetlik: number;
    kurumsalYaklasim: number;
  };
  strengths: string[];
  improvements: string[];
  modelAnswer: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  provider: 'email' | 'google' | 'apple';
  profile: UserProfile | null;
  subscription?: {
    planId: 'free' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';
    active: boolean;
    provider?: string;
    activatedAt?: string;
    expiresAt?: string;
  };
  createdAt: string;
  lastLoginAt: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface ParsedAnnouncementDraft {
  provider: 'baykus-ai-cloud' | 'baykus-ai-local';
  institution: string;
  title: string;
  statusType: string;
  scoreType: string;
  minScore: number;
  maxAge: number | null;
  qualCodes: string[];
  interview: boolean;
  needs6225: boolean;
  needsLicenseB: boolean;
  deadlineHint: string;
  documents: string[];
  profileVerdict: {
    compatible: boolean;
    summary: string;
    warnings: string[];
  };
}
