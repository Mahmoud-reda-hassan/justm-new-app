-- =====================================================================
-- تصحيح الأوامر التي أُعيد شحنها قبل تفعيل "محاولات الشحن" (ATTEMPT_STARTED_AT = NULL)
-- المشكلة: عند استلام عهدة أمر معاد شحنه تظهر رسالة "Collection already posted"
--          لأن قيد تحصيل المحاولة القديمة (رسم الشحن/المرتجع) يُحسب كأنه تحصيل المحاولة الحالية.
-- الحل: تسجيل وقت آخر إعادة شحن (من سجل الأمر ORDERS_LOG) في ATTEMPT_STARTED_AT.
-- لا يغيّر أي قيد محاسبي ولا أي مبلغ ولا LAST_UPDATE، ولا يُشغَّل تلقائيًا من صفحة التحديث.
-- يشغَّل يدويًا: الخطوة 1 (معاينة) أولًا، راجع الأوامر، ثم الخطوة 2.
-- يلزم أولًا تطبيق PHASE1J_ORDER_ATTEMPT.sql (يضيف العمودين).
-- خذ نسخة احتياطية قبل الخطوة 2.
-- =====================================================================

-- ---------- الخطوة 1: معاينة (قراءة فقط) ----------
SELECT o.ORDER_ID, o.SUB_ORDER_ID, o.ORDER_STATUS, o.ORDER_SUCCESS, o.ATTEMPT_NO, o.ATTEMPT_STARTED_AT AS الحالي,
       r.last_reship AS سيصبح,
       (SELECT MAX(e.created_at) FROM journal_entries e
         WHERE e.reference_type='COURIER_COLLECTION' AND e.reference_id=o.ORDER_ID AND e.status='POSTED') AS اخر_قيد_تحصيل
FROM orders o
JOIN (
    SELECT ORDER_ID, MAX(DATE_ACTION) AS last_reship
    FROM orders_log
    WHERE LOG_TEXT LIKE '%قام بإعادة شحن امر البيع%'
       OR LOG_TEXT LIKE '%قام بإعادة تأهيل امر البيع لإعادة الشحن%'
    GROUP BY ORDER_ID
) r ON r.ORDER_ID = o.ORDER_ID
WHERE o.ATTEMPT_STARTED_AT IS NULL;

-- ---------- الخطوة 2: التنفيذ (بعد مراجعة المعاينة) ----------
UPDATE orders o
JOIN (
    SELECT ORDER_ID, MAX(DATE_ACTION) AS last_reship
    FROM orders_log
    WHERE LOG_TEXT LIKE '%قام بإعادة شحن امر البيع%'
       OR LOG_TEXT LIKE '%قام بإعادة تأهيل امر البيع لإعادة الشحن%'
    GROUP BY ORDER_ID
) r ON r.ORDER_ID = o.ORDER_ID
SET o.ATTEMPT_STARTED_AT = r.last_reship,
    o.ATTEMPT_NO = GREATEST(o.ATTEMPT_NO, 2),
    o.LAST_UPDATE = o.LAST_UPDATE
WHERE o.ATTEMPT_STARTED_AT IS NULL;
