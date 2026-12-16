<?php $img = $P['PRO_IMG_LINK'];
$data = ['name' => $P['PRO_NAME'], 'img' => $img, 'codes' => $P['codes']];
$names = []; foreach ($P['codes'] as $c) foreach ($c['opts'] as $g => $v) $names[$g] = 1; $names = array_keys($names); ?>
<div class="w"><div class="pd"><div><div class="big"><?php if ($img): ?><img src="<?= h($img) ?>" alt=""><?php else: ?>📦<?php endif; ?></div></div>
<div><div style="font-size:12px;color:#64748b"><a href="?p=list&cat=<?= (int)$P['CAT_ID'] ?>"><?= h($P['CAT_NAME']) ?></a></div><h2 style="margin:6px 0"><?= h($P['PRO_NAME']) ?></h2>
<div class="pr" style="font-size:26px" id="price"></div>
<?php if ($names): ?><div class="card" style="margin-top:10px"><?php foreach ($names as $i => $g): ?><div class="lb"><?= h($g) ?></div><div id="og-<?= $i ?>"></div><?php endforeach; ?><div class="low" id="stk" style="margin-top:8px"></div></div><?php else: ?><div class="low" id="stk"></div><?php endif; ?>
<div class="card"><div class="info"><i>💵</i><div>الدفع عند الاستلام</div></div><div class="info"><i>📞</i><div>هنتصل بيك لتأكيد الطلب قبل الشحن</div></div><div class="info"><i>🚚</i><div>سعر الشحن بيتحسب حسب منطقتك عند إتمام الطلب</div></div></div>
<div class="stk"><span class="qty"><span class="qbtn" id="qm">−</span><span id="qv">1</span><span class="qbtn" id="qp">+</span></span><button class="add" id="addBtn" disabled>…</button><button class="add" id="buyBtn" disabled style="background:#4f46e5;flex:.7">اشترِ الآن</button></div>
<?php if (trim($P['PRO_DESCRIPTION'])): ?><div class="card" style="margin-top:10px"><h3>الوصف</h3><p style="margin:0;color:#64748b;font-size:14px;line-height:1.9"><?= nl2br(h($P['PRO_DESCRIPTION'])) ?></p></div><?php endif; ?></div></div></div>
<script type="application/json" id="pdata"><?= json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
