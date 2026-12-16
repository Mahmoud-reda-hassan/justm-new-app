<?php /* $title, $content (ob), $cats, $STORE, $active */ ?>
<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= h($title) ?> | <?= h($STORE['store_name']) ?></title><link rel="stylesheet" href="assets/store.css?v=2"></head><body>
<div class="hd"><div class="w"><a class="logo" href="./"><?= h($STORE['store_name']) ?></a>
<form class="sb" action="./" method="get"><input type="hidden" name="p" value="list"><input name="q" value="<?= h($_GET['q'] ?? '') ?>" placeholder="🔍 ابحث عن منتج…" autocomplete="off"><button>بحث</button></form>
<div class="ic"><a href="?p=track"><span>📦 طلباتي</span></a><a href="?p=cart"><span>🛒<b class="cart-n" data-cart-n style="display:none">0</b></span></a></div></div></div>
<div class="cats"><div class="w"><a href="./" class="<?= $active === 'home' ? 'on' : '' ?>">الرئيسية</a>
<?php foreach ($cats as $c): ?><a href="?p=list&cat=<?= (int)$c['CAT_ID'] ?>" class="<?= ($active === 'cat' . $c['CAT_ID']) ? 'on' : '' ?>"><?= h($c['CAT_NAME']) ?></a><?php endforeach; ?></div></div>
<?= $content ?>
<div class="ft"><?= h($STORE['store_name']) ?> · الدفع عند الاستلام · <a href="?p=track">تتبّع طلبك</a></div>
<div class="bn"><a href="./" class="<?= $active === 'home' ? 'on' : '' ?>"><i>🏠</i>الرئيسية</a><a href="?p=list" class="<?= $active === 'list' ? 'on' : '' ?>"><i>🗂️</i>الأقسام</a><a href="?p=cart" class="<?= $active === 'cart' ? 'on' : '' ?>"><i>🛒</i>السلة</a><a href="?p=track" class="<?= $active === 'track' ? 'on' : '' ?>"><i>📦</i>طلباتي</a></div>
<div class="toast" id="toast"></div><div class="shade" id="shade"></div><div class="sheet" id="sheet"></div><script src="assets/store.js?v=2"></script><script src="assets/checkout.js?v=2"></script></body></html>
