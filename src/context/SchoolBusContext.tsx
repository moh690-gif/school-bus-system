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
  ) => Promise<AdminAuthSession | DriverAuthSession | null>;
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
