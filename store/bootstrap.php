<?php
/* تهيئة المتجر: نفس الاتصال بقاعدة بيانات البرنامج، والتأكد من التفعيل. */
require_once dirname(__DIR__) . '/config.php';
require_once ABSPATH . 'inc/Databases/dbconn.php';
require_once __DIR__ . '/lib/Catalog.php';

$STORE = require __DIR__ . '/settings.php';
function store_off($msg = 'المتجر غير متاح حاليًا') {
    http_response_code(404);
    echo '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:Tahoma;text-align:center;padding:60px;color:#475569">' . htmlspecialchars($msg) . '</body></html>';
    exit;
}
if (empty($STORE['enabled'])) store_off();
if ((int)$STORE['store_id'] <= 0 || (int)$STORE['user_id'] <= 0) store_off('المتجر غير مهيّأ بعد.');

$Database = new dbconn();
$db = $Database->getConnection(DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_CHARSET);

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function money($v) { $v = (float)$v; return rtrim(rtrim(number_format($v, 2, '.', ','), '0'), '.') . ' ج'; }
