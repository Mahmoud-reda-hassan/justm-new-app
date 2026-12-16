<?php
require __DIR__ . '/bootstrap.php';
$cat = new StoreCatalog($db, $STORE['store_id']);
$cats = $cat->categories();
$p = $_GET['p'] ?? 'home'; $active = $p; $title = $STORE['store_name'];
$size = (int)$STORE['page_size'];
ob_start();
switch ($p) {
    case 'list':
        $f = ['cat' => (int)($_GET['cat'] ?? 0), 'q' => trim($_GET['q'] ?? ''), 'sort' => in_array($_GET['sort'] ?? '', ['low', 'high'], true) ? $_GET['sort'] : '',
              'avail' => !empty($_GET['avail']) ? 1 : 0, 'min' => $_GET['min'] ?? '', 'max' => $_GET['max'] ?? '', 'page' => max(1, (int)($_GET['page'] ?? 1))];
        $res = $cat->products($f + ['size' => $size]);
        $active = $f['cat'] ? 'cat' . $f['cat'] : 'list'; $title = 'المنتجات';
        include __DIR__ . '/views/list.php'; break;
    case 'product':
        $P = $cat->product((int)($_GET['id'] ?? 0));
        if (!$P || !$P['codes']) { http_response_code(404); echo '<div class="w"><div class="empty">المنتج غير موجود</div></div>'; break; }
        $title = $P['PRO_NAME']; $active = 'cat' . $P['CAT_ID'];
        include __DIR__ . '/views/product.php'; break;
    case 'cart':
        $title = 'السلة'; include __DIR__ . '/views/cart.php'; break;
    case 'checkout':
        $title = 'إتمام الطلب'; $active = 'cart'; include __DIR__ . '/views/checkout.php'; break;
    case 'done':
        $title = 'تم استلام طلبك'; $active = 'cart'; include __DIR__ . '/views/done.php'; break;
    case 'track':
        $title = 'تتبّع الطلب'; $active = 'track'; include __DIR__ . '/views/track.php'; break;
    default:
        $p = 'home'; $active = 'home';
        $new = $cat->products(['size' => 10, 'avail' => 1]);
        include __DIR__ . '/views/home.php';
}
$content = ob_get_clean();
include __DIR__ . '/views/layout.php';
