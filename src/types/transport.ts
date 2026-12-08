export type BillingCycle = "monthly" | "term" | "annual";

export type TripDirection = "round_trip" | "morning_only" | "return_only";

export type PaymentMethod =
  | "bank_transfer"
  | "apple_pay"
  | "mada"
  | "stc_pay"
  | "cash_48h"
  | "deferred_end_month";

export interface BankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  iban: string;
  active: boolean;
}

export interface PaymentMethodConfig {
  id: PaymentMethod;
  label: string;
  description: string;
  details?: string;
  requiresReceipt: boolean;
  active: boolean;
}

export type SubscriptionStatus =
  | "pending_review"
  | "approved"
  | "rejected"
  | "suspended";

export type AbsenceType = "none" | "morning_only" | "return_only" | "full_day";

export type DriverBoardingStatus =
  | "waiting"
  | "boarded_bus"
  | "arrived_school"
  | "departed_school"
  | "delivered_home";

export type AdminRole = "general_manager" | "accountant";

export interface PromoUsageRecord {
  subscriptionId: string;
  referenceCode: string;
  parentName: string;
  primaryPhone: string;
  discountAmount: number;
  usedAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  expiresAt?: string;
  maxUses?: number;
  usedCount: number;
  usedBy: PromoUsageRecord[];
  active: boolean;
  createdAt: string;
}

export interface PackageTier {
  id: string;
  name: string;
  tagline: string;
  tripDirection: TripDirection;
  monthlyPrice: number;
  termPrice: number;
  annualPrice: number;
  siblingDiscountPercent: number;
  neighborhoods: string[];
  features: string[];
  badgeText?: string;
  active: boolean;
}

export interface BusInfo {
  id: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  plateNumber: string;
  routeZone: string;
  maxCapacity: number;
  active: boolean;
}

export interface StudentRecord {
  id: string;
  fullName: string;
  grade: string;
  gender: "ذكر" | "أنثى";
  busId?: string;
  dailyAbsence: AbsenceType;
  absenceDate?: string;
  unabsentNoticeAt?: string;
  driverStatus: DriverBoardingStatus;
  driverUpdatedAt?: string;
}

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  recordedBy: string;
}

export interface InstallmentRequest {
  id: string;
  subscriptionId: string;
  parentName: string;
  primaryPhone: string;
  referenceCode: string;
  amount: number;
  receiptImageUrl: string;
  note: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface ParentNotification {
  id: string;
  subscriptionId: string;
  type: "approved" | "rejected" | "payment" | "location";
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface Subscription {
  id: string;
  referenceCode: string;
  createdAt: string;
  status: SubscriptionStatus;
  rejectionReason?: string;
  missingFields?: string[];
  parentName: string;
  primaryPhone: string;
  emergencyPhone?: string;
  neighborhood: string;
  lat: number;
  lng: number;
  doorImageUrl: string;
  addressNotes?: string;
  packageId: string;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  selectedBankId?: string;
  declaredTransferAmount?: number;
  receiptImageUrl?: string;
  receiptVerified?: boolean;
  cashDeadline?: string;
  deferredDate?: string;
  deferredReason?: string;
  promoCode?: string;
  promoDiscountAmount?: number;
  username?: string;
  password?: string;
  baseAmount: number;
  siblingDiscountAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  nextInstallmentDate: string;
  last27thReminderMonth?: string;
  paymentHistory: PaymentRecord[];
  students: StudentRecord[];
}

export interface LocationChangeRequest {
  id: string;
  subscriptionId: string;
  parentName: string;
  primaryPhone: string;
  oldNeighborhood: string;
  oldLat: number;
  oldLng: number;
  newNeighborhood: string;
  newLat: number;
  newLng: number;
  newDoorImageUrl: string;
  reason: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface HeroSlide {
  id: string;
  image: string;
  tag: string;
  title: string;
  subtitle: string;
}

export interface PhotoCardItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  requiresAuth: boolean;
}

export interface HeaderNavItem {
  id: string;
  label: string;
  href: string;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface ServicePillarItem {
  id: string;
  label: string;
  text: string;
  image: string;
  cta: string;
  href: string;
  requiresAuth: boolean;
}

export interface SiteContentConfig {
  headerPortalBtnText: string;
  headerActionHref: string;
  navLinks: HeaderNavItem[];
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroTrustLabel: string;
  heroTrustStars: string;
  heroCutoutHref: string;
  heroSlides: HeroSlide[];
  cardsSectionBadge: string;
  cardsSectionTitle: string;
  photoCards: PhotoCardItem[];
  servicesSectionBadge: string;
  servicesSectionTitle: string;
  servicesSectionLinkLabel: string;
  servicesSectionLinkHref: string;
  servicePillars: ServicePillarItem[];
  ctaBackgroundImage: string;
  ctaHeadline: string;
  ctaSubtitle: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  safetyGuidelines: string[];
  faqItems: FaqItem[];
}

export interface InstitutionalSettings {
  schoolName: string;
  platformName: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  bankAccounts?: BankAccount[];
  paymentMethods?: PaymentMethodConfig[];
  fleetSupervisorName: string;
  fleetSupervisorPhone: string;
  accountingPhone: string;
  whatsappNumber: string;
  morningWindow: string;
  returnWindow: string;
  schoolLat: number;
  schoolLng: number;
  mapsUrl: string;
  social: {
    x: string;
    instagram: string;
    snapchat: string;
    tiktok: string;
  };
}
