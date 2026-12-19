"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronLeft,
  Edit3,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Tag,
  Trash2,
  Undo2,
  UserPlus,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import {
  AdminRole,
  BillingCycle,
  PackageTier,
  PaymentMethod,
  Subscription,
  TripDirection,
} from "@/types/transport";
import { NAJRAN_NEIGHBORHOODS, SCHOOL_GRADES } from "@/data/seedData";
import {
  isValidSaudiPhone,
  normalizeSaudiPhone,
  sanitizePhoneInput,
  sanitizeText,
} from "@/lib/security";
import { getNext27thRiyadhISO, getRiyadhDateISO } from "@/lib/dateTime";
import { matchesSearchTokens, normalizeArabicText } from "@/lib/textSearch";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PortalLoginModal } from "@/components/PortalLoginModal";
import { PaginationBar } from "@/components/admin/PaginationBar";

const WhatsAppCredentialsModal = dynamic(
  () =>
    import("@/components/admin/WhatsAppCredentialsModal").then(
      (m) => m.WhatsAppCredentialsModal
    ),
  { ssr: false }
);

const AdminSiteCmsPanel = dynamic(
  () =>
    import("@/components/admin/AdminSiteCmsPanel").then(
      (m) => m.AdminSiteCmsPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500">
        جاري تحميل محرر محتوى الموقع...
      </div>
    ),
  }
);

const SmartStudentImporter = dynamic(
  () =>
    import("@/components/admin/SmartStudentImporter").then(
      (m) => m.SmartStudentImporter
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        جاري تجهيز أداة الاستيراد الذكي...
      </div>
    ),
  }
);

const AdminPaymentSettingsPanel = dynamic(
  () =>
    import("@/components/admin/AdminPaymentSettingsPanel").then(
      (m) => m.AdminPaymentSettingsPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        جاري تحميل إعدادات البنوك وطرق الدفع...
      </div>
    ),
  }
);

const AdminBalancesPanel = dynamic(
  () =>
    import("@/components/admin/AdminBalancesPanel").then(
      (m) => m.AdminBalancesPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        جاري تحميل الأرصدة والتدفق المالي...
      </div>
    ),
  }
);

const AdminExpensesPanel = dynamic(
  () =>
    import("@/components/admin/AdminExpensesPanel").then(
      (m) => m.AdminExpensesPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        جاري تحميل سجل المصروفات...
      </div>
    ),
  }
);

const AdminCustodyPanel = dynamic(
  () =>
    import("@/components/admin/AdminCustodyPanel").then(
      (m) => m.AdminCustodyPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        جاري تحميل العُهد المالية...
      </div>
    ),
  }
);

const AdminPayrollPanel = dynamic(
  () =>
    import("@/components/admin/AdminPayrollPanel").then(
      (m) => m.AdminPayrollPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        جاري تحميل مسيرات الرواتب الشهرية...
      </div>
    ),
  }
);

const LeafletMapPicker = dynamic(
  () => import("@/components/LeafletMapPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-500">
        جاري تحميل الخريطة...
      </div>
    ),
  }
);

type ManagerSection =
  | "overview"
  | "requests"
  | "buses"
  | "finance"
  | "payment_settings"
  | "location_changes"
  | "packages"
  | "promos";

type RequestsSubTab = "pending" | "approved" | "rejected" | "importer";
type FinanceSubTab =
  | "financial_overview"
  | "balances"
  | "expenses"
  | "custody"
  | "payroll"
  | "transfers_receipts"
  | "cash_payments"
  | "overdue_ledger";
type CollectionSubTab = "overdue" | "all_students";
type PackagesSubTab = "packages_list" | "site_cms";

const ELECTRONIC_PAYMENT_METHODS: PaymentMethod[] = [
  "bank_transfer",
  "apple_pay",
  "mada",
  "stc_pay",
];

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: "تحويل بنكي",
  apple_pay: "Apple Pay",
  mada: "مدى / فيزا",
  stc_pay: "STC Pay",
  cash_48h: "نقدي (كاش)",
  deferred_end_month: "سداد مؤجل",
};

const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: "شهري",
  term: "فصلي",
  annual: "سنوي",
};

const MANAGER_TABS: Array<{ id: ManagerSection; label: string }> = [
  { id: "overview", label: "النظرة العامة والإحصائيات" },
  { id: "requests", label: "طلبات الاشتراك والاعتماد" },
  { id: "buses", label: "إدارة الحافلات وتوزيع الطلاب" },
  { id: "finance", label: "المالية والحوالات والمتأخرين" },
  { id: "payment_settings", label: "البنوك وطرق الدفع" },
  { id: "location_changes", label: "طلبات تحديث المواقع" },
  { id: "packages", label: "إدارة الباقات والأحياء" },
  { id: "promos", label: "كوبونات الخصم" },
];

const ACCOUNTANT_SUBTABS: Array<{ id: FinanceSubTab; label: string }> = [
  { id: "financial_overview", label: "النظرة المالية العامة" },
  { id: "balances", label: "الأرصدة والتدفق المالي" },
  { id: "expenses", label: "المصروفات" },
  { id: "custody", label: "العُهد المالية" },
  { id: "payroll", label: "مسيرات الرواتب الشهرية" },
  { id: "transfers_receipts", label: "مراجعة الحوالات والإيصالات" },
  { id: "cash_payments", label: "تسجيل دفعات الكاش" },
  { id: "overdue_ledger", label: "كشف المتأخرين والمؤجل" },
];

const PAGE_SIZE = 8;

function toSaudiWhatsAppIntl(phone?: string): string {
  const cleanPhone = (phone || "").replace(/\D/g, "");
  if (!cleanPhone) return "";
  if (cleanPhone.startsWith("05") && cleanPhone.length === 10) {
    return `966${cleanPhone.slice(1)}`;
  }
  return cleanPhone;
}

function getParentPortalUrl(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/parent`;
  }
  return "/parent";
}

function buildMissingFieldsWhatsAppUrl(sub: Subscription): string {
  const intlPhone = toSaudiWhatsAppIntl(sub.primaryPhone);
  const missingList =
    sub.missingFields && sub.missingFields.length > 0
      ? sub.missingFields.map((m) => `• ${m}`).join("\n")
      : "• استكمال بيانات الطالب والعنوان وصورة باب المنزل";
  const studentsList = sub.students.map((s) => s.fullName).join("، ");

  const text = `السلام عليكم ورحمة الله وبركاته
الأخ الكريم / ${sub.parentName}
بخصوص تسجيل أبنائكم (${studentsList}) في منظومة النقل المدرسي لمدارس الإبداع في التطوير (CDS)، نرجو منكم تزويدنا باستكمال النواقص التالية لاعتماد الاشتراك نهائياً:

${missingList}

شاكرين تعاونكم وحرصكم على سلامة أبنائكم.`;

  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(text)}`;
}

function buildTransferReviewWhatsAppUrl(params: {
  phone?: string;
  parentName: string;
  referenceCode: string;
  amount: number;
  approved: boolean;
  rejectionReason?: string;
}): string {
  const intlPhone = toSaudiWhatsAppIntl(params.phone);
  const formattedAmt = params.amount.toLocaleString("en-US");
  const reasonLine = params.rejectionReason?.trim()
    ? `\nسبب الرفض: ${params.rejectionReason.trim()}`
    : "";
  const text = params.approved
    ? `السلام عليكم أ. ${params.parentName}\nتم قبول ومطابقة حوالة قسط النقل المدرسي (المرجع: ${params.referenceCode}) بمبلغ ${formattedAmt} ر.س وتحديث رصيدكم المالي بنجاح.`
    : `السلام عليكم أ. ${params.parentName}\nنعتذر، لم يتم اعتماد إيصال الحوالة (المرجع: ${params.referenceCode}) بمبلغ ${formattedAmt} ر.س لعدم وصول الإشعار أو عدم وضوح الإيصال.${reasonLine}\nيرجى التواصل مع قسم الإدارة أو المحاسبة أو إعادة رفع إيصال واضح عبر بوابة ولي الأمر: ${getParentPortalUrl()}`;
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(text)}`;
}

function buildDay27ReminderWhatsAppUrl(sub: Subscription): string {
  const intlPhone = toSaudiWhatsAppIntl(sub.primaryPhone);
  const remaining = Math.max(0, sub.totalAmount - sub.paidAmount);
  const portalUrl = getParentPortalUrl();
  const text = `السلام عليكم أ. ${sub.parentName}، نذكركم بموعد سداد قسط النقل المدرسي (يوم 27 من الشهر) بقيمة ${remaining.toLocaleString(
    "en-US"
  )} ر.س (رقم الاشتراك: ${sub.referenceCode})، ويمكنكم السداد ومتابعة الكشف المالي عبر بوابة ولي الأمر عبر الرابط:\n${portalUrl}`;
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(text)}`;
}

