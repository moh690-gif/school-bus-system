import {
  BusInfo,
  InstallmentRequest,
  InstitutionalSettings,
  LocationChangeRequest,
  PackageTier,
  ParentNotification,
  SiteContentConfig,
  Subscription,
} from "@/types/transport";

export const SCHOOL_GRADES = [
  "KG1 (كي جي ون)",
  "KG2 (كي جي تو)",
  "KG3 (كي جي ثري)",
  "الأول الابتدائي",
  "الثاني الابتدائي",
  "الثالث الابتدائي",
  "الرابع الابتدائي",
  "الخامس الابتدائي",
  "السادس الابتدائي",
  "الأول المتوسط",
  "الثاني المتوسط",
  "الثالث المتوسط",
  "الأول الثانوي",
  "الثاني الثانوي",
  "الثالث الثانوي",
];

export const NAJRAN_NEIGHBORHOODS = [
  "حي الفهد",
  "حي الفيصلية",
  "حي الضباط",
  "حي العريسة",
  "حي الخالدية",
  "حي الأمير مشعل",
  "حي المخيم",
  "حي دحضة",
  "حي الحضن",
  "حي الغويلا",
  "حي الشرفة",
  "حي أبا السعود",
];

export const RIYADH_NEIGHBORHOODS = NAJRAN_NEIGHBORHOODS;

export const INSTITUTIONAL_SETTINGS: InstitutionalSettings = {
  schoolName: "مدارس الإبداع في التطوير العالمية (CDS) — نجران",
  platformName: "منصة النقل المدرسي | مدارس الإبداع في التطوير العالمية",
  bankName: "مصرف الراجحي",
  accountHolder: "مدارس الإبداع في التطوير العالمية — قطاع النقل",
  iban: "SA44 8000 0219 6080 1094 5210",
  fleetSupervisorName: "إدارة الحركة والنقل المدرسي",
  fleetSupervisorPhone: "+966553622405",
  accountingPhone: "+966538733533",
  whatsappNumber: "966553622405",
  morningWindow: "06:10 ص — 07:05 ص",
  returnWindow: "01:15 م — 02:30 م",
  schoolLat: 17.532962,
  schoolLng: 44.213658,
  mapsUrl: "https://maps.app.goo.gl/tNRavTw45eaJKAEQA",
  social: {
    x: "https://x.com/alabdaa_scchool?s=20",
    instagram: "https://www.instagram.com/alabdaa.school?lqvp=anpoMzRzbXpzdm8y",
    snapchat: "https://snapchat.com/t/gcsJe2jb",
    tiktok: "https://www.tiktok.com/@alabdaa.school?is_from_webapp=1&sender_device=pc",
  },
};

