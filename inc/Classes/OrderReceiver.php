<?php
/**
 * اسم المستلم لأمر البيع (orders.RECEIVER_NAME). فاضي = يُعرض اسم العميل.
 * الكود يعمل بدون الـ migration (يرجع اسم العميل زي ما هو).
 */
class OrderReceiver {
    private static $ready = null;

    public static function ready($conn): bool {
        if (self::$ready === null) {
            try {
                $q = $conn->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'RECEIVER_NAME'");
                self::$ready = ((int)$q->fetchColumn() === 1);
            } catch (Throwable $e) { self::$ready = false; }
        }
        return self::$ready;
    }

    /** تعبير الاسم المعروض: اسم المستلم لو موجود وإلا اسم العميل */
    public static function expr($conn, string $o = 'A', string $c = 'H'): string {
        return self::ready($conn) ? "COALESCE(NULLIF($o.RECEIVER_NAME, ''), $c.CLIENT_NAME)" : "$c.CLIENT_NAME";
    }

    /** اسم مستلم منظّف (أو null) */
    public static function clean($v): ?string {
        $v = trim(preg_replace('/\s+/u', ' ', strip_tags((string)$v)));
        return $v === '' ? null : mb_substr($v, 0, 100);
    }
}
