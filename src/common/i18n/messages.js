// All user-facing text of the API. Keys are the error / field codes the app checks.
// Arabic is the default language: if a text has no English yet, Arabic is sent.
export const messages = {
  // ---- request-level errors ----
  unauthorized: { ar: 'يجب تسجيل الدخول أولًا', en: 'Authentication required' },
  forbidden: { ar: 'ليس لديك صلاحية لهذا الإجراء', en: 'You do not have permission to do this' },
  invalid_credentials: {
    ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    en: 'Invalid email or password',
  },
  email_taken: { ar: 'هذا البريد الإلكتروني مسجّل بالفعل', en: 'Email already registered' },
  phone_taken: { ar: 'رقم الهاتف مسجّل بالفعل', en: 'Phone number already registered' },
  google_taken: {
    ar: 'حساب جوجل هذا مرتبط بحساب آخر',
    en: 'This Google account is linked to another account',
  },
  invalid_refresh_token: {
    ar: 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى',
    en: 'Invalid refresh token',
  },
  wrong_password: { ar: 'كلمة المرور غير صحيحة', en: 'Password is incorrect' },
  no_password_set: { ar: 'هذا الحساب لا يستخدم كلمة مرور', en: 'This account has no password' },
  invalid_otp: {
    ar: 'رمز التحقق غير صحيح أو منتهي الصلاحية',
    en: 'The verification code is wrong or has expired',
  },
  invalid_google_token: {
    ar: 'تعذّر التحقق من حساب جوجل',
    en: 'Could not verify the Google sign-in',
  },
  provider_unavailable: {
    ar: 'طريقة تسجيل الدخول هذه غير متاحة الآن، حاول لاحقًا',
    en: 'This sign-in method is not available right now',
  },
  not_a_guest: { ar: 'هذا الحساب ليس حساب ضيف', en: 'This account is not a guest account' },
  validation_failed: { ar: 'بعض البيانات غير صحيحة', en: 'Some of the data is invalid' },
  rate_limited: {
    ar: 'محاولات كثيرة، حاول مرة أخرى بعد قليل',
    en: 'Too many requests, try again later',
  },
  route_not_found: {
    ar: 'المسار غير موجود: {method} {path}',
    en: 'Route not found: {method} {path}',
  },
  invalid_json: { ar: 'صيغة البيانات المرسلة غير صحيحة', en: 'Invalid JSON body' },
  payload_too_large: { ar: 'حجم البيانات المرسلة كبير جدًا', en: 'Request body is too large' },
  already_exists: { ar: 'العنصر موجود بالفعل', en: 'Resource already exists' },
  bad_request: { ar: 'الطلب غير صحيح', en: 'Bad request' },
  internal_error: {
    ar: 'حدث خطأ غير متوقع، حاول مرة أخرى لاحقًا',
    en: 'Something went wrong, please try again later',
  },
  not_implemented: {
    ar: 'هذه الميزة غير متاحة بعد: {feature}',
    en: '{feature} is not implemented yet',
  },

  // ---- plants, places, care ----
  plant_not_found: { ar: 'النبتة غير موجودة', en: 'Plant not found' },
  place_not_found: { ar: 'المكان غير موجود', en: 'Place not found' },
  user_plant_not_found: {
    ar: 'هذه النبتة غير موجودة في حديقتك',
    en: 'Plant not found in your garden',
  },
  task_not_found: { ar: 'المهمة غير موجودة', en: 'Task not found' },
  task_not_due: { ar: 'هذه المهمة ليست مستحقة اليوم', en: 'This task is not due today' },
  nothing_to_undo: { ar: 'لا يوجد ما يمكن التراجع عنه', en: 'Nothing to undo' },
  task_not_skippable: { ar: 'لا يمكن تخطي هذه المهمة', en: 'This task cannot be skipped' },

  // ---- field-level codes (inside error.details[].code) ----
  field_required: { ar: 'هذا الحقل مطلوب', en: 'This field is required' },
  field_invalid: { ar: 'القيمة غير صحيحة', en: 'Invalid value' },
  email_invalid: { ar: 'البريد الإلكتروني غير صحيح', en: 'A valid email is required' },
  password_length: {
    ar: 'كلمة المرور يجب أن تكون من 8 إلى 72 حرفًا',
    en: 'Password must be 8 to 72 characters',
  },
  password_same_as_current: {
    ar: 'كلمة المرور الجديدة يجب أن تختلف عن الحالية',
    en: 'The new password must be different from the current one',
  },
  phone_invalid: {
    ar: 'رقم الهاتف غير صحيح، اكتبه بالصيغة الدولية مثل +201001234567',
    en: 'Phone number is not valid, use international format like +201001234567',
  },
  otp_format: { ar: 'رمز التحقق مكوّن من 6 أرقام', en: 'The code is 6 digits' },
  name_length: { ar: 'الاسم يجب أن يكون من 1 إلى 100 حرف', en: 'Name must be 1 to 100 characters' },
  nickname_length: {
    ar: 'الاسم المستعار يجب أن يكون من 1 إلى 40 حرفًا',
    en: 'Nickname must be 1 to 40 characters',
  },
  text_length: { ar: 'طول النص غير مناسب', en: 'The text length is not valid' },
  language_invalid: { ar: 'اللغة يجب أن تكون ar أو en', en: 'Must be "ar" or "en"' },
  user_type_invalid: {
    ar: 'نوع المستخدم يجب أن يكون home أو farm',
    en: 'Must be "home" or "farm"',
  },
  enum_invalid: { ar: 'هذه القيمة غير مسموح بها', en: 'This value is not allowed' },
  id_invalid: { ar: 'المعرّف غير صحيح', en: 'Invalid id' },
  date_invalid: {
    ar: 'التاريخ غير صحيح، استخدم الصيغة YYYY-MM-DD',
    en: 'Use the date format YYYY-MM-DD',
  },
  date_in_future: {
    ar: 'التاريخ لا يمكن أن يكون في المستقبل',
    en: 'The date cannot be in the future',
  },
  lat_invalid: {
    ar: 'خط العرض يجب أن يكون بين -90 و 90',
    en: 'Latitude must be between -90 and 90',
  },
  lng_invalid: {
    ar: 'خط الطول يجب أن يكون بين -180 و 180',
    en: 'Longitude must be between -180 and 180',
  },
  coordinates_pair: {
    ar: 'أرسل خط العرض وخط الطول معًا',
    en: 'Send latitude and longitude together',
  },
  page_invalid: { ar: 'رقم الصفحة يجب أن يكون 1 أو أكثر', en: 'page must be 1 or more' },
  limit_invalid: { ar: 'عدد العناصر يجب أن يكون من 1 إلى 100', en: 'limit must be 1 to 100' },
  no_fields: { ar: 'أرسل حقلًا واحدًا على الأقل', en: 'Send at least one field' },
  snooze_invalid: {
    ar: 'وقت التأجيل يجب أن يكون لاحقًا اليوم',
    en: 'The snooze time must be later today',
  },
  time_invalid: { ar: 'الوقت يجب أن يكون بصيغة HH:MM', en: 'Use the time format HH:MM' },
  boolean_invalid: { ar: 'القيمة يجب أن تكون true أو false', en: 'Must be true or false' },
  auth_method_required: {
    ar: 'أرسل البريد وكلمة المرور، أو رقم الهاتف والرمز، أو رمز جوجل',
    en: 'Send email and password, or phone and code, or a Google token',
  },
};