export const INITIAL_SITE_CONTENT: SiteContentConfig = {
  headerPortalBtnText: "بوابة الدخول",
  headerActionHref: "/subscribe",
  navLinks: [
    { id: "nav-1", label: "الرئيسية", href: "/" },
    { id: "nav-2", label: "الباقات", href: "/packages" },
    { id: "nav-3", label: "الاشتراك", href: "/subscribe" },
    { id: "nav-4", label: "الأسئلة والتواصل", href: "/faq" },
  ],
  heroTitleLine1: "نقل مدرسي ذكي",
  heroTitleLine2: "بمعايير أمان موثقة",
  heroTrustLabel: "",
  heroTrustStars: "",
  heroCutoutHref: "/subscribe",
  heroSlides: [
    {
      id: "slide-1",
      image: "/hero-1.webp",
      tag: "أسطول حافلات CDS الحديث — نجران",
      title: "تغطية شاملة",
      subtitle: "الفهد • الفيصلية • الضباط — وصول منضبط من المنزل إلى بوابة المدرسة.",
    },
    {
      id: "slide-2",
      image: "/hero-2.webp",
      tag: "المقصورة الداخلية المجهزة",
      title: "أمان وموثوقية",
      subtitle: "مقاعد مخصصة لكل طالب من KG1 حتى الثالث الثانوي بأحزمة أمان معتمدة.",
    },
    {
      id: "slide-3",
      image: "/hero-3.webp",
      tag: "التوصيل المباشر للأحياء",
      title: "لباب البيت",
      subtitle: "العريسة • الخالدية • الأمير مشعل — اعتماد كامل على صورة الباب وإحداثيات GPS.",
    },
  ],
  cardsSectionBadge: "تفاصيل الخدمة",
  cardsSectionTitle: "كيف نضمن راحة بالك كل صباح؟",
  photoCards: [
    {
      id: "card-1",
      title: "من باب المنزل",
      subtitle: "تثبيت موقع البوابة بدقة على الخريطة التفاعلية",
      image: "/hero-3.webp",
      href: "/subscribe",
      requiresAuth: false,
    },
    {
      id: "card-2",
      title: "توثيق البوابة والوصول",
      subtitle: "حفظ بيانات البوابة لضمان دقة وقوف الحافلة",
      image: "/door-sample.webp",
      href: "/parent",
      requiresAuth: true,
    },
    {
      id: "card-3",
      title: "مقصورة آمنة ومريحة",
      subtitle: "أحزمة أمان ثلاثية ومقاعد مخصصة لكل طالب",
      image: "/hero-2.webp",
      href: "/packages",
      requiresAuth: false,
    },
    {
      id: "card-4",
      title: "متابعة الكشف والرحلات",
      subtitle: "كشف مالي واضح وإبلاغ فوري عن الغياب للمسجلين",
      image: "/hero-1.webp",
      href: "/parent",
      requiresAuth: true,
    },
  ],
  servicesSectionBadge: "خدمات أولياء الأمور والزوار",
  servicesSectionTitle: "كل ما تحتاجه لمتابعة اشتراك أبنائك",
  servicesSectionLinkLabel: "استعرض باقات النقل المعتمدة",
  servicesSectionLinkHref: "/packages",
  servicePillars: [
    {
      id: "account",
      label: "كشف الحساب المالي",
      image: "/hero-1.webp",
      text: "مراجعة إجمالي العقد، الدفعات المسددة، المتبقي، ودفع قسط جديد برفع الإيصال (يتطلب تسجيل دخول ولي الأمر).",
      href: "/parent",
      cta: "دخول لكشف الحساب",
      requiresAuth: true,
    },
    {
      id: "buses",
      label: "بيانات الحافلات والمسارات",
      image: "/hero-2.webp",
      text: "استعراض الباقات والأحياء المخدومة للجميع، والاطلاع على رقم الباص المخصص واسم السائق للمشتركين المسجلين.",
      href: "/packages",
      cta: "استعراض المسارات والباقات",
      requiresAuth: false,
    },
    {
      id: "absence",
      label: "إبلاغ الغياب اليومي",
      image: "/hero-3.webp",
      text: "إبلاغ فوري عن غياب الطالب (ذهاب فقط / عودة فقط / يوم كامل) من بوابة ولي الأمر المعتمدة.",
      href: "/parent",
      cta: "دخول لإبلاغ الغياب",
      requiresAuth: true,
    },
    {
      id: "location",
      label: "التسجيل وتحديث الموقع",
      image: "/door-sample.webp",
      text: "تسجيل اشتراك جديد بالخريطة وصورة الباب، أو رفع طلب تغيير موقع السكن لحسابات أولياء الأمور المسجلين.",
      href: "/subscribe",
      cta: "تقديم اشتراك جديد",
      requiresAuth: false,
    },
  ],
  ctaBackgroundImage: "/hero-3.webp",
  ctaHeadline: "سجّل أبناءك الآن في منظومة النقل المدرسي لمدارس الإبداع في التطوير",
  ctaSubtitle:
    "اختر الباقة المناسبة لحيّك، ثبّت موقع المنزل على الخريطة، واستلم بيانات دخولك عبر الواتساب فور الاعتماد.",
  ctaPrimaryLabel: "ابدأ التسجيل الآن",
  ctaPrimaryHref: "/subscribe",
  ctaSecondaryLabel: "استعراض الباقات",
  ctaSecondaryHref: "/packages",
  safetyGuidelines: [
    "توثيق باب المنزل يظهر حصراً للسائق المعتمد على المسار.",
    "لا يُعتمد الاشتراك نهائياً إلا بعد مطابقة السداد أو الموافقة الإدارية.",
    "تصدر بيانات دخول ولي الأمر فور اعتماد الطلب وتُرسل عبر الواتساب.",
  ],
  faqItems: [
    {
      id: "faq-1",
      q: "كيف يتم احتساب خصم الأشقاء عند تسجيل أكثر من طالب؟",
      a: "عند إضافة أكثر من طالب ضمن نفس طلب الاشتراك (من طالبين وحتى 5 طلاب)، يقوم النظام تلقائياً بتطبيق خصم الأشقاء المحدد في الباقة على كل شقيق إضافي ابتداءً من الطالب الثاني، ويظهر الصافي فوراً في الملخص المالي.",
    },
    {
      id: "faq-2",
      q: "لماذا يُطلب تحديد الموقع على الخريطة وإرفاق صورة باب المنزل؟",
      a: "تعتمد مدارس الإبداع في التطوير (CDS) على التوثيق البصري والجغرافي لضمان وقوف الحافلة أمام المنزل الصحيح من اليوم الأول دون تأخير أو اتصالات متكررة في ساعات الصباح الباكر.",
    },
    {
      id: "faq-3",
      q: "متى أستلم اسم المستخدم وكلمة المرور لبوابة ولي الأمر؟",
      a: "بمجرد مراجعة الإدارة لطلب الاشتراك وتأكيد السداد وتوزيع الطلاب على الحافلة المناسبة، يكون اسم المستخدم هو رقم جوالك المسجل ويُرسل لك مع كلمة المرور عبر الواتساب.",
    },
    {
      id: "faq-4",
      q: "كيف أبلغ السائق في حال غياب ابني أو ابنتي في يوم معين؟",
      a: "من داخل بوابة ولي الأمر، يمكنك الضغط على زر «إبلاغ عن غياب اليوم» بجانب اسم الطالب واختيار (ذهاب فقط / عودة فقط / يوم كامل)، ليظهر فوراً تنبيه أحمر واضح في شاشة السائق الميدانية بعدم المرور عليه.",
    },
    {
      id: "faq-5",
      q: "ماذا لو انتقلت الأسرة إلى منزل جديد خلال الفصل الدراسي؟",
      a: "يمكن لولي الأمر رفع «طلب تغيير موقع المنزل وصورة الباب» مباشرة من حسابه في البوابة، وتتم مراجعته من الإدارة لتحديث مسار الحافلة أو إعادة التوزيع بسلاسة.",
    },
    {
      id: "faq-6",
      q: "ما هي خيارات السداد المتاحة؟ وهل يمكن دفع قسط جديد من البوابة؟",
      a: "نوفر التحويل البنكي بالآيبان، السداد النقدي في المدرسة خلال 48 ساعة، والسداد المؤجل لنهاية الشهر. كما يمكن لولي الأمر المشترك دفع قسط جديد ورفع إيصال التحويل مباشرة من حسابه.",
    },
  ],
};

