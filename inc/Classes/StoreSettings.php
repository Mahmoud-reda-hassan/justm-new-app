<?php
/** قراءة إعدادات المتجر الإلكتروني (store/settings.php). المتجر اختياري: لو المجلد مش موجود أو مقفول، كل حاجة بتتصرف كأنه مش موجود. */
class StoreSettings {
    private static $cfg = null;
    public static function all(): array {
        if (self::$cfg === null) {
            self::$cfg = [];
            $f = dirname(__DIR__, 2) . '/store/settings.php';
            if (is_file($f)) { $c = @include $f; if (is_array($c)) { self::$cfg = $c; } }
            // إعدادات محلية بتكتبها شاشة تفعيل المتجر (مش بتتمسح مع الـ Deploy، ومتجاهَلة في git)
            $l = dirname(__DIR__, 2) . '/store/settings.local.php';
            if (is_file($l)) { $c = @include $l; if (is_array($c)) { self::$cfg = array_merge(self::$cfg, $c); } }
        }
        return self::$cfg;
    }
    public static function reset(): void { self::$cfg = null; }
    public static function enabled(): bool { return !empty(self::all()['enabled']); }
    public static function userId(): int { return (int)(self::all()['user_id'] ?? 0); }
    public static function orderType(): int { return (int)(self::all()['order_type'] ?? 6); }
}
