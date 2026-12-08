<?php
/**
 * رقم التواصل الإضافي لأمر البيع (orders.TEL_ID2 / TELEPHONE2).
 * الحد الأقصى رقمان للأمر: الأساسي + إضافي واحد. الكود يعمل بدون الـ migration (يرجع NULL).
 */
class OrderPhone {
    private static $ready = null;

    public static function ready($conn): bool {
        if (self::$ready === null) {
            try {
                $q = $conn->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME IN ('TEL_ID2','TELEPHONE2')");
                self::$ready = ((int)$q->fetchColumn() === 2);
            } catch (Throwable $e) { self::$ready = false; }
        }
        return self::$ready;
    }

    /** عمود للـ SELECT: ", A.TEL_ID2, A.TELEPHONE2" أو NULL بنفس الأسماء */
    public static function cols($conn, string $alias = 'A'): string {
        return self::ready($conn)
            ? ", $alias.TEL_ID2, $alias.TELEPHONE2"
            : ", NULL AS TEL_ID2, NULL AS TELEPHONE2";
    }

    /** تنظيف رقم هاتف (أرقام فقط مع + في البداية) */
    public static function clean($v): string {
        $v = preg_replace('/[^0-9+]/', '', (string)$v);
        return substr($v, 0, 15);
    }
}
