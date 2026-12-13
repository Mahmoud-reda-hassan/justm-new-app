/* جولة شرح شاشة عرض أمر البيع (تظهر مرة واحدة لكل جهاز + زر "؟" لإعادتها) — عرض وتمييز فقط، بلا أي إجراء */
(function () {
	'use strict';
	if (window.__saTour) return; window.__saTour = true;
	var KEY = 'saAddTourDone_v2';
	var isMobile = function () { return window.matchMedia('(max-width: 991.98px)').matches; };
	var done = function () { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
	var setDone = function () { try { localStorage.setItem(KEY, '1'); } catch (e) {} };
	var vis = function (el) { return el && el.getClientRects().length > 0; };

	var css = '' +
	'#ovt{position:fixed;inset:0;z-index:100000;direction:rtl;font-family:inherit}' +
	'#ovt .ovt-back{position:absolute;inset:0;animation:ovtFade .3s ease both}' +
	'#ovt .ovt-spot{position:absolute;border-radius:16px;box-shadow:0 0 0 9999px rgba(15,23,42,.62);transition:top .45s cubic-bezier(.4,0,.2,1),left .45s cubic-bezier(.4,0,.2,1),width .45s cubic-bezier(.4,0,.2,1),height .45s cubic-bezier(.4,0,.2,1);pointer-events:none}' +
	'#ovt .ovt-spot::after{content:"";position:absolute;inset:-4px;border:3px solid #818cf8;border-radius:19px;animation:ovtPulse 1.5s ease-out infinite}' +
	'#ovt .ovt-bub{position:absolute;width:min(330px,calc(100vw - 24px));background:#fff;border-radius:18px;padding:14px 16px 12px;box-shadow:0 12px 34px rgba(15,23,42,.38);transition:top .45s cubic-bezier(.4,0,.2,1),left .45s cubic-bezier(.4,0,.2,1);animation:ovtPopIn .4s cubic-bezier(.2,1.3,.4,1) both}' +
	'#ovt .ovt-txt{animation:ovtSlide .35s ease both}' +
	'#ovt .ovt-ttl{font-weight:800;color:#3730a3;font-size:16px;display:flex;align-items:center;gap:8px}' +
	'#ovt .ovt-ttl i{width:30px;height:30px;border-radius:10px;background:#eef2ff;color:#4f46e5;display:grid;place-items:center;font-size:14px}' +
	'#ovt .ovt-body{color:#475569;margin-top:6px;line-height:1.8;font-size:14px}' +
	'#ovt .ovt-ft{display:flex;align-items:center;justify-content:space-between;margin-top:12px}' +
	'#ovt .ovt-dots{display:flex;gap:5px}#ovt .ovt-dots span{width:7px;height:7px;border-radius:99px;background:#c7d2fe;transition:all .3s}#ovt .ovt-dots span.on{width:20px;background:#4f46e5}' +
	'#ovt .ovt-btns{display:flex;gap:6px;align-items:center}' +
	'#ovt button{border:0;cursor:pointer;font-weight:800;font-size:13px;border-radius:11px;padding:8px 14px;font-family:inherit}' +
	'#ovt .ovt-skip,#ovt .ovt-prev{background:none;color:#64748b;padding:8px}' +
	'#ovt .ovt-next{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;box-shadow:0 4px 10px rgba(79,70,229,.35)}' +
	'#ovt .ovt-next.fin{background:linear-gradient(135deg,#16a34a,#15803d);box-shadow:0 4px 10px rgba(22,163,74,.35)}' +
	'#ovt .ovt-hand{position:absolute;font-size:30px;color:#4f46e5;filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 2px #fff) drop-shadow(0 3px 5px rgba(0,0,0,.4));z-index:2;transition:top .45s ease,left .45s ease;animation:ovtTap 1s ease-in-out infinite;pointer-events:none;display:none}' +
	'.ovt-help{margin-inline-start:auto;width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.25);color:#fff;font-weight:800;line-height:1;cursor:pointer;animation:ovtHelp 2.2s ease-in-out 1s 2}' +
	'#ovt .ovt-prog{height:4px;background:#e0e7ff;border-radius:99px;margin-top:10px;overflow:hidden}#ovt .ovt-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#4f46e5,#7c3aed);border-radius:99px;animation:ovtProg var(--d,3s) linear forwards}#ovt.paused .ovt-prog i{animation-play-state:paused}' +
	'@keyframes ovtProg{to{width:100%}}' +
	'@keyframes ovtFade{from{opacity:0}}@keyframes ovtPulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.07)}}' +
	'@keyframes ovtPopIn{from{opacity:0;transform:scale(.85) translateY(10px)}}@keyframes ovtSlide{from{opacity:0;transform:translateX(14px)}}' +
	'@keyframes ovtTap{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-4px,-10px) scale(.92)}}' +
	'@keyframes ovtHelp{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.6)}50%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}' +
	'@media (prefers-reduced-motion:reduce){#ovt *,.ovt-help{animation:none!important;transition:none!important}}';


	function $q(s) { return document.querySelector(s); }
	var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
	function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

	/* بيانات تجريبية للعرض فقط: أكواد DEMO- تُحذف بالكامل عند انتهاء الجولة ولا يُرسل شيء للسيرفر */
	var NOIMG = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Crect width=%22400%22 height=%22300%22 fill=%22%23e0e7ff%22/%3E%3Cpath d=%22M200 70l90 45v90l-90 45-90-45v-90z%22 fill=%22%236366f1%22/%3E%3C/svg%3E';
	function demoProducts() {
		function mk(id, name, cat, p, codes) {
			var C = {}; codes.forEach(function (c, k) { C['d' + k] = { PRO_CODE: 'DEMO-' + id + '-' + k, CODE_COST_PRICE: p, OPTION_TEXT: { 1: 'المقاس : ' + c[0], 2: 'اللون : ' + c[1] } }; });
			return { PRO_ID: 'demo' + id, PRO_NAME: name, CAT_NAME: cat, MINPRICE: p, MAXPRICE: p + 50, PRO_IMG_LINK: NOIMG, CODES: C };
		}
		return [
			mk(1, 'بنطلون جينز (مثال)', 'بناطيل', 400, [['30', 'أزرق فاتح'], ['30', 'أزرق غامق'], ['32', 'أزرق غامق']]),
			mk(2, 'قميص قطن (مثال)', 'قمصان', 250, [['M', 'أبيض'], ['L', 'أبيض'], ['L', 'أسود']])
		];
	}
	function setVal(el, v) { if (!el) return; el.value = v; $(el).trigger('input').trigger('change'); }
	function $(x) { return window.jQuery(x); }
	function typeInto(el, text) {
		return new Promise(function (res) {
			if (!el) return res(); var k = 0; el.focus();
			(function step() { if (k > text.length) return res(); el.value = text.slice(0, k++); $(el).trigger('input'); setTimeout(step, 70); })();
		});
	}
	function cleanup() {
		try { // إزالة أي أثر للعرض التجريبي
			var $ov = $q('.jm-pv'); if ($ov) { var x = $ov.querySelector('.jm-pv-x'); if (x) x.click(); }
			var t = $('#dtbl').DataTable(); t.rows(function (i, d) { return String(d['0']).indexOf('DEMO-') === 0; }).remove().draw(false);
		} catch (e) {}
		try { if ($q('#reference') && $q('#reference').getAttribute('data-demo')) { $q('#reference').value = ''; $q('#reference').removeAttribute('data-demo'); } } catch (e) {}
		try { if ($q('#textbox') && $q('#textbox').getAttribute('data-demo')) { $q('#textbox').value = ''; $q('#textbox').removeAttribute('data-demo'); } } catch (e) {}
		try { var f = $q('#addnewstock .jm-more-f'); if (f && vis(f)) { var bt = $q('#jmMoreBtn'); if (bt) bt.click(); } } catch (e) {}
		try { if ($q('#suppliers') && window.jQuery('#suppliers').data('select2')) window.jQuery('#suppliers').select2('close'); } catch (e) {}
	}

	/* الخطوات: كل خطوة بتشرح وبتنفّذ العملية فعلًا قدام المستخدم (act) ثم تنتقل للتالية */
	function steps(ctx) {
		var S = [
			{ sel: '#addnewstock > .container', icon: 'fa-truck-loading', t: 'ابدأ بالمورد',
				b: 'أول حاجة تختار <b>المورد</b> من القايمة. ده الحقل الوحيد المطلوب.',
				act: function () { return wait(500).then(function () { try { window.jQuery('#suppliers').select2('open'); } catch (e) {} return wait(2200); }).then(function () { try { window.jQuery('#suppliers').select2('close'); } catch (e) {} }); } },
			{ sel: '#addnewstock > .container', icon: 'fa-plus-circle', t: 'تفاصيل إضافية (اختياري)',
				b: 'لو عايز تسجّل رقم فاتورة المورد وملاحظات، اضغط الزر وهيظهروا. مش لازم تكتبهم.',
				act: function () {
					return wait(400).then(function () { var f = $q('#addnewstock .jm-more-f'); if (f && !vis(f)) $q('#jmMoreBtn').click(); return wait(600); })
						.then(function () { var r = $q('#reference'); if (r && !r.value) { r.setAttribute('data-demo', 1); return typeInto(r, 'INV-1001'); } })
						.then(function () { var n = $q('#textbox'); if (n && !n.value) { n.setAttribute('data-demo', 1); return typeInto(n, 'استلام دفعة جديدة'); } });
				} },
			{ sel: '#jmPickBtn', hand: '#jmPickBtn', icon: 'fa-search', t: 'افتح اختيار المنتج',
				b: 'اضغط "اختيار المنتج" فتفتح لك قايمة المنتجات بصورها. تقدر تبحث بالاسم أو تختار الفئة.',
				act: function () { return wait(500).then(function () { window.jmOpenProductSheet(demoProducts()); return wait(1400); }); } },
			{ sel: '.jm-ps-list', late: true, bottom: true, hand: function () { return $q('.jm-ps-list .jm-ps-it'); }, icon: 'fa-hand-pointer', t: 'اختار المنتج',
				b: 'اضغط على المنتج اللي وصلك.',
				act: function () { return wait(900).then(function () { var it = $q('.jm-ps-list .jm-ps-it'); if (it) it.click(); return wait(800); }); } },
			{ sel: '.jm-ps-vars', late: true, bottom: true, hand: function () { return $q('.jm-ps-vars .jm-vp-cb'); }, icon: 'fa-barcode', t: 'علّم على الباركودات',
				b: 'هتلاقي باركودات المنتج بالمقاس واللون. علّم على <b>اللي وصلك فعلًا</b>، ولو وصلك كلهم اضغط "تحديد الكل".',
				act: function () {
					var cbs = $$('.jm-ps-vars .jm-vp-cb'), p = wait(700);
					cbs.slice(0, 2).forEach(function (cb) { p = p.then(function () { cb.click(); return wait(900); }); });
					return p;
				} },
			{ sel: '.jm-pv-add', late: true, hand: '.jm-pv-add', icon: 'fa-check', t: 'إضافة المحدد',
				b: 'اضغط "إضافة المحدد". كل باركود اخترته هيتحط في صف في الجدول.',
				act: function () { return wait(900).then(function () { var b = $q('.jm-pv-add'); if (b) b.click(); return wait(1000); }); } },
			{ sel: '.jm-ps-list', late: true, bottom: true, hand: function () { return $$('.jm-ps-list .jm-ps-it')[1]; }, icon: 'fa-layer-group', t: 'منتج تاني في نفس الإذن',
				b: 'النافذة فضلت مفتوحة ورجعت للمنتجات. اختار منتج تاني وحدد باركوداته وأضفه.',
				act: function () {
					return wait(900).then(function () { var it = $$('.jm-ps-list .jm-ps-it')[1]; if (it) it.click(); return wait(900); })
						.then(function () { var a = $q('.jm-vp-all input'); if (a) a.click(); return wait(900); })
						.then(function () { var b = $q('.jm-pv-add'); if (b) b.click(); return wait(900); });
				} },
			{ sel: '.jm-pv-cl', late: true, hand: '.jm-pv-cl', icon: 'fa-flag-checkered', t: 'اضغط "تم" لما تخلص',
				b: 'لما تخلّص كل المنتجات اضغط "تم" وهتقفل النافذة.',
				act: function () { return wait(1000).then(function () { var b = $q('.jm-pv-cl'); if (b) b.click(); return wait(700); }); } },
			{ sel: '#dtbl', late: true, hand: function () { return $q('#dtbl .jm-q'); }, icon: 'fa-list-ol', t: 'اكتب الكميات',
				b: 'كل باركود في صف. اكتب <b>الكمية</b> المستلمة (والسعر لو مختلف)، والإجمالي بيتحسب لوحده.',
				act: function () {
					var q = $$('#dtbl .jm-q'), vals = ['12', '8', '5', '10', '6'], p = wait(600);
					q.slice(0, 4).forEach(function (el, k) { p = p.then(function () { return typeInto(el, vals[k]).then(function () { return wait(250); }); }); });
					return p;
				} },
			{ sel: '#jmAddBar', late: true, icon: 'fa-calculator', t: 'الملخص بيتحدّث', b: 'عدد الأصناف والقطع والإجمالي بيتغيروا مع كل كمية.', act: function () { return wait(800); } },
			{ sel: '#btnSaveAddStock', late: true, icon: 'fa-save', t: 'الحفظ',
				b: 'وأخيرًا اضغط <b>حفظ</b>. دي كانت تجربة توضيحية: <b>الأصناف التجريبية هتتمسح ومفيش حاجة اتحفظت</b>.',
				act: function () { return wait(1500); } }
		];
		return S.filter(function (s) { return s.late || vis($q(s.sel)); });
	}

	function start() {
		if (document.getElementById('ovt')) return;
		var list = steps(); if (!list.length) return;
		if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
		var root = document.createElement('div'); root.id = 'ovt';
		root.innerHTML = '<div class="ovt-back"></div><div class="ovt-spot"></div><i class="fas fa-hand-pointer ovt-hand"></i><div class="ovt-bub"></div>';
		document.body.appendChild(root);
		var spot = root.querySelector('.ovt-spot'), bub = root.querySelector('.ovt-bub'), hand = root.querySelector('.ovt-hand');
		var i = 0, tok = 0, closed = false, paused = false, tLeft = 0, tStart = 0, tId = null, timerDone = false, actDone = false;
		var resolveEl = function (x) { return typeof x === 'function' ? x() : (x ? $q(x) : null); };

		function place() {
			var s = list[i], el = resolveEl(s.sel); if (!el || !vis(el)) return;
			var r = el.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight;
			var top = Math.max(r.top - pad, 4), height = Math.min(r.height + pad * 2, vh - 8 - top);
			if (r.top - pad < 4) height = Math.min(r.bottom + pad, vh - 8) - top;
			var bh = bub.offsetHeight || 170, bw = bub.offsetWidth || 330, below = vh - (top + height), above = top;
			var by = below >= bh + 16 ? top + height + 12 : (above >= bh + 16 ? top - bh - 12 : Math.max(vh - bh - 12, 8));
			if (below < bh + 16 && above < bh + 16) { by = Math.max(vh - bh - 12, 8); height = Math.max(Math.min(height, by - top - 10), 60); }
			if (s.bottom) { by = Math.max(vh - bh - 74, 8); height = Math.max(Math.min(height, by - top - 10), 60); }
			spot.style.cssText = 'top:' + top + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + height + 'px';
			var bx = Math.min(Math.max(r.left + r.width / 2 - bw / 2, 12), vw - bw - 12);
			bub.style.top = by + 'px'; bub.style.left = bx + 'px';
			var h = resolveEl(s.hand);
			if (h && vis(h)) { var hr = h.getBoundingClientRect(); hand.style.display = 'block'; hand.style.top = (hr.top + hr.height / 2) + 'px'; hand.style.left = (hr.left + hr.width / 2 - 8) + 'px'; } else { hand.style.display = 'none'; }
		}
		var placer = null;
		function check(myTok) { if (myTok === tok && timerDone && actDone && !closed) { if (i >= list.length - 1) close(); else show(i + 1); } }
		function runTimer(ms, myTok) {
			clearTimeout(tId); tStart = Date.now(); tLeft = ms;
			tId = setTimeout(function () { timerDone = true; check(myTok); }, ms);
		}
		function show(n) {
			tok++; var myTok = tok; i = n; var s = list[i];
			timerDone = false; actDone = false; paused = false; root.classList.remove('paused');
			var last = i === list.length - 1;
			var dots = ''; for (var k = 0; k < list.length; k++) dots += '<span class="' + (k === i ? 'on' : '') + '"></span>';
			var plain = (s.t + ' ' + s.b).replace(/<[^>]+>/g, ''), dur = Math.max(2500, Math.min(5000, 1500 + plain.length * 28));
			bub.innerHTML = '<div class="ovt-txt"><div class="ovt-ttl"><i class="fas ' + s.icon + '"></i>' + s.t + '</div><div class="ovt-body">' + s.b + '</div></div>' +
				'<div class="ovt-ft"><div class="ovt-dots">' + dots + '</div><div class="ovt-btns">' +
				(last ? '' : '<button type="button" class="ovt-skip">تخطي</button>') +
				'<button type="button" class="ovt-next' + (last ? ' fin' : '') + '">' + (last ? '<i class="fas fa-check"></i> تمام، فهمت' : 'التالي') + '</button></div></div>' +
				'<div class="ovt-prog" style="--d:' + dur + 'ms"><i></i></div>';
			var el = resolveEl(s.sel); if (el && el.scrollIntoView && !s.late) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			clearInterval(placer); placer = setInterval(place, 120); setTimeout(place, 40);
			runTimer(dur, myTok);
			var p; try { p = s.act ? s.act() : Promise.resolve(); } catch (e) { p = Promise.resolve(); }
			Promise.resolve(p).catch(function () {}).then(function () { if (myTok === tok) { actDone = true; check(myTok); } });
		}
		function skipTo(n) { // التنقل اليدوي: نرجّع الحالة للبداية قبل إعادة التنفيذ حتى لا يتكرر أثر العرض
			cleanup(); tok++; clearTimeout(tId);
			if (n <= 0) { show(0); return; }
			// تنفيذ سريع بدون عرض لإعادة الحالة المطلوبة قبل الخطوة n
			show(n);
		}
		function close() {
			if (closed) return; closed = true; tok++; clearTimeout(tId); clearInterval(placer);
			cleanup(); setDone();
			document.removeEventListener('keydown', onKey);
			root.style.transition = 'opacity .25s'; root.style.opacity = 0; setTimeout(function () { root.remove(); }, 260);
		}
		function onKey(e) { if (e.key === 'Escape') close(); }
		root.addEventListener('click', function (e) {
			var t = e.target.closest('button'); if (!t) return;
			if (t.classList.contains('ovt-next')) { if (i >= list.length - 1) close(); else { clearTimeout(tId); timerDone = true; actDone = true; show(i + 1); } }
			else if (t.classList.contains('ovt-skip')) close();
		});
		bub.addEventListener('pointerdown', function (e) { if (e.target.closest('button') || paused) return; paused = true; root.classList.add('paused'); clearTimeout(tId); tLeft = Math.max(tLeft - (Date.now() - tStart), 600); });
		var resume = function (e) { if (!paused) return; paused = false; root.classList.remove('paused'); runTimer(tLeft, tok); };
		bub.addEventListener('pointerup', resume); bub.addEventListener('pointerleave', resume);
		document.addEventListener('keydown', onKey);
		show(0);
	}

	// زر "؟" + تشغيل الجولة أول مرة فقط عند ظهور شاشة الإذن الجديد
	function ensureHelp() {
		var box = $q('#addnewstock > .container');
		if (!box || box.querySelector('.ovt-help')) return;
		if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
		var b = document.createElement('button'); b.type = 'button'; b.className = 'ovt-help'; b.title = 'شرح الشاشة بتجربة حيّة'; b.innerHTML = '<i class="fas fa-play-circle"></i> شرح الشاشة';
		b.style.cssText = 'position:absolute;top:8px;left:10px;z-index:3;width:auto;height:32px;padding:0 12px;border-radius:99px;font-size:13px;font-weight:800;display:flex;align-items:center;gap:6px;color:#fff;background:rgba(255,255,255,.25);border:1px solid rgba(255,255,255,.5)';
		b.addEventListener('click', start); box.style.position = 'relative'; box.appendChild(b);
	}
	var wasVisible = false;
	setInterval(function () {
		var box = $q('#addnewstock'), v = !!(box && vis(box));
		if (v && !wasVisible) {
			ensureHelp();
			if (!done()) setTimeout(function () { if (vis($q('#addnewstock')) && !done()) start(); }, 600);
		}
		wasVisible = v;
	}, 400);
})();
