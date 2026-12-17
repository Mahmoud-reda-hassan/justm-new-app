-- اسم المستلم على أمر البيع (اختياري): نسخة نصية مثل ADDRESS/TELEPHONE.
-- لو فاضي يُعرض اسم العميل من سجله. إضافة فقط، آمن للتكرار (MariaDB 10.2+). الكود يعمل بدونه.
-- للتراجع (يدويًا، بعد التأكد): ALTER TABLE `orders` DROP COLUMN `RECEIVER_NAME`;
ALTER TABLE `orders`
  ADD COLUMN IF NOT EXISTS `RECEIVER_NAME` varchar(100) NULL DEFAULT NULL COMMENT 'اسم المستلم (لو مختلف عن اسم العميل)';
