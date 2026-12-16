<?php
/**
 * رابط التفعيل لمرة واحدة: افتحه وانت داخل على لوحة التحكم كمدير عام/مالك:  /store/install.php
 * بينشئ مستخدم المتجر، ويفعّل المتجر، وينفّذ مايجريشن نوع الأمر، وبعدها يمسح نفسه.
 * (لو اتفعّل قبل كده بيمسح نفسه من غير ما يعمل حاجة. وأي حد مش مدير مش بيشوف حاجة.)
 */
require_once dirname(__DIR__) . '/config.php';
session_start();
function ins_page($title, $msg, $code = 200, $link = '') {
    http_response_code($code);
    echo '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . htmlspecialchars($title) . '</title></head>'
       . '<body style="font-family:Tahoma;background:#f1f5f9;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#fff;border-radius:18px;padding:30px;max-width:460px;text-align:center;box-shadow:0 4px 20px #0001">'
       . '<h2 style="margin:0 0 10px;color:#3730a3">' . htmlspecialchars($title) . '</h2><p style="color:#475569;line-height:1.9">' . $msg . '</p>' . $link . '</div></body></html>';
    exit;
}
$grp = trim((string)($_SESSION['USER_GRUOP_NAME'] ?? ''));
if (empty($_SESSION['USER_ID']) || !in_array($grp, ['Administrator', 'Owner'], true)) {
    ins_page('غير مصرّح', 'سجّل دخولك على لوحة التحكم كمدير عام/مالك الأول، وبعدها افتح الرابط ده تاني.', 403);
}
require_once ABSPATH . 'inc/Databases/dbconn.php';
require_once ABSPATH . 'inc/Classes/StoreSetup.php';
$db = (new dbconn())->getConnection(DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_CHARSET);
$adminId = (int)$_SESSION['USER_ID'];
$ss = new StoreSetup($db);

if (StoreSettings::enabled()) {
    @unlink(__FILE__);
    ins_page('المتجر مفعّل بالفعل', 'مفيش حاجة تتعمل. الرابط ده اتمسح.', 200, '<p><a href="./">فتح المتجر</a></p>');
}
try {
    $u = $ss->createUser('المتجر', 'الإلكتروني');               // يتربط بالإعدادات تلقائيًا
    $ss->activate((int)$u['user_id'], (string)(StoreSettings::all()['store_name'] ?? 'Just-M'), $adminId);
} catch (Throwable $e) {
    ins_page('تعذّر التفعيل', htmlspecialchars($e->getMessage()) . '<br><small>الرابط لسه موجود، صلّح المشكلة وافتحه تاني.</small>', 500);
}
$gone = @unlink(__FILE__);
ins_page('تم تفعيل المتجر', 'اتفعّل المتجر وأُضيف مستخدم المتجر ونوع الأمر. ' . ($gone ? 'وتم مسح رابط التفعيل.' : '<b>امسح الملف store/install.php يدويًا.</b>'),
    200, '<p><a href="./" style="display:inline-block;background:#22c55e;color:#fff;border-radius:12px;padding:10px 22px;text-decoration:none;font-weight:bold">فتح المتجر</a></p>');
