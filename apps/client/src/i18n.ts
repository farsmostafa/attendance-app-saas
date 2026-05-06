import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

const en = {
  common: {
    loading: 'Loading...',
    error: 'An error occurred',
    retry: 'Retry',
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    search: 'Search',
    noData: 'No data available',
  },
  auth: {
    signIn: 'Sign In',
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot Password?',
    resetPassword: 'Reset Password',
    deviceBind: 'Bind Device',
    tenantSetup: 'Company Setup',
  },
  attendance: {
    checkIn: 'Check In',
    checkOut: 'Check Out',
    checkedIn: 'Checked In',
    checkedOut: 'Checked Out',
    late: 'Late',
    earlyLeave: 'Left Early',
    overtime: 'Overtime',
    worked: 'Worked',
  },
};

const ar = {
  common: {
    loading: 'جاري التحميل...',
    error: 'حدث خطأ',
    retry: 'إعادة المحاولة',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    save: 'حفظ',
    delete: 'حذف',
    edit: 'تعديل',
    search: 'بحث',
    noData: 'لا توجد بيانات',
  },
  auth: {
    signIn: 'تسجيل الدخول',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    forgotPassword: 'نسيت كلمة المرور؟',
    resetPassword: 'إعادة تعيين كلمة المرور',
    deviceBind: 'ربط الجهاز',
    tenantSetup: 'إعداد الشركة',
  },
  attendance: {
    checkIn: 'تسجيل الحضور',
    checkOut: 'تسجيل الانصراف',
    checkedIn: 'تم تسجيل الحضور',
    checkedOut: 'تم تسجيل الانصراف',
    late: 'متأخر',
    earlyLeave: 'مغادرة مبكرة',
    overtime: 'عمل إضافي',
    worked: 'ساعات العمل',
  },
};

const defaultLocale = getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
  },
  lng: defaultLocale,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
export { i18n };
