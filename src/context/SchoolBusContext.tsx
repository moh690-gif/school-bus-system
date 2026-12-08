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
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  AbsenceType,
  AdminRole,
  BillingCycle,
  BusInfo,
  DriverBoardingStatus,
  InstallmentRequest,
  InstitutionalSettings,
  LocationChangeRequest,
  PackageTier,
  ParentNotification,
  PaymentMethod,
  SiteContentConfig,
  StudentRecord,
  Subscription,
} from "@/types/transport";
import {
  formatRiyadhTime,
  getRiyadhDateISO,
  getRiyadhFutureDateISO,
} from "@/lib/dateTime";
import {
  INITIAL_BUSES,
  INITIAL_INSTALLMENT_REQUESTS,
  INITIAL_LOCATION_REQUESTS,
  INITIAL_PACKAGES,
  INITIAL_PARENT_NOTIFICATIONS,
  INITIAL_SITE_CONTENT,
  INITIAL_SUBSCRIPTIONS,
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
const STORAGE_BACKUP_KEY = "cds_school_bus_state_v5";
export const PARENT_AUTH_KEY = "cds_parent_auth";
export const ADMIN_AUTH_KEY = "cds_admin_auth";
export const DRIVER_AUTH_KEY = "cds_driver_auth";

export type AuthRole = "parent" | "general_manager" | "accountant" | "driver";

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

interface PersistedDataState {
  revision: number;
  packages: PackageTier[];
  buses: BusInfo[];
  subscriptions: Subscription[];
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
  receiptImageUrl?: string;
  deferredDate?: string;
  deferredReason?: string;
  students: Array<{
    fullName: string;
    grade: string;
    section: string;
    gender: "ذكر" | "أنثى";
  }>;
}

interface PricingBreakdown {
  unitPrice: number;
  baseAmount: number;
  siblingDiscountAmount: number;
  totalAmount: number;
  studentCount: number;
}

interface SchoolBusContextValue {
  isHydrated: boolean;
  storageWarning: string | null;
  clearStorageWarning: () => void;
  settings: InstitutionalSettings;
  siteContent: SiteContentConfig;
  packages: PackageTier[];
  buses: BusInfo[];
  subscriptions: Subscription[];
  locationRequests: LocationChangeRequest[];
  installmentRequests: InstallmentRequest[];
  parentNotifications: ParentNotification[];
  staffCredentials: StaffCredentials;
  // Isolated Role Sessions
  parentAuth: ParentAuthSession | null;
  adminAuth: AdminAuthSession | null;
  driverAuth: DriverAuthSession | null;
  activeParentId: string | null;
  activeAdminRole: AdminRole;
  setActiveAdminRole: (role: AdminRole) => void;
  // Auth Operations
  authenticateParent: (username: string, password: string) => Subscription | null;
  loginStaff: (
    portal: "admin" | "driver",
    username: string,
    password: string
  ) => AdminAuthSession | DriverAuthSession | null;
  logoutParent: () => void;
  logoutAdmin: () => void;
  logoutDriver: () => void;
  // CMS & Credentials
  updateSiteContent: (updater: (prev: SiteContentConfig) => SiteContentConfig) => void;
  updateSettings: (updater: (prev: InstitutionalSettings) => InstitutionalSettings) => void;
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
  // Subscriptions, Fleet & Finance
  calculatePricing: (
    packageId: string,
    billingCycle: BillingCycle,
    studentCount: number
  ) => PricingBreakdown;
  addSubscription: (input: NewSubscriptionInput) => Subscription;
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
  verifyReceiptOnly: (subscriptionId: string, approved: boolean) => void;
  submitInstallmentRequest: (input: {
    subscriptionId: string;
    amount: number;
    receiptImageUrl: string;
    note: string;
  }) => void;
  resolveInstallmentRequest: (requestId: string, approve: boolean) => void;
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
    status: DriverBoardingStatus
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
  importStudentsBulk: (
    rows: Array<{
      parentName: string;
      primaryPhone: string;
      studentName: string;
      grade: string;
      section: string;
      gender: "ذكر" | "أنثى";
      neighborhood: string;
      busNumber?: string;
    }>
  ) => number;
  resetDemoData: () => void;
}

const SchoolBusContext = createContext<SchoolBusContextValue | null>(null);

const DEFAULT_STAFF_CREDENTIALS: StaffCredentials = {
  generalManager: { username: "admin", password: "1234" },
  accountant: { username: "acc", password: "1234" },
  driver: { username: "driver", password: "1234" },
};

const getDefaultDataState = (): PersistedDataState => ({
  revision: 1,
  packages: INITIAL_PACKAGES,
  buses: INITIAL_BUSES,
  subscriptions: INITIAL_SUBSCRIPTIONS,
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

function normalizePersistedData(
  parsed: Partial<PersistedDataState> | null | undefined
): PersistedDataState | null {
  if (!parsed || typeof parsed !== "object") return null;
  try {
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
      heroSlides: (rawSite.heroSlides ?? INITIAL_SITE_CONTENT.heroSlides).map(
        (s) => ({
          ...s,
          image: migrateLegacyImagePath(s.image),
        })
      ),
      photoCards: (rawSite.photoCards ?? INITIAL_SITE_CONTENT.photoCards).map(
        (c) => ({
          ...c,
          image: migrateLegacyImagePath(c.image),
        })
      ),
      servicePillars: (rawSite.servicePillars ?? []).map((p) => ({
        ...p,
        image: migrateLegacyImagePath(p.image),
      })),
    };
    const subscriptions = (
      Array.isArray(parsed.subscriptions)
        ? parsed.subscriptions
        : INITIAL_SUBSCRIPTIONS
    ).map((sub) => ({
      ...sub,
      doorImageUrl: migrateLegacyImagePath(sub.doorImageUrl),
      receiptImageUrl: sub.receiptImageUrl
        ? migrateLegacyImagePath(sub.receiptImageUrl)
        : undefined,
    }));
    const locationRequests = (
      parsed.locationRequests ?? INITIAL_LOCATION_REQUESTS
    ).map((req) => ({
      ...req,
      newDoorImageUrl: migrateLegacyImagePath(req.newDoorImageUrl),
    }));
    const installmentRequests = (
      parsed.installmentRequests ?? INITIAL_INSTALLMENT_REQUESTS
    ).map((req) => ({
      ...req,
      receiptImageUrl: migrateLegacyImagePath(req.receiptImageUrl),
    }));

    return {
      revision: typeof parsed.revision === "number" ? parsed.revision : 1,
      packages: parsed.packages?.length ? parsed.packages : INITIAL_PACKAGES,
      buses: parsed.buses?.length ? parsed.buses : INITIAL_BUSES,
      subscriptions,
      locationRequests,
      installmentRequests,
      parentNotifications:
        parsed.parentNotifications ?? INITIAL_PARENT_NOTIFICATIONS,
      siteContent,
      settings: parsed.settings ?? INSTITUTIONAL_SETTINGS,
      staffCredentials: parsed.staffCredentials ?? DEFAULT_STAFF_CREDENTIALS,
    };
  } catch {
    return null;
  }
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

function readIsolatedAuth<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeIsolatedAuth<T>(key: string, value: T | null) {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors
  }
}

export function SchoolBusProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedDataState>(getDefaultDataState);
  const stateRef = useRef<PersistedDataState>(state);
  stateRef.current = state;

  const [parentAuth, setParentAuth] = useState<ParentAuthSession | null>(null);
  const [adminAuth, setAdminAuth] = useState<AdminAuthSession | null>(null);
  const [driverAuth, setDriverAuth] = useState<DriverAuthSession | null>(null);

  const [isHydrated, setIsHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    try {
      const localRaw = window.localStorage.getItem(STORAGE_BACKUP_KEY);
      if (localRaw) {
        const localParsed = normalizePersistedData(
          JSON.parse(localRaw) as Partial<PersistedDataState>
        );
        if (localParsed) {
          setState(localParsed);
          stateRef.current = localParsed;
        }
      }
      setParentAuth(readIsolatedAuth<ParentAuthSession>(PARENT_AUTH_KEY));
      setAdminAuth(readIsolatedAuth<AdminAuthSession>(ADMIN_AUTH_KEY));
      setDriverAuth(readIsolatedAuth<DriverAuthSession>(DRIVER_AUTH_KEY));
    } catch {
      // Fallback to default seed
    }

    const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const remoteData = normalizePersistedData(
            snapshot.data() as Partial<PersistedDataState>
          );
          if (remoteData) {
            stateRef.current = remoteData;
            setState(remoteData);
            try {
              window.localStorage.setItem(
                STORAGE_BACKUP_KEY,
                JSON.stringify(remoteData)
              );
            } catch {
              // Ignore local cache quota limits
            }
          }
        } else {
          const initialSeed = stripUndefinedDeep(getDefaultDataState());
          setDoc(docRef, initialSeed).catch(() => {
            // Will retry on next mutation if offline
          });
        }
        setStorageWarning(null);
        setIsHydrated(true);
      },
      (error) => {
        console.error("Firestore sync error:", error);
        setStorageWarning(
          "تعذر الاتصال الفوري بالسحابة، يتم العرض من النسخة المؤقتة حالياً."
        );
        setIsHydrated(true);
      }
    );

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === PARENT_AUTH_KEY) {
        setParentAuth(readIsolatedAuth<ParentAuthSession>(PARENT_AUTH_KEY));
      } else if (ev.key === ADMIN_AUTH_KEY) {
        setAdminAuth(readIsolatedAuth<AdminAuthSession>(ADMIN_AUTH_KEY));
      } else if (ev.key === DRIVER_AUTH_KEY) {
        setDriverAuth(readIsolatedAuth<DriverAuthSession>(DRIVER_AUTH_KEY));
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const commitDataUpdate = useCallback(
    (updater: (prev: PersistedDataState) => PersistedDataState) => {
      const base = stateRef.current;
      const nextWithoutRev = updater(base);
      const next: PersistedDataState = stripUndefinedDeep({
        ...nextWithoutRev,
        revision: base.revision + 1,
      });

      stateRef.current = next;
      setState(next);

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(next));
        } catch {
          // Ignore local backup quota limits
        }
      }

      const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
      setDoc(docRef, next)
        .then(() => {
          setStorageWarning(null);
        })
        .catch((err) => {
          console.error("Failed to save to Firestore:", err);
          setStorageWarning(
            "تعذر حفظ التحديث في السحابة (تأكد من الاتصال بالإنترنت أو حجم الصور المرفقة)."
          );
        });
    },
    []
  );

  const clearStorageWarning = useCallback(() => setStorageWarning(null), []);

  const calculatePricing = useCallback(
    (
      packageId: string,
      billingCycle: BillingCycle,
      studentCount: number
    ): PricingBreakdown => {
      const pkgs = stateRef.current.packages;
      const pkg = pkgs.find((p) => p.id === packageId) ?? pkgs[0];
      const count = Math.max(1, studentCount);
      if (!pkg) {
        return {
          unitPrice: 0,
          baseAmount: 0,
          siblingDiscountAmount: 0,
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
      const totalAmount = Math.max(0, baseAmount - siblingDiscountAmount);

      return {
        unitPrice,
        baseAmount,
        siblingDiscountAmount,
        totalAmount,
        studentCount: count,
      };
    },
    []
  );

  const addSubscription = useCallback(
    (input: NewSubscriptionInput): Subscription => {
      const pricing = calculatePricing(
        input.packageId,
        input.billingCycle,
        input.students.length
      );

      const now = new Date();
      const cashDeadlineDate = getRiyadhFutureDateISO(2);
      const nextMonthDate = getRiyadhFutureDateISO(30);

      const refNum = Math.floor(200 + Math.random() * 799);
      const ts = Date.now();
      const newId = `sub-${ts}`;

      const students: StudentRecord[] = input.students.map((s, idx) => ({
        id: `stu-${ts}-${idx + 1}`,
        fullName: sanitizeText(s.fullName, 120),
        grade: sanitizeText(s.grade, 60),
        section: sanitizeText(s.section, 20) || "أ",
        gender: s.gender === "أنثى" ? "أنثى" : "ذكر",
        dailyAbsence: "none",
        driverStatus: "waiting",
      }));

      const safePhone = normalizeSaudiPhone(input.primaryPhone);
      const safeEmergency = input.emergencyPhone
        ? normalizeSaudiPhone(input.emergencyPhone)
        : "";

      const newSub: Subscription = {
        id: newId,
        referenceCode: `CDS-2026-${refNum}`,
        createdAt: now.toISOString(),
        status: "pending_review",
        parentName: sanitizeText(input.parentName, 120),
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
            : nextMonthDate,
        paymentHistory: [],
        students,
      };

      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: [newSub, ...prev.subscriptions],
      }));

      return newSub;
    },
    [calculatePricing, commitDataUpdate]
  );

  const approveSubscription = useCallback(
    (
      subscriptionId: string,
      busIdByStudent?: Record<string, string>
    ): Subscription | null => {
      let updatedSub: Subscription | null = null;
      const defaultBusId = stateRef.current.buses[0]?.id;

      commitDataUpdate((prev) => {
        const nextSubscriptions = prev.subscriptions.map((sub) => {
          if (sub.id !== subscriptionId) return sub;

          const cleanPhone =
            normalizeSaudiPhone(sub.primaryPhone) || sub.primaryPhone.trim();
          const generatedUsername = sub.username || cleanPhone;
          const generatedPassword = sub.password || "1234";

          const isBankTransferWithReceipt =
            sub.paymentMethod === "bank_transfer" && Boolean(sub.receiptImageUrl);
          const autoPaid =
            isBankTransferWithReceipt && sub.paidAmount === 0
              ? sub.totalAmount
              : sub.paidAmount;
          const autoRemaining = Math.max(0, sub.totalAmount - autoPaid);

          updatedSub = {
            ...sub,
            status: "approved",
            rejectionReason: undefined,
            username: generatedUsername,
            password: generatedPassword,
            receiptVerified: isBankTransferWithReceipt
              ? true
              : sub.receiptVerified,
            paidAmount: autoPaid,
            remainingAmount: autoRemaining,
            nextInstallmentDate:
              autoRemaining === 0 ? "مدفوع بالكامل" : sub.nextInstallmentDate,
            paymentHistory:
              isBankTransferWithReceipt && sub.paymentHistory.length === 0
                ? [
                    {
                      id: `pay-${Date.now()}`,
                      date: getRiyadhDateISO(),
                      amount: sub.totalAmount,
                      method: "bank_transfer",
                      note: "اعتماد الحوالة البنكية عند تفعيل الاشتراك",
                      recordedBy: "المدير العام",
                    },
                  ]
                : sub.paymentHistory,
            students: sub.students.map((stu) => ({
              ...stu,
              busId: busIdByStudent?.[stu.id] || stu.busId || defaultBusId,
            })),
          };
          return updatedSub;
        });

        const targetSub = nextSubscriptions.find((s) => s.id === subscriptionId);
        const busNames = targetSub?.students
          .map((st) => prev.buses.find((b) => b.id === st.busId)?.busNumber)
          .filter(Boolean)
          .join("، ");

        const newNotification: ParentNotification | null = targetSub
          ? {
              id: `notif-${Date.now()}`,
              subscriptionId: targetSub.id,
              type: "approved",
              title: "تم قبول واعتماد اشتراككم",
              message: `تم قبول طلب الاشتراك (${targetSub.referenceCode}) وتوزيع الأبناء على (${
                busNames || "الحافلة المخصصة"
              }) وإرسال بيانات السائق وموقع المنزل له.`,
              createdAt: new Date().toISOString(),
              read: false,
            }
          : null;

        return {
          ...prev,
          subscriptions: nextSubscriptions,
          parentNotifications: newNotification
            ? [newNotification, ...prev.parentNotifications]
            : prev.parentNotifications,
        };
      });

      return updatedSub;
    },
    [commitDataUpdate]
  );

  const rejectSubscription = useCallback(
    (subscriptionId: string, reason?: string) => {
      const cleanReason = reason ? sanitizeText(reason, 200) : "";
      commitDataUpdate((prev) => {
        const target = prev.subscriptions.find((s) => s.id === subscriptionId);
        const notif: ParentNotification | null = target
          ? {
              id: `notif-${Date.now()}`,
              subscriptionId: target.id,
              type: "rejected",
              title: "تعذر قبول طلب الاشتراك",
              message: cleanReason
                ? `نعتذر لعدم قبول الطلب (${target.referenceCode}). السبب: ${cleanReason}`
                : `نعتذر لعدم قبول الطلب (${target.referenceCode})، يرجى مراجعة الإدارة أو تصحيح البيانات.`,
              createdAt: new Date().toISOString(),
              read: false,
            }
          : null;

        return {
          ...prev,
          subscriptions: prev.subscriptions.map((sub) =>
            sub.id === subscriptionId
              ? {
                  ...sub,
                  status: "rejected",
                  rejectionReason: cleanReason || "مراجعة إدارية",
                }
              : sub
          ),
          parentNotifications: notif
            ? [notif, ...prev.parentNotifications]
            : prev.parentNotifications,
        };
      });
    },
    [commitDataUpdate]
  );

  const restoreSubscription = useCallback(
    (subscriptionId: string) => {
      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((sub) =>
          sub.id === subscriptionId
            ? { ...sub, status: "pending_review", rejectionReason: undefined }
            : sub
        ),
      }));
    },
    [commitDataUpdate]
  );

  const assignStudentBus = useCallback(
    (subscriptionId: string, studentId: string, busId: string) => {
      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((sub) =>
          sub.id === subscriptionId
            ? {
                ...sub,
                students: sub.students.map((stu) =>
                  stu.id === studentId ? { ...stu, busId } : stu
                ),
              }
            : sub
        ),
      }));
    },
    [commitDataUpdate]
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
      const payDate = sanitizeText(customDate || "", 20) || getRiyadhDateISO();
      const cleanNote = sanitizeText(note, 180) || "دفعة مسجلة";
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      commitDataUpdate((prev) => {
        const notif: ParentNotification = {
          id: `notif-${Date.now()}`,
          subscriptionId,
          type: "payment",
          title: "تم تسجيل دفعة مالية جديدة",
          message: `تم توثيق دفعة بقيمة ${amount.toLocaleString("en-US")} ر.س بتاريخ ${payDate} (${cleanNote}).`,
          createdAt: new Date().toISOString(),
          read: false,
        };

        return {
          ...prev,
          subscriptions: prev.subscriptions.map((sub) => {
            if (sub.id !== subscriptionId) return sub;
            const nextPaid = Math.min(sub.totalAmount, sub.paidAmount + amount);
            const nextRemaining = Math.max(0, sub.totalAmount - nextPaid);
            return {
              ...sub,
              paidAmount: nextPaid,
              remainingAmount: nextRemaining,
              receiptVerified: verifyReceipt ? true : sub.receiptVerified,
              nextInstallmentDate:
                nextRemaining === 0 ? "مدفوع بالكامل" : sub.nextInstallmentDate,
              paymentHistory: [
                {
                  id: `pay-${Date.now()}`,
                  date: payDate,
                  amount,
                  method,
                  note: cleanNote,
                  recordedBy: recorderLabel,
                },
                ...sub.paymentHistory,
              ],
            };
          }),
          parentNotifications: [notif, ...prev.parentNotifications],
        };
      });
    },
    [adminAuth, commitDataUpdate]
  );

  const verifyReceiptOnly = useCallback(
    (subscriptionId: string, approved: boolean) => {
      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((sub) => {
          if (sub.id !== subscriptionId) return sub;
          if (approved) {
            const paid = sub.paidAmount > 0 ? sub.paidAmount : sub.totalAmount;
            return {
              ...sub,
              receiptVerified: true,
              paidAmount: paid,
              remainingAmount: Math.max(0, sub.totalAmount - paid),
              nextInstallmentDate:
                sub.totalAmount - paid <= 0
                  ? "مدفوع بالكامل"
                  : sub.nextInstallmentDate,
              paymentHistory:
                sub.paidAmount === 0
                  ? [
                      {
                        id: `pay-${Date.now()}`,
                        date: getRiyadhDateISO(),
                        amount: sub.totalAmount,
                        method: "bank_transfer",
                        note: "اعتماد إيصال التحويل البنكي",
                        recordedBy: "المحاسب المالي",
                      },
                      ...sub.paymentHistory,
                    ]
                  : sub.paymentHistory,
            };
          }
          return { ...sub, receiptVerified: false };
        }),
      }));
    },
    [commitDataUpdate]
  );

  const submitInstallmentRequest = useCallback(
    (input: {
      subscriptionId: string;
      amount: number;
      receiptImageUrl: string;
      note: string;
    }) => {
      const sub = stateRef.current.subscriptions.find(
        (s) => s.id === input.subscriptionId
      );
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

      commitDataUpdate((prev) => ({
        ...prev,
        installmentRequests: [req, ...prev.installmentRequests],
      }));
    },
    [commitDataUpdate]
  );

  const resolveInstallmentRequest = useCallback(
    (requestId: string, approve: boolean) => {
      const recorderLabel =
        adminAuth?.activeViewRole === "accountant" || adminAuth?.role === "accountant"
          ? "المحاسب المالي"
          : "المدير العام";

      commitDataUpdate((prev) => {
        const target = prev.installmentRequests.find((r) => r.id === requestId);
        if (!target || target.status !== "pending") return prev;

        const today = getRiyadhDateISO();
        const notif: ParentNotification = {
          id: `notif-${Date.now()}`,
          subscriptionId: target.subscriptionId,
          type: "payment",
          title: approve
            ? "تم اعتماد دفعة القسط الجديد"
            : "تعذر اعتماد إيصال القسط",
          message: approve
            ? `تمت مطابقة واعتماد الحوالة بقيمة ${target.amount.toLocaleString(
                "en-US"
              )} ر.س وتحديث رصيدك المالي.`
            : `لم يتم اعتماد إيصال القسط المرسل بقيمة ${target.amount.toLocaleString(
                "en-US"
              )} ر.س، يرجى مراجعة المحاسبة.`,
          createdAt: new Date().toISOString(),
          read: false,
        };

        return {
          ...prev,
          installmentRequests: prev.installmentRequests.map((r) =>
            r.id === requestId
              ? { ...r, status: approve ? "approved" : "rejected" }
              : r
          ),
          subscriptions: approve
            ? prev.subscriptions.map((sub) => {
                if (sub.id !== target.subscriptionId) return sub;
                const nextPaid = Math.min(
                  sub.totalAmount,
                  sub.paidAmount + target.amount
                );
                const nextRemaining = Math.max(0, sub.totalAmount - nextPaid);
                return {
                  ...sub,
                  paidAmount: nextPaid,
                  remainingAmount: nextRemaining,
                  nextInstallmentDate:
                    nextRemaining === 0
                      ? "مدفوع بالكامل"
                      : sub.nextInstallmentDate,
                  paymentHistory: [
                    {
                      id: `pay-${Date.now()}`,
                      date: today,
                      amount: target.amount,
                      method: "bank_transfer",
                      note: `سداد قسط إلكتروني — ${target.note}`,
                      recordedBy: recorderLabel,
                    },
                    ...sub.paymentHistory,
                  ],
                };
              })
            : prev.subscriptions,
          parentNotifications: [notif, ...prev.parentNotifications],
        };
      });
    },
    [adminAuth, commitDataUpdate]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      commitDataUpdate((prev) => ({
        ...prev,
        parentNotifications: prev.parentNotifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        ),
      }));
    },
    [commitDataUpdate]
  );

  const markAllParentNotificationsRead = useCallback(
    (subscriptionId: string) => {
      commitDataUpdate((prev) => ({
        ...prev,
        parentNotifications: prev.parentNotifications.map((n) =>
          n.subscriptionId === subscriptionId ? { ...n, read: true } : n
        ),
      }));
    },
    [commitDataUpdate]
  );

  const addPackage = useCallback(
    (pkg: Omit<PackageTier, "id">) => {
      const newPkg: PackageTier = {
        ...pkg,
        id: `pkg-${Date.now()}`,
        name: sanitizeText(pkg.name, 100),
        tagline: sanitizeText(pkg.tagline, 200),
      };
      commitDataUpdate((prev) => ({
        ...prev,
        packages: [...prev.packages, newPkg],
      }));
    },
    [commitDataUpdate]
  );

  const updatePackage = useCallback(
    (pkg: PackageTier) => {
      commitDataUpdate((prev) => ({
        ...prev,
        packages: prev.packages.map((p) => (p.id === pkg.id ? pkg : p)),
      }));
    },
    [commitDataUpdate]
  );

  const deletePackage = useCallback(
    (packageId: string) => {
      commitDataUpdate((prev) => ({
        ...prev,
        packages: prev.packages.filter((p) => p.id !== packageId),
      }));
    },
    [commitDataUpdate]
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
      commitDataUpdate((prev) => ({
        ...prev,
        buses: [...prev.buses, newBus],
      }));
    },
    [commitDataUpdate]
  );

  const updateBus = useCallback(
    (bus: BusInfo) => {
      commitDataUpdate((prev) => ({
        ...prev,
        buses: prev.buses.map((b) => (b.id === bus.id ? bus : b)),
      }));
    },
    [commitDataUpdate]
  );

  const reportStudentAbsence = useCallback(
    (subscriptionId: string, studentId: string, absenceType: AbsenceType) => {
      const today = getRiyadhDateISO();
      const nowTime = formatRiyadhTime();

      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((sub) =>
          sub.id === subscriptionId
            ? {
                ...sub,
                students: sub.students.map((stu) => {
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
              }
            : sub
        ),
      }));
    },
    [commitDataUpdate]
  );

  const updateDriverStudentStatus = useCallback(
    (
      subscriptionId: string,
      studentId: string,
      status: DriverBoardingStatus
    ) => {
      const timeLabel = formatRiyadhTime();
      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((sub) =>
          sub.id === subscriptionId
            ? {
                ...sub,
                students: sub.students.map((stu) =>
                  stu.id === studentId
                    ? { ...stu, driverStatus: status, driverUpdatedAt: timeLabel }
                    : stu
                ),
              }
            : sub
        ),
      }));
    },
    [commitDataUpdate]
  );

  const updateParentPhones = useCallback(
    (subscriptionId: string, primaryPhone: string, emergencyPhone: string) => {
      const cleanPrimary = normalizeSaudiPhone(primaryPhone);
      const cleanEmergency = emergencyPhone
        ? normalizeSaudiPhone(emergencyPhone)
        : "";
      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((sub) =>
          sub.id === subscriptionId
            ? {
                ...sub,
                primaryPhone: cleanPrimary || sub.primaryPhone,
                emergencyPhone: cleanEmergency,
              }
            : sub
        ),
      }));
    },
    [commitDataUpdate]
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
      const sub = stateRef.current.subscriptions.find(
        (s) => s.id === input.subscriptionId
      );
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

      commitDataUpdate((prev) => ({
        ...prev,
        locationRequests: [req, ...prev.locationRequests],
      }));
    },
    [commitDataUpdate]
  );

  const resolveLocationChangeRequest = useCallback(
    (requestId: string, approve: boolean) => {
      commitDataUpdate((prev) => {
        const target = prev.locationRequests.find((r) => r.id === requestId);
        if (!target) return prev;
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
        return {
          ...prev,
          locationRequests: prev.locationRequests.map((r) =>
            r.id === requestId
              ? { ...r, status: approve ? "approved" : "rejected" }
              : r
          ),
          subscriptions: approve
            ? prev.subscriptions.map((s) =>
                s.id === target.subscriptionId
                  ? {
                      ...s,
                      neighborhood: target.newNeighborhood,
                      lat: target.newLat,
                      lng: target.newLng,
                      doorImageUrl: target.newDoorImageUrl,
                    }
                  : s
              )
            : prev.subscriptions,
          parentNotifications: [notif, ...prev.parentNotifications],
        };
      });
    },
    [commitDataUpdate]
  );

  const importStudentsBulk = useCallback(
    (
      rows: Array<{
        parentName: string;
        primaryPhone: string;
        studentName: string;
        grade: string;
        section: string;
        gender: "ذكر" | "أنثى";
        neighborhood: string;
        busNumber?: string;
      }>
    ): number => {
      if (!rows.length) return 0;
      const pkg = stateRef.current.packages[0];
      const buses = stateRef.current.buses;
      const unitPrice = pkg?.termPrice ?? 1550;
      const now = new Date();
      const baseTs = Date.now();

      const newSubscriptions: Subscription[] = rows.map((row, index) => {
        const busNeedle = sanitizeText(row.busNumber || "", 30);
        const matchedBus =
          (busNeedle
            ? buses.find((b) => b.busNumber.includes(busNeedle))
            : undefined) ?? buses[0];
        const suffix = String(baseTs + index).slice(-4);
        const cleanPhone =
          normalizeSaudiPhone(row.primaryPhone) || `050000${suffix}`;
        return {
          id: `sub-imp-${baseTs}-${index}`,
          referenceCode: `CDS-IMP-${suffix}`,
          createdAt: now.toISOString(),
          status: "approved",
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
          receiptVerified: true,
          username: cleanPhone,
          password: "1234",
          baseAmount: unitPrice,
          siblingDiscountAmount: 0,
          totalAmount: unitPrice,
          paidAmount: unitPrice,
          remainingAmount: 0,
          nextInstallmentDate: "مدفوع بالكامل",
          paymentHistory: [],
          students: [
            {
              id: `stu-imp-${baseTs}-${index}`,
              fullName: sanitizeText(row.studentName, 120),
              grade: sanitizeText(row.grade, 60) || "الأول الابتدائي",
              section: sanitizeText(row.section, 20) || "أ",
              gender: row.gender === "أنثى" ? "أنثى" : "ذكر",
              busId: matchedBus?.id,
              dailyAbsence: "none",
              driverStatus: "waiting",
            },
          ],
        };
      });

      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: [...newSubscriptions, ...prev.subscriptions],
      }));

      return newSubscriptions.length;
    },
    [commitDataUpdate]
  );

  // Isolated Role Auth Operations
  const authenticateParent = useCallback(
    (username: string, password: string): Subscription | null => {
      const cleanUser = sanitizeText(username, 80).toLowerCase();
      const digitsOnly = normalizeSaudiPhone(username);
      const match = stateRef.current.subscriptions.find(
        (s) =>
          s.status === "approved" &&
          ((s.username?.toLowerCase() === cleanUser && s.password === password) ||
            ((s.primaryPhone === username.trim() ||
              (digitsOnly &&
                normalizeSaudiPhone(s.primaryPhone) === digitsOnly)) &&
              s.password === password))
      );
      if (match) {
        const session: ParentAuthSession = {
          role: "parent",
          parentId: match.id,
          username: match.username || match.primaryPhone,
          displayName: match.parentName,
          issuedAt: Date.now(),
        };
        setParentAuth(session);
        writeIsolatedAuth(PARENT_AUTH_KEY, session);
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
      const creds = stateRef.current.staffCredentials;

      if (portal === "admin") {
        const gm = creds.generalManager;
        const acc = creds.accountant;
        if (
          cleanUser === gm.username.trim().toLowerCase() &&
          cleanPass === gm.password
        ) {
          const session: AdminAuthSession = {
            role: "general_manager",
            activeViewRole: "general_manager",
            username: gm.username,
            displayName: "المدير العام",
            issuedAt: Date.now(),
          };
          setAdminAuth(session);
          writeIsolatedAuth(ADMIN_AUTH_KEY, session);
          return session;
        }
        if (
          (cleanUser === acc.username.trim().toLowerCase() ||
            (acc.username === "acc" && cleanUser === "accountant")) &&
          cleanPass === acc.password
        ) {
          const session: AdminAuthSession = {
            role: "accountant",
            activeViewRole: "accountant",
            username: acc.username,
            displayName: "المحاسب المالي",
            issuedAt: Date.now(),
          };
          setAdminAuth(session);
          writeIsolatedAuth(ADMIN_AUTH_KEY, session);
          return session;
        }
        return null;
      }

      if (portal === "driver") {
        const drv = creds.driver;
        const buses = stateRef.current.buses;
        if (
          cleanUser === drv.username.trim().toLowerCase() &&
          cleanPass === drv.password
        ) {
          const session: DriverAuthSession = {
            role: "driver",
            username: drv.username,
            displayName: buses[0]?.driverName ?? "سائق الحافلة",
            busId: buses[0]?.id,
            issuedAt: Date.now(),
          };
          setDriverAuth(session);
          writeIsolatedAuth(DRIVER_AUTH_KEY, session);
          return session;
        }
        const normalizedPhoneInput = normalizeDigits(username.trim());
        const matchedBus = buses.find(
          (b) => b.driverPhone === normalizedPhoneInput && cleanPass === "1234"
        );
        if (matchedBus) {
          const session: DriverAuthSession = {
            role: "driver",
            username: matchedBus.driverPhone,
            displayName: matchedBus.driverName,
            busId: matchedBus.id,
            issuedAt: Date.now(),
          };
          setDriverAuth(session);
          writeIsolatedAuth(DRIVER_AUTH_KEY, session);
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
      writeIsolatedAuth(ADMIN_AUTH_KEY, updated);
      return updated;
    });
  }, []);

  const logoutParent = useCallback(() => {
    setParentAuth(null);
    writeIsolatedAuth(PARENT_AUTH_KEY, null);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminAuth(null);
    writeIsolatedAuth(ADMIN_AUTH_KEY, null);
  }, []);

  const logoutDriver = useCallback(() => {
    setDriverAuth(null);
    writeIsolatedAuth(DRIVER_AUTH_KEY, null);
  }, []);

  const updateSiteContent = useCallback(
    (updater: (prev: SiteContentConfig) => SiteContentConfig) => {
      commitDataUpdate((prev) => ({
        ...prev,
        siteContent: updater(prev.siteContent),
      }));
    },
    [commitDataUpdate]
  );

  const updateSettings = useCallback(
    (updater: (prev: InstitutionalSettings) => InstitutionalSettings) => {
      commitDataUpdate((prev) => ({
        ...prev,
        settings: updater(prev.settings),
      }));
    },
    [commitDataUpdate]
  );

  const updateStaffCredentials = useCallback(
    (
      target: "generalManager" | "accountant" | "driver",
      username: string,
      password: string
    ) => {
      const cleanUser = sanitizeText(username, 60);
      const cleanPass = sanitizeText(password, 60);
      commitDataUpdate((prev) => ({
        ...prev,
        staffCredentials: {
          ...prev.staffCredentials,
          [target]: {
            username: cleanUser || prev.staffCredentials[target].username,
            password: cleanPass || prev.staffCredentials[target].password,
          },
        },
      }));
    },
    [commitDataUpdate]
  );

  const updateParentCredentials = useCallback(
    (subscriptionId: string, username: string, password: string) => {
      const cleanUser = sanitizeText(username, 60);
      const cleanPass = sanitizeText(password, 60);
      commitDataUpdate((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === subscriptionId
            ? {
                ...s,
                username: cleanUser || s.username,
                password: cleanPass || s.password,
              }
            : s
        ),
      }));
    },
    [commitDataUpdate]
  );

  const resetDemoData = useCallback(() => {
    const fresh = stripUndefinedDeep(getDefaultDataState());
    fresh.revision = stateRef.current.revision + 1;
    stateRef.current = fresh;
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
    setDoc(docRef, fresh)
      .then(() => setStorageWarning(null))
      .catch(() => {
        setStorageWarning("تعذر إعادة ضبط البيانات السحابية، تحقق من الاتصال.");
      });
  }, []);

  const activeParentId = parentAuth?.parentId ?? null;
  const activeAdminRole: AdminRole =
    adminAuth?.role === "accountant"
      ? "accountant"
      : adminAuth?.activeViewRole ?? "general_manager";

  const value = useMemo<SchoolBusContextValue>(
    () => ({
      isHydrated,
      storageWarning,
      clearStorageWarning,
      settings: state.settings,
      siteContent: state.siteContent,
      packages: state.packages,
      buses: state.buses,
      subscriptions: state.subscriptions,
      locationRequests: state.locationRequests,
      installmentRequests: state.installmentRequests,
      parentNotifications: state.parentNotifications,
      staffCredentials: state.staffCredentials,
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
      updateStaffCredentials,
      updateParentCredentials,
      markAllParentNotificationsRead,
      markNotificationRead,
      calculatePricing,
      addSubscription,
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
      resetDemoData,
    }),
    [
      isHydrated,
      storageWarning,
      clearStorageWarning,
      state,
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
      updateStaffCredentials,
      updateParentCredentials,
      markAllParentNotificationsRead,
      markNotificationRead,
      calculatePricing,
      addSubscription,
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
      resetDemoData,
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
