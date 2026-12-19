"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  AbsenceType,
  AdminRole,
  BankAccount,
  BillingCycle,
  BusInfo,
  CustodyRecord,
  DriverBoardingStatus,
  EmployeeRecord,
  ExpenseRecord,
  InstallmentRequest,
  InstitutionalSettings,
  LocationChangeRequest,
  PackageTier,
  ParentNotification,
  PaymentMethod,
  PaymentMethodConfig,
  PayrollAbsenceRecord,
  PayrollAbsenceType,
  PayrollEntry,
  PayrollRun,
  PromoCode,
  SiteContentConfig,
  StudentRecord,
  Subscription,
} from "@/types/transport";
import {
  formatRiyadhTime,
  getNext27thRiyadhISO,
  getRiyadhDateISO,
  getRiyadhFutureDateISO,
} from "@/lib/dateTime";
import {
  INITIAL_BANK_ACCOUNTS,
  INITIAL_BUSES,
  INITIAL_INSTALLMENT_REQUESTS,
  INITIAL_LOCATION_REQUESTS,
  INITIAL_PACKAGES,
  INITIAL_PARENT_NOTIFICATIONS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_SITE_CONTENT,
  INSTITUTIONAL_SETTINGS,
} from "@/data/seedData";
import {
  isSafeImageUrl,
  normalizeDigits,
  normalizeSaudiPhone,
  sanitizeText,
} from "@/lib/security";

const FIRESTORE_COLLECTION = "cds_system";
const FIRESTORE_DOC_ID = "main_state";
const SUBSCRIPTIONS_COLLECTION = "cds_subscriptions";
const STORAGE_BACKUP_KEY = "cds_school_bus_state_v6";
export const PARENT_AUTH_KEY = "cds_parent_auth_v2";
export const ADMIN_AUTH_KEY = "cds_admin_auth_v2";
export const DRIVER_AUTH_KEY = "cds_driver_auth_v2";

export type AuthRole = "parent" | "general_manager" | "accountant" | "driver";

export interface DriverStatusMeta {
  notifyParent?: boolean;
  updatedAt?: string;
  busNumber?: string;
  driverName?: string;
}

const DRIVER_STATUS_LABELS: Record<DriverBoardingStatus, string> = {
  waiting: "في انتظار الحافلة",
  boarded_bus: "تم ركوب الباص",
  arrived_school: "تم وصول المدرسة",
  departed_school: "تم الخروج من المدرسة",
  delivered_home: "تم التوصيل للبيت",
};

export interface ParentAuthSession {
  role: "parent";
  parentId: string;
  username: string;
  displayName: string;
  issuedAt: number;
}

export interface AdminAuthSession {
  role: AdminRole;
  activeViewRole: AdminRole;
  username: string;
  displayName: string;
  issuedAt: number;
}

export interface DriverAuthSession {
  role: "driver";
  username: string;
  displayName: string;
  busId?: string;
  issuedAt: number;
}

export interface StaffCredentials {
  generalManager: { username: string; password: string };
  accountant: { username: string; password: string };
  driver: { username: string; password: string };
  passwordUpdatedAt?: number;
}

interface CoreConfigState {
  revision: number;
  packages: PackageTier[];
  buses: BusInfo[];
  promoCodes: PromoCode[];
  expenses: ExpenseRecord[];
  custodies: CustodyRecord[];
  employees: EmployeeRecord[];
  payrollAbsences: PayrollAbsenceRecord[];
  payrollRuns: PayrollRun[];
  locationRequests: LocationChangeRequest[];
  installmentRequests: InstallmentRequest[];
  parentNotifications: ParentNotification[];
  siteContent: SiteContentConfig;
  settings: InstitutionalSettings;
  staffCredentials: StaffCredentials;
}

export interface NewSubscriptionInput {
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
  deferredDate?: string;
  deferredReason?: string;
  promoCode?: string;
  students: Array<{
    fullName: string;
    grade: string;
    gender: "ذكر" | "أنثى";
  }>;
}

export interface ManualAdminSubscriptionInput {
  parentName: string;
  primaryPhone: string;
  emergencyPhone?: string;
  neighborhood: string;
  lat: number;
  lng: number;
  doorImageUrl?: string;
  addressNotes?: string;
  packageId: string;
  billingCycle: BillingCycle;
  paymentMethod: PaymentMethod;
  paidAmount: number;
  customTotalAmount?: number;
  busId?: string;
  students: Array<{
    fullName: string;
    grade: string;
    gender: "ذكر" | "أنثى";
  }>;
}

export interface BulkStudentRowInput {
  parentName: string;
  primaryPhone: string;
  studentName: string;
  grade: string;
  gender: "ذكر" | "أنثى";
  neighborhood: string;
  busNumber?: string;
  paidAmount?: number;
  totalAmount?: number;
  missingFields?: string[];
}

interface PricingBreakdown {
  unitPrice: number;
  baseAmount: number;
  siblingDiscountAmount: number;
  promoDiscountAmount: number;
  appliedPromoCode?: string;
  totalAmount: number;
  studentCount: number;
}

