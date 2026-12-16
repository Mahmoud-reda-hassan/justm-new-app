<?php
/* واجهة المتجر: مناطق الشحن، إنشاء الطلب، التتبّع. كلها POST وبترد JSON. */
require __DIR__ . '/bootstrap.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out($a, $code = 200) { http_response_code($code); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => false, 'message' => 'طلب غير صحيح'], 405);
$co = new StoreCheckout($db, $STORE);
$act = $_POST['action'] ?? '';
try {
    if ($act === 'areas') out(['ok' => true, 'areas' => $co->areas(), 'min_order' => (float)$STORE['min_order']]);
    if ($act === 'track') {
        // تهدئة محاولات التخمين: 20 محاولة / 10 دقايق لكل IP
        $ip = preg_replace('/[^0-9a-f:.]/i', '', $_SERVER['REMOTE_ADDR'] ?? 'x'); $f = sys_get_temp_dir() . '/jmstore_t_' . md5($ip);
        $hits = array_filter(is_file($f) ? (array)json_decode(@file_get_contents($f), true) : [], function ($t) { return $t > time() - 600; });
        if (count($hits) >= 20) out(['ok' => false, 'message' => 'محاولات كتير. جرّب بعد شوية.'], 429);
        $hits[] = time(); @file_put_contents($f, json_encode(array_values($hits)));
        $r = $co->track(trim((string)($_POST['order_no'] ?? '')), (string)($_POST['phone'] ?? ''));
        out($r ? ['ok' => true, 'order' => $r] : ['ok' => false, 'message' => 'مفيش طلب بالبيانات دي. راجع رقم الطلب ورقم الموبايل.']);
    }
    if ($act === 'order') {
        $ip = preg_replace('/[^0-9a-f:.]/i', '', $_SERVER['REMOTE_ADDR'] ?? 'x'); $f = sys_get_temp_dir() . '/jmstore_o_' . md5($ip);
        $hits = array_filter(is_file($f) ? (array)json_decode(@file_get_contents($f), true) : [], function ($t) { return $t > time() - 600; });
        if (count($hits) >= 10) out(['ok' => false, 'message' => 'عدد الطلبات كبير من نفس الجهاز. جرّب بعد شوية أو كلّمنا.'], 429);
        $in = json_decode((string)($_POST['payload'] ?? ''), true);
        if (!is_array($in)) out(['ok' => false, 'message' => 'بيانات غير صحيحة'], 400);
        $hits[] = time(); @file_put_contents($f, json_encode(array_values($hits)));
        $co->placeOrder($in);   // بتخلّص السكريبت
    }
    out(['ok' => false, 'message' => 'طلب غير معروف'], 400);
} catch (Throwable $e) {
    $safe = $e instanceof Exception && !($e instanceof PDOException);
    if (!$safe) { error_log('store api: ' . $e->getMessage()); }
    out(['ok' => false, 'message' => $safe ? $e->getMessage() : 'حصل خطأ غير متوقع، حاول تاني.'], $safe ? 200 : 500);
}
