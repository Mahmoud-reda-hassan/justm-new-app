/* ordersFilterUI.js — واجهة البحث والفلاتر الجديدة لقائمة الأوامر (#tbl)
   - خانة بحث مستقلة + زر نوع البحث (الكل / رقم الأمر / العميل أو الهاتف / العنوان / المسوّق / المندوب)
   - نصوص الفلاتر: الحالة، المنتج، التاريخ → كل واحد يفتح نافذة اختيار
   - صف الفلاتر القديم (#searchRow) يفضل في الصفحة مخفي لأن باقي الكود (الكوكيز والفلترة) معتمد على عناصره؛
     الواجهة الجديدة بتحرّكه وتنفّذ نفس الفلاتر. عدد الصفوف وأزرار الداتا تيبل وعدّاد النتائج بتتنقل للهيدر الجديد.
   لا يغيّر أي أكشن آخر. */
(function () {
	'use strict';
	if (window.__ojFilterUI) return;
	window.__ojFilterUI = true;

	var urlApi = (typeof urlvo !== 'undefined') ? urlvo : '../../inc/controller/viewOrders.control.php';
	var state  = { type: 'all', text: '' };
	window.ojFilters = window.ojFilters || { fieldSearch: null, prod: null }; // يقرأها ajax الداتا تيبل

	var DATE_TYPES = [
		{ icon: 'fas fa-calendar-plus',      key: 'fa-calendar-plus',      label: 'الإنشاء' },
		{ icon: 'fas fa-truck-fast',         key: 'fa-truck-fast',         label: 'الشحن' },
		{ icon: 'fas fa-right-from-bracket', key: 'fa-right-from-bracket', label: 'الخروج' },
		{ icon: 'fas fa-handshake',          key: 'fa-handshake',          label: 'التسليم' }
	];
	var TYPES = [
		{ k: 'all',      t: 'الكل',            ph: 'ابحث برقم أو هاتف أو اسم…', srv: false },
		{ k: 'order',    t: 'رقم الأمر',       ph: 'اكتب رقم الأمر',                  srv: false },
		{ k: 'client',   t: 'العميل / الهاتف', ph: 'اكتب اسم العميل أو الهاتف',       srv: false },
		{ k: 'address',  t: 'العنوان',         ph: 'اكتب جزء من العنوان',             srv: true },
		{ k: 'marketer', t: 'المسوّق',         ph: 'اكتب اسم المسوّق',                srv: true },
		{ k: 'courier',  t: 'المندوب',         ph: 'اكتب اسم المندوب',                srv: true }
	];

	function dt()       { return $('#tbl').DataTable(); }
	function isServer() { try { return !!dt().settings()[0].oFeatures.bServerSide; } catch (e) { return false; } }
	function typeInfo(k){ for (var i = 0; i < TYPES.length; i++) if (TYPES[i].k === k) return TYPES[i]; return TYPES[0]; }
	function esc(s)     { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

	/* ---------- تنفيذ البحث ---------- */
	function setColumn(idx, input, v) {
		var $in = $(input);
		if ($in.length) $in.val(v);
		var q = v;
		var regex = false;
		if (!isServer() && v) { q = '(?=.*' + esc(v) + ')'; regex = true; }
		dt().column(idx).search(v ? q : '', regex, false);
	}
	var applied = { type: 'all', text: '' };
	function isPending() { return $.trim(state.text) !== applied.text; }
	function refreshGo() { var p = isPending(); $('#oj-go').toggleClass('show', p); $('#oj-mag').toggleClass('hide', p); }
	function applySearch() {
		var t = state.type, v = $.trim(state.text), table = dt();
		applied = { type: t, text: v }; refreshGo();
		table.search('');
		setColumn(0, '#searchOrderID', '');
		setColumn(2, '#searchClient', '');
		window.ojFilters.fieldSearch = null;
		if (t === 'all')         table.search(v);
		else if (t === 'order')  setColumn(0, '#searchOrderID', v);
		else if (t === 'client') setColumn(2, '#searchClient', v);
		else if (v)              window.ojFilters.fieldSearch = { field: t, value: v };
		$('.table-overlay1').fadeIn(200);
		table.draw();
	}
	var searchTimer;
	function scheduleSearch(now) {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(applySearch, now ? 0 : 450);
	}
	function redraw() { $('.table-overlay1').fadeIn(200); dt().draw(); }

	/* ---------- النوافذ ---------- */
	var $ov = null;
	function closeSheet() { if ($ov) { $ov.remove(); $ov = null; $(document).off('keydown.ojsheet'); } }
	function openSheet(title, $body, $footer) {
		closeSheet();
		$ov = $('<div class="oj-ov" dir="rtl"></div>');
		var $sh = $('<div class="oj-sheet"></div>');
		$sh.append($('<div class="oj-sh-hd"></div>').text(title));
		$sh.append($('<div class="oj-sh-bd"></div>').append($body));
		if ($footer) $sh.append($footer);
		$ov.append($sh).appendTo('body');
		$ov.on('click', function (e) { if (e.target === this) closeSheet(); });
		$(document).on('keydown.ojsheet', function (e) { if (e.key === 'Escape') closeSheet(); });
		return $sh;
	}
	function footer(onOk, onClear) {
		var $f = $('<div class="oj-ft"></div>');
		$('<button type="button" class="oj-ok">تطبيق</button>').on('click', onOk).appendTo($f);
		$('<button type="button" class="oj-no">مسح</button>').on('click', onClear).appendTo($f);
		return $f;
	}

	function sheetType() {
		var srv = isServer();
		var $g = $('<div class="oj-grid"></div>');
		TYPES.forEach(function (ty) {
			if (ty.srv && !srv) return;
			$('<button type="button" class="oj-o"></button>').text(ty.t).toggleClass('on', ty.k === state.type)
				.on('click', function () {
					state.type = ty.k;
					refreshSearchBox();
					closeSheet();
					// بدون كتابة: لا يُرسل طلب، إلا لو كان فيه بحث مطبّق يلزم إلغاؤه
					if ($.trim(state.text) || applied.text) scheduleSearch(true); else refreshGo();
				}).appendTo($g);
		});
		openSheet('البحث في', $g);
	}

	function sheetStatus() {
		var $sel = $('#searchStatus');
		var $g = $('<div class="oj-grid"></div>');
		$sel.find('option').each(function (i) {
			var $o = $(this), label = $.trim($o.text());
			if (!label) return;
			var txt = (i === 0 && !$o.val()) ? 'كل الحالات' : label;
			$('<button type="button" class="oj-o"></button>').text(txt).toggleClass('on', $sel.prop('selectedIndex') === i)
				.on('click', function () {
					closeSheet();
					$sel.prop('selectedIndex', i).trigger('change');
					setTimeout(refreshChips, 50);
				}).appendTo($g);
		});
		if (!$g.children().length) $g.append($('<div class="oj-empty"></div>').text('لا توجد حالات متاحة في هذه الشاشة'));
		openSheet('الحالة', $g);
	}

	/* ---------- فلاتر "فرز" القديم (نوع الأمر / الشحن / خط السير): نفس الكوكيز ونفس الفلترة القديمة ---------- */
	var CK = [
		{ key: 'orderType',    sel: '#fiorderType', opt: 'orderType', label: 'نوع الأمر' },
		{ key: 'shippingType', sel: '#fishippType', opt: 'shippType', label: 'الشحن' },
		{ key: 'zones',        sel: '#fizones',     opt: 'zones',     label: 'خط السير' }
	];
	function ckData() { try { return JSON.parse($.cookie('filt_' + wls)) || {}; } catch (e) { return {}; } }
	function sheetCookie(def) {
		var data = ckData(), cur = data[def.key] && data[def.key].id ? String(data[def.key].id) : '';
		var $src = $('<select></select>').html((typeof orderfilter !== 'undefined' && orderfilter[def.opt]) || '');
		var $g = $('<div class="oj-grid"></div>');
		function pick(id, val) {
			closeSheet();
			var d = ckData(); if (!d[def.key]) d[def.key] = { id: '', val: '' };
			d[def.key] = { id: id, val: val };
			updateFilterDataInCookie(d);
			filterOrderlist(); // يعيد تحميل الجدول ويحدّث الشرائح
			setTimeout(refreshChips, 80);
		}
		$('<button type="button" class="oj-o"></button>').text('الكل').toggleClass('on', !cur).on('click', function () { pick('', ''); }).appendTo($g);
		$src.find('option').each(function () {
			var $o = $(this), v = $o.attr('value'), t = $.trim($o.text());
			if (v === undefined || v === '' || v === '-1' || !t) return;
			$('<button type="button" class="oj-o"></button>').text(t).toggleClass('on', String(v) === cur).on('click', function () { pick(v, t); }).appendTo($g);
		});
		openSheet(def.label, $g);
	}

	function curDateKey() {
		var c = $('#selectedIcon').attr('class') || '';
		for (var i = 0; i < DATE_TYPES.length; i++) if (c.indexOf(DATE_TYPES[i].key) > -1) return i;
		return 0;
	}
	function fmt(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
	function sheetDate() {
		var typeIdx = curDateKey();
		var $wrap = $('<div></div>');
		var $ch = $('<div class="oj-ch"><b>نوع التاريخ</b></div>').appendTo($wrap);
		DATE_TYPES.forEach(function (d, i) {
			$('<span></span>').text('تاريخ ' + d.label).toggleClass('on', i === typeIdx).on('click', function () {
				typeIdx = i; $ch.find('span').removeClass('on'); $(this).addClass('on');
			}).appendTo($ch);
		});
		var cur = ($('#daterange').val() || '').split(' - ');
		var $q = $('<div class="oj-ch"><b>مدى سريع</b></div>').appendTo($wrap);
		var $from = $('<input type="date" class="oj-inp">').val(cur[0] || '');
		var $to   = $('<input type="date" class="oj-inp">').val(cur[1] || '');
		function quick(label, a, b) {
			$('<span></span>').text(label).on('click', function () { $from.val(fmt(a)); $to.val(fmt(b)); }).appendTo($q);
		}
		var now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
		var w = new Date(now); w.setDate(now.getDate() - 6);
		quick('اليوم', now, now); quick('أمس', y, y); quick('آخر 7 أيام', w, now);
		quick('هذا الشهر', new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 0));
		$wrap.append($('<div class="oj-lbl">من</div>'), $from, $('<div class="oj-lbl">إلى</div>'), $to);
		openSheet('التاريخ', $wrap, footer(function () {
			if (!$from.val() || !$to.val()) { $from.add($to).filter(function () { return !this.value; }).addClass('oj-bad'); return; }
			closeSheet();
			var dp = $('#daterange').data('daterangepicker');
			if (!dp) return;
			if (typeIdx !== curDateKey()) changeIcon(DATE_TYPES[typeIdx].icon, DATE_TYPES[typeIdx].label);
			dp.setStartDate(moment($from.val(), 'YYYY-MM-DD'));
			dp.setEndDate(moment($to.val(), 'YYYY-MM-DD'));
			$('#daterange').trigger('apply.daterangepicker', dp);
			setTimeout(refreshChips, 80);
		}, function () { closeSheet(); $('.clear-daterange').click(); setTimeout(refreshChips, 80); }));
	}

	/* ---------- فلتر المنتج ---------- */
	var productsCache = null;
	function loadProducts(cb) {
		if (productsCache) return cb(productsCache);
		$.get(urlApi, { CONTROL: 'OrderFilterProducts' }, function (r) { productsCache = $.isArray(r) ? r : []; cb(productsCache); }, 'json')
			.fail(function () { cb([]); });
	}
	function sheetProduct() {
		var cur = window.ojFilters.prod;
		var pick = cur ? { id: cur.pid, name: cur.name } : null;
		var chosen = {}; // gid → {id,label}
		if (cur) cur.opts.forEach(function (o) { chosen[o.gid] = o; });
		var $wrap = $('<div></div>');
		var $search = $('<input type="search" class="oj-inp" placeholder="ابحث عن اسم المنتج">');
		var $list = $('<div class="oj-plist"></div>');
		var $opts = $('<div></div>');
		$wrap.append($search, $list, $opts);

		function renderOpts() {
			$opts.empty();
			if (!pick) return;
			$opts.append($('<div class="oj-pick"></div>').text('المنتج: ' + pick.name));
			$.get(urlApi, { CONTROL: 'OrderFilterProductOptions', pid: pick.id }, function (groups) {
				if (!$.isArray(groups) || !groups.length) { $opts.append($('<div class="oj-empty"></div>').text('لا توجد مواصفات لهذا المنتج')); return; }
				groups.forEach(function (g) {
					var $c = $('<div class="oj-ch"></div>').append($('<b></b>').text(g.name + ' (اختياري)'));
					g.values.forEach(function (v) {
						var $s = $('<span></span>').text(v.val).toggleClass('on', !!(chosen[g.gid] && chosen[g.gid].id === v.id));
						$s.on('click', function () {
							if (chosen[g.gid] && chosen[g.gid].id === v.id) { delete chosen[g.gid]; $s.removeClass('on'); return; }
							chosen[g.gid] = { gid: g.gid, gname: g.name, id: v.id, label: v.val };
							$c.find('span').removeClass('on'); $s.addClass('on');
						}).appendTo($c);
					});
					$opts.append($c);
				});
			}, 'json');
		}
		function renderList() {
			var q = $.trim($search.val()).toLowerCase();
			$list.empty();
			loadProducts(function (arr) {
				var shown = 0;
				arr.forEach(function (p) {
					if (q && String(p.name).toLowerCase().indexOf(q) < 0) return;
					if (shown++ >= 40) return;
					$('<button type="button" class="oj-o oj-po"></button>').text(p.name).toggleClass('on', !!(pick && pick.id == p.id))
						.on('click', function () { pick = { id: p.id, name: p.name }; chosen = {}; renderList(); renderOpts(); }).appendTo($list);
				});
				if (!shown) $list.append($('<div class="oj-empty"></div>').text('لا يوجد منتج بهذا الاسم'));
			});
		}
		$search.on('input', renderList);
		renderList(); renderOpts();
		openSheet('فلتر المنتج', $wrap, footer(function () {
			if (!pick) { $search.addClass('oj-bad'); return; }
			var opts = []; $.each(chosen, function (g, o) { opts.push(o); });
			window.ojFilters.prod = { pid: pick.id, name: pick.name, opts: opts };
			closeSheet(); redraw(); setTimeout(refreshChips, 80);
		}, function () { closeSheet(); window.ojFilters.prod = null; redraw(); setTimeout(refreshChips, 80); }));
	}

	/* ---------- حالة أزرار الداتا تيبل (متوفر بالمخزن / عرض الكل) ---------- */
	function storeOn() { try { return typeof store_available !== 'undefined' && Number(store_available) === 1; } catch (e) { return false; } }
	function syncButtons() {
		var on = storeOn();
		$('#oj-btns .dt-buttons .btn:contains("متوفر بالمخزن")').toggleClass('active oj-flt-on', on);
		$('#oj-btns .dt-buttons .btn:contains("عرض الكل")').toggleClass('active', !on);
	}

	/* ---------- الشرائح (الفلاتر المطبّقة) ---------- */
	function chip(text, onRemove) {
		return $('<span class="oj-chip"></span>').append($('<i></i>').text(text + ' '), $('<b role="button" aria-label="إزالة">×</b>').on('click', onRemove));
	}
	function refreshChips() {
		var $c = $('#oj-chips'); if (!$c.length) return;
		$c.empty();
		var $sel = $('#searchStatus');
		if ($sel.val()) $c.append(chip('الحالة: ' + $.trim($sel.find(':selected').text()), function () { $sel.prop('selectedIndex', 0).trigger('change'); setTimeout(refreshChips, 50); }));
		var dr = $('#daterange').val();
		if (dr) $c.append(chip('تاريخ ' + DATE_TYPES[curDateKey()].label + ': \u2066' + dr + '\u2069', function () { $('.clear-daterange').click(); setTimeout(refreshChips, 80); }));
		var p = window.ojFilters.prod;
		if (p) $c.append(chip('المنتج: ' + p.name + (p.opts.length ? ' — ' + p.opts.map(function (o) { return o.label; }).join('، ') : ''), function () { window.ojFilters.prod = null; redraw(); setTimeout(refreshChips, 80); }));
		// شرائح فلتر "فرز" القديم (نوع/شحن/منطقة/منتجات...) تتنقل هنا بنفس زر الإزالة؛ شريحة التاريخ القديمة مستبعدة لأن لنا شريحة تاريخ
		$('.fiinfo .badge').each(function () {
			var id = $(this).attr('data-id');
			if (id === 'dateRange' || id === 'dateType') return;
			$c.append($(this).clone().removeAttr('style').removeClass('badge badge-danger').addClass('oj-chip oj-old'));
		});
		if (storeOn()) $c.append(chip('متوفر بالمخزن فقط', function () { $('#oj-btns .dt-buttons .btn:contains("عرض الكل")').first().click(); setTimeout(refreshChips, 80); }));
		syncButtons();
		$('#oj-flt [data-act="status"]').toggleClass('on', !!$sel.val());
		$('#oj-flt [data-act="date"]').toggleClass('on', !!dr);
		$('#oj-flt [data-act="prod"]').toggleClass('on', !!p);
		var cd = ckData();
		$('#oj-flt [data-act="ck"]').each(function () { var k = $(this).attr('data-ck'); $(this).toggleClass('on', !!(cd[k] && cd[k].id)); });
		$c.toggle($c.children().length > 0);
	}

	/* ---------- بلاطات العدّاد (معروض / الإجمالي / الصفحة) ---------- */
	function refreshStats() {
		var $st = $('#oj-stats'); if (!$st.length) return;
		var i;
		try { i = dt().page.info(); } catch (e) { return; }
		var pages = Math.max(i.pages || 0, 1), page = Math.min((i.page || 0) + 1, pages);
		// معروض = الصفوف الظاهرة في الصفحة الحالية، الإجمالي = كل الأوامر المطابقة (بعد البحث والفلاتر)
		var shown = Math.max((i.end || 0) - (i.start || 0), 0);
		var filtered = $('#oj-chips').children().length > 0 || $.trim(state.text) !== '';
		function tile(num, label, cls) { return '<div class="oj-tile ' + (cls || '') + '"><b>' + num + '</b><span>' + label + '</span></div>'; }
		$st.html(tile(shown, 'معروض', '') + tile(i.recordsDisplay, 'الإجمالي', filtered ? 'flt' : '') + tile(page + '/' + pages, 'الصفحة', ''));
	}

	/* ---------- بناء الهيدر ---------- */
	function refreshSearchBox() {
		var ti = typeInfo(state.type);
		$('#oj-type span').text(ti.t);
		$('#oj-q').attr('placeholder', ti.ph);
	}
	function build() {
		var $cont = $('#tbl').closest('.dt-container');
		var $card = $('.DOL');
		if (!$cont.length || !$card.length || $('#oj-wrap').length) return false;
		var $w = $(
			'<div id="oj-wrap" class="oj-wrap" dir="rtl">' +
			'<div class="oj-hd">' +
			'<div class="oj-row"><div class="oj-search"><button type="button" id="oj-type" class="oj-type"><span>الكل</span> <i class="fas fa-chevron-down"></i></button>' +
			'<input id="oj-q" type="search" class="oj-q" autocomplete="off"><i id="oj-mag" class="fas fa-search oj-mag"></i><button type="button" id="oj-go" class="oj-go"><i class="fas fa-search"></i></button></div><div id="oj-len" class="oj-len"></div></div>' +
			'<div id="oj-stats" class="oj-stats"></div><div id="oj-btns" class="oj-btns"></div><div id="oj-info" class="oj-info"></div></div>' +
			'<div class="oj-fcard"><div id="oj-flt" class="oj-flt"><button type="button" data-act="status">الحالة <i class="fas fa-chevron-down"></i></button>' +
			'<button type="button" data-act="prod">المنتج <i class="fas fa-chevron-down"></i></button>' +
			'<button type="button" data-act="date">التاريخ <i class="fas fa-chevron-down"></i></button></div>' +
			'<div id="oj-chips" class="oj-chips" style="display:none"></div></div></div>');
		$cont.before($w);
		CK.forEach(function (d) {
			if ($('#filterhtml ' + d.sel).length) $('<button type="button" data-act="ck"></button>').attr('data-ck', d.key).html(d.label + ' <i class="fas fa-chevron-down"></i>').appendTo('#oj-flt');
		});
		$('#btnfilter').hide(); // الفرز القديم انتقل بالكامل لكارت الداتا تيبل
		// نقل عناصر الداتا تيبل (بدون إعادة إنشاء) للهيدر الجديد
		var $len = $cont.find('.dt-length').first(); if ($len.length) $('#oj-len').append($len); else $('#oj-len').hide();
		var $btn = $cont.find('.dt-buttons').first(); if ($btn.length) $('#oj-btns').append($btn);
		var $inf = $cont.find('.dt-info').first();    if ($inf.length) $('#oj-info').append($inf);
		$card.addClass('oj-on');
		$('body').addClass('oj-on'); // يخفي صندوق "تم تصفية الاوامر" القديم (الشرائح اتنقلت للهيدر الجديد)
		var fi = document.querySelector('.fiinfo');
		if (fi && window.MutationObserver) new MutationObserver(function () { refreshChips(); }).observe(fi, { childList: true });
		refreshSearchBox();

		$('#oj-type').on('click', sheetType);
		$('#oj-q').on('input', function () {
				state.text = this.value;
				if ($.trim(this.value) === '' && applied.text) scheduleSearch(true); // مسح الحقل = إلغاء البحث
				else refreshGo();
			})
			.on('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); state.text = this.value; if (isPending() || applied.type !== state.type) scheduleSearch(true); } });
		$('#oj-go').on('click', function () { state.text = $('#oj-q').val(); scheduleSearch(true); });
		$('#oj-flt').on('click', 'button', function () {
			var a = $(this).data('act');
			if (a === 'ck') { var k = $(this).attr('data-ck'); CK.forEach(function (d) { if (d.key === k) sheetCookie(d); }); } else
			if (a === 'status') sheetStatus(); else if (a === 'prod') { if (isServer()) sheetProduct(); else sheetProductUnavailable(); } else sheetDate();
		});
		dt().on('draw.ojui', function () { refreshChips(); refreshStats(); });
		$('#oj-btns').on('click', '.btn', function () {
			setTimeout(refreshChips, 30);
			var $b = $(this);
			if (!/تحديث البيانات|عرض الكل|متوفر بالمخزن/.test($b.text())) return;
			// علامة تحميل جوه الزر لحد ما البيانات تتعرض (الـoverlay يختفي أو الجدول يترسم من جديد)
			if (!$b.find('.oj-spin').length) $b.prepend('<span class="oj-spin"></span>');
			var start = Date.now(), seenOverlay = false, drawn = false;
			dt().one('draw.ojbtn', function () { drawn = true; });
			var iv = setInterval(function () {
				var vis = $('.table-overlay1').is(':visible'), el = Date.now() - start;
				if (vis) seenOverlay = true;
				if ((el > 500 && ((seenOverlay && !vis) || drawn)) || (!seenOverlay && !drawn && el > 4000) || el > 45000) {
					clearInterval(iv); $b.find('.oj-spin').remove();
				}
			}, 150);
		});
		refreshChips();
		refreshStats();
		return true;
	}
	function sheetProductUnavailable() {
		openSheet('فلتر المنتج', $('<div class="oj-empty"></div>').text('فلتر المنتج متاح في الشاشات اللي بتحمّل الأوامر بالصفحات (البحث من السيرفر)، وغير متاح في هذه الشاشة حاليًا.'));
	}

	/* ---------- فتح أمر محدد من رابط (?open=رقم_الأمر) — مثلًا من مركز التنبيهات ----------
	   يبحث برقم الأمر ثم يضغط زر "عرض" الموجود أصلًا في الصف، فتُطبَّق نفس صلاحيات العرض المعتادة. لا يغيّر أي بيانات. */
	function autoOpen() {
		var m = /[?&]open=([0-9A-Za-z\-]{3,30})(?:&|$)/.exec(location.search);
		if (!m) return;
		var no = m[1];
		try { history.replaceState(null, '', location.href.replace(/([?&])open=[^&]*&?/, '$1').replace(/[?&]$/, '')); } catch (e) {}
		state.type = 'order'; state.text = no;
		$('#oj-q').val(no); refreshSearchBox(); applySearch();
		var n = 0, t = setInterval(function () {
			n++;
			if ($('.table-overlay1').is(':visible')) return;
			var $row = $('#tbl tbody tr').filter(function () { return $(this).text().indexOf(no) > -1; }).first();
			var $b = $row.find('[id="btnOview"]').first();
			if ($b.length) {
				clearInterval(t);
				$b.trigger('click');
			} else if (n > 40) {
				clearInterval(t);
				try { Toast_fire(['w', 'لم أجد الأمر #' + no + ' في هذه القائمة (ربما تغيّرت حالته)']); } catch (e) {}
			}
		}, 300);
	}

	// الداتا تيبل بتتهيّأ بعد تحميل الصفحة؛ ننتظر لحد ما تجهز
	var tries = 0, iv = setInterval(function () {
		tries++;
		try {
			if ($.fn.dataTable && $.fn.dataTable.isDataTable('#tbl') && $('#tbl').closest('.dt-container').length) {
				if (build()) { clearInterval(iv); autoOpen(); }
			}
		} catch (e) { /* نكمل المحاولة */ }
		if (tries > 100) clearInterval(iv);
	}, 150);
})();
