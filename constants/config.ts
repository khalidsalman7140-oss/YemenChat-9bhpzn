// YemenChat - Configuration & API Endpoints
// Webhook Bridge: Ready for Replit integration

export const APP_CONFIG = {
  name: 'يمن شات',
  nameEn: 'YemenChat',
  tagline: 'منصة اليمن الرقمية الشاملة',
  developer: 'خالد سلمان',
  developerEn: 'Khalid Salman',
  version: '1.0.0',
};

export const CONTACT = {
  whatsapp1: '783701365',
  whatsapp2: '783701365',
  whatsappLink: 'https://wa.me/967783701365',
  whatsappChannel: 'https://whatsapp.com/channel/0029Vb6yu833QxRy2ETpjo14',
  whatsappGroup: 'https://chat.whatsapp.com/EZNenZRfmcBACmA78roWzy',
  telegram: 'tqgskek',
  telegramLink: 'https://t.me/tqgskek',
  email: 'khalidsalman7140@gmail.com',
};

// ============================================================
// WEBHOOK BRIDGE - Replit Integration Layer
// اطار الربط مع Replit - جاهز للتفعيل
// ============================================================
export const API_CONFIG = {
  // Replit server endpoint - replace with your actual Replit URL
  REPLIT_BASE_URL: 'https://yemenchat.replit.app',

  // Webhook endpoints
  ENDPOINTS: {
    submitRequest: '/api/webhook/request',
    userData: '/api/webhook/user-data',
    serviceOrder: '/api/webhook/service-order',
    ping: '/api/ping',
  },

  // Auth header key - "كلمة الفاتح"
  SECRET_KEY_HEADER: 'X-YemenChat-Key',
  SECRET_KEY_PLACEHOLDER: 'ALFATEH_KEY_HERE', // استبدل بكلمة الفاتح الحقيقية

  // Request settings for Yemen's slow internet
  TIMEOUT_MS: 15000,
  RETRY_ATTEMPTS: 3,
};

export const SERVICES = [
  {
    id: '1',
    icon: '💳',
    title: 'تحويل الأموال الرقمية',
    description: 'إتمام التحويلات المالية الإلكترونية بين اليمن والخارج',
    category: 'مالي',
  },
  {
    id: '2',
    icon: '💻',
    title: 'خدمات البرمجة',
    description: 'تطوير تطبيقات، مواقع، وأنظمة برمجية احترافية',
    category: 'تقني',
  },
  {
    id: '3',
    icon: '📋',
    title: 'إنجاز المعاملات الرسمية',
    description: 'مساعدة في إتمام الإجراءات والمعاملات الرسمية',
    category: 'خدمات',
  },
  {
    id: '4',
    icon: '🛒',
    title: 'الشراء من الخارج',
    description: 'شراء المنتجات من المتاجر العالمية وتوصيلها لليمن',
    category: 'تجاري',
  },
  {
    id: '5',
    icon: '🔐',
    title: 'إنشاء الحسابات الرقمية',
    description: 'فتح حسابات في المنصات العالمية المحجوبة في اليمن',
    category: 'تقني',
  },
  {
    id: '6',
    icon: '📞',
    title: 'الدعم الفني والاستشارات',
    description: 'دعم فني متخصص وحلول تقنية لمشاكل الأجهزة والبرامج',
    category: 'دعم',
  },
  {
    id: '7',
    icon: '🎨',
    title: 'التصميم الجرافيكي',
    description: 'تصميم الشعارات، الهويات البصرية، والمحتوى الإعلاني',
    category: 'تصميم',
  },
  {
    id: '8',
    icon: '📱',
    title: 'إدارة التواصل الاجتماعي',
    description: 'إنشاء وإدارة صفحات التواصل الاجتماعي والمحتوى',
    category: 'تسويق',
  },
];
