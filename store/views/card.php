<?php /* $r: صف منتج من StoreCatalog::products */
$out = !$r['PER_BOOKING'] && (float)$r['AVAIL'] <= 0; $many = (float)$r['PRICE_MAX'] > (float)$r['PRICE']; ?>
<div class="p"><a href="?p=product&id=<?= (int)$r['PRO_ID'] ?>"><div class="im"><?php if ($r['PRO_IMG_LINK']): ?><img loading="lazy" src="<?= h($r['PRO_IMG_LINK']) ?>" alt=""><?php else: ?>📦<?php endif; ?></div></a>
<div class="b"><h4><a href="?p=product&id=<?= (int)$r['PRO_ID'] ?>"><?= h($r['PRO_NAME']) ?></a></h4>
<div class="pr"><?= $many ? 'من ' : '' ?><?= money($r['PRICE']) ?></div>
<?php if (!$out && !$r['PER_BOOKING'] && (float)$r['AVAIL'] > 0 && (float)$r['AVAIL'] < 6): ?><div class="low">باقي <?= (int)$r['AVAIL'] ?> قطع فقط</div><?php endif; ?>
<?php if ($out): ?><button class="add no" disabled>غير متوفر حاليًا</button><?php else: ?><a class="add" href="?p=product&id=<?= (int)$r['PRO_ID'] ?>">اختار وأضف للسلة</a><?php endif; ?></div></div>
