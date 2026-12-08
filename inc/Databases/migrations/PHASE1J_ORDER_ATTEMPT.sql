-- محاولات شحن الأمر: عند إعادة شحن أمر مرفوض تبدأ محاولة جديدة بدون المساس بالقيود القديمة.
-- ATTEMPT_NO: رقم المحاولة الحالية (1 لكل الأوامر الحالية). ATTEMPT_STARTED_AT: وقت بداية المحاولة الحالية (NULL = لم يُعد شحنه قط).
-- إضافات فقط، آمن للتكرار (MariaDB 10.2+). الكود يعمل بدونه (إعادة الشحن تعمل بالسلوك القديم لحين تشغيله).
ALTER TABLE `orders`
  ADD COLUMN IF NOT EXISTS `ATTEMPT_NO` smallint(6) NOT NULL DEFAULT 1 COMMENT 'رقم محاولة الشحن الحالية',
  ADD COLUMN IF NOT EXISTS `ATTEMPT_STARTED_AT` datetime NULL DEFAULT NULL COMMENT 'بداية المحاولة الحالية بعد إعادة الشحن';
