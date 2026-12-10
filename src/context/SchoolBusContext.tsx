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
  DriverBoardingStatus,
  InstallmentRequest,
  InstitutionalSettings,
  LocationChangeRequest,
  PackageTier,
  ParentNotification,
  PaymentMethod,
  PaymentMethodConfig,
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
}

interface CoreConfigState {
  revision: number;
  packages: PackageTier[];
  buses: BusInfo[];
  promoCodes: PromoCode[];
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
};

const getDefaultCoreState = (): CoreConfigState => ({
  revision: 1,
  packages: INITIAL_PACKAGES,
  buses: INITIAL_BUSES,
  promoCodes: [],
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
  const rawSite = parsed.siteContent
    ? {
        ...INITIAL_SITE_CONTENT,
        ...parsed.siteContent,
        servicePillars: parsed.siteContent.servicePillars?.length
          ? parsed.siteContent.servicePillars
          : INITIAL_SITE_CONTENT.servicePillars,
      }
    : INITIAL_SITE_CONTENT;
  const siteContent: SiteContentConfig = {
    ...rawSite,
    ctaBackgroundImage: migrateLegacyImagePath(rawSite.ctaBackgroundImage),
    heroSlides: (rawSite.heroSlides ?? INITIAL_SITE_CONTENT.heroSlides).map((s) => ({
      ...s,
      image: migrateLegacyImagePath(s.image),
    })),
    photoCards: (rawSite.photoCards ?? INITIAL_SITE_CONTENT.photoCards).map((c) => ({
      ...c,
      image: migrateLegacyImagePath(c.image),
    })),
    servicePillars: (rawSite.servicePillars ?? []).map((p) => ({
      ...p,
      image: migrateLegacyImagePath(p.image),
    })),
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

  return {
    revision: typeof parsed.revision === "number" ? parsed.revision : 1,
    packages: Array.isArray(parsed.packages) ? parsed.packages : INITIAL_PACKAGES,
    buses: Array.isArray(parsed.buses) ? parsed.buses : INITIAL_BUSES,
    promoCodes: Array.isArray(parsed.promoCodes) ? parsed.promoCodes : [],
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
    staffCredentials: parsed.staffCredentials ?? DEFAULT_STAFF_CREDENTIALS,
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
        if (snapshot.exists()) {
          const rawData = snapshot.data() as Partial<CoreConfigState> & {
            subscriptions?: Subscription[];
          };
          const normalized = normalizeCoreState(rawData);
          coreRef.current = normalized;
          setCoreState(normalized);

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
    };
  }, []);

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

      const coreDocRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
      setDoc(coreDocRef, next)
        .then(() => setStorageWarning(null))
        .catch((err) => {
          console.error("Failed to save core config:", err);
          setStorageWarning("تعذر حفظ الإعدادات في السحابة، تحقق من الاتصال بالإنترنت.");
        });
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
