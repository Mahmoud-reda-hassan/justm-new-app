/* منتقي المنتجات المشترك (بحث + فئات + كروت المنتجات + اختيار أكتر من باركود). الاستخدام: jmPickerOpen({ onAdd: function(productName, variants){ ...; return عدد_المضاف; } }) */
function jmpEsc(v) { return $('<div>').text(v == null ? '' : String(v)).html(); }
function jmpVariantsOf(sel) {
	var out = [], seen = {}, codes = (sel.product && sel.product['CODES']) || [];
	Object.keys(codes).forEach(function (k) {
		var c = codes[k];
		if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { return; } }
		if (Array.isArray(c)) c = c[0];
		if (c && c.PRO_CODE && !seen[c.PRO_CODE]) {
			seen[c.PRO_CODE] = 1;
			if (c.OPTIONS === undefined && c.OPTION_TEXT) { c.OPTIONS = $.map(c.OPTION_TEXT, function (t) { return t; }).join(' | '); }
			if (c.PURCHASE_PRICE === undefined) { c.PURCHASE_PRICE = c.CODE_COST_PRICE || 0; }
			out.push(c);
		}
	});
	return out;
}
//=================== نافذة اختيار المنتج (نفس نافذة أمر البيع: فئات + بحث + قايمة منتجات بصورها، ثم اختيار أكثر من باركود) ===================
var JMP_NOIMG = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Cdefs%3E%3ClinearGradient id=%22g%22 x1=%220%22 y1=%220%22 x2=%221%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23e7f1ff%22/%3E%3Cstop offset=%221%22 stop-color=%22%23b8d4fb%22/%3E%3C/linearGradient%3E%3ClinearGradient id=%22b%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%233d9bff%22/%3E%3Cstop offset=%221%22 stop-color=%22%230056b3%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%22400%22 height=%22300%22 fill=%22url%28%23g%29%22/%3E%3Ccircle cx=%22330%22 cy=%2250%22 r=%2270%22 fill=%22%23fff%22 opacity=%22.35%22/%3E%3Ccircle cx=%2260%22 cy=%22270%22 r=%2290%22 fill=%22%23fff%22 opacity=%22.3%22/%3E%3Cellipse cx=%22200%22 cy=%22232%22 rx=%2295%22 ry=%2212%22 fill=%22%230056b3%22 opacity=%22.15%22/%3E%3Cpath d=%22M110 120 200 78 290 120 290 205 200 245 110 205Z%22 fill=%22url%28%23b%29%22/%3E%3Cpath d=%22M110 120 200 162 290 120 200 78Z%22 fill=%22%238ec5ff%22/%3E%3Cpath d=%22M200 162 200 245 110 205 110 120Z%22 fill=%22%231f78e0%22 opacity=%22.55%22/%3E%3Cpath d=%22M200 162 200 245 290 205 290 120Z%22 fill=%22%230056b3%22 opacity=%22.35%22/%3E%3Cpath d=%22M155 99 245 141%22 stroke=%22%23fff%22 stroke-width=%227%22 stroke-linecap=%22round%22 opacity=%22.8%22/%3E%3C/svg%3E";
var jmpCol = (typeof Intl !== 'undefined') ? new Intl.Collator('ar', { numeric: true, sensitivity: 'base' }) : { compare: function (a, b) { return a < b ? -1 : a > b ? 1 : 0; } };
/* صفات الباركود: { 'اللون': 'أحمر', 'المقاس': 'L' } من OPTION_TEXT (اسم : قيمة) أو من نص OPTIONS */
function jmpAttrsOf(v) {
	if (v.__a) return v.__a;
	var items = [], src = v.OPTION_TEXT, a = {};
	if (src && typeof src === 'object') { items = Object.keys(src).map(function (k) { return String(src[k]); }); }
	else if (typeof v.OPTIONS === 'string' && v.OPTIONS) { items = v.OPTIONS.split(/\s*\|\s*/); }
	items.forEach(function (t) { var i = t.indexOf(':'); if (i > 0) { a[t.slice(0, i).trim()] = t.slice(i + 1).trim(); } });
	v.__a = a; return a;
}
/* ترتيب الباركودات حسب الصفات: أسماء الصفات أبجديًا ثم قيمها (الأرقام بترتيب رقمي) */
function jmpSortVariants(vs) {
	var names = {}; vs.forEach(function (v) { Object.keys(jmpAttrsOf(v)).forEach(function (n) { names[n] = 1; }); });
	var nl = Object.keys(names).sort(jmpCol.compare);
	return vs.slice().sort(function (x, y) {
		var ax = jmpAttrsOf(x), ay = jmpAttrsOf(y);
		for (var i = 0; i < nl.length; i++) { var c = jmpCol.compare(ax[nl[i]] || '', ay[nl[i]] || ''); if (c) return c; }
		return jmpCol.compare(String(x.PRO_CODE), String(y.PRO_CODE));
	});
}
function jmpAttrLabel(v) {
	var a = jmpAttrsOf(v), n = Object.keys(a).sort(jmpCol.compare);
	return n.length ? n.map(function (k) { return k + ' : ' + a[k]; }).join(' | ') : (v.OPTIONS || '');
}
var jmpProdCache = null, jmpProdCacheReq = null;
function jmpLoadProducts(cb) {
	if (jmpProdCache) return cb(jmpProdCache);
	if (jmpProdCacheReq) { jmpProdCacheReq.push(cb); return; }
	jmpProdCacheReq = [cb];
	function done(list) { jmpProdCache = list; var q = jmpProdCacheReq; jmpProdCacheReq = null; q.forEach(function (f) { f(jmpProdCache); }); }
	function pick(r) { return (r && r.PRODUCT) ? $.map(r.PRODUCT, function (p) { return p; }) : null; }
	// نسخة خفيفة أسرع؛ وإن فشلت نرجع للأصلية
	full();
	function full() {
		$.getJSON(urlApi, { CONTROL: 'ProductsData', start: 0 }).done(function (r) { done(pick(r) || []); }).fail(function () { jmpProdCacheReq = null; cb([]); });
	}
}
function jmPickerOpen(opts) {
	opts = opts || {}; var demoList = opts.demo || null;
	var all = [], cur = null, picks = {}, cat = '', added = 0, $ov = null;
	// opts.allow: {PRO_CODE: ...} تحصر الباركودات المتاحة (مثل مرتجع المورد)، opts.varNote(v) نص صغير يظهر بدل السعر
	function vsOf(p) { var v = jmpVariantsOf({ product: { CODES: p.CODES } }); v = opts.allow ? v.filter(function (x) { return opts.allow[x.PRO_CODE]; }) : v; return jmpSortVariants(v); }
	var $w = $('<div class="jm-ps"></div>');
	var $bar = $('<div class="jm-ps-bar"></div>');
	var $cat = $('<select class="jm-ps-cat"><option value="">كل الفئات</option></select>');
	var $q = $('<input type="search" class="jm-ps-q" placeholder="بحث باسم المنتج">');
	$bar.append($cat, $q);
	var $list = $('<ul class="jm-ps-list" dir="rtl"></ul>');
	var $vars = $('<div class="jm-ps-vars"></div>');
	$w.append($bar, $list, $vars);
	function renderVars() {
		$vars.empty(); if (!cur) return;
		var vs = vsOf(cur);
		if (!vs.length) { $vars.append($('<div class="jm-ps-empty"></div>').text('لا توجد باركودات لهذا المنتج')); return; }
		// قوائم منسدلة لكل صفة (اللون، المقاس…) تفلتر الباركودات
		var attrVals = {}; vs.forEach(function (v) { var at = jmpAttrsOf(v); Object.keys(at).forEach(function (n) { (attrVals[n] = attrVals[n] || {})[at[n]] = 1; }); });
		var attrNames = Object.keys(attrVals).sort(jmpCol.compare), fsel = {};
		function visibleIdx() { var out = []; vs.forEach(function (v, i) { var at = jmpAttrsOf(v), ok = true; attrNames.forEach(function (n) { if (fsel[n] && at[n] !== fsel[n]) ok = false; }); if (ok) out.push(i); }); return out; }
		var $all = $('<label class="jm-vp-all"><input type="checkbox"> <span class="jm-vp-alln"></span></label>');
		function applyFilter() {
			var vis = visibleIdx(), set = {}; vis.forEach(function (i) { set[i] = 1; });
			$vars.find('.jm-vp-row').each(function () { $(this).toggle(!!set[$(this).find('.jm-vp-cb').attr('data-i')]); });
			$all.find('.jm-vp-alln').text('تحديد الكل (' + vis.length + ')');
			$all.find('input').prop('checked', vis.length > 0 && vis.every(function (i) { return picks[i]; }));
			$vars.find('.jm-vp-none').toggle(!vis.length);
		}
		if (attrNames.length && vs.length > 1) {
			var $flt = $('<div class="jm-vf-bar"></div>');
			attrNames.forEach(function (n) {
				var $s = $('<select class="jm-vf"></select>').append($('<option value="">' + jmpEsc(n) + ' : الكل</option>'));
				Object.keys(attrVals[n]).sort(jmpCol.compare).forEach(function (val) { $s.append($('<option></option>').val(val).text(val)); });
				$s.on('change', function () { fsel[n] = this.value; applyFilter(); });
				$flt.append($('<label class="jm-vf-w"><span>' + jmpEsc(n) + '</span></label>').append($s.find('option:first').text('الكل').end()));
			});
			$vars.append($flt);
		}
		$all.find('input').on('change', function () { var c = this.checked; visibleIdx().forEach(function (i) { picks[i] = c; $vars.find('.jm-vp-cb[data-i="' + i + '"]').prop('checked', c); }); });
		$vars.append($all);
		vs.forEach(function (v, i) {
			var $r = $('<label class="jm-vp-row"><input type="checkbox" class="jm-vp-cb" data-i="' + i + '"><span class="jm-vp-t"><b>' + jmpEsc(jmpAttrLabel(v) || 'بدون صفات') + '</b><small>' + jmpEsc(v.PRO_CODE) + '</small></span><span class="jm-vp-p">' + (opts.varNote ? jmpEsc(opts.varNote(v)) : jmpEsc(v.PURCHASE_PRICE || 0)) + '</span></label>');
			$r.find('input').prop('checked', !!picks[i]).on('change', function () { picks[i] = this.checked; applyFilter(); });
			$vars.append($r);
		});
		$vars.append($('<div class="jm-ps-empty jm-vp-none" style="display:none"></div>').text('لا توجد باركودات بهذه الصفات'));
		applyFilter();
	}
	function renderList() {
		$list.empty();
		try { $ov.find('.jm-pv-bk').toggle(!!cur); $ov.find('.jm-ps-bar').toggle(!cur); } catch (e) {}
		if (cur) {
			var $li = $('<li class="jm-ps-it on"></li>');
			$li.append(jmItemHtml(cur, true)).on('click', function () { cur = null; picks = {}; renderList(); renderVars(); });
			$list.append($li); return;
		}
		var t = $.trim($q.val()).toLowerCase(), n = 0;
		all.forEach(function (p) {
			if (cat && String(p.CAT_NAME) !== cat) return;
			if (t && String(p.PRO_NAME).toLowerCase().indexOf(t) < 0) return;
			if (n++ >= 60) return;
			$('<li class="jm-ps-it"></li>').append(jmItemHtml(p, false)).on('click', function () { cur = p; picks = {}; renderList(); renderVars(); }).appendTo($list);
		});
		if (!n) $list.append($('<li class="jm-ps-empty"></li>').text('لا يوجد منتج مطابق'));
	}
	function jmItemHtml(p, change) {
		var pr = (p.MINPRICE == null || p.MINPRICE === '') ? '' : (p.MINPRICE === p.MAXPRICE ? jmpEsc(p.MINPRICE) : jmpEsc(p.MINPRICE) + ' - ' + jmpEsc(p.MAXPRICE)) + ' ج.م';
		var nc = opts.allow ? vsOf(p).length : (p.CODES ? Object.keys(p.CODES).length : 0);
		return '<div class="jm-sh-img"><img src="' + jmpEsc(p.PRO_IMG_LINK || JMP_NOIMG) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=JMP_NOIMG">' + (nc > 1 ? '<span class="jm-sh-n">' + nc + ' باركود</span>' : '') + '</div>' +
			'<div class="jm-sh-b"><b>' + jmpEsc(p.PRO_NAME) + '</b><small>' + jmpEsc(p.CAT_NAME || '') + '</small>' + (pr ? '<span class="jm-sh-pr">' + pr + '</span>' : '') + (change ? '<span class="jm-ps-chg">✎ تغيير</span>' : '') + '</div>';
	}
	$q.on('input', function () { cur = null; picks = {}; renderVars(); renderList(); });
	$cat.on('change', function () { cat = this.value; cur = null; picks = {}; renderVars(); renderList(); });
	// نافذة مستقلة (بدون SweetAlert): شاشة كاملة على الموبايل وصندوق كبير على الكمبيوتر
	$ov = $('<div class="jm-pv" dir="rtl"><div class="jm-pv-box"><div class="jm-pv-hd"><b>اختيار المنتج</b><button type="button" class="jm-pv-bk" style="display:none">→ رجوع للمنتجات</button><button type="button" class="jm-pv-x" aria-label="إغلاق">&times;</button></div><div class="jm-pv-bd"></div><div class="jm-pv-ft"><button type="button" class="jm-pv-add">إضافة المحدد</button><button type="button" class="jm-pv-cl">إغلاق</button></div></div></div>');
	$ov.find('.jm-pv-bd').append($w);
	function close() { $('body').removeClass('jm-pv-open'); $ov.remove(); $(document).off('keydown.jmpv'); }
	$ov.on('click', function (e) { if (e.target === this) close(); });
	$ov.find('.jm-pv-x, .jm-pv-cl').on('click', close);
	$ov.find('.jm-pv-bk').on('click', function () { cur = null; picks = {}; renderVars(); renderList(); });
	$(document).on('keydown.jmpv', function (e) { if (e.key === 'Escape') close(); });
	$ov.find('.jm-pv-add').on('click', function () {
		if (!cur) { try { Toast_fire(['w', 'اختر منتجًا أولًا']); } catch (e) {} return; }
		var vs = vsOf(cur), sel = [];
		vs.forEach(function (v, i) { if (picks[i]) sel.push(v); });
		if (!sel.length) { try { Toast_fire(['w', 'حدد باركودًا واحدًا على الأقل']); } catch (e) {} return; }
		var n = (opts.onAdd ? opts.onAdd(cur.PRO_NAME, sel) : 0) || 0; added += n;
		// الرجوع لاختيار منتج تاني (النافذة تفضل مفتوحة)
		cur = null; picks = {}; renderVars(); renderList();
		$ov.find('.jm-pv-bd').scrollTop(0);
		$ov.find('.jm-pv-cl').text('تم (' + added + ' مضاف)').addClass('jm-pv-done');
		try { Toast_fire(['s', 'تمت إضافة ' + n + ' صنف — اختر منتجًا آخر أو اضغط تم']); } catch (e) {}
	});
	$('body').addClass('jm-pv-open').append($ov);
	$list.append($('<li class="jm-ps-empty"></li>').text('جاري تحميل المنتجات...'));
	(demoList ? function (cb) { cb(demoList); } : jmpLoadProducts)(function (arr) {
		all = opts.allow ? arr.filter(function (p) { return vsOf(p).length; }) : arr; arr = all; var seen = {};
		arr.forEach(function (p) { if (p.CAT_NAME && !seen[p.CAT_NAME]) { seen[p.CAT_NAME] = 1; $cat.append($('<option></option>').val(p.CAT_NAME).text(p.CAT_NAME)); } });
		renderList();
		if (opts.allow && !all.length) { $list.empty().append($('<li class="jm-ps-empty"></li>').text('لا توجد منتجات متاحة للإرجاع لهذا المورد في هذا المخزن')); }
	});
}


