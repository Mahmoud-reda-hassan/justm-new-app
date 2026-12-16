<?php
require_once __DIR__ . '/StoreSettings.php';
/** شاشة تفعيل المتجر: فحص الحالة، إنشاء مستخدم المتجر، التفعيل/الإيقاف. للمدير العام/المالك فقط (التحقق في الـ controller). */
class StoreSetup {
    const LOGIN = 'store_system';
    protected $db;
    public function __construct($db) { $this->db = $db; }

    public static function localFile(): string { return dirname(__DIR__, 2) . '/store/settings.local.php'; }
    public static function installed(): bool { return is_file(dirname(__DIR__, 2) . '/store/settings.php'); }

    protected function mainBranch(): array {
        $r = $this->db->query("SELECT BR_ID, BR_NAME FROM BRANCHES WHERE BR_MAIN = 1 ORDER BY BR_ID LIMIT 1")->fetch(PDO::FETCH_ASSOC);
        return $r ?: [];
    }
    protected function warehouse(): array {
        $r = $this->db->query("SELECT S.STO_ID, S.STO_NAME FROM STORES S JOIN BRANCHES B ON B.BR_ID = S.BRANCH_ID
            WHERE B.BR_MAIN = 1 AND S.STTY_ID = 2 ORDER BY B.BR_ID, S.STO_ID LIMIT 1")->fetch(PDO::FETCH_ASSOC);
        return $r ?: [];
    }

    public function status(): array {
        $cfg = StoreSettings::all();
        $uid = (int)($cfg['user_id'] ?? 0);
        $user = null;
        if ($uid > 0) {
            $st = $this->db->prepare("SELECT USER_ID, FORENAME, LASTNAME, BRANCH_ID FROM USERS WHERE USER_ID = ?");
            $st->execute([$uid]); $user = $st->fetch(PDO::FETCH_ASSOC) ?: null;
        }
        $br = $this->mainBranch(); $wh = $this->warehouse();
        $ot = (int)($cfg['order_type'] ?? 6);
        $st = $this->db->prepare("SELECT ORDER_TYPE_NAME FROM ORDER_TYPE WHERE ORDER_TYPE_ID = ?"); $st->execute([$ot]);
        $otName = $st->fetchColumn();
        $local = self::localFile();
        return [
            'installed' => self::installed(),
            'enabled'   => !empty($cfg['enabled']),
            'store_name'=> (string)($cfg['store_name'] ?? ''),
            'user'      => $user ? ['id' => (int)$user['USER_ID'], 'name' => trim($user['FORENAME'] . ' ' . $user['LASTNAME']), 'main_branch' => (int)$user['BRANCH_ID'] === (int)($br['BR_ID'] ?? -1)] : null,
            'user_id_missing' => ($uid > 0 && !$user),
            'branch'    => $br ? $br['BR_NAME'] : null,
            'warehouse' => $wh ? $wh['STO_NAME'] : null,
            'order_type'=> $otName === false ? null : $otName,
            'writable'  => is_file($local) ? is_writable($local) : is_writable(dirname($local)),
            'url'       => '/store/',
        ];
    }

    public function createUser(string $first, string $last): array {
        $cfg = StoreSettings::all();
        $first = trim($first) ?: 'المتجر'; $last = trim($last) ?: 'الإلكتروني';
        $br = $this->mainBranch();
        if (!$br) { throw new Exception('مفيش فرع رئيسي محدد. حدّد الفرع الرئيسي من شاشة الفروع.'); }
        $uid = (int)($cfg['user_id'] ?? 0);
        if ($uid > 0) {
            $st = $this->db->prepare("SELECT COUNT(*) FROM USERS WHERE USER_ID = ?"); $st->execute([$uid]);
            if ($st->fetchColumn()) { throw new Exception('مستخدم المتجر موجود بالفعل.'); }
        }
        $st = $this->db->prepare("SELECT USER_ID FROM USERS WHERE USER_LOGIN = ?"); $st->execute([self::LOGIN]);
        $exists = $st->fetchColumn();
        if ($exists) { $this->writeLocal(['user_id' => (int)$exists]); return ['user_id' => (int)$exists, 'reused' => true]; }
        // مستخدم نظام: موقوف (مفيش دخول)، باسورد عشوائي مش بيتعرض، بدون مجموعة صلاحيات
        $ins = $this->db->prepare("INSERT INTO USERS (USER_GRUOP_ID, BRANCH_ID, FORENAME, LASTNAME, GENDER, SUSPENDED, USER_LOGIN, USER_PASSWORD, ADMIN_TYPE, BIRTHDAY)
            VALUES (NULL, ?, ?, ?, 'male', 1, ?, ?, 1, '2000-01-01')");
        $ins->execute([(int)$br['BR_ID'], $first, $last, self::LOGIN, md5(bin2hex(random_bytes(16)))]);
        $newId = (int)$this->db->lastInsertId();
        $this->writeLocal(['user_id' => $newId]); // يتربط بالإعدادات فورًا (فيختفي من شاشة المستخدمين)
        return ['user_id' => $newId, 'reused' => false];
    }

    protected function writeLocal(array $vals): void {
        $f = self::localFile();
        $cur = is_file($f) ? (@include $f) : [];
        $cur = array_merge(is_array($cur) ? $cur : [], $vals);
        $code = "<?php\n// كُتب تلقائيًا من شاشة تفعيل المتجر. لا تعدّله يدويًا.\nreturn " . var_export($cur, true) . ";\n";
        $tmp = $f . '.tmp';
        if (@file_put_contents($tmp, $code, LOCK_EX) === false || !@rename($tmp, $f)) {
            @unlink($tmp);
            throw new Exception('تعذّر كتابة ملف الإعدادات (store/settings.local.php). تأكد من صلاحيات الكتابة على مجلد store.');
        }
        if (function_exists('opcache_invalidate')) { @opcache_invalidate($f, true); }
        StoreSettings::reset();
    }

    /** تفعيل: يحفظ الإعدادات ثم ينفّذ مايجريشن نوع الأمر. لو فشل يرجّع الإيقاف. */
    public function activate(int $userId, string $name, int $adminId): array {
        $st = $this->db->prepare("SELECT COUNT(*) FROM USERS WHERE USER_ID = ?"); $st->execute([$userId]);
        if (!$userId || !$st->fetchColumn()) { throw new Exception('اختار أو أنشئ مستخدم المتجر الأول.'); }
        if (!$this->warehouse()) { throw new Exception('مفيش مخزن بيع في الفرع الرئيسي.'); }
        $this->writeLocal(['enabled' => true, 'user_id' => $userId, 'store_name' => trim($name) !== '' ? trim($name) : 'Just-M']);
        try {
            require_once __DIR__ . '/DatabaseUpdater.php';
            $res = (new DatabaseUpdater($this->db))->run('PHASE1N_STORE_ORDER_TYPE.sql', $adminId);
        } catch (Throwable $e) {
            $this->writeLocal(['enabled' => false]);
            throw new Exception('فشل تجهيز نوع الأمر، والمتجر اتقفل: ' . $e->getMessage());
        }
        return $res;
    }

    public function deactivate(): void { $this->writeLocal(['enabled' => false]); }
}