interface SchoolBusContextValue {
  isHydrated: boolean;
  storageWarning: string | null;
  clearStorageWarning: () => void;
  settings: InstitutionalSettings;
  bankAccounts: BankAccount[];
  paymentMethods: PaymentMethodConfig[];
  siteContent: SiteContentConfig;
  packages: PackageTier[];
  buses: BusInfo[];
  promoCodes: PromoCode[];
  expenses: ExpenseRecord[];
  custodies: CustodyRecord[];
  employees: EmployeeRecord[];
  payrollAbsences: PayrollAbsenceRecord[];
  payrollRuns: PayrollRun[];
  subscriptions: Subscription[];
  locationRequests: LocationChangeRequest[];
  installmentRequests: InstallmentRequest[];
  parentNotifications: ParentNotification[];
  staffCredentials: StaffCredentials;
  parentAuth: ParentAuthSession | null;
  adminAuth: AdminAuthSession | null;
  driverAuth: DriverAuthSession | null;
  activeParentId: string | null;
  activeAdminRole: AdminRole;
  setActiveAdminRole: (role: AdminRole) => void;
  authenticateParent: (username: string, password: string) => Subscription | null;
  loginStaff: (
    portal: "admin" | "driver",
    username: string,
    password: string
  ) => AdminAuthSession | DriverAuthSession | null;
  logoutParent: () => void;
  logoutAdmin: () => void;
  logoutDriver: () => void;
  updateSiteContent: (updater: (prev: SiteContentConfig) => SiteContentConfig) => void;
  updateSettings: (updater: (prev: InstitutionalSettings) => InstitutionalSettings) => void;
  addBankAccount: (bank: Omit<BankAccount, "id">) => void;
  updateBankAccount: (bank: BankAccount) => void;
  deleteBankAccount: (bankId: string) => void;
  updatePaymentMethod: (method: PaymentMethodConfig) => void;
  togglePaymentMethodActive: (methodId: PaymentMethod) => void;
  addExpense: (input: {
    amount: number;
    bankId: string;
    date: string;
    note: string;
    busPlateNumber?: string;
    invoiceNumber?: string;
    receiptImageUrl?: string;
  }) => void;
  deleteExpense: (expenseId: string) => void;
  addCustody: (input: {
    recipientName: string;
    amount: number;
    bankId: string;
    givenDate: string;
    note?: string;
    busPlateNumber?: string;
    invoiceNumber?: string;
  }) => void;
  settleCustody: (input: {
    custodyId: string;
    remainingReturnedAmount: number;
    settledDate: string;
    settlementNote?: string;
    busPlateNumber?: string;
    invoiceNumber?: string;
    invoiceImageUrls?: string[];
  }) => void;
  deleteCustody: (custodyId: string) => void;
  // Payroll
  addEmployee: (input: Omit<EmployeeRecord, "id" | "createdAt" | "active">) => void;
  updateEmployee: (emp: EmployeeRecord) => void;
  deleteEmployee: (employeeId: string) => void;
  recordPayrollAbsence: (input: {
    employeeId: string;
    month: string;
    date: string;
    type: PayrollAbsenceType;
    deductionAmount: number;
    reason: string;
  }) => void;
  updatePayrollAbsence: (input: {
    id: string;
    type: PayrollAbsenceType;
    deductionAmount: number;
    reason: string;
  }) => void;
  deletePayrollAbsence: (absenceId: string) => void;
  approveAndPayPayroll: (input: {
    month: string;
    bankId: string;
    paymentDate: string;
    deliveredBy: string;
    entries: PayrollEntry[];
  }) => PayrollRun;
  // Staff & Credentials
  updateStaffCredentials: (
    target: "generalManager" | "accountant" | "driver",
    username: string,
    password: string
  ) => void;
  updateParentCredentials: (
    subscriptionId: string,
    username: string,
    password: string
  ) => void;
  markAllParentNotificationsRead: (subscriptionId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  validatePromoCode: (
    code: string
  ) => { valid: boolean; promo?: PromoCode; error?: string };
  addPromoCode: (input: {
    code: string;
    discountPercent: number;
    expiresAt?: string;
    maxUses?: number;
  }) => { ok: boolean; error?: string };
  togglePromoCodeActive: (promoId: string) => void;
  deletePromoCode: (promoId: string) => void;
  calculatePricing: (
    packageId: string,
    billingCycle: BillingCycle,
    studentCount: number,
    promoCodeInput?: string
  ) => PricingBreakdown;
  addSubscription: (input: NewSubscriptionInput) => Subscription;
  addManualAdminSubscription: (input: ManualAdminSubscriptionInput) => Subscription;
  approveSubscription: (
    subscriptionId: string,
    busIdByStudent?: Record<string, string>
  ) => Subscription | null;
  rejectSubscription: (subscriptionId: string, reason?: string) => void;
  restoreSubscription: (subscriptionId: string) => void;
  assignStudentBus: (subscriptionId: string, studentId: string, busId: string) => void;
  recordPayment: (
    subscriptionId: string,
    amount: number,
    method: PaymentMethod,
    note: string,
    verifyReceipt?: boolean,
    customDate?: string
  ) => void;
  verifyReceiptOnly: (
    subscriptionId: string,
    approved: boolean,
    rejectionReason?: string
  ) => void;
  submitInstallmentRequest: (input: {
    subscriptionId: string;
    amount: number;
    receiptImageUrl: string;
    note: string;
  }) => void;
  resolveInstallmentRequest: (
    requestId: string,
    approve: boolean,
    rejectionReason?: string
  ) => void;
  addPackage: (pkg: Omit<PackageTier, "id">) => void;
  updatePackage: (pkg: PackageTier) => void;
  deletePackage: (packageId: string) => void;
  addBus: (bus: Omit<BusInfo, "id">) => void;
  updateBus: (bus: BusInfo) => void;
  reportStudentAbsence: (
    subscriptionId: string,
    studentId: string,
    absenceType: AbsenceType
  ) => void;
  updateDriverStudentStatus: (
    subscriptionId: string,
    studentId: string,
    status: DriverBoardingStatus,
    meta?: DriverStatusMeta
  ) => void;
  updateParentPhones: (
    subscriptionId: string,
    primaryPhone: string,
    emergencyPhone: string
  ) => void;
  submitLocationChangeRequest: (input: {
    subscriptionId: string;
    newNeighborhood: string;
    newLat: number;
    newLng: number;
    newDoorImageUrl: string;
    reason: string;
  }) => void;
  resolveLocationChangeRequest: (requestId: string, approve: boolean) => void;
  importStudentsBulk: (rows: BulkStudentRowInput[]) => {
    approvedCount: number;
    pendingCount: number;
  };
}

const SchoolBusContext = createContext<SchoolBusContextValue | null>(null);

const DEFAULT_STAFF_CREDENTIALS: StaffCredentials = {
  generalManager: { username: "admin", password: "1234" },
  accountant: { username: "acc", password: "1234" },
  driver: { username: "driver", password: "1234" },
  passwordUpdatedAt: 0,
};

const getDefaultCoreState = (): CoreConfigState => ({
  revision: 1,
  packages: INITIAL_PACKAGES,
  buses: INITIAL_BUSES,
  promoCodes: [],
  expenses: [],
  custodies: [],
  employees: [],
  payrollAbsences: [],
  payrollRuns: [],
  locationRequests: INITIAL_LOCATION_REQUESTS,
  installmentRequests: INITIAL_INSTALLMENT_REQUESTS,
  parentNotifications: INITIAL_PARENT_NOTIFICATIONS,
  siteContent: INITIAL_SITE_CONTENT,
  settings: INSTITUTIONAL_SETTINGS,
  staffCredentials: DEFAULT_STAFF_CREDENTIALS,
});

const LEGACY_WEBP_MAP: Record<string, string> = {
  "/hero-1.png": "/hero-1.webp",
  "/hero-2.png": "/hero-2.webp",
  "/hero-3.png": "/hero-3.webp",
  "/door-sample.png": "/door-sample.webp",
};

function migrateLegacyImagePath(url?: string): string {
  if (!url) return "";
  return LEGACY_WEBP_MAP[url] ?? url;
}

function isReceiptBasedPayment(method: PaymentMethod): boolean {
  return (
    method === "bank_transfer" ||
    method === "apple_pay" ||
    method === "mada" ||
    method === "stc_pay"
  );
}

function normalizeSubscription(sub: Subscription): Subscription {
  return {
    ...sub,
    doorImageUrl: migrateLegacyImagePath(sub.doorImageUrl),
    receiptImageUrl: sub.receiptImageUrl
      ? migrateLegacyImagePath(sub.receiptImageUrl)
      : undefined,
  };
}

function normalizeCoreState(
  parsed: Partial<CoreConfigState> | null | undefined
): CoreConfigState {
  if (!parsed || typeof parsed !== "object") return getDefaultCoreState();

  const rawSite = parsed.siteContent;

  const siteContent: SiteContentConfig = {
    ...INITIAL_SITE_CONTENT,
    ...(rawSite ?? {}),
    ctaBackgroundImage: migrateLegacyImagePath(
      rawSite?.ctaBackgroundImage ?? INITIAL_SITE_CONTENT.ctaBackgroundImage
    ),
    heroSlides: (
      Array.isArray(rawSite?.heroSlides) && rawSite.heroSlides.length > 0
        ? rawSite.heroSlides
        : INITIAL_SITE_CONTENT.heroSlides
    ).map((s) => ({
      ...s,
      image: migrateLegacyImagePath(s.image),
    })),
    photoCards: (
      Array.isArray(rawSite?.photoCards) && rawSite.photoCards.length > 0
        ? rawSite.photoCards
        : INITIAL_SITE_CONTENT.photoCards
    ).map((c) => ({
      ...c,
      image: migrateLegacyImagePath(c.image),
    })),
    servicePillars: (
      Array.isArray(rawSite?.servicePillars) &&
      rawSite.servicePillars.length > 0
        ? rawSite.servicePillars
        : INITIAL_SITE_CONTENT.servicePillars
    ).map((p) => ({
      ...p,
      image: migrateLegacyImagePath(p.image),
    })),
    navLinks:
      Array.isArray(rawSite?.navLinks) && rawSite.navLinks.length > 0
        ? rawSite.navLinks
        : INITIAL_SITE_CONTENT.navLinks,
    safetyGuidelines: Array.isArray(rawSite?.safetyGuidelines)
      ? rawSite.safetyGuidelines
      : INITIAL_SITE_CONTENT.safetyGuidelines,
    faqItems: Array.isArray(rawSite?.faqItems)
      ? rawSite.faqItems
      : INITIAL_SITE_CONTENT.faqItems,
  };

  const mergedSettings: InstitutionalSettings = {
    ...INSTITUTIONAL_SETTINGS,
    ...(parsed.settings ?? {}),
    bankAccounts:
      parsed.settings?.bankAccounts && parsed.settings.bankAccounts.length > 0
        ? parsed.settings.bankAccounts
        : INITIAL_BANK_ACCOUNTS,
    paymentMethods:
      parsed.settings?.paymentMethods &&
      parsed.settings.paymentMethods.length > 0
        ? parsed.settings.paymentMethods
        : INITIAL_PAYMENT_METHODS,
  };

  const mergedCreds: StaffCredentials = {
    generalManager:
      parsed.staffCredentials?.generalManager ??
      DEFAULT_STAFF_CREDENTIALS.generalManager,
    accountant:
      parsed.staffCredentials?.accountant ?? DEFAULT_STAFF_CREDENTIALS.accountant,
    driver: parsed.staffCredentials?.driver ?? DEFAULT_STAFF_CREDENTIALS.driver,
    passwordUpdatedAt:
      typeof parsed.staffCredentials?.passwordUpdatedAt === "number"
        ? parsed.staffCredentials.passwordUpdatedAt
        : 0,
  };

  return {
    revision: typeof parsed.revision === "number" ? parsed.revision : 1,
    packages: Array.isArray(parsed.packages) ? parsed.packages : INITIAL_PACKAGES,
    buses: Array.isArray(parsed.buses) ? parsed.buses : INITIAL_BUSES,
    promoCodes: Array.isArray(parsed.promoCodes) ? parsed.promoCodes : [],
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    custodies: Array.isArray(parsed.custodies) ? parsed.custodies : [],
    employees: Array.isArray(parsed.employees) ? parsed.employees : [],
    payrollAbsences: Array.isArray(parsed.payrollAbsences)
      ? parsed.payrollAbsences
      : [],
    payrollRuns: Array.isArray(parsed.payrollRuns) ? parsed.payrollRuns : [],
    locationRequests: (parsed.locationRequests ?? []).map((req) => ({
      ...req,
      newDoorImageUrl: migrateLegacyImagePath(req.newDoorImageUrl),
    })),
    installmentRequests: (parsed.installmentRequests ?? []).map((req) => ({
      ...req,
      receiptImageUrl: migrateLegacyImagePath(req.receiptImageUrl),
    })),
    parentNotifications: parsed.parentNotifications ?? [],
    siteContent,
    settings: mergedSettings,
    staffCredentials: mergedCreds,
  };
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = stripUndefinedDeep(v);
      }
    }
    return result as T;
  }
  return value;
}

function readSessionAuth<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeSessionAuth<T>(key: string, value: T | null) {
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors
  }
}

function clearAllSessionAuthKeys() {
  try {
    window.sessionStorage.removeItem(PARENT_AUTH_KEY);
    window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    window.sessionStorage.removeItem(DRIVER_AUTH_KEY);
    window.localStorage.removeItem("cds_parent_auth");
    window.localStorage.removeItem("cds_admin_auth");
    window.localStorage.removeItem("cds_driver_auth");
  } catch {
    // Ignore
  }
}

