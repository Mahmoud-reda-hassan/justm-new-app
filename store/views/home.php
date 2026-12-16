<div class="w"><div class="hero"><h2><?= h($STORE['hero_title']) ?></h2><p><?= h($STORE['hero_text']) ?></p><a class="bt" href="?p=list">تسوّق الآن</a></div>
<div class="trust"><div><i>💵</i>الدفع عند الاستلام</div><div><i>🚚</i>توصيل لكل المحافظات</div><div><i>📦</i>تتبّع طلبك برقم موبايلك</div><div><i>📞</i>هنتصل بيك لتأكيد الطلب</div></div>
<?php if ($cats): ?><div class="sec"><h3>تسوّق حسب القسم</h3></div><div class="cg"><?php foreach (array_slice($cats, 0, 8) as $c): ?><a href="?p=list&cat=<?= (int)$c['CAT_ID'] ?>"><div><i>🗂️</i><?= h($c['CAT_NAME']) ?></div></a><?php endforeach; ?></div><?php endif; ?>
<div class="sec"><h3>وصل حديثًا</h3><a href="?p=list">عرض الكل ‹</a></div>
<?php if (!$new['rows']): ?><div class="empty">لا توجد منتجات حاليًا</div><?php else: ?><div class="grid"><?php foreach ($new['rows'] as $r) include __DIR__ . '/card.php'; ?></div><?php endif; ?></div>
