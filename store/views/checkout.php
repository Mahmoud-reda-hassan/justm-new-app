<div class="w"><div class="steps"><div class="on">١ السلة</div><div class="on">٢ بيانات التوصيل</div><div>٣ تأكيد</div></div>
<div id="coEmpty" class="empty" style="display:none">السلة فاضية. <a href="./" style="color:var(--p);font-weight:700">ابدأ التسوّق</a></div>
<form id="coForm" class="two" autocomplete="on" novalidate><div>
<div class="note ok" style="margin-top:0">✓ اطلب كضيف بدون حساب. محتاجين بياناتك للتوصيل بس.</div>
<div class="card"><h3>بيانات التوصيل</h3>
<div class="lb">الاسم بالكامل</div><input class="in fi" id="fName" name="name" autocomplete="name" placeholder="مثال: محمد أحمد">
<div class="lb">رقم الموبايل</div><input class="in fi" id="fPhone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="01012345678"><div class="hint">هنتصل بيك على الرقم ده لتأكيد الطلب وتقدر تتبّعه بيه.</div>
<div class="lb">المحافظة</div><select class="in fi" id="fGov"><option value="">جاري التحميل…</option></select>
<div class="lb">المدينة / المنطقة</div><select class="in fi" id="fCity" disabled><option value="">اختار المحافظة الأول</option></select>
<div class="lb">العنوان بالتفصيل</div><textarea class="in fi" id="fAddr" rows="2" placeholder="الشارع، رقم المبنى، الدور، الشقة، علامة مميزة"></textarea>
<div class="lb">ملاحظات للمندوب (اختياري)</div><input class="in fi" id="fNote" maxlength="200"></div>
<div class="card"><h3>طريقة الدفع</h3><div class="pay">💵 الدفع عند الاستلام <small style="font-weight:400;display:block;color:#64748b">ادفع للمندوب لما توصلك الشحنة</small></div></div>
<div id="coErr" class="note" style="display:none;background:#fef2f2;border-color:#fecaca;color:#b91c1c"></div></div>
<div><div class="card" id="coSum"><h3>ملخص الطلب</h3><div id="coItems"></div>
<div class="row"><span>المنتجات</span><b id="sSub">0</b></div><div class="row"><span>الشحن</span><b id="sShip">اختار مدينتك</b></div><div class="row tot"><span>الإجمالي</span><span id="sTot">0</span></div>
<div class="hint" id="sEta" style="margin-bottom:6px"></div><button class="add" id="coBtn" type="submit" style="padding:13px;font-size:15px">تأكيد الطلب</button></div></div></form></div>
