<?php
require_once __DIR__.'/../inc/security_headers.php';
/* تهيئة المتجر: نفس الاتصال بقاعدة بيانات البرنامج، والتأكد من التفعيل. */
require_once dirname(__DIR__) . '/config.php';
require_once ABSPATH . 'inc/Databases/dbconn.php';
require_once ABSPATH . 'inc/Classes/StoreSettings.php';
spl_autoload_register(function ($c) { $f = ABSPATH . 'inc/Classes/' . $c . '.php'; if (is_file($f)) include_once $f; });
require_once __DIR__ . '/lib/Catalog.php';
require_once __DIR__ . '/lib/Checkout.php';

$STORE = StoreSettings::all() + ['store_id' => 0, 'user_id' => 0, 'order_type' => 6];
function store_off($msg = 'المتجر غير متاح حاليًا') {
    http_response_code(404);
    echo '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:Tahoma;text-align:center;padding:60px;color:#475569">' . htmlspecialchars($msg) . '</body></html>';
    exit;
}
if (empty($STORE['enabled'])) store_off();
if ((int)$STORE['user_id'] <= 0) store_off('المتجر غير مهيّأ بعد.');

$Database = new dbconn();
$db = $Database->getConnection(DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_CHARSET);

/** المخزن: لو store_id في الإعدادات > 0 يتستخدم، وإلا (الافتراضي) مخزن البيع (STTY_ID=2) في الفرع الرئيسي (BR_MAIN=1). */
function store_resolve_id($db, $cfg) {
    if ((int)$cfg['store_id'] > 0) return (int)$cfg['store_id'];
    $r = $db->query("SELECT S.STO_ID FROM STORES S JOIN BRANCHES B ON B.BR_ID = S.BRANCH_ID
                     WHERE B.BR_MAIN = 1 AND S.STTY_ID = 2 ORDER BY B.BR_ID, S.STO_ID LIMIT 1")->fetchColumn();
    return (int)$r;
}
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function money($v) { $v = (float)$v; return rtrim(rtrim(number_format($v, 2, '.', ','), '0'), '.') . ' ج'; }

$STORE['store_id'] = store_resolve_id($db, $STORE);
if ($STORE['store_id'] <= 0) store_off('مفيش مخزن بيع في الفرع الرئيسي.');
