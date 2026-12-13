-- رقم تواصل إضافي (اختياري) لأمر البيع: العميل أحيانًا يسجل رقمين لأن شبكته ضعيفة.
-- TEL_ID2 يشير لسجل في telephones (الرقم يتسجل بشكل دائم في أرقام العميل)، TELEPHONE2 نسخة نصية كما في TELEPHONE.
-- إضافات فقط، آمن للتكرار (MariaDB 10.2+). الكود يعمل بدونه (الحقل الإضافي لا يظهر لحين تشغيله).
ALTER TABLE `orders`
  ADD COLUMN IF NOT EXISTS `TEL_ID2` int(11) NULL DEFAULT NULL COMMENT 'رقم التواصل الإضافي (telephones.TEL_ID)',
  ADD COLUMN IF NOT EXISTS `TELEPHONE2` varchar(20) NULL DEFAULT NULL COMMENT 'نسخة نصية من رقم التواصل الإضافي';
