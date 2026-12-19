export type AdminRole = "general_manager" | "accountant";

export type BillingCycle = "monthly" | "term" | "annual";

export type TripDirection = "round_trip" | "morning_only" | "return_only";

export type PaymentMethod =
  | "bank_transfer"
  | "apple_pay"
  | "mada"
  | "stc_pay"
  | "cash_48h"
  | "deferred_end_month";

export type AbsenceType = "none" | "morning_only" | "return_only" | "full_day";

export type DriverBoardingStatus =
  | "waiting"
  | "boarded_bus"
  | "arrived_school"
  | "departed_school"
  | "delivered_home";

export type SubscriptionStatus = "pending_review" | "approved" | "rejected";

export interface BankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  iban: string;
  logoUrl?: string;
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

export interface InstitutionalSettings {
  schoolName: string;
  platformName?: string;
  fleetSupervisorName?: string;
  fleetSupervisorPhone: string;
  accountingPhone: string;
  whatsappNumber: string;
  address?: string;
  mapsUrl?: string;
  schoolLat?: number;
  schoolLng?: number;
  morningWindow?: string;
  returnWindow?: string;
  logoUrl?: string;
  bankName?: string;
  accountHolder?: string;
  iban?: string;
  social: {
    x: string;
    instagram: string;
    snapchat: string;
    tiktok: string;
  };
  bankAccounts?: BankAccount[];
  paymentMethods?: PaymentMethodConfig[];
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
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

export interface ServicePillarItem {
  id: string;
  label: string;
  text: string;
  image: string;
  cta: string;
  href: string;
  requiresAuth?: boolean;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface SiteContentConfig {
  headerPortalBtnText: string;
  headerActionHref?: string;
  navLinks: NavLinkItem[];
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroTrustLabel: string;
  heroTrustStars: string;
  heroCutoutHref?: string;
  heroSlides: HeroSlide[];
  cardsSectionBadge: string;
  cardsSectionTitle: string;
  photoCards: PhotoCardItem[];
  servicesSectionBadge?: string;
  servicesSectionTitle?: string;
  servicesSectionLinkLabel?: string;
  servicesSectionLinkHref?: string;
  servicePillars: ServicePillarItem[];
  ctaBackgroundImage?: string;
  ctaHeadline: string;
  ctaSubtitle: string;
  ctaPrimaryLabel: string;
  ctaPrimaryHref: string;
  ctaSecondaryLabel: string;
  ctaSecondaryHref: string;
  safetyGuidelines: string[];
  faqItems: FaqItem[];
}

export interface PackageTier {
  id: string;
  name: string;
  tagline: string;
  tripDirection: TripDirection;
  neighborhoods: string[];
  badgeText?: string;
  active?: boolean;
  monthlyPrice: number;
  termPrice: number;
  annualPrice: number;
  siblingDiscountPercent: number;
  features: string[];
  isPopular?: boolean;
}

export interface BusInfo {
  id: string;
  busNumber: string;
  plateNumber: string;
  routeZone: string;
  driverName: string;
  driverPhone: string;
  capacity?: number;
  maxCapacity: number;
  active: boolean;
  routeDescription?: string;
  neighborhoods?: string[];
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

export interface PaymentEntry {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  recordedBy: string;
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
  emergencyPhone: string;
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
  receiptVerified: boolean;
  cashDeadline?: string;
  deferredDate?: string;
  deferredReason?: string;
  promoCode?: string;
  promoDiscountAmount?: number;
  baseAmount: number;
  siblingDiscountAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  nextInstallmentDate: string;
  last27thReminderMonth?: string;
  username?: string;
  password?: string;
  paymentHistory: PaymentEntry[];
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

export type ParentNotificationType =
  | "approved"
  | "rejected"
  | "payment"
  | "location";

export interface ParentNotification {
  id: string;
  subscriptionId: string;
  type: ParentNotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface PromoCodeUsage {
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
  usedBy: PromoCodeUsage[];
  active: boolean;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  amount: number;
  bankId: string;
  bankName: string;
  date: string;
  note: string;
  busPlateNumber?: string;
  invoiceNumber?: string;
  receiptImageUrl?: string;
  createdAt: string;
  recordedBy: string;
}

export type CustodyStatus = "open" | "settled";

export interface CustodyRecord {
  id: string;
  recipientName: string;
  amount: number;
  bankId: string;
  bankName: string;
  givenDate: string;
  note?: string;
  busPlateNumber?: string;
  invoiceNumber?: string;
  status: CustodyStatus;
  remainingReturnedAmount?: number;
  spentAmount?: number;
  settledDate?: string;
  settlementNote?: string;
  invoiceImageUrls?: string[];
  createdAt: string;
  recordedBy: string;
}

/* ==================== مسيرات الرواتب الشهرية ==================== */

export interface EmployeeRecord {
  id: string;
  fullName: string;
  role: string;
  phone: string;
  nationalId: string;
  startDate: string;
  baseSalary: number;
  allowances?: number;
  bankName?: string;
  iban?: string;
  assignedBusPlate?: string;
  active: boolean;
  createdAt: string;
}

export type PayrollAbsenceType = "excused" | "unexcused";

export interface PayrollAbsenceRecord {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  type: PayrollAbsenceType;
  deductionAmount: number;
  reason: string;
  updatedAt: string;
  recordedBy: string;
}

export interface PayrollEntry {
  employeeId: string;
  employeeName: string;
  role: string;
  baseSalary: number;
  allowances: number;
  excusedDays: number;
  unexcusedDays: number;
  deductionAmount: number;
  deductionReasons: string[];
  netSalary: number;
}

export interface PayrollRun {
  id: string;
  month: string; // YYYY-MM
  bankId: string;
  bankName: string;
  paymentDate: string; // YYYY-MM-DD
  deliveredBy: string;
  totalBaseSalary: number;
  totalAllowances: number;
  totalDeductions: number;
  totalNetPaid: number;
  entries: PayrollEntry[];
  approvedAt: string;
  recordedBy: string;
}