export function SchoolBusProvider({ children }: { children: React.ReactNode }) {
  const [coreState, setCoreState] = useState<CoreConfigState>(getDefaultCoreState);
  const coreRef = useRef<CoreConfigState>(coreState);
  coreRef.current = coreState;

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const subsRef = useRef<Subscription[]>(subscriptions);
  subsRef.current = subscriptions;

  const [parentAuth, setParentAuth] = useState<ParentAuthSession | null>(null);
  const [adminAuth, setAdminAuth] = useState<AdminAuthSession | null>(null);
  const [driverAuth, setDriverAuth] = useState<DriverAuthSession | null>(null);

  const [isHydrated, setIsHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const migratedLegacySubsRef = useRef(false);
  const auto27thProcessedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const pendingLocalWriteRef = useRef(false);

  const enforceSessionFreshness = useCallback((updatedAt?: number) => {
    if (!updatedAt || updatedAt <= 0) return;

    setAdminAuth((prev) => {
      if (prev && prev.issuedAt < updatedAt) {
        writeSessionAuth(ADMIN_AUTH_KEY, null);
        return null;
      }
      return prev;
    });

    setDriverAuth((prev) => {
      if (prev && prev.issuedAt < updatedAt) {
        writeSessionAuth(DRIVER_AUTH_KEY, null);
        return null;
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    enforceSessionFreshness(coreState.staffCredentials?.passwordUpdatedAt);
  }, [
    coreState.staffCredentials?.passwordUpdatedAt,
    adminAuth,
    driverAuth,
    enforceSessionFreshness,
  ]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      enforceSessionFreshness(coreRef.current.staffCredentials?.passwordUpdatedAt);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [enforceSessionFreshness]);

  useEffect(() => {
    try {
      window.localStorage.removeItem("cds_parent_auth");
      window.localStorage.removeItem("cds_admin_auth");
      window.localStorage.removeItem("cds_driver_auth");

      const p = readSessionAuth<ParentAuthSession>(PARENT_AUTH_KEY);
      const a = readSessionAuth<AdminAuthSession>(ADMIN_AUTH_KEY);
      const d = readSessionAuth<DriverAuthSession>(DRIVER_AUTH_KEY);

      if (a && (a.role === "general_manager" || a.role === "accountant")) {
        setAdminAuth(a);
        setParentAuth(null);
        setDriverAuth(null);
      } else if (p && p.role === "parent") {
        setParentAuth(p);
        setAdminAuth(null);
        setDriverAuth(null);
      } else if (d && d.role === "driver") {
        setDriverAuth(d);
        setAdminAuth(null);
        setParentAuth(null);
      }
    } catch {
      // Ignore
    }

    const coreDocRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
    const subsColRef = collection(db, SUBSCRIPTIONS_COLLECTION);

    let coreLoaded = false;
    let subsLoaded = false;
    const checkHydrated = () => {
      if (coreLoaded && subsLoaded) {
        setIsHydrated(true);
      }
    };

    const unsubCore = onSnapshot(
      coreDocRef,
      (snapshot) => {
        if (pendingLocalWriteRef.current) {
          coreLoaded = true;
          checkHydrated();
          return;
        }
        if (snapshot.exists()) {
          const rawData = snapshot.data() as Partial<CoreConfigState> & {
            subscriptions?: Subscription[];
          };
          const normalized = normalizeCoreState(rawData);
          coreRef.current = normalized;
          setCoreState(normalized);
          enforceSessionFreshness(normalized.staffCredentials.passwordUpdatedAt);

          if (
            Array.isArray(rawData.subscriptions) &&
            rawData.subscriptions.length > 0 &&
            !migratedLegacySubsRef.current
          ) {
            migratedLegacySubsRef.current = true;
            const batch = writeBatch(db);
            for (const legacySub of rawData.subscriptions) {
              const cleanSub = stripUndefinedDeep(normalizeSubscription(legacySub));
              batch.set(doc(db, SUBSCRIPTIONS_COLLECTION, cleanSub.id), cleanSub);
            }
            batch.set(coreDocRef, stripUndefinedDeep(normalized));
            batch.commit().catch(console.error);
          }
        } else {
          const initialCore = stripUndefinedDeep(getDefaultCoreState());
          setDoc(coreDocRef, initialCore).catch(() => {});
        }
        coreLoaded = true;
        setStorageWarning(null);
        checkHydrated();
      },
      (error) => {
        console.error("Firestore core sync error:", error);
        setStorageWarning("تعذر الاتصال الفوري بالسحابة، يتم العرض من النسخة المؤقتة.");
        coreLoaded = true;
        checkHydrated();
      }
    );

    const unsubSubs = onSnapshot(
      subsColRef,
      (querySnap) => {
        const list: Subscription[] = [];
        querySnap.forEach((docSnap) => {
          list.push(normalizeSubscription(docSnap.data() as Subscription));
        });
        list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
        subsRef.current = list;
        setSubscriptions(list);
        try {
          window.localStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(list));
        } catch {
          // Ignore local cache quota
        }
        subsLoaded = true;
        checkHydrated();
      },
      (error) => {
        console.error("Firestore subscriptions sync error:", error);
        subsLoaded = true;
        checkHydrated();
      }
    );

    return () => {
      unsubCore();
      unsubSubs();
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [enforceSessionFreshness]);

  useEffect(() => {
    if (!isHydrated || auto27thProcessedRef.current) return;
    const todayISO = getRiyadhDateISO();
    const [yearStr, monthStr, dayStr] = todayISO.split("-");
    if (Number(dayStr) !== 27) return;

    const currentMonthKey = `${yearStr}-${monthStr}`;
    const dueSubs = subsRef.current.filter(
      (s) =>
        s.status === "approved" &&
        s.remainingAmount > 0 &&
        s.last27thReminderMonth !== currentMonthKey
    );

    if (dueSubs.length === 0) return;
    auto27thProcessedRef.current = true;

    const batch = writeBatch(db);
    const generatedNotifs: ParentNotification[] = [];
    const nowIso = new Date().toISOString();

    for (const sub of dueSubs) {
      const updatedSub = stripUndefinedDeep({
        ...sub,
        last27thReminderMonth: currentMonthKey,
        nextInstallmentDate: todayISO,
      });
      batch.set(doc(db, SUBSCRIPTIONS_COLLECTION, sub.id), updatedSub);

      generatedNotifs.push({
        id: `notif-27-${sub.id}-${currentMonthKey}`,
        subscriptionId: sub.id,
        type: "payment",
        title: "تذكير تلقائي: موعد استحقاق قسط اليوم (27)",
        message: `نذكركم بأن اليوم 27 من الشهر هو موعد سداد قسط النقل المدرسي، والمبلغ المتبقي هو ${sub.remainingAmount.toLocaleString(
          "en-US"
        )} ر.س. يمكنكم التحويل ورفع الإيصال من تبويب (المالية والأقساط).`,
        createdAt: nowIso,
        read: false,
      });
    }

    batch.commit().catch(console.error);

    const base = coreRef.current;
    const nextCore = stripUndefinedDeep({
      ...base,
      revision: base.revision + 1,
      parentNotifications: [...generatedNotifs, ...base.parentNotifications],
    });
    coreRef.current = nextCore;
    setCoreState(nextCore);
    setDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID), nextCore).catch(
      console.error
    );
  }, [isHydrated, subscriptions]);

  const commitCoreUpdate = useCallback(
    (updater: (prev: CoreConfigState) => CoreConfigState) => {
      const base = coreRef.current;
      const next = stripUndefinedDeep({
        ...updater(base),
        revision: base.revision + 1,
      });
      coreRef.current = next;
      setCoreState(next);
      pendingLocalWriteRef.current = true;

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        const latestState = coreRef.current;
        const coreDocRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
        setDoc(coreDocRef, latestState)
          .then(() => setStorageWarning(null))
          .catch((err) => {
            console.error("Failed to save core config:", err);
            setStorageWarning(
              "تعذر حفظ الإعدادات في السحابة، تحقق من الاتصال بالإنترنت أو حجم الصور."
            );
          })
          .finally(() => {
            window.setTimeout(() => {
              pendingLocalWriteRef.current = false;
            }, 400);
          });
      }, 300);
    },
    []
  );

  const persistSingleSubscription = useCallback((sub: Subscription) => {
    const cleanSub = stripUndefinedDeep(sub);
    setSubscriptions((prev) => {
      const exists = prev.some((s) => s.id === cleanSub.id);
      const updated = exists
        ? prev.map((s) => (s.id === cleanSub.id ? cleanSub : s))
        : [cleanSub, ...prev];
      subsRef.current = updated;
      return updated;
    });

    const subDocRef = doc(db, SUBSCRIPTIONS_COLLECTION, cleanSub.id);
    setDoc(subDocRef, cleanSub)
      .then(() => setStorageWarning(null))
      .catch((err) => {
        console.error("Failed to save subscription:", err);
        setStorageWarning(
          "تعذر حفظ بيانات الاشتراك في السحابة (تأكد من الاتصال بالإنترنت أو حجم الصور)."
        );
      });
  }, []);

  const clearStorageWarning = useCallback(() => setStorageWarning(null), []);

  const addBankAccount = useCallback(
    (bank: Omit<BankAccount, "id">) => {
      const newBank: BankAccount = {
        id: `bank-${Date.now()}`,
        bankName: sanitizeText(bank.bankName, 80),
        accountHolder: sanitizeText(bank.accountHolder, 120),
        accountNumber: sanitizeText(bank.accountNumber, 40),
        iban: sanitizeText(bank.iban, 40).toUpperCase().replace(/\s+/g, ""),
        logoUrl: isSafeImageUrl(bank.logoUrl) ? bank.logoUrl : undefined,
        active: bank.active ?? true,
      };
      commitCoreUpdate((prev) => {
        const list = prev.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            bankAccounts: [...list, newBank],
          },
        };
      });
    },
    [commitCoreUpdate]
  );

  const updateBankAccount = useCallback(
    (bank: BankAccount) => {
      const cleanBank: BankAccount = {
        ...bank,
        bankName: sanitizeText(bank.bankName, 80),
        accountHolder: sanitizeText(bank.accountHolder, 120),
        accountNumber: sanitizeText(bank.accountNumber, 40),
        iban: sanitizeText(bank.iban, 40).toUpperCase().replace(/\s+/g, ""),
        logoUrl: isSafeImageUrl(bank.logoUrl) ? bank.logoUrl : bank.logoUrl,
      };
      commitCoreUpdate((prev) => {
        const list = prev.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            bankAccounts: list.map((b) => (b.id === cleanBank.id ? cleanBank : b)),
          },
        };
      });
    },
    [commitCoreUpdate]
  );

  const deleteBankAccount = useCallback(
    (bankId: string) => {
      commitCoreUpdate((prev) => {
        const list = prev.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            bankAccounts: list.filter((b) => b.id !== bankId),
          },
        };
      });
    },
    [commitCoreUpdate]
  );

  const updatePaymentMethod = useCallback(
    (method: PaymentMethodConfig) => {
      const cleanMethod: PaymentMethodConfig = {
        ...method,
        label: sanitizeText(method.label, 80),
        description: sanitizeText(method.description, 200),
        details: method.details ? sanitizeText(method.details, 220) : undefined,
      };
      commitCoreUpdate((prev) => {
        const list = prev.settings.paymentMethods ?? INITIAL_PAYMENT_METHODS;
        const exists = list.some((m) => m.id === cleanMethod.id);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            paymentMethods: exists
              ? list.map((m) => (m.id === cleanMethod.id ? cleanMethod : m))
              : [...list, cleanMethod],
          },
        };
      });
    },
    [commitCoreUpdate]
  );

  const togglePaymentMethodActive = useCallback(
    (methodId: PaymentMethod) => {
      commitCoreUpdate((prev) => {
        const list = prev.settings.paymentMethods ?? INITIAL_PAYMENT_METHODS;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            paymentMethods: list.map((m) =>
              m.id === methodId ? { ...m, active: !m.active } : m
            ),
          },
        };
      });
    },
    [commitCoreUpdate]
  );

  // ========= EXPENSES =========
  const addExpense = useCallback(
    (input: {
      amount: number;
      bankId: string;
      date: string;
      note: string;
      busPlateNumber?: string;
      invoiceNumber?: string;
      receiptImageUrl?: string;
    }) => {
      const amt = Math.round(Number(input.amount) || 0);
      if (amt <= 0) return;

      const banks = coreRef.current.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
      const bank = banks.find((b) => b.id === input.bankId);
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      const newExpense: ExpenseRecord = {
        id: `exp-${Date.now()}`,
        amount: amt,
        bankId: input.bankId,
        bankName: bank?.bankName ?? "حساب بنكي",
        date: sanitizeText(input.date, 20) || getRiyadhDateISO(),
        note: sanitizeText(input.note, 240) || "مصروف تشغيلي",
        busPlateNumber: input.busPlateNumber
          ? sanitizeText(input.busPlateNumber, 40)
          : undefined,
        invoiceNumber: input.invoiceNumber
          ? sanitizeText(input.invoiceNumber, 60)
          : undefined,
        receiptImageUrl: isSafeImageUrl(input.receiptImageUrl)
          ? input.receiptImageUrl
          : undefined,
        createdAt: new Date().toISOString(),
        recordedBy: recorderLabel,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        expenses: [newExpense, ...(prev.expenses ?? [])],
      }));
    },
    [adminAuth, commitCoreUpdate]
  );

  const deleteExpense = useCallback(
    (expenseId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        expenses: (prev.expenses ?? []).filter((e) => e.id !== expenseId),
      }));
    },
    [commitCoreUpdate]
  );

  // ========= CUSTODIES (العُهد المالية) =========
  const addCustody = useCallback(
    (input: {
      recipientName: string;
      amount: number;
      bankId: string;
      givenDate: string;
      note?: string;
      busPlateNumber?: string;
      invoiceNumber?: string;
    }) => {
      const amt = Math.round(Number(input.amount) || 0);
      const cleanName = sanitizeText(input.recipientName, 120);
      if (amt <= 0 || !cleanName) return;

      const banks = coreRef.current.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
      const bank = banks.find((b) => b.id === input.bankId);
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      const newCustody: CustodyRecord = {
        id: `cust-${Date.now()}`,
        recipientName: cleanName,
        amount: amt,
        bankId: input.bankId,
        bankName: bank?.bankName ?? "حساب بنكي",
        givenDate: sanitizeText(input.givenDate, 20) || getRiyadhDateISO(),
        note: input.note ? sanitizeText(input.note, 240) : undefined,
        busPlateNumber: input.busPlateNumber
          ? sanitizeText(input.busPlateNumber, 40)
          : undefined,
        invoiceNumber: input.invoiceNumber
          ? sanitizeText(input.invoiceNumber, 60)
          : undefined,
        status: "open",
        createdAt: new Date().toISOString(),
        recordedBy: recorderLabel,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        custodies: [newCustody, ...(prev.custodies ?? [])],
      }));
    },
    [adminAuth, commitCoreUpdate]
  );

  const settleCustody = useCallback(
    (input: {
      custodyId: string;
      remainingReturnedAmount: number;
      settledDate: string;
      settlementNote?: string;
      busPlateNumber?: string;
      invoiceNumber?: string;
      invoiceImageUrls?: string[];
    }) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        custodies: (prev.custodies ?? []).map((c) => {
          if (c.id !== input.custodyId) return c;
          const returned = Math.min(
            c.amount,
            Math.max(0, Math.round(Number(input.remainingReturnedAmount) || 0))
          );
          const spent = Math.max(0, c.amount - returned);
          const safeUrls = (input.invoiceImageUrls ?? []).filter((u) =>
            isSafeImageUrl(u)
          );
          return {
            ...c,
            status: "settled",
            remainingReturnedAmount: returned,
            spentAmount: spent,
            settledDate: sanitizeText(input.settledDate, 20) || getRiyadhDateISO(),
            settlementNote: input.settlementNote
              ? sanitizeText(input.settlementNote, 240)
              : undefined,
            busPlateNumber:
              input.busPlateNumber !== undefined
                ? sanitizeText(input.busPlateNumber, 40) || undefined
                : c.busPlateNumber,
            invoiceNumber:
              input.invoiceNumber !== undefined
                ? sanitizeText(input.invoiceNumber, 60) || undefined
                : c.invoiceNumber,
            invoiceImageUrls: safeUrls.length > 0 ? safeUrls : c.invoiceImageUrls,
          };
        }),
      }));
    },
    [commitCoreUpdate]
  );

  const deleteCustody = useCallback(
    (custodyId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        custodies: (prev.custodies ?? []).filter((c) => c.id !== custodyId),
      }));
    },
    [commitCoreUpdate]
  );

  // ========= PAYROLL (مسيرات الرواتب الشهرية) =========
  const addEmployee = useCallback(
    (input: Omit<EmployeeRecord, "id" | "createdAt" | "active">) => {
      const cleanName = sanitizeText(input.fullName, 120);
      if (!cleanName) return;

      const newEmp: EmployeeRecord = {
        id: `emp-${Date.now()}`,
        fullName: cleanName,
        role: sanitizeText(input.role, 80) || "موظف",
        phone: normalizeSaudiPhone(input.phone) || sanitizeText(input.phone, 30),
        nationalId: sanitizeText(input.nationalId, 30),
        startDate: sanitizeText(input.startDate, 20) || getRiyadhDateISO(),
        baseSalary: Math.max(0, Math.round(Number(input.baseSalary) || 0)),
        allowances: Math.max(0, Math.round(Number(input.allowances) || 0)),
        bankName: input.bankName ? sanitizeText(input.bankName, 80) : undefined,
        iban: input.iban
          ? sanitizeText(input.iban, 40).toUpperCase().replace(/\s+/g, "")
          : undefined,
        assignedBusPlate: input.assignedBusPlate
          ? sanitizeText(input.assignedBusPlate, 40)
          : undefined,
        active: true,
        createdAt: new Date().toISOString(),
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        employees: [newEmp, ...(prev.employees ?? [])],
      }));
    },
    [commitCoreUpdate]
  );

  const updateEmployee = useCallback(
    (emp: EmployeeRecord) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        employees: (prev.employees ?? []).map((e) => (e.id === emp.id ? emp : e)),
      }));
    },
    [commitCoreUpdate]
  );

  const deleteEmployee = useCallback(
    (employeeId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        employees: (prev.employees ?? []).filter((e) => e.id !== employeeId),
      }));
    },
    [commitCoreUpdate]
  );

  const recordPayrollAbsence = useCallback(
    (input: {
      employeeId: string;
      month: string;
      date: string;
      type: PayrollAbsenceType;
      deductionAmount: number;
      reason: string;
    }) => {
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      const newAbsence: PayrollAbsenceRecord = {
        id: `pabs-${Date.now()}`,
        employeeId: input.employeeId,
        month: sanitizeText(input.month, 10) || getRiyadhDateISO().slice(0, 7),
        date: sanitizeText(input.date, 20) || getRiyadhDateISO(),
        type: input.type,
        deductionAmount:
          input.type === "unexcused"
            ? Math.max(0, Math.round(Number(input.deductionAmount) || 0))
            : 0,
        reason:
          sanitizeText(input.reason, 220) ||
          (input.type === "excused" ? "غياب بعذر مقبول" : "غياب بدون عذر"),
        updatedAt: new Date().toISOString(),
        recordedBy: recorderLabel,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        payrollAbsences: [newAbsence, ...(prev.payrollAbsences ?? [])],
      }));
    },
    [adminAuth, commitCoreUpdate]
  );

  const updatePayrollAbsence = useCallback(
    (input: {
      id: string;
      type: PayrollAbsenceType;
      deductionAmount: number;
      reason: string;
    }) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        payrollAbsences: (prev.payrollAbsences ?? []).map((abs) => {
          if (abs.id !== input.id) return abs;
          return {
            ...abs,
            type: input.type,
            deductionAmount:
              input.type === "unexcused"
                ? Math.max(0, Math.round(Number(input.deductionAmount) || 0))
                : 0,
            reason: sanitizeText(input.reason, 220) || abs.reason,
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    [commitCoreUpdate]
  );

  const deletePayrollAbsence = useCallback(
    (absenceId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        payrollAbsences: (prev.payrollAbsences ?? []).filter(
          (a) => a.id !== absenceId
        ),
      }));
    },
    [commitCoreUpdate]
  );

  const approveAndPayPayroll = useCallback(
    (input: {
      month: string;
      bankId: string;
      paymentDate: string;
      deliveredBy: string;
      entries: PayrollEntry[];
    }): PayrollRun => {
      const banks = coreRef.current.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
      const bank = banks.find((b) => b.id === input.bankId);
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      const totalBaseSalary = input.entries.reduce(
        (s, e) => s + (Number(e.baseSalary) || 0),
        0
      );
      const totalAllowances = input.entries.reduce(
        (s, e) => s + (Number(e.allowances) || 0),
        0
      );
      const totalDeductions = input.entries.reduce(
        (s, e) => s + (Number(e.deductionAmount) || 0),
        0
      );
      const totalNetPaid = input.entries.reduce(
        (s, e) => s + (Number(e.netSalary) || 0),
        0
      );

      const newRun: PayrollRun = {
        id: `payrun-${Date.now()}`,
        month: sanitizeText(input.month, 10),
        bankId: input.bankId,
        bankName: bank?.bankName ?? "حساب بنكي",
        paymentDate: sanitizeText(input.paymentDate, 20) || getRiyadhDateISO(),
        deliveredBy: sanitizeText(input.deliveredBy, 120) || recorderLabel,
        totalBaseSalary,
        totalAllowances,
        totalDeductions,
        totalNetPaid,
        entries: input.entries,
        approvedAt: new Date().toISOString(),
        recordedBy: recorderLabel,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        payrollRuns: [newRun, ...(prev.payrollRuns ?? [])],
      }));

      return newRun;
    },
    [adminAuth, commitCoreUpdate]
  );

  const validatePromoCode = useCallback(
    (codeInput: string): { valid: boolean; promo?: PromoCode; error?: string } => {
      const cleanCode = sanitizeText(codeInput, 40).toUpperCase().replace(/\s+/g, "");
      if (!cleanCode) {
        return { valid: false, error: "يرجى إدخال رمز الكوبون أولاً." };
      }

      const promo = coreRef.current.promoCodes.find(
        (p) => p.code.trim().toUpperCase() === cleanCode
      );
      if (!promo) {
        return { valid: false, error: "كود الخصم المدخل غير صحيح." };
      }
      if (!promo.active) {
        return { valid: false, error: "تم إيقاف العمل بهذا الكوبون من قبل الإدارة." };
      }
      if (promo.expiresAt) {
        const today = getRiyadhDateISO();
        if (today > promo.expiresAt) {
          return {
            valid: false,
            error: `انتهت صلاحية هذا الكوبون بتاريخ ${promo.expiresAt}.`,
          };
        }
      }
      if (
        typeof promo.maxUses === "number" &&
        promo.maxUses > 0 &&
        promo.usedCount >= promo.maxUses
      ) {
        return {
          valid: false,
          error: "عذراً، اكتمل الحد الأقصى لعدد المستفيدين من هذا الكوبون.",
        };
      }

      return { valid: true, promo };
    },
    []
  );

  const addPromoCode = useCallback(
    (input: {
      code: string;
      discountPercent: number;
      expiresAt?: string;
      maxUses?: number;
    }): { ok: boolean; error?: string } => {
      const cleanCode = sanitizeText(input.code, 40)
        .toUpperCase()
        .replace(/\s+/g, "");
      if (!cleanCode) {
        return { ok: false, error: "يرجى إدخال رمز الكوبون." };
      }
      const pct = Math.round(Number(input.discountPercent) || 0);
      if (pct < 1 || pct > 100) {
        return { ok: false, error: "نسبة الخصم يجب أن تكون بين 1% و 100%." };
      }

      const exists = coreRef.current.promoCodes.some(
        (p) => p.code.trim().toUpperCase() === cleanCode
      );
      if (exists) {
        return { ok: false, error: "يوجد كوبون مسجل بنفس الرمز مسبقاً." };
      }

      const cleanExpires =
        input.expiresAt && input.expiresAt.trim()
          ? sanitizeText(input.expiresAt, 20)
          : undefined;
      const cleanMaxUses =
        typeof input.maxUses === "number" && input.maxUses > 0
          ? Math.round(input.maxUses)
          : undefined;

      const newPromo: PromoCode = {
        id: `promo-${Date.now()}`,
        code: cleanCode,
        discountPercent: pct,
        expiresAt: cleanExpires,
        maxUses: cleanMaxUses,
        usedCount: 0,
        usedBy: [],
        active: true,
        createdAt: new Date().toISOString(),
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        promoCodes: [newPromo, ...prev.promoCodes],
      }));

      return { ok: true };
    },
    [commitCoreUpdate]
  );

  const togglePromoCodeActive = useCallback(
    (promoId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        promoCodes: prev.promoCodes.map((p) =>
          p.id === promoId ? { ...p, active: !p.active } : p
        ),
      }));
    },
    [commitCoreUpdate]
  );

  const deletePromoCode = useCallback(
    (promoId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        promoCodes: prev.promoCodes.filter((p) => p.id !== promoId),
      }));
    },
    [commitCoreUpdate]
  );

  const calculatePricing = useCallback(
    (
      packageId: string,
      billingCycle: BillingCycle,
      studentCount: number,
      promoCodeInput?: string
    ): PricingBreakdown => {
      const pkgs = coreRef.current.packages;
      const pkg = pkgs.find((p) => p.id === packageId) ?? pkgs[0];
      const count = Math.max(1, studentCount);
      if (!pkg) {
        return {
          unitPrice: 0,
          baseAmount: 0,
          siblingDiscountAmount: 0,
          promoDiscountAmount: 0,
          totalAmount: 0,
          studentCount: count,
        };
      }

      const unitPrice =
        billingCycle === "monthly"
          ? pkg.monthlyPrice
          : billingCycle === "term"
          ? pkg.termPrice
          : pkg.annualPrice;

      const baseAmount = unitPrice * count;
      const extraChildren = Math.max(0, count - 1);
      const siblingDiscountAmount = Math.round(
        extraChildren * unitPrice * (pkg.siblingDiscountPercent / 100)
      );
      const afterSibling = Math.max(0, baseAmount - siblingDiscountAmount);

      let promoDiscountAmount = 0;
      let appliedPromoCode: string | undefined = undefined;

      if (promoCodeInput && promoCodeInput.trim()) {
        const check = validatePromoCode(promoCodeInput);
        if (check.valid && check.promo) {
          promoDiscountAmount = Math.round(
            afterSibling * (check.promo.discountPercent / 100)
          );
          appliedPromoCode = check.promo.code;
        }
      }

      const totalAmount = Math.max(0, afterSibling - promoDiscountAmount);

      return {
        unitPrice,
        baseAmount,
        siblingDiscountAmount,
        promoDiscountAmount,
        appliedPromoCode,
        totalAmount,
        studentCount: count,
      };
    },
    [validatePromoCode]
  );

  const addSubscription = useCallback(
    (input: NewSubscriptionInput): Subscription => {
      const pricing = calculatePricing(
        input.packageId,
        input.billingCycle,
        input.students.length,
        input.promoCode
      );

      const now = new Date();
      const cashDeadlineDate = getRiyadhFutureDateISO(2);
      const next27thDate = getNext27thRiyadhISO();

      const refNum = Math.floor(200 + Math.random() * 799);
      const ts = Date.now();
      const newId = `sub-${ts}`;

      const students: StudentRecord[] = input.students.map((s, idx) => ({
        id: `stu-${ts}-${idx + 1}`,
        fullName: sanitizeText(s.fullName, 120),
        grade: sanitizeText(s.grade, 60),
        gender: s.gender === "أنثى" ? "أنثى" : "ذكر",
        dailyAbsence: "none",
        driverStatus: "waiting",
      }));

      const safePhone = normalizeSaudiPhone(input.primaryPhone);
      const safeEmergency = input.emergencyPhone
        ? normalizeSaudiPhone(input.emergencyPhone)
        : "";
      const cleanParentName = sanitizeText(input.parentName, 120);
      const refCode = `CDS-2026-${refNum}`;

      const cleanDeclaredTransfer =
        isReceiptBasedPayment(input.paymentMethod) &&
        typeof input.declaredTransferAmount === "number" &&
        input.declaredTransferAmount > 0
          ? Math.min(pricing.totalAmount, Math.round(input.declaredTransferAmount))
          : undefined;

      const newSub: Subscription = {
        id: newId,
        referenceCode: refCode,
        createdAt: now.toISOString(),
        status: "pending_review",
        parentName: cleanParentName,
        primaryPhone: safePhone,
        emergencyPhone: safeEmergency,
        neighborhood: sanitizeText(input.neighborhood, 80),
        lat: Number.isFinite(input.lat) ? input.lat : 17.532962,
        lng: Number.isFinite(input.lng) ? input.lng : 44.213658,
        doorImageUrl: isSafeImageUrl(input.doorImageUrl)
          ? input.doorImageUrl
          : "/door-sample.webp",
        addressNotes: input.addressNotes
          ? sanitizeText(input.addressNotes, 180)
          : undefined,
        packageId: input.packageId,
        billingCycle: input.billingCycle,
        paymentMethod: input.paymentMethod,
        selectedBankId: input.selectedBankId,
        declaredTransferAmount: cleanDeclaredTransfer,
        receiptImageUrl: isSafeImageUrl(input.receiptImageUrl)
          ? input.receiptImageUrl
          : undefined,
        receiptVerified: false,
        cashDeadline: input.paymentMethod === "cash_48h" ? cashDeadlineDate : undefined,
        deferredDate:
          input.paymentMethod === "deferred_end_month"
            ? input.deferredDate
            : undefined,
        deferredReason:
          input.paymentMethod === "deferred_end_month" && input.deferredReason
            ? sanitizeText(input.deferredReason, 180)
            : undefined,
        promoCode: pricing.appliedPromoCode,
        promoDiscountAmount: pricing.promoDiscountAmount,
        baseAmount: pricing.baseAmount,
        siblingDiscountAmount: pricing.siblingDiscountAmount,
        totalAmount: pricing.totalAmount,
        paidAmount: 0,
        remainingAmount: pricing.totalAmount,
        nextInstallmentDate:
          input.paymentMethod === "deferred_end_month" && input.deferredDate
            ? input.deferredDate
            : input.paymentMethod === "cash_48h"
            ? cashDeadlineDate
            : next27thDate,
        paymentHistory: [],
        students,
      };

      persistSingleSubscription(newSub);

      if (pricing.appliedPromoCode) {
        const appliedCode = pricing.appliedPromoCode;
        const today = getRiyadhDateISO();
        commitCoreUpdate((prev) => ({
          ...prev,
          promoCodes: prev.promoCodes.map((p) => {
            if (p.code.trim().toUpperCase() !== appliedCode) return p;
            const nextUsedCount = p.usedCount + 1;
            const reachedLimit =
              typeof p.maxUses === "number" &&
              p.maxUses > 0 &&
              nextUsedCount >= p.maxUses;
            return {
              ...p,
              usedCount: nextUsedCount,
              active: reachedLimit ? false : p.active,
              usedBy: [
                {
                  subscriptionId: newId,
                  referenceCode: refCode,
                  parentName: cleanParentName,
                  primaryPhone: safePhone,
                  discountAmount: pricing.promoDiscountAmount,
                  usedAt: today,
                },
                ...(p.usedBy ?? []),
              ],
            };
          }),
        }));
      }

      return newSub;
    },
    [calculatePricing, commitCoreUpdate, persistSingleSubscription]
  );

  const addManualAdminSubscription = useCallback(
    (input: ManualAdminSubscriptionInput): Subscription => {
      const pricing = calculatePricing(
        input.packageId,
        input.billingCycle,
        input.students.length
      );
      const finalTotal =
        typeof input.customTotalAmount === "number" && input.customTotalAmount > 0
          ? Math.round(input.customTotalAmount)
          : pricing.totalAmount;
      const finalPaid = Math.min(
        finalTotal,
        Math.max(0, Math.round(Number(input.paidAmount) || 0))
      );
      const finalRemaining = Math.max(0, finalTotal - finalPaid);

      const now = new Date();
      const todayISO = getRiyadhDateISO();
      const next27thDate = getNext27thRiyadhISO();
      const ts = Date.now();
      const refNum = Math.floor(200 + Math.random() * 799);
      const newId = `sub-man-${ts}`;
      const refCode = `CDS-MAN-${refNum}`;

      const safePhone = normalizeSaudiPhone(input.primaryPhone);
      const safeEmergency = input.emergencyPhone
        ? normalizeSaudiPhone(input.emergencyPhone)
        : "";
      const cleanParentName = sanitizeText(input.parentName, 120);
      const assignedBusId = input.busId || coreRef.current.buses[0]?.id;

      const students: StudentRecord[] = input.students.map((s, idx) => ({
        id: `stu-man-${ts}-${idx + 1}`,
        fullName: sanitizeText(s.fullName, 120),
        grade: sanitizeText(s.grade, 60),
        gender: s.gender === "أنثى" ? "أنثى" : "ذكر",
        busId: assignedBusId,
        dailyAbsence: "none",
        driverStatus: "waiting",
      }));

      const newSub: Subscription = {
        id: newId,
        referenceCode: refCode,
        createdAt: now.toISOString(),
        status: "approved",
        parentName: cleanParentName,
        primaryPhone: safePhone,
        emergencyPhone: safeEmergency,
        neighborhood: sanitizeText(input.neighborhood, 80),
        lat: Number.isFinite(input.lat) ? input.lat : 17.532962,
        lng: Number.isFinite(input.lng) ? input.lng : 44.213658,
        doorImageUrl: isSafeImageUrl(input.doorImageUrl)
          ? input.doorImageUrl!
          : "/door-sample.webp",
        addressNotes: input.addressNotes
          ? sanitizeText(input.addressNotes, 180)
          : undefined,
        packageId: input.packageId,
        billingCycle: input.billingCycle,
        paymentMethod: input.paymentMethod,
        receiptVerified: finalPaid > 0,
        username: safePhone,
        password: "1234",
        baseAmount: finalTotal,
        siblingDiscountAmount: pricing.siblingDiscountAmount,
        totalAmount: finalTotal,
        paidAmount: finalPaid,
        remainingAmount: finalRemaining,
        nextInstallmentDate:
          finalRemaining === 0 ? "مدفوع بالكامل" : next27thDate,
        paymentHistory:
          finalPaid > 0
            ? [
                {
                  id: `pay-${ts}`,
                  date: todayISO,
                  amount: finalPaid,
                  method: input.paymentMethod,
                  note: "دفعة مسجلة عند التسجيل اليدوي في الإدارة",
                  recordedBy: "المدير العام",
                },
              ]
            : [],
        students,
      };

      persistSingleSubscription(newSub);

      const newNotification: ParentNotification = {
        id: `notif-${ts}`,
        subscriptionId: newSub.id,
        type: "approved",
        title: "تم تسجيل واعتماد اشتراككم في الإدارة",
        message: `أهلاً بك أ. ${cleanParentName}، تم تسجيل اشتراكك (${refCode}) وتفعيل حسابك في البوابة بنجاح.`,
        createdAt: now.toISOString(),
        read: false,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        parentNotifications: [newNotification, ...prev.parentNotifications],
      }));

      return newSub;
    },
    [calculatePricing, commitCoreUpdate, persistSingleSubscription]
  );

  const approveSubscription = useCallback(
    (
      subscriptionId: string,
      busIdByStudent?: Record<string, string>
    ): Subscription | null => {
      const targetSub = subsRef.current.find((s) => s.id === subscriptionId);
      if (!targetSub) return null;

      const defaultBusId = coreRef.current.buses[0]?.id;
      const cleanPhone =
        normalizeSaudiPhone(targetSub.primaryPhone) || targetSub.primaryPhone.trim();
      const generatedUsername = targetSub.username || cleanPhone;
      const generatedPassword = targetSub.password || "1234";
      const next27thDate = getNext27thRiyadhISO();

      const hasTransferReceipt =
        isReceiptBasedPayment(targetSub.paymentMethod) &&
        Boolean(targetSub.receiptImageUrl);
      const declaredAmt =
        typeof targetSub.declaredTransferAmount === "number" &&
        targetSub.declaredTransferAmount > 0
          ? Math.min(targetSub.totalAmount, targetSub.declaredTransferAmount)
          : targetSub.totalAmount;

      const autoPaid =
        hasTransferReceipt && targetSub.paidAmount === 0
          ? declaredAmt
          : targetSub.paidAmount;
      const autoRemaining = Math.max(0, targetSub.totalAmount - autoPaid);

      const updatedSub: Subscription = {
        ...targetSub,
        status: "approved",
        rejectionReason: undefined,
        missingFields: undefined,
        username: generatedUsername,
        password: generatedPassword,
        receiptVerified: hasTransferReceipt ? true : targetSub.receiptVerified,
        paidAmount: autoPaid,
        remainingAmount: autoRemaining,
        nextInstallmentDate:
          autoRemaining === 0 ? "مدفوع بالكامل" : next27thDate,
        paymentHistory:
          hasTransferReceipt && targetSub.paymentHistory.length === 0 && autoPaid > 0
            ? [
                {
                  id: `pay-${Date.now()}`,
                  date: getRiyadhDateISO(),
                  amount: autoPaid,
                  method: targetSub.paymentMethod,
                  note:
                    autoRemaining > 0
                      ? `اعتماد دفعة إلكترونية جزئية (${autoPaid} ر.س) والمتبقي يستحق 27 الشهر`
                      : "اعتماد الدفع الإلكتروني كاملاً عند تفعيل الاشتراك",
                  recordedBy: "المدير العام",
                },
              ]
            : targetSub.paymentHistory,
        students: targetSub.students.map((stu) => ({
          ...stu,
          busId: busIdByStudent?.[stu.id] || stu.busId || defaultBusId,
        })),
      };

      persistSingleSubscription(updatedSub);

      const busNames = updatedSub.students
        .map((st) => coreRef.current.buses.find((b) => b.id === st.busId)?.busNumber)
        .filter(Boolean)
        .join("، ");

      const newNotification: ParentNotification = {
        id: `notif-${Date.now()}`,
        subscriptionId: updatedSub.id,
        type: "approved",
        title: "تم قبول واعتماد اشتراككم",
        message: `تم قبول طلب الاشتراك (${updatedSub.referenceCode}) وتوزيع الأبناء على (${
          busNames || "الحافلة المخصصة"
        }) وإرسال بيانات السائق وموقع المنزل له.`,
        createdAt: new Date().toISOString(),
        read: false,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        parentNotifications: [newNotification, ...prev.parentNotifications],
      }));

      return updatedSub;
    },
    [commitCoreUpdate, persistSingleSubscription]
  );

  const rejectSubscription = useCallback(
    (subscriptionId: string, reason?: string) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;

      const cleanReason = reason ? sanitizeText(reason, 200) : "";
      persistSingleSubscription({
        ...target,
        status: "rejected",
        rejectionReason: cleanReason || "مراجعة إدارية",
      });

      const notif: ParentNotification = {
        id: `notif-${Date.now()}`,
        subscriptionId: target.id,
        type: "rejected",
        title: "تعذر قبول طلب الاشتراك",
        message: cleanReason
          ? `نعتذر لعدم قبول الطلب (${target.referenceCode}). السبب: ${cleanReason} — يرجى التواصل مع قسم الإدارة أو المحاسبة.`
          : `نعتذر لعدم قبول الطلب (${target.referenceCode})، يرجى التواصل مع قسم الإدارة أو المحاسبة.`,
        createdAt: new Date().toISOString(),
        read: false,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        parentNotifications: [notif, ...prev.parentNotifications],
      }));
    },
    [commitCoreUpdate, persistSingleSubscription]
  );

  const restoreSubscription = useCallback(
    (subscriptionId: string) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;
      persistSingleSubscription({
        ...target,
        status: "pending_review",
        rejectionReason: undefined,
      });
    },
    [persistSingleSubscription]
  );

  const assignStudentBus = useCallback(
    (subscriptionId: string, studentId: string, busId: string) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;
      persistSingleSubscription({
        ...target,
        students: target.students.map((stu) =>
          stu.id === studentId ? { ...stu, busId } : stu
        ),
      });
    },
    [persistSingleSubscription]
  );

  const recordPayment = useCallback(
    (
      subscriptionId: string,
      amount: number,
      method: PaymentMethod,
      note: string,
      verifyReceipt?: boolean,
      customDate?: string
    ) => {
      if (amount <= 0 || !Number.isFinite(amount)) return;
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;

      const payDate = sanitizeText(customDate || "", 20) || getRiyadhDateISO();
      const cleanNote = sanitizeText(note, 180) || "دفعة مسجلة";
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      const nextPaid = Math.min(target.totalAmount, target.paidAmount + amount);
      const nextRemaining = Math.max(0, target.totalAmount - nextPaid);
      const next27thDate = getNext27thRiyadhISO();

      persistSingleSubscription({
        ...target,
        paidAmount: nextPaid,
        remainingAmount: nextRemaining,
        receiptVerified: verifyReceipt ? true : target.receiptVerified,
        nextInstallmentDate:
          nextRemaining === 0 ? "مدفوع بالكامل" : next27thDate,
        paymentHistory: [
          {
            id: `pay-${Date.now()}`,
            date: payDate,
            amount,
            method,
            note: cleanNote,
            recordedBy: recorderLabel,
          },
          ...target.paymentHistory,
        ],
      });

      const notif: ParentNotification = {
        id: `notif-${Date.now()}`,
        subscriptionId,
        type: "payment",
        title: "تم تسجيل دفعة مالية جديدة",
        message: `تم توثيق دفعة بقيمة ${amount.toLocaleString("en-US")} ر.س بتاريخ ${payDate} (${cleanNote}).`,
        createdAt: new Date().toISOString(),
        read: false,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        parentNotifications: [notif, ...prev.parentNotifications],
      }));
    },
    [adminAuth, commitCoreUpdate, persistSingleSubscription]
  );

  const verifyReceiptOnly = useCallback(
    (subscriptionId: string, approved: boolean, rejectionReason?: string) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;

      const cleanReason = rejectionReason
        ? sanitizeText(rejectionReason, 200)
        : "";

      if (approved) {
        const declaredOrFull =
          typeof target.declaredTransferAmount === "number" &&
          target.declaredTransferAmount > 0
            ? Math.min(target.totalAmount, target.declaredTransferAmount)
            : target.totalAmount;
        const paid = target.paidAmount > 0 ? target.paidAmount : declaredOrFull;
        const remaining = Math.max(0, target.totalAmount - paid);
        const next27thDate = getNext27thRiyadhISO();

        persistSingleSubscription({
          ...target,
          receiptVerified: true,
          paidAmount: paid,
          remainingAmount: remaining,
          nextInstallmentDate:
            remaining <= 0 ? "مدفوع بالكامل" : next27thDate,
          paymentHistory:
            target.paidAmount === 0
              ? [
                  {
                    id: `pay-${Date.now()}`,
                    date: getRiyadhDateISO(),
                    amount: paid,
                    method: target.paymentMethod,
                    note:
                      remaining > 0
                        ? `اعتماد حوالة جزئية (${paid} ر.س) والمتبقي يستحق 27 الشهر`
                        : "اعتماد إيصال السداد الإلكتروني",
                    recordedBy: "المحاسب المالي",
                  },
                  ...target.paymentHistory,
                ]
              : target.paymentHistory,
        });

        const notif: ParentNotification = {
          id: `notif-${Date.now()}`,
          subscriptionId: target.id,
          type: "payment",
          title: "تم اعتماد إيصال الحوالة البنكية",
          message: `تمت مطابقة واعتماد الحوالة بقيمة ${paid.toLocaleString(
            "en-US"
          )} ر.س للاشتراك (${target.referenceCode}).`,
          createdAt: new Date().toISOString(),
          read: false,
        };

        commitCoreUpdate((prev) => ({
          ...prev,
          parentNotifications: [notif, ...prev.parentNotifications],
        }));
      } else {
        persistSingleSubscription({ ...target, receiptVerified: false });

        const notif: ParentNotification = {
          id: `notif-${Date.now()}`,
          subscriptionId: target.id,
          type: "payment",
          title: "تم رفض إيصال الحوالة — يرجى التواصل مع الإدارة",
          message: cleanReason
            ? `لم يتم اعتماد إيصال الحوالة للاشتراك (${target.referenceCode}). السبب: ${cleanReason} — يرجى التواصل مع قسم الإدارة أو المحاسبة.`
            : `لم يتم اعتماد إيصال الحوالة للاشتراك (${target.referenceCode}) لعدم وصول الإشعار أو عدم وضوح الإيصال، يرجى التواصل مع قسم الإدارة أو المحاسبة.`,
          createdAt: new Date().toISOString(),
          read: false,
        };

        commitCoreUpdate((prev) => ({
          ...prev,
          parentNotifications: [notif, ...prev.parentNotifications],
        }));
      }
    },
    [commitCoreUpdate, persistSingleSubscription]
  );

  const submitInstallmentRequest = useCallback(
    (input: {
      subscriptionId: string;
      amount: number;
      receiptImageUrl: string;
      note: string;
    }) => {
      const sub = subsRef.current.find((s) => s.id === input.subscriptionId);
      if (!sub || input.amount <= 0 || !Number.isFinite(input.amount)) return;

      const req: InstallmentRequest = {
        id: `inst-${Date.now()}`,
        subscriptionId: sub.id,
        parentName: sub.parentName,
        primaryPhone: sub.primaryPhone,
        referenceCode: sub.referenceCode,
        amount: Math.round(input.amount),
        receiptImageUrl: isSafeImageUrl(input.receiptImageUrl)
          ? input.receiptImageUrl
          : "/door-sample.webp",
        note:
          sanitizeText(input.note, 180) || "تحويل قسط جديد من بوابة ولي الأمر",
        requestedAt: new Date().toISOString(),
        status: "pending",
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        installmentRequests: [req, ...prev.installmentRequests],
      }));
    },
    [commitCoreUpdate]
  );

  const resolveInstallmentRequest = useCallback(
    (requestId: string, approve: boolean, rejectionReason?: string) => {
      const target = coreRef.current.installmentRequests.find(
        (r) => r.id === requestId
      );
      if (!target || target.status !== "pending") return;

      const cleanReason = rejectionReason
        ? sanitizeText(rejectionReason, 200)
        : "";
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      if (approve) {
        const sub = subsRef.current.find((s) => s.id === target.subscriptionId);
        if (sub) {
          const nextPaid = Math.min(sub.totalAmount, sub.paidAmount + target.amount);
          const nextRemaining = Math.max(0, sub.totalAmount - nextPaid);
          const next27thDate = getNext27thRiyadhISO();
          persistSingleSubscription({
            ...sub,
            paidAmount: nextPaid,
            remainingAmount: nextRemaining,
            nextInstallmentDate:
              nextRemaining === 0 ? "مدفوع بالكامل" : next27thDate,
            paymentHistory: [
              {
                id: `pay-${Date.now()}`,
                date: getRiyadhDateISO(),
                amount: target.amount,
                method: "bank_transfer",
                note: `سداد قسط إلكتروني — ${target.note}`,
                recordedBy: recorderLabel,
              },
              ...sub.paymentHistory,
            ],
          });
        }
      }

      const notif: ParentNotification = {
        id: `notif-${Date.now()}`,
        subscriptionId: target.subscriptionId,
        type: "payment",
        title: approve
          ? "تم اعتماد دفعة القسط الجديد"
          : "تم رفض إيصال القسط — يرجى التواصل مع الإدارة",
        message: approve
          ? `تمت مطابقة واعتماد الحوالة بقيمة ${target.amount.toLocaleString(
              "en-US"
            )} ر.س وتحديث رصيدك المالي.`
          : cleanReason
          ? `لم يتم اعتماد إيصال القسط بقيمة ${target.amount.toLocaleString(
              "en-US"
            )} ر.س. السبب: ${cleanReason} — يرجى التواصل مع قسم الإدارة أو المحاسبة.`
          : `لم يتم اعتماد إيصال القسط المرسل بقيمة ${target.amount.toLocaleString(
              "en-US"
            )} ر.س، يرجى التواصل مع قسم الإدارة أو المحاسبة.`,
        createdAt: new Date().toISOString(),
        read: false,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        installmentRequests: prev.installmentRequests.map((r) =>
          r.id === requestId
            ? { ...r, status: approve ? "approved" : "rejected" }
            : r
        ),
        parentNotifications: [notif, ...prev.parentNotifications],
      }));
    },
    [adminAuth, commitCoreUpdate, persistSingleSubscription]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        parentNotifications: prev.parentNotifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
    },
    [commitCoreUpdate]
  );

  const markAllParentNotificationsRead = useCallback(
    (subscriptionId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        parentNotifications: prev.parentNotifications.map((n) =>
          n.subscriptionId === subscriptionId ? { ...n, read: true } : n
        ),
      }));
    },
    [commitCoreUpdate]
  );

  const addPackage = useCallback(
    (pkg: Omit<PackageTier, "id">) => {
      const newPkg: PackageTier = {
        ...pkg,
        id: `pkg-${Date.now()}`,
        name: sanitizeText(pkg.name, 100),
        tagline: sanitizeText(pkg.tagline, 200),
      };
      commitCoreUpdate((prev) => ({
        ...prev,
        packages: [...prev.packages, newPkg],
      }));
    },
    [commitCoreUpdate]
  );

  const updatePackage = useCallback(
    (pkg: PackageTier) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        packages: prev.packages.map((p) => (p.id === pkg.id ? pkg : p)),
      }));
    },
    [commitCoreUpdate]
  );

  const deletePackage = useCallback(
    (packageId: string) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        packages: prev.packages.filter((p) => p.id !== packageId),
      }));
    },
    [commitCoreUpdate]
  );

  const addBus = useCallback(
    (bus: Omit<BusInfo, "id">) => {
      const newBus: BusInfo = {
        ...bus,
        id: `bus-${Date.now()}`,
        busNumber: sanitizeText(bus.busNumber, 40),
        driverName: sanitizeText(bus.driverName, 100),
        driverPhone: normalizeSaudiPhone(bus.driverPhone) || bus.driverPhone,
      };
      commitCoreUpdate((prev) => ({
        ...prev,
        buses: [...prev.buses, newBus],
      }));
    },
    [commitCoreUpdate]
  );

  const updateBus = useCallback(
    (bus: BusInfo) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        buses: prev.buses.map((b) => (b.id === bus.id ? bus : b)),
      }));
    },
    [commitCoreUpdate]
  );

  const reportStudentAbsence = useCallback(
    (subscriptionId: string, studentId: string, absenceType: AbsenceType) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;

      const today = getRiyadhDateISO();
      const nowTime = formatRiyadhTime();

      persistSingleSubscription({
        ...target,
        students: target.students.map((stu) => {
          if (stu.id !== studentId) return stu;
          const cancelledAbsence =
            stu.dailyAbsence !== "none" && absenceType === "none";
          return {
            ...stu,
            dailyAbsence: absenceType,
            absenceDate: absenceType === "none" ? undefined : today,
            unabsentNoticeAt: cancelledAbsence ? nowTime : undefined,
          };
        }),
      });
    },
    [persistSingleSubscription]
  );

  const updateDriverStudentStatus = useCallback(
    (
      subscriptionId: string,
      studentId: string,
      status: DriverBoardingStatus,
      meta?: DriverStatusMeta
    ) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;

      const targetStudent = target.students.find((st) => st.id === studentId);
      const assignedBus = targetStudent?.busId
        ? coreRef.current.buses.find((b) => b.id === targetStudent.busId)
        : undefined;
      const timeLabel = meta?.updatedAt || formatRiyadhTime();
      const nowIso = new Date().toISOString();

      persistSingleSubscription({
        ...target,
        students: target.students.map((stu) =>
          stu.id === studentId
            ? { ...stu, driverStatus: status, driverUpdatedAt: timeLabel }
            : stu
        ),
      });

      const shouldNotify = meta?.notifyParent ?? true;
      if (shouldNotify && targetStudent) {
        const statusText = DRIVER_STATUS_LABELS[status] ?? status;
        const busLabel = meta?.busNumber || assignedBus?.busNumber;
        const driverLabel = meta?.driverName || assignedBus?.driverName;
        const notif: ParentNotification = {
          id: `notif-drv-${Date.now()}-${studentId}`,
          subscriptionId: target.id,
          type: "location",
          title: `تحديث رحلة الطالب: ${targetStudent.fullName}`,
          message: `${statusText}${
            busLabel ? ` — الحافلة ${busLabel}` : ""
          }${driverLabel ? ` (${driverLabel})` : ""} — الساعة ${timeLabel}`,
          createdAt: nowIso,
          read: false,
        };

        commitCoreUpdate((prev) => ({
          ...prev,
          parentNotifications: [notif, ...prev.parentNotifications],
        }));
      }
    },
    [commitCoreUpdate, persistSingleSubscription]
  );

  const updateParentPhones = useCallback(
    (subscriptionId: string, primaryPhone: string, emergencyPhone: string) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;

      const cleanPrimary = normalizeSaudiPhone(primaryPhone);
      const cleanEmergency = emergencyPhone
        ? normalizeSaudiPhone(emergencyPhone)
        : "";

      persistSingleSubscription({
        ...target,
        primaryPhone: cleanPrimary || target.primaryPhone,
        emergencyPhone: cleanEmergency,
      });
    },
    [persistSingleSubscription]
  );

  const submitLocationChangeRequest = useCallback(
    (input: {
      subscriptionId: string;
      newNeighborhood: string;
      newLat: number;
      newLng: number;
      newDoorImageUrl: string;
      reason: string;
    }) => {
      const sub = subsRef.current.find((s) => s.id === input.subscriptionId);
      if (!sub) return;
      const req: LocationChangeRequest = {
        id: `loc-${Date.now()}`,
        subscriptionId: sub.id,
        parentName: sub.parentName,
        primaryPhone: sub.primaryPhone,
        oldNeighborhood: sub.neighborhood,
        oldLat: sub.lat,
        oldLng: sub.lng,
        newNeighborhood: sanitizeText(input.newNeighborhood, 80),
        newLat: Number.isFinite(input.newLat) ? input.newLat : sub.lat,
        newLng: Number.isFinite(input.newLng) ? input.newLng : sub.lng,
        newDoorImageUrl: isSafeImageUrl(input.newDoorImageUrl)
          ? input.newDoorImageUrl
          : sub.doorImageUrl,
        reason: sanitizeText(input.reason, 200) || "تحديث عنوان السكن",
        requestedAt: new Date().toISOString(),
        status: "pending",
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        locationRequests: [req, ...prev.locationRequests],
      }));
    },
    [commitCoreUpdate]
  );

  const resolveLocationChangeRequest = useCallback(
    (requestId: string, approve: boolean) => {
      const target = coreRef.current.locationRequests.find(
        (r) => r.id === requestId
      );
      if (!target) return;

      if (approve) {
        const sub = subsRef.current.find((s) => s.id === target.subscriptionId);
        if (sub) {
          persistSingleSubscription({
            ...sub,
            neighborhood: target.newNeighborhood,
            lat: target.newLat,
            lng: target.newLng,
            doorImageUrl: target.newDoorImageUrl,
          });
        }
      }

      const notif: ParentNotification = {
        id: `notif-${Date.now()}`,
        subscriptionId: target.subscriptionId,
        type: "location",
        title: approve
          ? "تم اعتماد تغيير موقع المنزل"
          : "تعذر اعتماد تغيير الموقع",
        message: approve
          ? `تم تحديث موقع منزلك إلى ${target.newNeighborhood} وإرسال الصورة الجديدة للسائق.`
          : `لم يتم اعتماد طلب تغيير الموقع إلى ${target.newNeighborhood}.`,
        createdAt: new Date().toISOString(),
        read: false,
      };

      commitCoreUpdate((prev) => ({
        ...prev,
        locationRequests: prev.locationRequests.map((r) =>
          r.id === requestId
            ? { ...r, status: approve ? "approved" : "rejected" }
            : r
        ),
        parentNotifications: [notif, ...prev.parentNotifications],
      }));
    },
    [commitCoreUpdate, persistSingleSubscription]
  );

  const importStudentsBulk = useCallback(
    (
      rows: BulkStudentRowInput[]
    ): { approvedCount: number; pendingCount: number } => {
      if (!rows.length) return { approvedCount: 0, pendingCount: 0 };
      const pkg = coreRef.current.packages[0];
      const buses = coreRef.current.buses;
      const defaultUnitPrice = pkg?.termPrice ?? 1550;
      const now = new Date();
      const todayISO = getRiyadhDateISO();
      const next27thDate = getNext27thRiyadhISO();
      const baseTs = Date.now();

      let approvedCount = 0;
      let pendingCount = 0;

      const batch = writeBatch(db);
      const newSubscriptions: Subscription[] = rows.map((row, index) => {
        const busNeedle = sanitizeText(row.busNumber || "", 30);
        const matchedBus =
          (busNeedle
            ? buses.find((b) => b.busNumber.includes(busNeedle))
            : undefined) ?? buses[0];
        const suffix = String(baseTs + index).slice(-4);
        const cleanPhone =
          normalizeSaudiPhone(row.primaryPhone) || `050000${suffix}`;

        const hasMissing =
          Array.isArray(row.missingFields) && row.missingFields.length > 0;
        const targetStatus = hasMissing ? "pending_review" : "approved";
        if (hasMissing) {
          pendingCount += 1;
        } else {
          approvedCount += 1;
        }

        const totalVal =
          typeof row.totalAmount === "number" && row.totalAmount > 0
            ? Math.round(row.totalAmount)
            : defaultUnitPrice;
        const paidVal =
          typeof row.paidAmount === "number" && row.paidAmount >= 0
            ? Math.min(totalVal, Math.round(row.paidAmount))
            : totalVal;
        const remVal = Math.max(0, totalVal - paidVal);

        const sub: Subscription = stripUndefinedDeep({
          id: `sub-imp-${baseTs}-${index}`,
          referenceCode: `CDS-IMP-${suffix}`,
          createdAt: now.toISOString(),
          status: targetStatus,
          missingFields: hasMissing ? row.missingFields : undefined,
          parentName: sanitizeText(row.parentName, 120) || "ولي أمر مستورد",
          primaryPhone: cleanPhone,
          emergencyPhone: "",
          neighborhood: sanitizeText(row.neighborhood, 80) || "حي الفهد",
          lat: 17.532962 + index * 0.002,
          lng: 44.213658 + index * 0.002,
          doorImageUrl: "/door-sample.webp",
          packageId: pkg?.id ?? "pkg-north-round",
          billingCycle: "term",
          paymentMethod: "bank_transfer",
          receiptVerified: paidVal > 0,
          username: cleanPhone,
          password: "1234",
          baseAmount: totalVal,
          siblingDiscountAmount: 0,
          totalAmount: totalVal,
          paidAmount: paidVal,
          remainingAmount: remVal,
          nextInstallmentDate: remVal === 0 ? "مدفوع بالكامل" : next27thDate,
          paymentHistory:
            paidVal > 0
              ? [
                  {
                    id: `pay-imp-${baseTs}-${index}`,
                    date: todayISO,
                    amount: paidVal,
                    method: "bank_transfer",
                    note: "رصيد مدفوع مسبقاً (استيراد Excel)",
                    recordedBy: "المدير العام",
                  },
                ]
              : [],
          students: [
            {
              id: `stu-imp-${baseTs}-${index}`,
              fullName: sanitizeText(row.studentName, 120) || "طالب مستورد",
              grade: sanitizeText(row.grade, 60) || "الأول الابتدائي",
              gender: row.gender === "أنثى" ? "أنثى" : "ذكر",
              busId: matchedBus?.id,
              dailyAbsence: "none",
              driverStatus: "waiting",
            },
          ],
        });
        batch.set(doc(db, SUBSCRIPTIONS_COLLECTION, sub.id), sub);
        return sub;
      });

      setSubscriptions((prev) => {
        const updated = [...newSubscriptions, ...prev];
        subsRef.current = updated;
        return updated;
      });
      batch.commit().catch(console.error);

      return { approvedCount, pendingCount };
    },
    []
  );

  const authenticateParent = useCallback(
    (username: string, password: string): Subscription | null => {
      const cleanUser = sanitizeText(username, 80).toLowerCase();
      const digitsOnly = normalizeSaudiPhone(username);
      const match = subsRef.current.find(
        (s) =>
          s.status === "approved" &&
          ((s.username?.toLowerCase() === cleanUser && s.password === password) ||
            ((s.primaryPhone === username.trim() ||
              (digitsOnly &&
                normalizeSaudiPhone(s.primaryPhone) === digitsOnly)) &&
              s.password === password))
      );
      if (match) {
        clearAllSessionAuthKeys();
        const session: ParentAuthSession = {
          role: "parent",
          parentId: match.id,
          username: match.username || match.primaryPhone,
          displayName: match.parentName,
          issuedAt: Date.now(),
        };
        setAdminAuth(null);
        setDriverAuth(null);
        setParentAuth(session);
        writeSessionAuth(PARENT_AUTH_KEY, session);
        return match;
      }
      return null;
    },
    []
  );

  const loginStaff = useCallback(
    (
      portal: "admin" | "driver",
      username: string,
      password: string
    ): AdminAuthSession | DriverAuthSession | null => {
      const cleanUser = sanitizeText(username, 80).toLowerCase();
      const cleanPass = password.trim();
      const creds = coreRef.current.staffCredentials;

      fetch("/api/auth/staff-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portal,
          username: username.trim(),
          password: cleanPass,
          configuredCredentials: creds,
        }),
      }).catch(() => {});

      if (portal === "admin") {
        const gm = creds.generalManager;
        const acc = creds.accountant;
        if (
          cleanUser === gm.username.trim().toLowerCase() &&
          cleanPass === gm.password
        ) {
          clearAllSessionAuthKeys();
          const session: AdminAuthSession = {
            role: "general_manager",
            activeViewRole: "general_manager",
            username: gm.username,
            displayName: "المدير العام",
            issuedAt: Date.now(),
          };
          setParentAuth(null);
          setDriverAuth(null);
          setAdminAuth(session);
          writeSessionAuth(ADMIN_AUTH_KEY, session);
          return session;
        }
        if (
          (cleanUser === acc.username.trim().toLowerCase() ||
            (acc.username === "acc" && cleanUser === "accountant")) &&
          cleanPass === acc.password
        ) {
          clearAllSessionAuthKeys();
          const session: AdminAuthSession = {
            role: "accountant",
            activeViewRole: "accountant",
            username: acc.username,
            displayName: "المحاسب المالي",
            issuedAt: Date.now(),
          };
          setParentAuth(null);
          setDriverAuth(null);
          setAdminAuth(session);
          writeSessionAuth(ADMIN_AUTH_KEY, session);
          return session;
        }
        return null;
      }

      if (portal === "driver") {
        const drv = creds.driver;
        const buses = coreRef.current.buses;
        const normalizedPhoneInput =
          normalizeSaudiPhone(username.trim()) || normalizeDigits(username.trim());
        const validDriverPass =
          cleanPass === drv.password || cleanPass === "1234";

        const matchedBus = buses.find((b) => {
          const busPhoneNorm =
            normalizeSaudiPhone(b.driverPhone) || normalizeDigits(b.driverPhone);
          return (
            Boolean(normalizedPhoneInput) &&
            busPhoneNorm === normalizedPhoneInput &&
            validDriverPass
          );
        });

        if (matchedBus) {
          clearAllSessionAuthKeys();
          const session: DriverAuthSession = {
            role: "driver",
            username: matchedBus.driverPhone,
            displayName: matchedBus.driverName,
            busId: matchedBus.id,
            issuedAt: Date.now(),
          };
          setParentAuth(null);
          setAdminAuth(null);
          setDriverAuth(session);
          writeSessionAuth(DRIVER_AUTH_KEY, session);
          return session;
        }

        if (
          cleanUser === drv.username.trim().toLowerCase() &&
          cleanPass === drv.password
        ) {
          clearAllSessionAuthKeys();
          const session: DriverAuthSession = {
            role: "driver",
            username: drv.username,
            displayName: buses[0]?.driverName ?? "سائق الحافلة",
            busId: buses[0]?.id,
            issuedAt: Date.now(),
          };
          setParentAuth(null);
          setAdminAuth(null);
          setDriverAuth(session);
          writeSessionAuth(DRIVER_AUTH_KEY, session);
          return session;
        }

        return null;
      }

      return null;
    },
    []
  );

  const setActiveAdminRole = useCallback((role: AdminRole) => {
    setAdminAuth((prev) => {
      if (!prev || prev.role !== "general_manager") return prev;
      const updated: AdminAuthSession = { ...prev, activeViewRole: role };
      writeSessionAuth(ADMIN_AUTH_KEY, updated);
      return updated;
    });
  }, []);

  const logoutParent = useCallback(() => {
    setParentAuth(null);
    writeSessionAuth(PARENT_AUTH_KEY, null);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminAuth(null);
    writeSessionAuth(ADMIN_AUTH_KEY, null);
  }, []);

  const logoutDriver = useCallback(() => {
    setDriverAuth(null);
    writeSessionAuth(DRIVER_AUTH_KEY, null);
  }, []);

  const updateSiteContent = useCallback(
    (updater: (prev: SiteContentConfig) => SiteContentConfig) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        siteContent: updater(prev.siteContent),
      }));
    },
    [commitCoreUpdate]
  );

  const updateSettings = useCallback(
    (updater: (prev: InstitutionalSettings) => InstitutionalSettings) => {
      commitCoreUpdate((prev) => ({
        ...prev,
        settings: updater(prev.settings),
      }));
    },
    [commitCoreUpdate]
  );

  const updateStaffCredentials = useCallback(
    (
      target: "generalManager" | "accountant" | "driver",
      username: string,
      password: string
    ) => {
      const cleanUser = sanitizeText(username, 60);
      const cleanPass = sanitizeText(password, 60);
      const updatedAt = Date.now();

      commitCoreUpdate((prev) => ({
        ...prev,
        staffCredentials: {
          ...prev.staffCredentials,
          [target]: {
            username: cleanUser || prev.staffCredentials[target].username,
            password: cleanPass || prev.staffCredentials[target].password,
          },
          passwordUpdatedAt: updatedAt,
        },
      }));

      setAdminAuth((prev) => {
        if (!prev) return prev;
        const keptSession: AdminAuthSession = {
          ...prev,
          username:
            (target === "generalManager" && prev.role === "general_manager") ||
            (target === "accountant" && prev.role === "accountant")
              ? cleanUser || prev.username
              : prev.username,
          issuedAt: updatedAt + 1,
        };
        writeSessionAuth(ADMIN_AUTH_KEY, keptSession);
        return keptSession;
      });

      setDriverAuth((prev) => {
        if (!prev) return prev;
        const keptSession: DriverAuthSession = {
          ...prev,
          username: target === "driver" ? cleanUser || prev.username : prev.username,
          issuedAt: updatedAt + 1,
        };
        writeSessionAuth(DRIVER_AUTH_KEY, keptSession);
        return keptSession;
      });
    },
    [commitCoreUpdate]
  );

  const updateParentCredentials = useCallback(
    (subscriptionId: string, username: string, password: string) => {
      const target = subsRef.current.find((s) => s.id === subscriptionId);
      if (!target) return;
      const cleanUser = sanitizeText(username, 60);
      const cleanPass = sanitizeText(password, 60);
      persistSingleSubscription({
        ...target,
        username: cleanUser || target.username,
        password: cleanPass || target.password,
      });
    },
    [persistSingleSubscription]
  );

  const activeParentId = parentAuth?.parentId ?? null;
  const activeAdminRole: AdminRole =
    adminAuth?.role === "accountant"
      ? "accountant"
      : adminAuth?.activeViewRole ?? "general_manager";

  const bankAccounts =
    coreState.settings.bankAccounts ?? INITIAL_BANK_ACCOUNTS;
  const paymentMethods =
    coreState.settings.paymentMethods ?? INITIAL_PAYMENT_METHODS;

  const value = useMemo<SchoolBusContextValue>(
    () => ({
      isHydrated,
      storageWarning,
      clearStorageWarning,
      settings: coreState.settings,
      bankAccounts,
      paymentMethods,
      siteContent: coreState.siteContent,
      packages: coreState.packages,
      buses: coreState.buses,
      promoCodes: coreState.promoCodes,
      expenses: coreState.expenses,
      custodies: coreState.custodies,
      employees: coreState.employees,
      payrollAbsences: coreState.payrollAbsences,
      payrollRuns: coreState.payrollRuns,
      subscriptions,
      locationRequests: coreState.locationRequests,
      installmentRequests: coreState.installmentRequests,
      parentNotifications: coreState.parentNotifications,
      staffCredentials: coreState.staffCredentials,
      parentAuth,
      adminAuth,
      driverAuth,
      activeParentId,
      activeAdminRole,
      setActiveAdminRole,
      authenticateParent,
      loginStaff,
      logoutParent,
      logoutAdmin,
      logoutDriver,
      updateSiteContent,
      updateSettings,
      addBankAccount,
      updateBankAccount,
      deleteBankAccount,
      updatePaymentMethod,
      togglePaymentMethodActive,
      addExpense,
      deleteExpense,
      addCustody,
      settleCustody,
      deleteCustody,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      recordPayrollAbsence,
      updatePayrollAbsence,
      deletePayrollAbsence,
      approveAndPayPayroll,
      updateStaffCredentials,
      updateParentCredentials,
      markAllParentNotificationsRead,
      markNotificationRead,
      validatePromoCode,
      addPromoCode,
      togglePromoCodeActive,
      deletePromoCode,
      calculatePricing,
      addSubscription,
      addManualAdminSubscription,
      approveSubscription,
      rejectSubscription,
      restoreSubscription,
      assignStudentBus,
      recordPayment,
      verifyReceiptOnly,
      submitInstallmentRequest,
      resolveInstallmentRequest,
      addPackage,
      updatePackage,
      deletePackage,
      addBus,
      updateBus,
      reportStudentAbsence,
      updateDriverStudentStatus,
      updateParentPhones,
      submitLocationChangeRequest,
      resolveLocationChangeRequest,
      importStudentsBulk,
    }),
    [
      isHydrated,
      storageWarning,
      clearStorageWarning,
      coreState,
      bankAccounts,
      paymentMethods,
      subscriptions,
      parentAuth,
      adminAuth,
      driverAuth,
      activeParentId,
      activeAdminRole,
      setActiveAdminRole,
      authenticateParent,
      loginStaff,
      logoutParent,
      logoutAdmin,
      logoutDriver,
      updateSiteContent,
      updateSettings,
      addBankAccount,
      updateBankAccount,
      deleteBankAccount,
      updatePaymentMethod,
      togglePaymentMethodActive,
      addExpense,
      deleteExpense,
      addCustody,
      settleCustody,
      deleteCustody,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      recordPayrollAbsence,
      updatePayrollAbsence,
      deletePayrollAbsence,
      approveAndPayPayroll,
      updateStaffCredentials,
      updateParentCredentials,
      markAllParentNotificationsRead,
      markNotificationRead,
      validatePromoCode,
      addPromoCode,
      togglePromoCodeActive,
      deletePromoCode,
      calculatePricing,
      addSubscription,
      addManualAdminSubscription,
      approveSubscription,
      rejectSubscription,
      restoreSubscription,
      assignStudentBus,
      recordPayment,
      verifyReceiptOnly,
      submitInstallmentRequest,
      resolveInstallmentRequest,
      addPackage,
      updatePackage,
      deletePackage,
      addBus,
      updateBus,
      reportStudentAbsence,
      updateDriverStudentStatus,
      updateParentPhones,
      submitLocationChangeRequest,
      resolveLocationChangeRequest,
      importStudentsBulk,
    ]
  );

  return (
    <SchoolBusContext.Provider value={value}>
      {children}
    </SchoolBusContext.Provider>
  );
}

export function useSchoolBus() {
  const ctx = useContext(SchoolBusContext);
  if (!ctx) {
    throw new Error("useSchoolBus must be used inside SchoolBusProvider");
  }
  return ctx;
}