function AdminDashboardInner() {
  const router = useRouter();
  const {
    isHydrated,
    adminAuth,
    staffCredentials,
    updateStaffCredentials,
    loginStaff,
    logoutAdmin,
    activeAdminRole,
    setActiveAdminRole,
    settings,
    subscriptions,
    packages,
    buses,
    promoCodes,
    addPromoCode,
    togglePromoCodeActive,
    deletePromoCode,
    locationRequests,
    installmentRequests,
    addManualAdminSubscription,
    approveSubscription,
    rejectSubscription,
    restoreSubscription,
    assignStudentBus,
    recordPayment,
    verifyReceiptOnly,
    resolveInstallmentRequest,
    addPackage,
    updatePackage,
    deletePackage,
    addBus,
    resolveLocationChangeRequest,
    importStudentsBulk,
  } = useSchoolBus();

  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [quickLoginOpen, setQuickLoginOpen] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [credModalOpen, setCredModalOpen] = useState(false);
  const [passwordLookupQuery, setPasswordLookupQuery] = useState("");
  const [gmUserDraft, setGmUserDraft] = useState(
    staffCredentials.generalManager.username
  );
  const [gmPassDraft, setGmPassDraft] = useState(
    staffCredentials.generalManager.password
  );
  const [accUserDraft, setAccUserDraft] = useState(
    staffCredentials.accountant.username
  );
  const [accPassDraft, setAccPassDraft] = useState(
    staffCredentials.accountant.password
  );
  const [drvUserDraft, setDrvUserDraft] = useState(
    staffCredentials.driver.username
  );
  const [drvPassDraft, setDrvPassDraft] = useState(
    staffCredentials.driver.password
  );
  const [credSavedNote, setCredSavedNote] = useState("");

  useEffect(() => {
    setGmUserDraft(staffCredentials.generalManager.username);
    setGmPassDraft(staffCredentials.generalManager.password);
    setAccUserDraft(staffCredentials.accountant.username);
    setAccPassDraft(staffCredentials.accountant.password);
    setDrvUserDraft(staffCredentials.driver.username);
    setDrvPassDraft(staffCredentials.driver.password);
  }, [staffCredentials]);

  const isAuthorizedAdmin =
    adminAuth?.role === "general_manager" || adminAuth?.role === "accountant";
  const effectiveRole: AdminRole =
    adminAuth?.role === "accountant" ? "accountant" : activeAdminRole;

  const [viewMode, setViewMode] = useState<
    "general_manager" | "accountant" | "collection"
  >(effectiveRole === "accountant" ? "accountant" : "general_manager");
  const [collectionSubTab, setCollectionSubTab] =
    useState<CollectionSubTab>("overdue");
  const [collectionPage, setCollectionPage] = useState(1);

  const [activeSection, setActiveSection] = useState<ManagerSection>(
    effectiveRole === "accountant" ? "finance" : "overview"
  );
  const [requestsSubTab, setRequestsSubTab] = useState<RequestsSubTab>("pending");
  const [financeSubTab, setFinanceSubTab] =
    useState<FinanceSubTab>("financial_overview");
  const [packagesSubTab, setPackagesSubTab] =
    useState<PackagesSubTab>("packages_list");

  const [mobileScreen, setMobileScreen] = useState<"menu" | "detail">("menu");

  const [requestsPage, setRequestsPage] = useState(1);
  const [financePage, setFinancePage] = useState(1);

  useEffect(() => {
    setRequestsPage(1);
    setFinancePage(1);
    setCollectionPage(1);
  }, [searchQuery, activeSection, requestsSubTab, financeSubTab, collectionSubTab]);

  useEffect(() => {
    if (effectiveRole === "accountant") {
      setActiveSection("finance");
      setViewMode("accountant");
    }
  }, [effectiveRole]);

  const handleSelectSection = (tabId: ManagerSection) => {
    setActiveSection(tabId);
    setMobileScreen("detail");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleAdminLogout = () => {
    logoutAdmin();
    router.push("/");
  };

  const [waModalSub, setWaModalSub] = useState<Subscription | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const [busDraftByStudent, setBusDraftByStudent] = useState<
    Record<string, string>
  >({});
  const [rejectionReasons, setRejectionReasons] = useState<
    Record<string, string>
  >({});
  const [transferRejectionReasons, setTransferRejectionReasons] = useState<
    Record<string, string>
  >({});
  const [rejectedReceiptIds, setRejectedReceiptIds] = useState<
    Record<string, boolean>
  >({});
  const [cashAmounts, setCashAmounts] = useState<Record<string, string>>({});
  const [cashDates, setCashDates] = useState<Record<string, string>>({});
  const [cashNotes, setCashNotes] = useState<Record<string, string>>({});

  // Manual Subscription Modal State
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manParentName, setManParentName] = useState("");
  const [manPrimaryPhone, setManPrimaryPhone] = useState("");
  const [manEmergencyPhone, setManEmergencyPhone] = useState("");
  const [manNeighborhood, setManNeighborhood] = useState(NAJRAN_NEIGHBORHOODS[0]);
  const [manLat, setManLat] = useState(17.532962);
  const [manLng, setManLng] = useState(44.213658);
  const [manPackageId, setManPackageId] = useState(packages[0]?.id ?? "");
  const [manBillingCycle, setManBillingCycle] = useState<BillingCycle>("term");
  const [manPaymentMethod, setManPaymentMethod] =
    useState<PaymentMethod>("cash_48h");
  const [manPaidAmount, setManPaidAmount] = useState("0");
  const [manBusId, setManBusId] = useState(buses[0]?.id ?? "");
  const [manStudents, setManStudents] = useState<
    Array<{ fullName: string; grade: string; gender: "ذكر" | "أنثى" }>
  >([{ fullName: "", grade: SCHOOL_GRADES[0], gender: "ذكر" }]);
  const [manFormError, setManFormError] = useState("");

  // Package editor state
  const [editingPkg, setEditingPkg] = useState<PackageTier | null>(null);
  const [pkgFormOpen, setPkgFormOpen] = useState(false);
  const [pkgName, setPkgName] = useState("");
  const [pkgTagline, setPkgTagline] = useState("");
  const [pkgDirection, setPkgDirection] =
    useState<TripDirection>("round_trip");
  const [pkgMonthly, setPkgMonthly] = useState("550");
  const [pkgTerm, setPkgTerm] = useState("1550");
  const [pkgAnnual, setPkgAnnual] = useState("4400");
  const [pkgDiscount, setPkgDiscount] = useState("15");
  const [pkgNeighborhoods, setPkgNeighborhoods] = useState(
    "حي الفهد، حي الفيصلية، حي الضباط"
  );
  const [pkgFeatures, setPkgFeatures] = useState(
    "نقل منتظم ذهاباً وإياباً\nتوثيق باب المنزل بالخريطة\nإبلاغ فوري عن الغياب"
  );

  // Add bus form state
  const [newBusNum, setNewBusNum] = useState("");
  const [newDriverName, setNewDriverName] = useState("");
  const [newDriverPhone, setNewDriverPhone] = useState("");
  const [newPlate, setNewPlate] = useState("");
  const [newZone, setNewZone] = useState("");
  const [newCap, setNewCap] = useState("25");

  // Promo Code Creation Form State
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoDiscountInput, setPromoDiscountInput] = useState("10");
  const [promoDurationType, setPromoDurationType] = useState<
    "permanent" | "limited"
  >("permanent");
  const [promoExpiresInput, setPromoExpiresInput] = useState("2026-12-31");
  const [promoLimitType, setPromoLimitType] = useState<
    "unlimited" | "limited"
  >("limited");
  const [promoMaxUsesInput, setPromoMaxUsesInput] = useState("10");
  const [promoFormFeedback, setPromoFormFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [expandedPromoId, setExpandedPromoId] = useState<string | null>(null);

  const q = searchQuery.trim();

  const metrics = useMemo(() => {
    const busById = new Map(buses.map((b) => [b.id, b]));
    const normalizedQ = normalizeArabicText(q);
    const busQueryMatch = normalizedQ.match(/^(?:باص|حافله)\s*0*(\d+)$/);
    const matchesSub = (sub: Subscription) => {
      if (!normalizedQ) return true;
      if (busQueryMatch) {
        const wantedNum = busQueryMatch[1];
        return sub.students.some((st) => {
          const bus = st.busId ? busById.get(st.busId) : undefined;
          if (!bus) return false;
          const busDigits = normalizeArabicText(bus.busNumber).match(/\d+/g);
          return busDigits
            ? busDigits.some((d) => String(Number(d)) === wantedNum)
            : false;
        });
      }
      const studentFields = sub.students.flatMap((st) => {
        const assignedBus = st.busId ? busById.get(st.busId) : undefined;
        return [
          st.fullName,
          st.grade,
          assignedBus?.busNumber,
          assignedBus?.driverName,
          assignedBus?.plateNumber,
        ];
      });
      return matchesSearchTokens(q, [
        sub.parentName,
        sub.primaryPhone,
        sub.emergencyPhone,
        sub.referenceCode,
        sub.neighborhood,
        sub.username,
        sub.promoCode,
        ...studentFields,
      ]);
    };

    const approvedSubs = subscriptions.filter((s) => s.status === "approved");
    const pendingSubs = subscriptions.filter(
      (s) => s.status === "pending_review"
    );
    const rejectedSubs = subscriptions.filter((s) => s.status === "rejected");
    const nonRejectedSubs = subscriptions.filter((s) => s.status !== "rejected");

    const totalApprovedStudents = approvedSubs.reduce(
      (sum, s) => sum + s.students.length,
      0
    );
    const activeBusesCount = buses.filter((b) => b.active).length;

    const totalExpected = nonRejectedSubs.reduce(
      (sum, s) => sum + s.totalAmount,
      0
    );
    const totalPaid = nonRejectedSubs.reduce((sum, s) => sum + s.paidAmount, 0);
    const totalRemaining = nonRejectedSubs.reduce(
      (sum, s) => sum + Math.max(0, s.totalAmount - s.paidAmount),
      0
    );

    const overdueOrRemainingSubs = nonRejectedSubs.filter(
      (s) =>
        Math.max(0, s.totalAmount - s.paidAmount) > 0 ||
        s.paymentMethod === "deferred_end_month" ||
        Boolean(s.deferredDate)
    );

    const pendingLocations = locationRequests.filter(
      (r) => r.status === "pending"
    );
    const pendingInstallments = installmentRequests.filter(
      (r) => r.status === "pending"
    );
    const pendingBankTransfersCount =
      subscriptions.filter(
        (s) =>
          ELECTRONIC_PAYMENT_METHODS.includes(s.paymentMethod) &&
          !s.receiptVerified &&
          s.status !== "rejected"
      ).length + pendingInstallments.length;

    return {
      approvedSubs,
      pendingSubs,
      rejectedSubs,
      nonRejectedSubs,
      overdueOrRemainingSubs,
      filteredAllMatches: subscriptions.filter(matchesSub),
      filteredPending: pendingSubs.filter(matchesSub),
      filteredApproved: approvedSubs.filter(matchesSub),
      filteredRejected: rejectedSubs.filter(matchesSub),
      filteredNonRejected: nonRejectedSubs.filter(matchesSub),
      filteredOverdue: overdueOrRemainingSubs.filter(matchesSub),
      totalApprovedStudents,
      activeBusesCount,
      totalExpected,
      totalPaid,
      totalRemaining,
      pendingLocations,
      pendingInstallments,
      pendingBankTransfersCount,
    };
  }, [subscriptions, buses, locationRequests, installmentRequests, q]);

  const passwordLookupMatches = useMemo(() => {
    const pq = passwordLookupQuery.trim();
    if (!pq) return [];
    return subscriptions
      .filter((s) =>
        matchesSearchTokens(pq, [
          s.parentName,
          s.primaryPhone,
          s.referenceCode,
          s.username,
        ])
      )
      .slice(0, 5);
  }, [subscriptions, passwordLookupQuery]);

  const todayISO = useMemo(() => getRiyadhDateISO(), []);
  const next27thISO = useMemo(() => getNext27thRiyadhISO(), []);
  const is27thToday = todayISO.endsWith("-27");

  const openManualModal = () => {
    setManFormError("");
    setManParentName("");
    setManPrimaryPhone("");
    setManEmergencyPhone("");
    setManNeighborhood(NAJRAN_NEIGHBORHOODS[0]);
    setManLat(17.532962);
    setManLng(44.213658);
    setManPackageId(packages[0]?.id ?? "");
    setManBillingCycle("term");
    setManPaymentMethod("cash_48h");
    setManPaidAmount("0");
    setManBusId(buses[0]?.id ?? "");
    setManStudents([{ fullName: "", grade: SCHOOL_GRADES[0], gender: "ذكر" }]);
    setManualModalOpen(true);
  };

  const handleSaveManualSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    setManFormError("");
    if (!sanitizeText(manParentName, 120)) {
      setManFormError("يرجى كتابة اسم ولي الأمر.");
      return;
    }
    if (!isValidSaudiPhone(manPrimaryPhone)) {
      setManFormError("يرجى إدخال رقم جوال سعودي صحيح (05XXXXXXXX).");
      return;
    }
    if (manStudents.some((s) => !sanitizeText(s.fullName, 120))) {
      setManFormError("يرجى كتابة اسم كل طالب.");
      return;
    }

    const created = addManualAdminSubscription({
      parentName: sanitizeText(manParentName, 120),
      primaryPhone: normalizeSaudiPhone(manPrimaryPhone),
      emergencyPhone: manEmergencyPhone.trim()
        ? normalizeSaudiPhone(manEmergencyPhone)
        : "",
      neighborhood: manNeighborhood,
      lat: manLat,
      lng: manLng,
      packageId: manPackageId || packages[0]?.id || "pkg-north-round",
      billingCycle: manBillingCycle,
      paymentMethod: manPaymentMethod,
      paidAmount: Number(manPaidAmount) || 0,
      busId: manBusId || buses[0]?.id,
      students: manStudents,
    });

    setManualModalOpen(false);
    setRequestsSubTab("approved");
    setWaModalSub(created);
  };

  const openCreatePackage = () => {
    setEditingPkg(null);
    setPkgName("");
    setPkgTagline("");
    setPkgDirection("round_trip");
    setPkgMonthly("550");
    setPkgTerm("1550");
    setPkgAnnual("4400");
    setPkgDiscount("15");
    setPkgNeighborhoods("حي الفهد، حي الفيصلية، حي الضباط");
    setPkgFeatures(
      "نقل منتظم ذهاباً وإياباً\nتوثيق باب المنزل بالخريطة\nإبلاغ فوري عن الغياب"
    );
    setPkgFormOpen(true);
  };

  const openEditPackage = (pkg: PackageTier) => {
    setEditingPkg(pkg);
    setPkgName(pkg.name);
    setPkgTagline(pkg.tagline);
    setPkgDirection(pkg.tripDirection);
    setPkgMonthly(String(pkg.monthlyPrice));
    setPkgTerm(String(pkg.termPrice));
    setPkgAnnual(String(pkg.annualPrice));
    setPkgDiscount(String(pkg.siblingDiscountPercent));
    setPkgNeighborhoods(pkg.neighborhoods.join("، "));
    setPkgFeatures(pkg.features.join("\n"));
    setPkgFormOpen(true);
  };

  const handleSavePackage = (e: React.FormEvent) => {
    e.preventDefault();
    const neighborhoodsList = pkgNeighborhoods
      .split(/[،,]/)
      .map((s) => sanitizeText(s, 60))
      .filter(Boolean);
    const featuresList = pkgFeatures
      .split("\n")
      .map((s) => sanitizeText(s, 140))
      .filter(Boolean);

    const payload = {
      name: sanitizeText(pkgName, 100),
      tagline: sanitizeText(pkgTagline, 200),
      tripDirection: pkgDirection,
      monthlyPrice: Number(pkgMonthly) || 0,
      termPrice: Number(pkgTerm) || 0,
      annualPrice: Number(pkgAnnual) || 0,
      siblingDiscountPercent: Number(pkgDiscount) || 0,
      neighborhoods: neighborhoodsList,
      features: featuresList,
      badgeText: editingPkg?.badgeText || "باقة معتمدة",
      active: true,
    };

    if (editingPkg) {
      updatePackage({ ...editingPkg, ...payload });
    } else {
      addPackage(payload);
    }
    setPkgFormOpen(false);
  };

  const handleApproveRequest = (sub: Subscription) => {
    const approved = approveSubscription(sub.id, busDraftByStudent);
    if (approved) {
      setWaModalSub(approved);
    }
  };

  const handleCreatePromoCode = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoFormFeedback(null);
    const res = addPromoCode({
      code: promoCodeInput,
      discountPercent: Number(promoDiscountInput) || 0,
      expiresAt:
        promoDurationType === "limited" ? promoExpiresInput : undefined,
      maxUses:
        promoLimitType === "limited"
          ? Math.max(1, Number(promoMaxUsesInput) || 1)
          : undefined,
    });
    if (!res.ok) {
      setPromoFormFeedback({
        type: "error",
        text: res.error || "تعذر إنشاء الكوبون.",
      });
      return;
    }
    setPromoCodeInput("");
    setPromoFormFeedback({
      type: "success",
      text: "تم إنشاء كوبون الخصم وتفعيله بنجاح في صفحة الاشتراك.",
    });
    setTimeout(() => setPromoFormFeedback(null), 3500);
  };

  const handlePrintAllStudents = (
    rows: Array<{
      id: string;
      studentName: string;
      parentName: string;
      parentPhone: string;
      cycle: string;
      total: number;
      paid: number;
      remaining: number;
    }>
  ) => {
    const totalSum = rows.reduce((s, r) => s + r.total, 0);
    const paidSum = rows.reduce((s, r) => s + r.paid, 0);
    const remSum = rows.reduce((s, r) => s + r.remaining, 0);

    const rowsHtml = rows
      .map(
        (r) => `
        <tr>
          <td style="font-weight:bold">${r.studentName}</td>
          <td>${r.parentName}</td>
          <td dir="ltr" style="text-align:right">${r.parentPhone}</td>
          <td>${r.cycle}</td>
          <td>${r.total.toLocaleString("en-US")} ر.س</td>
          <td style="color:#1B5DA6;font-weight:bold">${r.paid.toLocaleString("en-US")} ر.س</td>
          <td style="color:#E85D2A;font-weight:bold">${r.remaining.toLocaleString("en-US")} ر.س</td>
        </tr>`
      )
      .join("");

    const printWindow = window.open("", "_blank", "width=1100,height=780");
    if (!printWindow) return;

    printWindow.document.write(`
      <!doctype html>
      <html lang="ar" dir="rtl">
        <head>
          <meta charset="utf-8" />
          <title>كشف جميع الطلاب والاشتراكات</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; direction: rtl; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1B5DA6; padding-bottom: 14px; margin-bottom: 18px; }
            .header h1 { margin: 0; font-size: 20px; color: #1B5DA6; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th, td { border: 1px solid #CBD5E1; padding: 7px 8px; text-align: right; }
            th { background: #F1F5F9; font-weight: bold; }
            .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 18px; }
            .box { border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; background: #F8FAFC; text-align: center; font-size: 12px; }
            .box strong { display: block; font-size: 15px; margin-top: 4px; }
            .footer { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12px; border-top: 1px solid #CBD5E1; padding-top: 16px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>${settings.schoolName}</h1>
              <p>${settings.address ?? ""} | الإدارة: ${settings.fleetSupervisorPhone} | المحاسبة: ${settings.accountingPhone}</p>
            </div>
            <div style="text-align:left">
              <strong>كشف جميع الطلاب والاشتراكات</strong>
              <p>العدد الإجمالي: ${rows.length} طالب</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>اسم الطالب</th>
                <th>اسم ولي الأمر</th>
                <th>رقم هاتف ولي الأمر</th>
                <th>نوع الاشتراك</th>
                <th>قيمة الاشتراك</th>
                <th>المدفوع</th>
                <th>المتبقي</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || `<tr><td colspan="7" style="text-align:center">لا توجد بيانات مسجلة.</td></tr>`}
            </tbody>
          </table>

          <div class="summary">
            <div class="box">إجمالي العقود<strong>${totalSum.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إجمالي المدفوع<strong style="color:#1B5DA6">${paidSum.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إجمالي المتبقي<strong style="color:#E85D2A">${remSum.toLocaleString("en-US")} ر.س</strong></div>
          </div>

          <div class="footer">
            <div>توقيع المحاسب: ______________________</div>
            <div>اعتماد المدير العام: ______________________</div>
            <div>تاريخ الطباعة: ${todayISO}</div>
          </div>
          <script>window.onload = function(){ window.print(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  // Strict Route Protection
  if (!isAuthorizedAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <PortalLoginModal
          open={quickLoginOpen}
          onClose={() => setQuickLoginOpen(false)}
          defaultPortal="admin"
          lockedPortal
          redirectOnSuccess={false}
        />

        {!quickLoginOpen ? (
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1B5DA6]">
              <Lock className="h-4 w-4" />
              <span>بوابة محمية للإدارة والمحاسبة</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#111827]">
              تسجيل دخول الإدارة والمحاسبة
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              لا يمكن عرض البيانات الإدارية والمالية إلا بعد تسجيل الدخول باسم المستخدم وكلمة المرور المعتمدة للمدير العام أو المحاسب.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setLoginErr("");
                const s = loginStaff(
                  "admin",
                  sanitizeText(loginUser, 80),
                  loginPass
                );
                if (!s) {
                  setLoginErr("اسم المستخدم أو كلمة المرور غير صحيحة.");
                }
              }}
              className="mt-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم المستخدم
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="أدخل اسم المستخدم"
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••"
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  required
                />
              </div>

              {loginErr && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {loginErr}
                </p>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1B5DA6] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#111827]"
              >
                <span>تسجيل الدخول</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </form>
          </div>
        ) : (
          <div className="min-h-[55vh]" />
        )}
      </div>
    );
  }

  const pagedPending = metrics.filteredPending.slice(
    (requestsPage - 1) * PAGE_SIZE,
    requestsPage * PAGE_SIZE
  );
  const pagedApproved = metrics.filteredApproved.slice(
    (requestsPage - 1) * PAGE_SIZE,
    requestsPage * PAGE_SIZE
  );
  const pagedRejected = metrics.filteredRejected.slice(
    (requestsPage - 1) * PAGE_SIZE,
    requestsPage * PAGE_SIZE
  );
  const pagedFinancial = metrics.filteredNonRejected.slice(
    (financePage - 1) * PAGE_SIZE,
    financePage * PAGE_SIZE
  );

  const sidebarItems =
    effectiveRole === "general_manager"
      ? MANAGER_TABS.map((t) => {
          let badgeCount = 0;
          if (t.id === "requests") badgeCount = metrics.pendingSubs.length;
          if (t.id === "finance")
            badgeCount = metrics.pendingBankTransfersCount;
          if (t.id === "location_changes")
            badgeCount = metrics.pendingLocations.length;
          if (t.id === "promos")
            badgeCount = promoCodes.filter((p) => p.active).length;
          return { key: t.id, label: t.label, badgeCount };
        })
      : ACCOUNTANT_SUBTABS.map((t) => ({
          key: t.id,
          label: t.label,
          badgeCount:
            t.id === "transfers_receipts"
              ? metrics.pendingBankTransfersCount
              : 0,
        }));

  const isSidebarItemActive = (key: string) =>
    effectiveRole === "general_manager"
      ? activeSection === key
      : financeSubTab === key;

  const handleSidebarClick = (key: string) => {
    if (effectiveRole === "general_manager") {
      handleSelectSection(key as ManagerSection);
    } else {
      setActiveSection("finance");
      setFinanceSubTab(key as FinanceSubTab);
      setMobileScreen("detail");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Role Switcher & Title Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div>
          <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#1B5DA6]">
            {viewMode === "collection"
              ? "بوابة التحصيل والمتابعة — CDS"
              : effectiveRole === "accountant"
              ? "صلاحية المحاسب المالي — CDS"
              : "صلاحية المدير العام الشاملة — CDS"}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-[#0A192F] sm:text-3xl">
            لوحة الإدارة والمحاسبة
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {adminAuth?.role === "general_manager" && (
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-xs">
              {(
                [
                  { id: "general_manager", label: "مدير عام" },
                  { id: "accountant", label: "محاسب" },
                  { id: "collection", label: "التحصيل" },
                ] as const
              ).map((item) => {
                const active = viewMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setViewMode(item.id);
                      if (
                        item.id === "general_manager" ||
                        item.id === "accountant"
                      ) {
                        setActiveAdminRole(item.id);
                      }
                    }}
                    className={`relative rounded-full px-5 py-2 text-xs font-semibold transition-colors ${
                      active ? "text-white" : "text-slate-600 hover:text-[#0A192F]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-role-pill"
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-[#1B5DA6]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {effectiveRole === "general_manager" && (
            <button
              type="button"
              onClick={openManualModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-4 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>تسجيل اشتراك يدوي</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setViewMode("general_manager");
              setActiveAdminRole("general_manager");
              setActiveSection("packages");
              setPackagesSubTab("site_cms");
              setMobileScreen("detail");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5DA6] bg-[#EFF6FF] px-3.5 py-2 text-xs font-bold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>تعديل الرئيسية والصور</span>
          </button>

          <button
            type="button"
            onClick={() => setCredModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#E85D2A]" />
            <span>بيانات الدخول</span>
          </button>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* 27th Reminder Banner if today is the 27th */}
      {is27thToday && metrics.overdueOrRemainingSubs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E85D2A]/40 bg-[#FFF3EE] px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-xs font-bold text-[#111827]">
            <CalendarClock className="h-4 w-4 shrink-0 text-[#E85D2A]" />
            <span>
              اليوم هو 27 من الشهر (موعد سداد الأقساط) — يوجد (
              {metrics.overdueOrRemainingSubs.length}) مشترك عليهم رصيد متبقٍ أو سداد مؤجل.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveSection("finance");
              setFinanceSubTab("overdue_ledger");
              setMobileScreen("detail");
            }}
            className="rounded-full bg-[#E85D2A] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#D14B1A]"
          >
            فتح كشف المتأخرين والواتساب
          </button>
        </div>
      )}

      {/* Global Fast Search Bar */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setRequestsPage(1);
              setFinancePage(1);
              setCollectionPage(1);
            }}
            placeholder="ابحث سريعاً باسم الطالب، اسم ولي الأمر، رقم الجوال، الحي، رقم الحافلة، الكوبون، أو المرجع..."
            className="w-full rounded-full border border-slate-200 bg-white py-3 pr-11 pl-24 text-xs sm:text-sm text-[#111827] shadow-xs focus:border-[#1B5DA6] focus:outline-none"
          />
          {searchQuery && (
            <div className="absolute left-3.5 top-1/2 flex -translate-y-1/2 items-center gap-2">
              <span className="hidden sm:inline rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6] tabular-nums">
                {metrics.filteredAllMatches.length} نتيجة
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setRequestsPage(1);
                  setFinancePage(1);
                  setCollectionPage(1);
                }}
                className="rounded-full p-1 text-slate-400 hover:text-slate-700"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Instant Cross-Tab Search Results when on Overview */}
        {q &&
          activeSection === "overview" &&
          effectiveRole === "general_manager" &&
          viewMode !== "collection" && (
            <div className="rounded-2xl border border-[#1B5DA6]/30 bg-white p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <h3 className="text-sm font-bold text-[#0A192F]">
                  نتائج البحث الفوري لـ «{searchQuery.trim()}» (
                  {metrics.filteredAllMatches.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-bold text-[#1B5DA6] hover:underline"
                >
                  مسح البحث
                </button>
              </div>

              {metrics.filteredAllMatches.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  لا توجد نتائج مطابقة لهذا البحث في السجلات.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {metrics.filteredAllMatches.slice(0, 8).map((sub) => {
                    const assignedBusNames = sub.students
                      .map((st) => buses.find((b) => b.id === st.busId)?.busNumber)
                      .filter(Boolean)
                      .join("، ");
                    return (
                      <div
                        key={sub.id}
                        className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-0.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#0A192F]">
                              {sub.parentName}
                            </span>
                            <span className="rounded-full bg-[#F4F5F7] px-2 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums">
                              {sub.referenceCode}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                sub.status === "approved"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : sub.status === "pending_review"
                                  ? "bg-[#FFF3EE] text-[#E85D2A]"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {sub.status === "approved"
                                ? "مقبول"
                                : sub.status === "pending_review"
                                ? "قيد الاعتماد"
                                : "مرفوض"}
                            </span>
                          </div>
                          <p className="text-slate-600">
                            الأبناء:{" "}
                            {sub.students.map((st) => st.fullName).join("، ")}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {sub.neighborhood} • جوال: {sub.primaryPhone}
                            {assignedBusNames ? ` • ${assignedBusNames}` : ""}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSection("requests");
                              setRequestsSubTab(
                                sub.status === "approved"
                                  ? "approved"
                                  : sub.status === "rejected"
                                  ? "rejected"
                                  : "pending"
                              );
                              setMobileScreen("detail");
                            }}
                            className="rounded-full border border-[#1B5DA6] px-3 py-1.5 text-[11px] font-bold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
                          >
                            فتح في الطلبات
                          </button>
                          {sub.status !== "rejected" && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSection("finance");
                                setFinanceSubTab("financial_overview");
                                setMobileScreen("detail");
                              }}
                              className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#1B5DA6]"
                            >
                              المالية
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
      </div>

      {/* Collection Portal (التحصيل) for General Manager */}
      {viewMode === "collection" && adminAuth?.role === "general_manager" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setCollectionSubTab("overdue");
                setCollectionPage(1);
              }}
              className={`rounded-full px-5 py-2 text-xs font-bold transition-colors ${
                collectionSubTab === "overdue"
                  ? "bg-[#1B5DA6] text-white"
                  : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
              }`}
            >
              كشف المتأخرين والمؤجل ({metrics.filteredOverdue.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setCollectionSubTab("all_students");
                setCollectionPage(1);
              }}
              className={`rounded-full px-5 py-2 text-xs font-bold transition-colors ${
                collectionSubTab === "all_students"
                  ? "bg-[#1B5DA6] text-white"
                  : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
              }`}
            >
              كشف جميع الطلاب والاشتراكات
            </button>
          </div>

          {collectionSubTab === "overdue" && (
            <div className="space-y-3">
              {metrics.filteredOverdue.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  لا توجد اشتراكات متأخرة أو مؤجلة السداد حالياً.
                </div>
              ) : (
                metrics.filteredOverdue.map((sub) => {
                  const remaining = Math.max(0, sub.totalAmount - sub.paidAmount);
                  return (
                    <div
                      key={sub.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-[#0A192F]">
                          {sub.parentName}
                        </h3>
                        <p className="text-xs text-slate-600 tabular-nums">
                          موعد الاستحقاق: {sub.deferredDate || sub.nextInstallmentDate} • جوال:{" "}
                          {sub.primaryPhone}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-base font-bold text-[#E85D2A] tabular-nums">
                          {remaining.toLocaleString("en-US")} ر.س
                        </span>
                        {remaining > 0 && (
                          <a
                            href={buildDay27ReminderWhatsAppUrl(sub)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5DA6] px-4 py-2 text-xs font-semibold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>تذكير واتساب (يوم 27)</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {collectionSubTab === "all_students" &&
            (() => {
              const allRows = metrics.filteredNonRejected.flatMap((sub) => {
                const rem = Math.max(0, sub.totalAmount - sub.paidAmount);
                return sub.students.map((st) => ({
                  id: `${sub.id}-${st.id}`,
                  studentName: st.fullName,
                  parentName: sub.parentName,
                  parentPhone: sub.primaryPhone,
                  cycle:
                    BILLING_CYCLE_LABELS[sub.billingCycle] || sub.billingCycle,
                  total: sub.totalAmount,
                  paid: sub.paidAmount,
                  remaining: rem,
                }));
              });
              const pagedRows = allRows.slice(
                (collectionPage - 1) * PAGE_SIZE,
                collectionPage * PAGE_SIZE
              );
              return (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <h2 className="text-base font-bold text-[#0A192F]">
                      كشف جميع الطلاب والاشتراكات ({allRows.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => handlePrintAllStudents(allRows)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B5DA6]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>طباعة الكشف بالكامل</span>
                    </button>
                  </div>

                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {pagedRows.map((row) => (
                      <div
                        key={row.id}
                        className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-[#0A192F]">
                              {row.studentName}
                            </p>
                            <p className="text-xs text-slate-600">
                              {row.parentName} •{" "}
                              <span dir="ltr" className="tabular-nums">
                                {row.parentPhone}
                              </span>
                            </p>
                          </div>
                          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6]">
                            {row.cycle}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 rounded-xl border border-slate-200 bg-white text-center">
                          <div className="p-2">
                            <p className="text-[10px] text-slate-500">القيمة</p>
                            <p className="text-xs font-bold tabular-nums">
                              {row.total.toLocaleString("en-US")}
                            </p>
                          </div>
                          <div className="p-2">
                            <p className="text-[10px] text-slate-500">المدفوع</p>
                            <p className="text-xs font-bold text-[#1B5DA6] tabular-nums">
                              {row.paid.toLocaleString("en-US")}
                            </p>
                          </div>
                          <div className="p-2">
                            <p className="text-[10px] text-slate-500">المتبقي</p>
                            <p className="text-xs font-bold text-[#E85D2A] tabular-nums">
                              {row.remaining.toLocaleString("en-US")}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-3 font-semibold">اسم الطالب</th>
                          <th className="py-3 font-semibold">ولي الأمر</th>
                          <th className="py-3 font-semibold">رقم هاتف ولي الأمر</th>
                          <th className="py-3 font-semibold">نوع الاشتراك</th>
                          <th className="py-3 font-semibold">قيمة الاشتراك</th>
                          <th className="py-3 font-semibold">المدفوع</th>
                          <th className="py-3 font-semibold">المتبقي</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedRows.map((row) => (
                          <tr key={row.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 font-bold text-[#0A192F]">
                              {row.studentName}
                            </td>
                            <td className="py-3 text-slate-700">
                              {row.parentName}
                            </td>
                            <td
                              dir="ltr"
                              className="py-3 text-right tabular-nums text-slate-600"
                            >
                              {row.parentPhone}
                            </td>
                            <td className="py-3">
                              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6]">
                                {row.cycle}
                              </span>
                            </td>
                            <td className="py-3 tabular-nums">
                              {row.total.toLocaleString("en-US")} ر.س
                            </td>
                            <td className="py-3 font-bold text-[#1B5DA6] tabular-nums">
                              {row.paid.toLocaleString("en-US")} ر.س
                            </td>
                            <td className="py-3 font-bold text-[#E85D2A] tabular-nums">
                              {row.remaining.toLocaleString("en-US")} ر.س
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <PaginationBar
                    currentPage={collectionPage}
                    totalItems={allRows.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setCollectionPage}
                  />
                </div>
              );
            })()}
        </div>
      ) : (
        /* Main Split: Mobile Master-Detail + Desktop Sidebar */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Mobile Directory Menu */}
          <div
            className={`lg:hidden ${
              mobileScreen === "menu" ? "block" : "hidden"
            } space-y-3`}
          >
            <p className="text-xs font-bold text-slate-500">
              اختر القسم لفتحه مباشرة:
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSidebarClick(item.key)}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-4 text-right shadow-xs transition-colors hover:border-[#1B5DA6]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1B5DA6]" />
                    <span className="text-sm font-bold text-[#111827]">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.badgeCount > 0 && (
                      <span className="rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[11px] font-bold text-[#E85D2A] tabular-nums">
                        {item.badgeCount}
                      </span>
                    )}
                    <ChevronLeft className="h-4 w-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <nav className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {sidebarItems.map((item) => {
                const active = isSidebarItemActive(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSidebarClick(item.key)}
                    className={`relative flex w-full items-center justify-between px-4 py-3.5 text-right text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#F8FAFC] text-[#1B5DA6]"
                        : "bg-white text-slate-700 hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-sidebar-indicator"
                        className="absolute inset-y-0 right-0 w-1.5 bg-[#E85D2A]"
                      />
                    )}
                    <span>{item.label}</span>
                    {item.badgeCount > 0 && (
                      <span className="rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[11px] font-bold text-[#E85D2A] tabular-nums">
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Active Section Panel */}
          <section
            className={`lg:col-span-9 space-y-6 ${
              mobileScreen === "detail" ? "block" : "hidden lg:block"
            }`}
          >
            {/* Mobile Top Switcher Bar */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs lg:hidden">
              <button
                type="button"
                onClick={() => setMobileScreen("menu")}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F4F5F7] px-3.5 py-2 text-xs font-bold text-[#111827]"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>الأقسام</span>
              </button>

              <select
                value={
                  effectiveRole === "general_manager"
                    ? activeSection
                    : financeSubTab
                }
                onChange={(e) => handleSidebarClick(e.target.value)}
                className="w-full rounded-full border border-slate-200 bg-[#F4F5F7] px-3.5 py-2 text-xs font-bold text-[#1B5DA6] focus:outline-none"
              >
                {sidebarItems.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 1. OVERVIEW */}
            {activeSection === "overview" &&
              effectiveRole === "general_manager" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:grid-cols-4 md:divide-y-0 md:divide-x md:divide-x-reverse">
                    <div className="p-5">
                      <p className="text-xs text-slate-500">الاشتراكات النشطة</p>
                      <p className="mt-1.5 text-2xl font-bold text-[#0A192F] tabular-nums">
                        {metrics.approvedSubs.length}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">إجمالي الطلاب المشتركين</p>
                      <p className="mt-1.5 text-2xl font-bold text-[#0A192F] tabular-nums">
                        {metrics.totalApprovedStudents}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">طلبات قيد الاعتماد</p>
                      <p className="mt-1.5 text-2xl font-bold text-[#E85D2A] tabular-nums">
                        {metrics.pendingSubs.length}
                      </p>
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-slate-500">الحافلات العاملة</p>
                      <p className="mt-1.5 text-2xl font-bold text-[#1B5DA6] tabular-nums">
                        {metrics.activeBusesCount}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                    <h2 className="border-b border-slate-200 pb-3 text-base font-bold text-[#0A192F]">
                      مؤشر استيعاب الحافلات المباشر
                    </h2>
                    {buses.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        لم تتم إضافة حافلات بعد. انتقل إلى «إدارة الحافلات وتوزيع الطلاب» لإضافة أسطول المدرسة.
                      </p>
                    ) : (
                      <div className="mt-4 divide-y divide-slate-200">
                        {buses.map((bus) => {
                          const count = metrics.approvedSubs.reduce(
                            (acc, sub) =>
                              acc +
                              sub.students.filter((st) => st.busId === bus.id)
                                .length,
                            0
                          );
                          const pct = Math.min(
                            100,
                            Math.round((count / bus.maxCapacity) * 100)
                          );
                          const isFull = count >= bus.maxCapacity;
                          return (
                            <div
                              key={bus.id}
                              className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-bold text-[#0A192F]">
                                    {bus.busNumber} — {bus.driverName}
                                  </p>
                                  {isFull && (
                                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-700">
                                      ممتلئ
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500">
                                  {bus.routeZone}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 sm:w-64">
                                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={`h-full transition-all ${
                                      isFull ? "bg-red-600" : "bg-[#1B5DA6]"
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span
                                  className={`text-xs font-bold tabular-nums ${
                                    isFull ? "text-red-700" : "text-[#0A192F]"
                                  }`}
                                >
                                  {count}/{bus.maxCapacity}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

            {/* 2. REQUESTS, APPROVALS, REJECTED & SMART IMPORTER */}
            {activeSection === "requests" &&
              effectiveRole === "general_manager" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          {
                            id: "pending",
                            label: `قيد الاعتماد (${metrics.filteredPending.length})`,
                          },
                          {
                            id: "approved",
                            label: `المشتركين المقبولين (${metrics.filteredApproved.length})`,
                          },
                          {
                            id: "rejected",
                            label: `المرفوضة (${metrics.filteredRejected.length})`,
                          },
                          {
                            id: "importer",
                            label: "استيراد Excel / CSV الذكي",
                          },
                        ] as Array<{ id: RequestsSubTab; label: string }>
                      ).map((st) => {
                        const active = requestsSubTab === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setRequestsSubTab(st.id)}
                            className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                              active
                                ? "bg-[#1B5DA6] text-white"
                                : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={openManualModal}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-4 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>تسجيل اشتراك يدوي</span>
                    </button>
                  </div>

                  {requestsSubTab === "importer" && (
                    <SmartStudentImporter onImportValidRows={importStudentsBulk} />
                  )}

                  {requestsSubTab === "pending" && (
                    <div className="space-y-4">
                      {pagedPending.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                          لا توجد طلبات قيد المراجعة حالياً.
                        </div>
                      ) : (
                        pagedPending.map((sub) => {
                          const pkg = packages.find(
                            (p) => p.id === sub.packageId
                          );
                          const hasMissing =
                            Array.isArray(sub.missingFields) &&
                            sub.missingFields.length > 0;
                          return (
                            <div
                              key={sub.id}
                              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                                      {sub.referenceCode}
                                    </span>
                                    <span className="rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#E85D2A]">
                                      بانتظار الاعتماد
                                    </span>
                                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6]">
                                      {PAYMENT_METHOD_LABELS[sub.paymentMethod] ||
                                        sub.paymentMethod}
                                    </span>
                                    {hasMissing && (
                                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                                        ينقصه: {sub.missingFields!.join("، ")}
                                      </span>
                                    )}
                                    {sub.promoCode && (
                                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                        كوبون: {sub.promoCode} (-
                                        {sub.promoDiscountAmount ?? 0} ر.س)
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="mt-1.5 text-lg font-bold text-[#0A192F]">
                                    {sub.parentName}
                                  </h3>
                                  <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                                    {sub.neighborhood} • جوال: {sub.primaryPhone}
                                    {sub.emergencyPhone
                                      ? ` • طوارئ: ${sub.emergencyPhone}`
                                      : ""}
                                  </p>
                                  {typeof sub.declaredTransferAmount ===
                                    "number" && (
                                    <p className="mt-1 text-xs font-bold text-[#1B5DA6] tabular-nums">
                                      المبلغ المحوّل المصرّح به:{" "}
                                      {sub.declaredTransferAmount.toLocaleString(
                                        "en-US"
                                      )}{" "}
                                      ر.س • المتبقي المتوقع:{" "}
                                      {Math.max(
                                        0,
                                        sub.totalAmount -
                                          sub.declaredTransferAmount
                                      ).toLocaleString("en-US")}{" "}
                                      ر.س
                                    </p>
                                  )}
                                </div>

                                <div className="text-left">
                                  <p className="text-xs text-slate-500">
                                    {pkg?.name}
                                  </p>
                                  <p className="text-lg font-bold text-[#E85D2A] tabular-nums">
                                    {sub.totalAmount.toLocaleString("en-US")} ر.س
                                  </p>
                                </div>
                              </div>

                              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                                {sub.students.map((stu) => (
                                  <div
                                    key={stu.id}
                                    className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center"
                                  >
                                    <div>
                                      <p className="text-sm font-bold text-[#0A192F]">
                                        {stu.fullName}
                                      </p>
                                      <p className="text-xs text-slate-500">
                                        {stu.grade} ({stu.gender})
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-slate-500">
                                        الباص:
                                      </span>
                                      <select
                                        value={
                                          busDraftByStudent[stu.id] ||
                                          stu.busId ||
                                          buses[0]?.id ||
                                          ""
                                        }
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setBusDraftByStudent((prev) => ({
                                            ...prev,
                                            [stu.id]: val,
                                          }));
                                        }}
                                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A192F]"
                                      >
                                        {buses.length === 0 ? (
                                          <option value="">
                                            أضف حافلة أولاً
                                          </option>
                                        ) : (
                                          buses.map((b) => (
                                            <option key={b.id} value={b.id}>
                                              {b.busNumber} ({b.driverName})
                                            </option>
                                          ))
                                        )}
                                      </select>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewImage({
                                        title: `صورة باب منزل ${sub.parentName}`,
                                        url: sub.doorImageUrl,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-[#1B5DA6]"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-[#1B5DA6]" />
                                    <span>صورة الباب</span>
                                  </button>

                                  {sub.receiptImageUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewImage({
                                          title: `إيصال سداد ${sub.parentName}`,
                                          url: sub.receiptImageUrl!,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-[#E85D2A]"
                                    >
                                      <Eye className="h-3.5 w-3.5 text-[#E85D2A]" />
                                      <span>إيصال السداد</span>
                                    </button>
                                  )}

                                  {hasMissing && (
                                    <a
                                      href={buildMissingFieldsWhatsAppUrl(sub)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                      <span>واتساب لاستكمال النواقص</span>
                                    </a>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={rejectionReasons[sub.id] ?? ""}
                                    onChange={(e) =>
                                      setRejectionReasons((prev) => ({
                                        ...prev,
                                        [sub.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="سبب الرفض (اختياري)"
                                    className="rounded-full border border-slate-300 px-3.5 py-2 text-xs focus:border-red-400 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      rejectSubscription(
                                        sub.id,
                                        rejectionReasons[sub.id]
                                      )
                                    }
                                    className="rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                                  >
                                    رفض الطلب
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveRequest(sub)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D14B1A]"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>اعتماد وإرسال للسائق</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}

                      <PaginationBar
                        currentPage={requestsPage}
                        totalItems={metrics.filteredPending.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setRequestsPage}
                      />
                    </div>
                  )}

                  {requestsSubTab === "approved" && (
                    <div className="space-y-4">
                      {pagedApproved.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                          لا يوجد طلاب مقبولون حالياً.
                        </div>
                      ) : (
                        pagedApproved.map((sub) => {
                          const pkg = packages.find(
                            (p) => p.id === sub.packageId
                          );
                          const rem = Math.max(
                            0,
                            sub.totalAmount - sub.paidAmount
                          );
                          return (
                            <div
                              key={sub.id}
                              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                                      {sub.referenceCode}
                                    </span>
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                      مقبول ونشط
                                    </span>
                                    {sub.promoCode && (
                                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6]">
                                        كوبون: {sub.promoCode}
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="mt-1 text-base font-bold text-[#0A192F]">
                                    {sub.parentName}
                                  </h3>
                                  <p className="text-xs text-slate-600 tabular-nums">
                                    {sub.neighborhood} • اسم المستخدم:{" "}
                                    {sub.username} • رمز: {sub.password}
                                  </p>
                                </div>
                                <div className="text-left">
                                  <p className="text-xs text-slate-500">
                                    {pkg?.name}
                                  </p>
                                  <p className="text-base font-bold text-[#1B5DA6] tabular-nums">
                                    مدفوع:{" "}
                                    {sub.paidAmount.toLocaleString("en-US")} /{" "}
                                    {sub.totalAmount.toLocaleString("en-US")} ر.س
                                  </p>
                                  <p className="text-[11px] font-semibold text-[#E85D2A] tabular-nums">
                                    المتبقي: {rem.toLocaleString("en-US")} ر.س
                                  </p>
                                </div>
                              </div>

                              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                                {sub.students.map((stu) => (
                                  <div
                                    key={stu.id}
                                    className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                                  >
                                    <div>
                                      <p className="text-sm font-bold text-[#0A192F]">
                                        {stu.fullName}
                                      </p>
                                      <p className="text-xs text-slate-500">
                                        {stu.grade}
                                      </p>
                                    </div>
                                    <select
                                      value={stu.busId || ""}
                                      onChange={(e) =>
                                        assignStudentBus(
                                          sub.id,
                                          stu.id,
                                          e.target.value
                                        )
                                      }
                                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A192F]"
                                    >
                                      <option value="">غير محدد</option>
                                      {buses.map((b) => (
                                        <option key={b.id} value={b.id}>
                                          {b.busNumber} ({b.driverName})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewImage({
                                      title: `صورة باب منزل ${sub.parentName}`,
                                      url: sub.doorImageUrl,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-[#1B5DA6]"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#1B5DA6]" />
                                  <span>صورة الباب</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setWaModalSub(sub)}
                                  className="rounded-full border border-[#1B5DA6] bg-[#EFF6FF] px-4 py-2 text-xs font-semibold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
                                >
                                  رسالة الواتساب وبيانات الدخول ({sub.username})
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}

                      <PaginationBar
                        currentPage={requestsPage}
                        totalItems={metrics.filteredApproved.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setRequestsPage}
                      />
                    </div>
                  )}

                  {requestsSubTab === "rejected" && (
                    <div className="space-y-4">
                      {pagedRejected.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                          لا توجد طلبات مرفوضة حالياً.
                        </div>
                      ) : (
                        pagedRejected.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-red-200 bg-white p-5 sm:flex-row sm:items-center"
                          >
                            <div>
                              <span className="text-xs font-bold text-slate-500 tabular-nums">
                                {sub.referenceCode}
                              </span>
                              <h3 className="mt-1 text-base font-bold text-[#0A192F]">
                                {sub.parentName}
                              </h3>
                              <p className="text-xs text-slate-600 tabular-nums">
                                {sub.neighborhood} • جوال: {sub.primaryPhone} •
                                الطلاب:{" "}
                                {sub.students.map((s) => s.fullName).join("، ")}
                              </p>
                              {sub.rejectionReason && (
                                <p className="mt-1 text-xs font-medium text-red-700">
                                  سبب الرفض: {sub.rejectionReason}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => restoreSubscription(sub.id)}
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1B5DA6] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                              <span>إرجاع لقسم المراجعة</span>
                            </button>
                          </div>
                        ))
                      )}

                      <PaginationBar
                        currentPage={requestsPage}
                        totalItems={metrics.filteredRejected.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setRequestsPage}
                      />
                    </div>
                  )}
                </div>
              )}

            {/* 3. BUSES & STUDENT ASSIGNMENT */}
            {activeSection === "buses" && effectiveRole === "general_manager" && (
              <div className="space-y-6">
                <div className="space-y-4">
                  {(() => {
                    const busCards = buses
                      .map((bus) => {
                        const busMatchesQuery =
                          !q ||
                          matchesSearchTokens(q, [
                            bus.busNumber,
                            bus.driverName,
                            bus.driverPhone,
                            bus.plateNumber,
                            bus.routeZone,
                          ]);
                        const allBusStudents = metrics.approvedSubs.flatMap((sub) =>
                          sub.students
                            .filter((st) => st.busId === bus.id)
                            .map((st) => ({ sub, st }))
                        );
                        const busStudents =
                          !q || busMatchesQuery
                            ? allBusStudents
                            : allBusStudents.filter(({ sub, st }) =>
                                matchesSearchTokens(q, [
                                  st.fullName,
                                  st.grade,
                                  sub.parentName,
                                  sub.primaryPhone,
                                  sub.emergencyPhone,
                                  sub.neighborhood,
                                  sub.referenceCode,
                                  bus.busNumber,
                                  bus.driverName,
                                ])
                              );
                        return {
                          bus,
                          busStudents,
                          totalOnBus: allBusStudents.length,
                          visible:
                            !q || busMatchesQuery || busStudents.length > 0,
                        };
                      })
                      .filter((item) => item.visible);

                    if (busCards.length === 0) {
                      return (
                        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                          لا توجد حافلات مسجلة بعد. استخدم النموذج أدناه لإضافة حافلات المدرسة.
                        </div>
                      );
                    }

                    return busCards.map(({ bus, busStudents, totalOnBus }) => {
                      const pct = Math.min(
                        100,
                        Math.round((totalOnBus / bus.maxCapacity) * 100)
                      );
                      const isFull = totalOnBus >= bus.maxCapacity;

                      return (
                        <div
                          key={bus.id}
                          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
                        >
                          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-lg font-bold text-[#0A192F]">
                                  {bus.busNumber}
                                </h3>
                                <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                  لوحة: {bus.plateNumber}
                                </span>
                                {isFull && (
                                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                                    الحافلة ممتلئة
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                                السائق: {bus.driverName} ({bus.driverPhone}) •
                                النطاق: {bus.routeZone}
                              </p>
                            </div>

                            <div className="sm:w-56">
                              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                                <span className="text-[#0A192F]">
                                  السعة المشغولة
                                </span>
                                <span
                                  className={
                                    isFull ? "text-red-700" : "text-[#0A192F]"
                                  }
                                >
                                  {totalOnBus}/{bus.maxCapacity}
                                </span>
                              </div>
                              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className={`h-full transition-all ${
                                    isFull ? "bg-red-600" : "bg-[#1B5DA6]"
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {busStudents.length > 0 ? (
                            <div className="mt-3 divide-y divide-slate-100">
                              {busStudents.map(({ sub, st }) => (
                                <div
                                  key={st.id}
                                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                                >
                                  <div>
                                    <span className="font-bold text-[#0A192F]">
                                      {st.fullName}
                                    </span>
                                    <span className="mr-2 text-slate-500">
                                      ({st.grade} — {sub.neighborhood})
                                    </span>
                                  </div>
                                  <select
                                    value={st.busId || ""}
                                    onChange={(e) =>
                                      assignStudentBus(
                                        sub.id,
                                        st.id,
                                        e.target.value
                                      )
                                    }
                                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#0A192F]"
                                  >
                                    {buses.map((b) => (
                                      <option key={b.id} value={b.id}>
                                        نقل إلى {b.busNumber}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-slate-500">
                              لا يوجد طلاب مسجلون على هذه الحافلة حالياً.
                            </p>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newBusNum.trim() || !newDriverName.trim()) return;
                    addBus({
                      busNumber: newBusNum.trim(),
                      driverName: newDriverName.trim(),
                      driverPhone: newDriverPhone.trim() || "0500000000",
                      plateNumber: newPlate.trim() || "ج د ه 1000",
                      routeZone: newZone.trim() || "أحياء نجران",
                      maxCapacity: Number(newCap) || 25,
                      active: true,
                    });
                    setNewBusNum("");
                    setNewDriverName("");
                    setNewDriverPhone("");
                    setNewPlate("");
                    setNewZone("");
                  }}
                  className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
                >
                  <h3 className="text-sm font-bold text-[#0A192F]">
                    إضافة حافلة جديدة للأسطول
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={newBusNum}
                      onChange={(e) => setNewBusNum(e.target.value)}
                      placeholder="رقم الباص (مثال: باص 1)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={newDriverName}
                      onChange={(e) => setNewDriverName(e.target.value)}
                      placeholder="اسم السائق"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newDriverPhone}
                      onChange={(e) => setNewDriverPhone(e.target.value)}
                      placeholder="جوال السائق"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newPlate}
                      onChange={(e) => setNewPlate(e.target.value)}
                      placeholder="رقم اللوحة"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newZone}
                      onChange={(e) => setNewZone(e.target.value)}
                      placeholder="نطاق الأحياء"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                    />
                    <input
                      type="number"
                      value={newCap}
                      onChange={(e) => setNewCap(e.target.value)}
                      placeholder="السعة القصوى"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D14B1A]"
                  >
                    حفظ وإضافة الحافلة
                  </button>
                </form>
              </div>
            )}

            {/* 4. FINANCE, BALANCES, EXPENSES, CUSTODY, PAYROLL, TRANSFERS, CASH & OVERDUE */}
            {(activeSection === "finance" || effectiveRole === "accountant") && (
              <div className="space-y-6">
                {effectiveRole === "general_manager" && (
                  <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                    {ACCOUNTANT_SUBTABS.map((subTab) => {
                      const active = financeSubTab === subTab.id;
                      return (
                        <button
                          key={subTab.id}
                          type="button"
                          onClick={() => setFinanceSubTab(subTab.id)}
                          className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                            active
                              ? "bg-[#1B5DA6] text-white"
                              : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
                          }`}
                        >
                          {subTab.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {financeSubTab === "financial_overview" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:grid-cols-3 md:divide-y-0 md:divide-x md:divide-x-reverse">
                      <div className="p-6">
                        <p className="text-xs text-slate-500">
                          إجمالي قيمة العقود
                        </p>
                        <p className="mt-2 text-2xl font-bold text-[#0A192F] tabular-nums">
                          {metrics.totalExpected.toLocaleString("en-US")} ر.س
                        </p>
                      </div>
                      <div className="p-6">
                        <p className="text-xs text-slate-500">
                          إجمالي المحصّل الفعلي
                        </p>
                        <p className="mt-2 text-2xl font-bold text-[#1B5DA6] tabular-nums">
                          {metrics.totalPaid.toLocaleString("en-US")} ر.س
                        </p>
                      </div>
                      <div className="p-6">
                        <p className="text-xs text-slate-500">
                          المبالغ المتبقية (موعد السداد يوم 27)
                        </p>
                        <p className="mt-2 text-2xl font-bold text-[#E85D2A] tabular-nums">
                          {metrics.totalRemaining.toLocaleString("en-US")} ر.س
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4">
                      <h2 className="border-b border-slate-200 pb-3 text-base font-bold text-[#0A192F]">
                        ملخص الأرصدة المالية للاشتراكات
                      </h2>

                      {pagedFinancial.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">
                          لا توجد سجلات مالية مسجلة حالياً.
                        </p>
                      ) : (
                        <>
                          <div className="space-y-3 md:hidden">
                            {pagedFinancial.map((sub) => {
                              const rem = Math.max(
                                0,
                                sub.totalAmount - sub.paidAmount
                              );
                              return (
                                <div
                                  key={sub.id}
                                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <p className="text-sm font-bold text-[#0A192F]">
                                        {sub.parentName}
                                      </p>
                                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
                                        {sub.referenceCode}
                                      </p>
                                    </div>
                                    <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                                      {sub.nextInstallmentDate}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 rounded-xl border border-slate-200 bg-white text-center">
                                    <div className="px-2 py-2">
                                      <p className="text-[10px] text-slate-500">
                                        الإجمالي
                                      </p>
                                      <p className="mt-0.5 text-xs font-bold text-[#0A192F] tabular-nums whitespace-nowrap">
                                        {sub.totalAmount.toLocaleString("en-US")}{" "}
                                        ر.س
                                      </p>
                                    </div>
                                    <div className="px-2 py-2">
                                      <p className="text-[10px] text-slate-500">
                                        المدفوع
                                      </p>
                                      <p className="mt-0.5 text-xs font-bold text-[#1B5DA6] tabular-nums whitespace-nowrap">
                                        {sub.paidAmount.toLocaleString("en-US")}{" "}
                                        ر.س
                                      </p>
                                    </div>
                                    <div className="px-2 py-2">
                                      <p className="text-[10px] text-slate-500">
                                        المتبقي
                                      </p>
                                      <p className="mt-0.5 text-xs font-bold text-[#E85D2A] tabular-nums whitespace-nowrap">
                                        {rem.toLocaleString("en-US")} ر.س
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-right text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                  <th className="py-3 font-semibold whitespace-nowrap">
                                    المرجع
                                  </th>
                                  <th className="py-3 font-semibold whitespace-nowrap">
                                    ولي الأمر
                                  </th>
                                  <th className="py-3 font-semibold whitespace-nowrap">
                                    الإجمالي
                                  </th>
                                  <th className="py-3 font-semibold whitespace-nowrap">
                                    المدفوع
                                  </th>
                                  <th className="py-3 font-semibold whitespace-nowrap">
                                    المتبقي
                                  </th>
                                  <th className="py-3 font-semibold whitespace-nowrap">
                                    موعد الاستحقاق (27)
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {pagedFinancial.map((sub) => {
                                  const rem = Math.max(
                                    0,
                                    sub.totalAmount - sub.paidAmount
                                  );
                                  return (
                                    <tr key={sub.id}>
                                      <td className="py-3 font-semibold tabular-nums whitespace-nowrap">
                                        {sub.referenceCode}
                                      </td>
                                      <td className="py-3 text-[#0A192F] font-medium">
                                        {sub.parentName}
                                      </td>
                                      <td className="py-3 tabular-nums whitespace-nowrap">
                                        {sub.totalAmount.toLocaleString("en-US")}{" "}
                                        ر.س
                                      </td>
                                      <td className="py-3 font-semibold text-[#1B5DA6] tabular-nums whitespace-nowrap">
                                        {sub.paidAmount.toLocaleString("en-US")}{" "}
                                        ر.س
                                      </td>
                                      <td className="py-3 font-semibold text-[#E85D2A] tabular-nums whitespace-nowrap">
                                        {rem.toLocaleString("en-US")} ر.س
                                      </td>
                                      <td className="py-3 text-slate-600 tabular-nums whitespace-nowrap">
                                        {sub.nextInstallmentDate}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          <PaginationBar
                            currentPage={financePage}
                            totalItems={metrics.filteredNonRejected.length}
                            pageSize={PAGE_SIZE}
                            onPageChange={setFinancePage}
                          />
                        </>
                      )}
                    </div>
                  </div>
                )}

                {financeSubTab === "balances" && <AdminBalancesPanel />}
                {financeSubTab === "expenses" && <AdminExpensesPanel />}
                {financeSubTab === "custody" && <AdminCustodyPanel />}
                {financeSubTab === "payroll" && <AdminPayrollPanel />}

                {financeSubTab === "transfers_receipts" && (
                  <div className="space-y-6">
                    {installmentRequests.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded-2xl border border-[#E85D2A]/40 bg-[#FFF3EE]/60 px-5 py-3.5">
                          <h2 className="text-sm font-bold text-[#111827]">
                            حوالات أقساط جديدة مرسلة من أولياء الأمور
                          </h2>
                          <span className="rounded-full bg-[#E85D2A] px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                            {metrics.pendingInstallments.length} قيد المراجعة
                          </span>
                        </div>

                        {installmentRequests
                          .filter((r) =>
                            matchesSearchTokens(q, [
                              r.parentName,
                              r.primaryPhone,
                              r.referenceCode,
                              r.note,
                            ])
                          )
                          .map((inst) => (
                            <div
                              key={inst.id}
                              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                            >
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                                      {inst.referenceCode}
                                    </span>
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        inst.status === "pending"
                                          ? "bg-[#FFF3EE] text-[#E85D2A]"
                                          : inst.status === "approved"
                                          ? "bg-emerald-50 text-emerald-700"
                                          : "bg-red-50 text-red-700"
                                      }`}
                                    >
                                      {inst.status === "pending"
                                        ? "قسط جديد بانتظار الاعتماد"
                                        : inst.status === "approved"
                                        ? "تم الاعتماد والتسجيل"
                                        : "مرفوض"}
                                    </span>
                                  </div>
                                  <h3 className="mt-1 text-base font-bold text-[#0A192F]">
                                    {inst.parentName} —{" "}
                                    <span className="text-[#E85D2A] tabular-nums">
                                      {inst.amount.toLocaleString("en-US")} ر.س
                                    </span>
                                  </h3>
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    {inst.note} • جوال: {inst.primaryPhone}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewImage({
                                        title: `إيصال قسط ${inst.parentName}`,
                                        url: inst.receiptImageUrl,
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-[#1B5DA6]" />
                                    <span>مشاهدة الإيصال</span>
                                  </button>

                                  <a
                                    href={buildTransferReviewWhatsAppUrl({
                                      phone: inst.primaryPhone,
                                      parentName: inst.parentName,
                                      referenceCode: inst.referenceCode,
                                      amount: inst.amount,
                                      approved: inst.status === "approved",
                                      rejectionReason:
                                        transferRejectionReasons[inst.id],
                                    })}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    <span>
                                      {inst.status === "approved"
                                        ? "واتساب (قبول)"
                                        : "واتساب (رفض / تنبيه)"}
                                    </span>
                                  </a>
                                </div>
                              </div>

                              {inst.status === "pending" && (
                                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                                  <input
                                    type="text"
                                    value={
                                      transferRejectionReasons[inst.id] ?? ""
                                    }
                                    onChange={(e) =>
                                      setTransferRejectionReasons((prev) => ({
                                        ...prev,
                                        [inst.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="سبب الرفض (مثال: لم يصل إشعار الحوالة)"
                                    className="min-w-[230px] flex-1 sm:flex-initial rounded-full border border-slate-300 px-3.5 py-2 text-xs focus:border-red-400 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      resolveInstallmentRequest(
                                        inst.id,
                                        false,
                                        transferRejectionReasons[inst.id]
                                      )
                                    }
                                    className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                                  >
                                    رفض وإشعار ولي الأمر
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      resolveInstallmentRequest(inst.id, true)
                                    }
                                    className="rounded-full bg-[#1B5DA6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A192F]"
                                  >
                                    قبول واعتماد القسط
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}

                    <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                      <h2 className="text-base font-bold text-[#0A192F]">
                        مراجعة الحوالات والإيصالات الإلكترونية (البنوك، Apple Pay، مدى، STC Pay)
                      </h2>
                    </div>

                    {metrics.filteredNonRejected.filter((s) =>
                      ELECTRONIC_PAYMENT_METHODS.includes(s.paymentMethod)
                    ).length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        لا توجد حوالات أو إيصالات إلكترونية مسجلة حالياً.
                      </div>
                    ) : (
                      metrics.filteredNonRejected
                        .filter((s) =>
                          ELECTRONIC_PAYMENT_METHODS.includes(s.paymentMethod)
                        )
                        .map((sub) => {
                          const effectiveTransferAmt =
                            typeof sub.declaredTransferAmount === "number" &&
                            sub.declaredTransferAmount > 0
                              ? sub.declaredTransferAmount
                              : sub.totalAmount;
                          const remAfter = Math.max(
                            0,
                            sub.totalAmount -
                              (sub.paidAmount > 0
                                ? sub.paidAmount
                                : effectiveTransferAmt)
                          );
                          const isMarkedRejected = Boolean(
                            rejectedReceiptIds[sub.id]
                          );
                          return (
                            <div
                              key={sub.id}
                              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                            >
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                                      {sub.referenceCode}
                                    </span>
                                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6]">
                                      {PAYMENT_METHOD_LABELS[
                                        sub.paymentMethod
                                      ] || sub.paymentMethod}
                                    </span>
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        sub.receiptVerified
                                          ? "bg-emerald-50 text-emerald-700"
                                          : isMarkedRejected
                                          ? "bg-red-50 text-red-700"
                                          : "bg-[#FFF3EE] text-[#E85D2A]"
                                      }`}
                                    >
                                      {sub.receiptVerified
                                        ? "عملية مؤكدة"
                                        : isMarkedRejected
                                        ? "مرفوض — بانتظار إعادة الرفع"
                                        : "بانتظار المطابقة البنكية"}
                                    </span>
                                  </div>
                                  <h3 className="mt-1 text-base font-bold text-[#0A192F]">
                                    {sub.parentName}
                                  </h3>
                                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                                    المحوّل:{" "}
                                    {effectiveTransferAmt.toLocaleString(
                                      "en-US"
                                    )}{" "}
                                    ر.س • الإجمالي:{" "}
                                    {sub.totalAmount.toLocaleString("en-US")}{" "}
                                    ر.س • المتبقي:{" "}
                                    {remAfter.toLocaleString("en-US")} ر.س
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {sub.receiptImageUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewImage({
                                          title: `إيصال ${sub.parentName}`,
                                          url: sub.receiptImageUrl!,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
                                    >
                                      <Eye className="h-3.5 w-3.5 text-[#1B5DA6]" />
                                      <span>مشاهدة الإيصال</span>
                                    </button>
                                  )}

                                  <a
                                    href={buildTransferReviewWhatsAppUrl({
                                      phone: sub.primaryPhone,
                                      parentName: sub.parentName,
                                      referenceCode: sub.referenceCode,
                                      amount: effectiveTransferAmt,
                                      approved: Boolean(sub.receiptVerified),
                                      rejectionReason:
                                        transferRejectionReasons[sub.id],
                                    })}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    <span>
                                      {sub.receiptVerified
                                        ? "واتساب (قبول)"
                                        : "واتساب (رفض / تنبيه)"}
                                    </span>
                                  </a>
                                </div>
                              </div>

                              {!sub.receiptVerified && (
                                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                                  <input
                                    type="text"
                                    value={
                                      transferRejectionReasons[sub.id] ?? ""
                                    }
                                    onChange={(e) =>
                                      setTransferRejectionReasons((prev) => ({
                                        ...prev,
                                        [sub.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="سبب الرفض (مثال: الإيصال غير مرفق أو غير واضح)"
                                    className="min-w-[230px] flex-1 sm:flex-initial rounded-full border border-slate-300 px-3.5 py-2 text-xs focus:border-red-400 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      verifyReceiptOnly(
                                        sub.id,
                                        false,
                                        transferRejectionReasons[sub.id]
                                      );
                                      setRejectedReceiptIds((prev) => ({
                                        ...prev,
                                        [sub.id]: true,
                                      }));
                                    }}
                                    className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                                  >
                                    رفض وإشعار ولي الأمر
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      verifyReceiptOnly(sub.id, true);
                                      setRejectedReceiptIds((prev) => ({
                                        ...prev,
                                        [sub.id]: false,
                                      }));
                                    }}
                                    className="rounded-full bg-[#1B5DA6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A192F]"
                                  >
                                    قبول واعتماد ({effectiveTransferAmt} ر.س)
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                    )}
                  </div>
                )}

                {financeSubTab === "cash_payments" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                      <h2 className="text-base font-bold text-[#0A192F]">
                        تسجيل دفعات الكاش والسداد الجزئي (بتاريخ السداد الفعلي)
                      </h2>
                    </div>

                    {(() => {
                      const cashSubs = metrics.filteredNonRejected.filter(
                        (s) => s.remainingAmount > 0
                      );
                      if (cashSubs.length === 0) {
                        return (
                          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                            لا توجد اشتراكات متبقية السداد حالياً.
                          </div>
                        );
                      }
                      return cashSubs.map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                            <div>
                              <h3 className="text-sm font-bold text-[#0A192F]">
                                {sub.parentName} ({sub.referenceCode})
                              </h3>
                              <p className="text-xs text-slate-500 tabular-nums">
                                الجوال: {sub.primaryPhone}
                              </p>
                            </div>
                            <span className="rounded-full bg-[#FFF3EE] px-3 py-1 text-xs font-bold text-[#E85D2A] tabular-nums">
                              المتبقي:{" "}
                              {sub.remainingAmount.toLocaleString("en-US")} ر.س
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                المبلغ المسدد (ر.س)
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={sub.remainingAmount}
                                value={
                                  cashAmounts[sub.id] ??
                                  String(sub.remainingAmount)
                                }
                                onChange={(e) =>
                                  setCashAmounts((prev) => ({
                                    ...prev,
                                    [sub.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>

                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                تاريخ السداد الفعلي
                              </label>
                              <input
                                type="date"
                                value={cashDates[sub.id] ?? todayISO}
                                onChange={(e) =>
                                  setCashDates((prev) => ({
                                    ...prev,
                                    [sub.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>

                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                ملاحظة السند
                              </label>
                              <input
                                type="text"
                                value={cashNotes[sub.id] ?? ""}
                                onChange={(e) =>
                                  setCashNotes((prev) => ({
                                    ...prev,
                                    [sub.id]: e.target.value,
                                  }))
                                }
                                placeholder="استلام نقدي بمقر المدرسة"
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>

                            <div className="flex items-end sm:col-span-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const amt = Number(
                                    cashAmounts[sub.id] ?? sub.remainingAmount
                                  );
                                  const chosenDate =
                                    cashDates[sub.id] ?? todayISO;
                                  const note =
                                    cashNotes[sub.id]?.trim() ||
                                    "دفعة نقدية مسجلة من المحاسبة";
                                  recordPayment(
                                    sub.id,
                                    amt,
                                    "cash_48h" as PaymentMethod,
                                    note,
                                    false,
                                    chosenDate
                                  );
                                }}
                                className="w-full rounded-full bg-[#1B5DA6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A192F]"
                              >
                                توثيق
                              </button>
                            </div>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                )}

                {financeSubTab === "overdue_ledger" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                      <div>
                        <h2 className="text-base font-bold text-[#0A192F]">
                          كشف المتأخرين والمؤجل وتذكير يوم 27 الشهري
                        </h2>
                        <p className="text-xs text-slate-500 tabular-nums">
                          موعد الاستحقاق الشهري المعتمد: يوم 27 (القادم:{" "}
                          {next27thISO}) — يُفعّل التذكير لمن لم يسدد فقط
                        </p>
                      </div>
                    </div>

                    {metrics.filteredOverdue.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        لا توجد اشتراكات متأخرة أو مؤجلة السداد حالياً.
                      </div>
                    ) : (
                      metrics.filteredOverdue.map((sub) => {
                        const remaining = Math.max(
                          0,
                          sub.totalAmount - sub.paidAmount
                        );
                        const hasUnpaidBalance = remaining > 0;
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-bold text-[#0A192F]">
                                  {sub.parentName}
                                </h3>
                                <span className="rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#E85D2A]">
                                  {sub.paymentMethod === "deferred_end_month"
                                    ? "سداد مؤجل"
                                    : sub.paymentMethod === "cash_48h"
                                    ? "كاش خلال 48 ساعة"
                                    : hasUnpaidBalance
                                    ? "متبقي قسط / متأخر"
                                    : "مجدول / مؤجل"}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 tabular-nums">
                                موعد الاستحقاق:{" "}
                                {sub.deferredDate || sub.nextInstallmentDate} •
                                جوال: {sub.primaryPhone}
                              </p>
                              {sub.deferredReason && (
                                <p className="text-xs text-slate-500">
                                  السبب المسجل: {sub.deferredReason}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                              <span className="text-base font-bold text-[#E85D2A] tabular-nums">
                                {remaining.toLocaleString("en-US")} ر.س
                              </span>
                              {hasUnpaidBalance && (
                                <a
                                  href={buildDay27ReminderWhatsAppUrl(sub)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5DA6] px-4 py-2 text-xs font-semibold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>تذكير واتساب (يوم 27)</span>
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 4.5 PAYMENT SETTINGS (GENERAL MANAGER ONLY) */}
            {activeSection === "payment_settings" &&
              effectiveRole === "general_manager" && (
                <AdminPaymentSettingsPanel />
              )}

            {/* 5. LOCATION CHANGE REQUESTS */}
            {activeSection === "location_changes" &&
              effectiveRole === "general_manager" && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                    <h2 className="text-base font-bold text-[#0A192F]">
                      طلبات تعديل الحي وموقع المنزل وصورة الباب
                    </h2>
                  </div>

                  {locationRequests.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                      لا توجد طلبات تغيير موقع مسجلة.
                    </div>
                  ) : (
                    locationRequests
                      .filter((req) =>
                        matchesSearchTokens(q, [
                          req.parentName,
                          req.primaryPhone,
                          req.oldNeighborhood,
                          req.newNeighborhood,
                          req.reason,
                        ])
                      )
                      .map((req) => (
                        <div
                          key={req.id}
                          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                            <div>
                              <h3 className="text-base font-bold text-[#0A192F]">
                                {req.parentName}
                              </h3>
                              <p className="text-xs text-slate-500 tabular-nums">
                                جوال: {req.primaryPhone}
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                req.status === "pending"
                                  ? "bg-[#FFF3EE] text-[#E85D2A]"
                                  : req.status === "approved"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {req.status === "pending"
                                ? "قيد المراجعة"
                                : req.status === "approved"
                                ? "تم الاعتماد والتحديث"
                                : "مرفوض"}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                              <p className="text-slate-500">
                                الحي والموقع السابق
                              </p>
                              <p className="mt-1 font-bold text-[#0A192F]">
                                {req.oldNeighborhood}
                              </p>
                              <p
                                className="mt-1 text-slate-500 tabular-nums"
                                dir="ltr"
                              >
                                {req.oldLat.toFixed(5)}, {req.oldLng.toFixed(5)}
                              </p>
                            </div>
                            <div className="rounded-xl border border-[#1B5DA6]/40 bg-[#EFF6FF]/40 p-3.5">
                              <p className="text-[#1B5DA6] font-semibold">
                                الحي والموقع الجديد المطلوب
                              </p>
                              <p className="mt-1 font-bold text-[#0A192F]">
                                {req.newNeighborhood}
                              </p>
                              <p
                                className="mt-1 text-slate-500 tabular-nums"
                                dir="ltr"
                              >
                                {req.newLat.toFixed(5)}, {req.newLng.toFixed(5)}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-slate-700">
                            <strong>سبب التعديل:</strong> {req.reason}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImage({
                                  title: `صورة الباب الجديدة — ${req.parentName}`,
                                  url: req.newDoorImageUrl,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-medium text-[#0A192F] hover:border-[#1B5DA6]"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#1B5DA6]" />
                              <span>معاينة صورة الباب الجديدة</span>
                            </button>

                            {req.status === "pending" && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    resolveLocationChangeRequest(req.id, false)
                                  }
                                  className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                                >
                                  رفض
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    resolveLocationChangeRequest(req.id, true)
                                  }
                                  className="rounded-full bg-[#1B5DA6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A192F]"
                                >
                                  اعتماد وتحديث المسار
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              )}

            {/* 6. PACKAGES, NEIGHBORHOODS & SITE CMS */}
            {activeSection === "packages" &&
              effectiveRole === "general_manager" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                    <button
                      type="button"
                      onClick={() => setPackagesSubTab("packages_list")}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                        packagesSubTab === "packages_list"
                          ? "bg-[#1B5DA6] text-white"
                          : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
                      }`}
                    >
                      إدارة الباقات والأحياء
                    </button>
                    <button
                      type="button"
                      onClick={() => setPackagesSubTab("site_cms")}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                        packagesSubTab === "site_cms"
                          ? "bg-[#1B5DA6] text-white"
                          : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
                      }`}
                    >
                      إدارة محتوى الموقع والصور (CMS)
                    </button>
                  </div>

                  {packagesSubTab === "site_cms" ? (
                    <AdminSiteCmsPanel />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
                        <div>
                          <h2 className="text-base font-bold text-[#0A192F]">
                            إدارة باقات النقل والأحياء
                          </h2>
                          <p className="text-xs text-slate-500">
                            أي تعديل هنا ينعكس فوراً في صفحة الباقات ونموذج الاشتراك
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={openCreatePackage}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D14B1A]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>إضافة باقة جديدة</span>
                        </button>
                      </div>

                      {pkgFormOpen && (
                        <form
                          onSubmit={handleSavePackage}
                          className="rounded-2xl border border-[#1B5DA6] bg-white p-6 space-y-4 shadow-xs"
                        >
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <h3 className="text-sm font-bold text-[#0A192F]">
                              {editingPkg ? "تعديل الباقة" : "إضافة باقة جديدة"}
                            </h3>
                            <button
                              type="button"
                              onClick={() => setPkgFormOpen(false)}
                              className="text-slate-500 hover:text-slate-800"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                اسم الباقة
                              </label>
                              <input
                                type="text"
                                required
                                value={pkgName}
                                onChange={(e) => setPkgName(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                نوع المسار
                              </label>
                              <select
                                value={pkgDirection}
                                onChange={(e) =>
                                  setPkgDirection(
                                    e.target.value as TripDirection
                                  )
                                }
                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                              >
                                <option value="round_trip">ذهاب وعودة</option>
                                <option value="morning_only">
                                  ذهاب صباحي فقط
                                </option>
                                <option value="return_only">
                                  عودة مسائية فقط
                                </option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              الوصف المختصر
                            </label>
                            <input
                              type="text"
                              required
                              value={pkgTagline}
                              onChange={(e) => setPkgTagline(e.target.value)}
                              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                الشهري (ر.س)
                              </label>
                              <input
                                type="number"
                                required
                                value={pkgMonthly}
                                onChange={(e) => setPkgMonthly(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                الفصلي (ر.س)
                              </label>
                              <input
                                type="number"
                                required
                                value={pkgTerm}
                                onChange={(e) => setPkgTerm(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                السنوي (ر.س)
                              </label>
                              <input
                                type="number"
                                required
                                value={pkgAnnual}
                                onChange={(e) => setPkgAnnual(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700">
                                خصم الأشقاء %
                              </label>
                              <input
                                type="number"
                                required
                                value={pkgDiscount}
                                onChange={(e) => setPkgDiscount(e.target.value)}
                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              الأحياء (مفصولة بفاصلة)
                            </label>
                            <input
                              type="text"
                              value={pkgNeighborhoods}
                              onChange={(e) =>
                                setPkgNeighborhoods(e.target.value)
                              }
                              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700">
                              المميزات (ميزة في كل سطر)
                            </label>
                            <textarea
                              rows={3}
                              value={pkgFeatures}
                              onChange={(e) => setPkgFeatures(e.target.value)}
                              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setPkgFormOpen(false)}
                              className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                            >
                              إلغاء
                            </button>
                            <button
                              type="submit"
                              className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0A192F]"
                            >
                              حفظ الباقة
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                        {packages.map((pkg) => (
                          <div
                            key={pkg.id}
                            className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                          >
                            <div>
                              <h3 className="text-base font-bold text-[#0A192F]">
                                {pkg.name}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500">
                                {pkg.neighborhoods.join(" • ")}
                              </p>
                              <p className="mt-1.5 text-xs font-semibold text-[#E85D2A] tabular-nums">
                                شهري: {pkg.monthlyPrice} ر.س | فصلي:{" "}
                                {pkg.termPrice} ر.س | سنوي: {pkg.annualPrice}{" "}
                                ر.س | خصم الأشقاء: {pkg.siblingDiscountPercent}%
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditPackage(pkg)}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>تعديل</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => deletePackage(pkg.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>حذف</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

            {/* 7. PROMO CODES MANAGEMENT */}
            {activeSection === "promos" &&
              effectiveRole === "general_manager" && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreatePromoCode}
                    className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-[#E85D2A]" />
                        <h2 className="text-base font-bold text-[#0A192F]">
                          إنشاء كوبون خصم جديد
                        </h2>
                      </div>
                      <span className="rounded-full bg-[#EFF6FF] px-3 py-0.5 text-[11px] font-bold text-[#1B5DA6]">
                        يُفعّل فوراً في نموذج الاشتراك
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700">
                          رمز الكوبون
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          required
                          value={promoCodeInput}
                          onChange={(e) =>
                            setPromoCodeInput(e.target.value.toUpperCase())
                          }
                          placeholder="مثال: CDS10"
                          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-right text-sm font-bold uppercase text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700">
                          نسبة الخصم (%)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          required
                          value={promoDiscountInput}
                          onChange={(e) =>
                            setPromoDiscountInput(e.target.value)
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold tabular-nums text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700">
                          مدة الصلاحية
                        </label>
                        <select
                          value={promoDurationType}
                          onChange={(e) =>
                            setPromoDurationType(
                              e.target.value as "permanent" | "limited"
                            )
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                        >
                          <option value="permanent">
                            دائم (بدون تاريخ انتهاء)
                          </option>
                          <option value="limited">محدد بتاريخ انتهاء</option>
                        </select>
                        {promoDurationType === "limited" && (
                          <input
                            type="date"
                            required
                            value={promoExpiresInput}
                            onChange={(e) =>
                              setPromoExpiresInput(e.target.value)
                            }
                            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700">
                          عدد المستفيدين المسموح
                        </label>
                        <select
                          value={promoLimitType}
                          onChange={(e) =>
                            setPromoLimitType(
                              e.target.value as "unlimited" | "limited"
                            )
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                        >
                          <option value="limited">محدد بعدد أشخاص</option>
                          <option value="unlimited">غير محدود</option>
                        </select>
                        {promoLimitType === "limited" && (
                          <input
                            type="number"
                            min={1}
                            required
                            value={promoMaxUsesInput}
                            onChange={(e) =>
                              setPromoMaxUsesInput(e.target.value)
                            }
                            placeholder="مثال: 10 أشخاص"
                            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                          />
                        )}
                      </div>
                    </div>

                    {promoFormFeedback && (
                      <p
                        className={`rounded-xl px-4 py-2.5 text-xs font-bold ${
                          promoFormFeedback.type === "success"
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        {promoFormFeedback.text}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#D14B1A]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>إنشاء وتفعيل الكوبون</span>
                      </button>
                    </div>
                  </form>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <h3 className="text-base font-bold text-[#0A192F]">
                        سجل كوبونات الخصم والمتابعة ({promoCodes.length})
                      </h3>
                    </div>

                    {promoCodes.length === 0 ? (
                      <p className="py-8 text-center text-sm text-slate-500">
                        لا توجد كوبونات خصم منشأة حالياً. أنشئ أول كوبون من النموذج أعلاه.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {promoCodes.map((promo) => {
                          const limitLabel = promo.maxUses
                            ? `${promo.usedCount} / ${promo.maxUses} مستخدم`
                            : `${promo.usedCount} مستخدم (غير محدود)`;
                          const remainingUses = promo.maxUses
                            ? Math.max(0, promo.maxUses - promo.usedCount)
                            : null;
                          const isExpanded = expandedPromoId === promo.id;

                          return (
                            <div
                              key={promo.id}
                              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 space-y-3"
                            >
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-lg bg-[#111827] px-3 py-1 text-xs font-extrabold tracking-wider text-white">
                                      {promo.code}
                                    </span>
                                    <span className="rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-xs font-bold text-[#E85D2A]">
                                      خصم {promo.discountPercent}%
                                    </span>
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                        promo.active
                                          ? "bg-emerald-50 text-emerald-700"
                                          : "bg-slate-200 text-slate-600"
                                      }`}
                                    >
                                      {promo.active ? "نشط" : "متوقف / مكتمل"}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 tabular-nums">
                                    الاستهلاك: <strong>{limitLabel}</strong>
                                    {remainingUses !== null
                                      ? ` (المتبقي: ${remainingUses})`
                                      : ""}
                                    {" • "}
                                    الصلاحية:{" "}
                                    {promo.expiresAt
                                      ? `حتى ${promo.expiresAt}`
                                      : "دائم"}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {promo.usedBy && promo.usedBy.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedPromoId(
                                          isExpanded ? null : promo.id
                                        )
                                      }
                                      className="rounded-full border border-[#1B5DA6] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
                                    >
                                      {isExpanded
                                        ? "إخفاء المستفيدين"
                                        : `عرض المستفيدين (${promo.usedBy.length})`}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      togglePromoCodeActive(promo.id)
                                    }
                                    className="rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1B5DA6]"
                                  >
                                    {promo.active ? "إيقاف" : "تفعيل"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => deletePromoCode(promo.id)}
                                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>حذف</span>
                                  </button>
                                </div>
                              </div>

                              {isExpanded &&
                                promo.usedBy &&
                                promo.usedBy.length > 0 && (
                                  <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-4">
                                    {promo.usedBy.map((u, idx) => (
                                      <div
                                        key={`${u.subscriptionId}-${idx}`}
                                        className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                                      >
                                        <div>
                                          <span className="font-bold text-[#0A192F]">
                                            {u.parentName}
                                          </span>
                                          <span className="mr-2 text-slate-500 tabular-nums">
                                            ({u.primaryPhone} —{" "}
                                            {u.referenceCode})
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-3 tabular-nums">
                                          <span className="font-bold text-emerald-700">
                                            خصم {u.discountAmount} ر.س
                                          </span>
                                          <span className="text-slate-400">
                                            {u.usedAt}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
          </section>
        </div>
      )}

      {/* Manual Subscription Registration Modal */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setManualModalOpen(false)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />
          <form
            onSubmit={handleSaveManualSubscription}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#E85D2A]" />
                <h3 className="text-base font-bold text-[#111827]">
                  تسجيل اشتراك يدوي جديد (وتوليد رسالة واتساب)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم ولي الأمر
                </label>
                <input
                  type="text"
                  required
                  value={manParentName}
                  onChange={(e) => setManParentName(e.target.value)}
                  placeholder="مثال: خالد عبد العزيز اليامي"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  الجوال الأساسي (واتساب)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={manPrimaryPhone}
                  onChange={(e) =>
                    setManPrimaryPhone(sanitizePhoneInput(e.target.value))
                  }
                  placeholder="05XXXXXXXX"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  جوال الطوارئ (اختياري)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={manEmergencyPhone}
                  onChange={(e) =>
                    setManEmergencyPhone(sanitizePhoneInput(e.target.value))
                  }
                  placeholder="05XXXXXXXX"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0A192F]">
                  بيانات الأبناء ({manStudents.length})
                </span>
                {manStudents.length < 5 && (
                  <button
                    type="button"
                    onClick={() =>
                      setManStudents((prev) => [
                        ...prev,
                        {
                          fullName: "",
                          grade: SCHOOL_GRADES[0],
                          gender: "ذكر",
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#1B5DA6] border border-slate-200"
                  >
                    <Plus className="h-3 w-3" />
                    <span>إضافة طالب</span>
                  </button>
                )}
              </div>

              {manStudents.map((st, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center"
                >
                  <input
                    type="text"
                    required
                    value={st.fullName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setManStudents((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, fullName: val } : item
                        )
                      );
                    }}
                    placeholder="مثال: فيصل خالد اليامي"
                    className="sm:col-span-6 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <select
                    value={st.grade}
                    onChange={(e) => {
                      const val = e.target.value;
                      setManStudents((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, grade: val } : item
                        )
                      );
                    }}
                    className="sm:col-span-4 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  >
                    {SCHOOL_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <div className="sm:col-span-2 flex items-center gap-1">
                    <select
                      value={st.gender}
                      onChange={(e) => {
                        const val = e.target.value as "ذكر" | "أنثى";
                        setManStudents((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, gender: val } : item
                          )
                        );
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs"
                    >
                      <option value="ذكر">ذكر</option>
                      <option value="أنثى">أنثى</option>
                    </select>
                    {manStudents.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setManStudents((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="p-1.5 text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  الباقة
                </label>
                <select
                  value={manPackageId}
                  onChange={(e) => setManPackageId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  الفترة
                </label>
                <select
                  value={manBillingCycle}
                  onChange={(e) =>
                    setManBillingCycle(e.target.value as BillingCycle)
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="monthly">شهري</option>
                  <option value="term">فصل دراسي</option>
                  <option value="annual">عام دراسي</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  الحافلة
                </label>
                <select
                  value={manBusId}
                  onChange={(e) => setManBusId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
                >
                  {buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.busNumber} ({b.driverName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  المبلغ المدفوع (ر.س)
                </label>
                <input
                  type="number"
                  min={0}
                  value={manPaidAmount}
                  onChange={(e) => setManPaidAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums text-[#1B5DA6]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  الحي السكني
                </label>
                <select
                  value={manNeighborhood}
                  onChange={(e) => setManNeighborhood(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {NAJRAN_NEIGHBORHOODS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  طريقة السداد
                </label>
                <select
                  value={manPaymentMethod}
                  onChange={(e) =>
                    setManPaymentMethod(e.target.value as PaymentMethod)
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="cash_48h">نقدي (كاش)</option>
                  <option value="bank_transfer">تحويل بنكي</option>
                  <option value="apple_pay">Apple Pay</option>
                  <option value="mada">مدى / فيزا</option>
                  <option value="stc_pay">STC Pay</option>
                  <option value="deferred_end_month">مؤجل (موعد 27)</option>
                </select>
              </div>
            </div>

            <LeafletMapPicker
              lat={manLat}
              lng={manLng}
              heightClass="h-56"
              onChange={(la, ln) => {
                setManLat(la);
                setManLng(ln);
              }}
            />

            {manFormError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700">
                {manFormError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
              >
                اعتماد الاشتراك وتجهيز رسالة الواتساب
              </button>
            </div>
          </form>
        </div>
      )}

      {waModalSub && (
        <WhatsAppCredentialsModal
          subscription={waModalSub}
          buses={buses}
          onClose={() => setWaModalSub(null)}
        />
      )}

      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setPreviewImage(null)}
            className="fixed inset-0 bg-[#0A192F]/50 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#0A192F]">
                {previewImage.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.title}
              className="mt-4 max-h-[65vh] w-full rounded-xl border border-slate-200 object-contain"
            />
          </div>
        </div>
      )}

      {/* Staff Credentials & Parent Password Lookup Modal */}
      {credModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setCredModalOpen(false)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (adminAuth?.role === "general_manager") {
                  updateStaffCredentials(
                    "generalManager",
                    gmUserDraft,
                    gmPassDraft
                  );
                  updateStaffCredentials(
                    "accountant",
                    accUserDraft,
                    accPassDraft
                  );
                  updateStaffCredentials("driver", drvUserDraft, drvPassDraft);
                } else if (adminAuth?.role === "accountant") {
                  updateStaffCredentials(
                    "accountant",
                    accUserDraft,
                    accPassDraft
                  );
                }
                setCredSavedNote("تم تحديث بيانات الدخول وحفظها بنجاح.");
                setTimeout(() => setCredSavedNote(""), 3000);
              }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#E85D2A]" />
                  <h3 className="text-base font-bold text-[#111827]">
                    تغيير اسم المستخدم وكلمة المرور
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCredModalOpen(false)}
                  className="rounded-full border border-slate-200 p-1.5 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {adminAuth?.role === "general_manager" && (
                <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5 space-y-2">
                  <p className="text-xs font-bold text-[#111827]">
                    حساب المدير العام
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={gmUserDraft}
                      onChange={(e) => setGmUserDraft(e.target.value)}
                      placeholder="اسم المستخدم"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      value={gmPassDraft}
                      onChange={(e) => setGmPassDraft(e.target.value)}
                      placeholder="كلمة المرور"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#1B5DA6]">
                  حساب المحاسب المالي
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={accUserDraft}
                    onChange={(e) => setAccUserDraft(e.target.value)}
                    placeholder="اسم المستخدم"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs tabular-nums"
                  />
                  <input
                    type="text"
                    required
                    value={accPassDraft}
                    onChange={(e) => setAccPassDraft(e.target.value)}
                    placeholder="كلمة المرور"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs tabular-nums"
                  />
                </div>
              </div>

              {adminAuth?.role === "general_manager" && (
                <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5 space-y-2">
                  <p className="text-xs font-bold text-[#E85D2A]">
                    حساب السائق الميداني العام
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={drvUserDraft}
                      onChange={(e) => setDrvUserDraft(e.target.value)}
                      placeholder="اسم المستخدم"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      value={drvPassDraft}
                      onChange={(e) => setDrvPassDraft(e.target.value)}
                      placeholder="كلمة المرور"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                </div>
              )}

              {credSavedNote && (
                <p className="text-xs font-bold text-emerald-700">
                  {credSavedNote}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCredModalOpen(false)}
                  className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  إغلاق
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white hover:bg-[#111827]"
                >
                  حفظ التغييرات
                </button>
              </div>
            </form>

            {/* Parent Password Lookup by Phone / Reference / Name */}
            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <p className="text-xs font-bold text-[#0A192F]">
                استعلام عن كلمة السر الحالية لولي الأمر (برقم الجوال أو المرجع)
              </p>
              <input
                type="text"
                value={passwordLookupQuery}
                onChange={(e) => setPasswordLookupQuery(e.target.value)}
                placeholder="اكتب رقم الجوال أو المرجع أو اسم ولي الأمر..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs tabular-nums"
              />
              {passwordLookupMatches.length > 0 && (
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3">
                  {passwordLookupMatches.map((m) => (
                    <div key={m.id} className="py-2 text-xs space-y-0.5">
                      <p className="font-bold text-[#0A192F]">
                        {m.parentName} ({m.referenceCode})
                      </p>
                      <p className="text-slate-600 tabular-nums">
                        جوال/مستخدم:{" "}
                        <strong>{m.username || m.primaryPhone}</strong> • كلمة
                        السر الحالية:{" "}
                        <strong className="text-[#1B5DA6]">
                          {m.password || "1234"}
                        </strong>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ErrorBoundary fallbackTitle="تعذر عرض لوحة الإدارة والمحاسبة مؤقتاً">
      <AdminDashboardInner />
    </ErrorBoundary>
  );
}