export const INITIAL_PACKAGES: PackageTier[] = [
  {
    id: "pkg-north-round",
    name: "باقة الأحياء القريبة الشاملة",
    tagline:
      "نقل منتظم ذهاباً وإياباً لأحياء وسط وشمال نجران لجميع المراحل من KG1 إلى الثالث الثانوي",
    tripDirection: "round_trip",
    monthlyPrice: 550,
    termPrice: 1550,
    annualPrice: 4400,
    siblingDiscountPercent: 15,
    neighborhoods: [
      "حي الفهد",
      "حي الفيصلية",
      "حي الضباط",
      "حي الخالدية",
      "حي الأمير مشعل",
    ],
    features: [
      "رحلة ذهاب صباحية مضبوطة الموعد ورحلة عودة مباشرة للمنزل",
      "توثيق موقع المنزل عبر الخريطة وصورة الباب للسائق المخصص",
      "خصم تلقائي 15% لكل شقيق إضافي مسجل في نفس العقد",
      "إشعار غياب فوري عبر بوابة ولي الأمر يظهر مباشرة في شاشة السائق",
      "خدمة متكاملة لطلاب KG1 - KG3 والابتدائي والمتوسط والثانوي",
    ],
    badgeText: "الأكثر اعتماداً",
    active: true,
  },
  {
    id: "pkg-vip-express",
    name: "باقة المسار السريع (أولوية الوقوف)",
    tagline:
      "مسارات مختصرة بعدد طلاب محدود لضمان وصول أسرع للمدرسة بأحياء نجران",
    tripDirection: "round_trip",
    monthlyPrice: 750,
    termPrice: 2100,
    annualPrice: 5900,
    siblingDiscountPercent: 15,
    neighborhoods: [
      "حي العريسة",
      "حي المخيم",
      "حي دحضة",
      "حي الحضن",
      "حي الغويلا",
    ],
    features: [
      "مسار مختصر لا يتجاوز 14 طالباً في الحافلة لتقليص زمن الرحلة",
      "أولوية في جدولة الصعود الصباحي والتوصيل المبكر عند الانصراف",
      "خصم تلقائي 15% للأشقاء ضمن نفس حساب ولي الأمر",
      "مرافقة وإشراف خاص لطلاب رياض الأطفال (KG1 - KG3)",
      "مرونة طلب تعديل عنوان السكن عبر بوابة ولي الأمر",
    ],
    badgeText: "مسار مختصر",
    active: true,
  },
  {
    id: "pkg-one-way",
    name: "باقة الاتجاه الواحد المرنة",
    tagline:
      "مناسبة للأسر التي تحتاج توصيل الذهاب الصباحي فقط أو رحلة العودة فقط",
    tripDirection: "morning_only",
    monthlyPrice: 380,
    termPrice: 1080,
    annualPrice: 3000,
    siblingDiscountPercent: 10,
    neighborhoods: [
      "حي الفهد",
      "حي الفيصلية",
      "حي الضباط",
      "حي العريسة",
      "حي الشرفة",
      "حي أبا السعود",
    ],
    features: [
      "اختيار رحلة الذهاب الصباحي أو رحلة العودة المسائية حسب رغبة ولي الأمر",
      "نفس معايير السلامة وتوثيق البوابة والنداء الإلكتروني للركوب",
      "خصم 10% للأشقاء المسجلين في نفس الباقة",
      "إمكانية الترقية للباقة الشاملة في أي وقت خلال الفصل الدراسي",
    ],
    badgeText: "مرونة عالية",
    active: true,
  },
  {
    id: "pkg-outer-round",
    name: "باقة الأحياء الممتدة",
    tagline:
      "تغطية منتظمة لأحياء الشرفة وأبا السعود ودحضة والغويلا مع جدولة ثابتة",
    tripDirection: "round_trip",
    monthlyPrice: 620,
    termPrice: 1750,
    annualPrice: 4900,
    siblingDiscountPercent: 15,
    neighborhoods: ["حي الشرفة", "حي أبا السعود", "حي دحضة", "حي الغويلا"],
    features: [
      "حافلات مكيفة ومجهزة بكامل وسائل السلامة ومشرف مخصص",
      "توثيق موقع المنزل عبر Google Maps وصورة البوابة",
      "خصم 15% تلقائي للأشقاء ضمن نفس الطلب",
      "متابعة حالة الصعود والتوصيل عبر بوابة ولي الأمر",
    ],
    badgeText: "تغطية شاملة",
    active: true,
  },
];

// القوائم التالية فارغة تماماً لإدخال البيانات الفعلية للمدرسة فقط
export const INITIAL_BUSES: BusInfo[] = [];

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [];

export const INITIAL_LOCATION_REQUESTS: LocationChangeRequest[] = [];

export const INITIAL_INSTALLMENT_REQUESTS: InstallmentRequest[] = [];

export const INITIAL_PARENT_NOTIFICATIONS: ParentNotification[] = [];
