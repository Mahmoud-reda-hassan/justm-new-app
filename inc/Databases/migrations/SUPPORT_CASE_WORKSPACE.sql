-- مساحة عمل تذاكر الدعم: مسؤول/أولوية/أول رد + نوع الرسالة (نص/كارت) + ملاحظات داخلية.
-- إضافات فقط (لا حذف ولا تعديل لبيانات موجودة). آمن للتشغيل أكثر من مرة (MariaDB 10.2+).
-- شغّله على نسخة تجريبية أولاً. الكود يعمل بدونه (المزايا الجديدة تظهر بعد تشغيله).

ALTER TABLE `order_service`
  ADD COLUMN IF NOT EXISTS `OS_ASSIGNED_TO`   bigint(20) NULL DEFAULT NULL COMMENT 'الإداري المسؤول',
  ADD COLUMN IF NOT EXISTS `OS_PRIORITY`      tinyint(1)  NOT NULL DEFAULT 1 COMMENT '0 منخفضة | 1 عادية | 2 عالية',
  ADD COLUMN IF NOT EXISTS `OS_FIRST_REPLY_AT` timestamp  NULL DEFAULT NULL COMMENT 'وقت أول رد من الإدارة';

ALTER TABLE `order_service_text`
  ADD COLUMN IF NOT EXISTS `OSTX_KIND`     tinyint(1) NOT NULL DEFAULT 0 COMMENT '0 نص | 1 كارت بيانات | 2 قرار',
  ADD COLUMN IF NOT EXISTS `OSTX_INTERNAL` tinyint(1) NOT NULL DEFAULT 0 COMMENT '1 = ملاحظة داخلية للإدارة فقط',
  ADD COLUMN IF NOT EXISTS `OSTX_PAYLOAD`  mediumtext NULL DEFAULT NULL COMMENT 'بيانات الكارت JSON (لقطة وقت الإرسال)';

-- فهرس لصندوق الوارد
ALTER TABLE `order_service`
  ADD INDEX IF NOT EXISTS `idx_os_status_assigned` (`OS_STATUSE`,`OS_ASSIGNED_TO`);
