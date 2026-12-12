/* جولة شرح شاشة عرض أمر البيع (تظهر مرة واحدة لكل جهاز + زر "؟" لإعادتها) — عرض وتمييز فقط، بلا أي إجراء */
(function () {
	'use strict';
	if (window.__srTour) return; window.__srTour = true;
	var KEY = 'srTourDone_v1';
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
	function J(x) { return window.jQuery(x); }

	/* نافذة استلام مرتجع تجريبية (نفس الشكل الحقيقي) — للعرض فقط، لا تتصل بالسيرفر ولا تحفظ شيئًا */
	function demoRow(i, name, opt, qty, delivered) {
		return '<tr data-demo="1"><td class="text-nowrap productname text-left"><div class="proname"><div class="tdrest tdproName">' + name + '</div><a class="tdrest text-info tdproOption p-0 m-0">' + opt + '</a></div></td>' +
			'<td class="badge-gry10 w-50"><h5 class="default-Qty" data-max="' + delivered + '">' + qty + '</h5></td>' +
			'<td class="ExdifQty bg-success w-50"><h5 class="difference-Qty" id="srd-d' + i + '">' + delivered + '</h5></td>' +
			'<td class="ExappQty bg-danger w-50"><h5 class="approved-Qty" id="srd-a' + i + '">0</h5></td>' +
			'<td class="jm-rsn" style="display:none"><div class="jm-rsn-t">بيانات المرتجع (مطلوبة)</div><div class="jm-cond"><label class="jm-cond-g"><input type="radio" name="srdc' + i + '" value="GOOD" checked><span>سليم</span></label><label class="jm-cond-d"><input type="radio" name="srdc' + i + '" value="DAMAGED"><span>تالف</span></label></div><select class="jm-rs-sel"><option>— اختر سبب المرتجع —</option><option>المقاس خطاء</option><option>عيوب صناعه</option></select><input type="text" class="jm-rs-note" placeholder="ملاحظة (اختياري)"></td>' +
			'<td class="p-0"><div class="btn-group1"><button type="button" class="btn" data-op="p" data-i="' + i + '"><i class="fa-solid fa-plus text-primary"></i></button><button type="button" class="btn" data-op="m" data-i="' + i + '"><i class="fa-solid fa-minus text-primary"></i></button></div>' +
			'<div class="btn-group1"><button type="button" class="btn" data-op="all" data-i="' + i + '"><i class="fa-solid fa-check text-success"></i></button><button type="button" class="btn" data-op="zero" data-i="' + i + '"><i class="fa-solid fa-xmark text-danger"></i></button></div></td></tr>';
	}
	function openDemoDialog() {
		if ($q('#srDemo')) return;
		var d = document.createElement('div'); d.id = 'srDemo';
		d.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl';
		d.innerHTML = '<div style="background:#fff;border-radius:20px;width:min(94vw,560px);max-height:92vh;overflow:auto;box-shadow:0 20px 60px rgba(15,23,42,.4);border-top:5px solid #6366f1">' +
			'<div style="text-align:center;font-weight:800;font-size:18px;padding:14px 12px 4px;color:#0f172a">تأكيد تسليم امر البيع <span style="font-size:11px;background:#fef3c7;color:#92400e;border-radius:99px;padding:2px 10px;margin-inline-start:6px">تجربة</span></div>' +
			'<div class="swal2-html-container" style="display:block;margin:0;padding:10px 12px"><div class="bg-danger1 refhide"><h4 class="mt-2 bg-danger refhide">إستلام مرتجعات أمر البيع</h4>' +
			'<table class="table bg-inf table-swel-ex w-100"><thead><tr><th></th></tr></thead><tbody class="bg-light">' +
			demoRow(1, 'Milano Vintage Fit', 'المقاس : 32 | اللون : Ice Blue', 3, 3) + demoRow(2, 'واید لیج کارجو', 'المقاس : 28 | اللون : أسود', 2, 2) +
			'</tbody></table></div></div>' +
			'<div id="srDemoBtns" style="display:flex;gap:8px;padding:6px 14px 16px"><button type="button" style="flex:2;height:46px;border:0;border-radius:12px;color:#fff;font-weight:800;background:linear-gradient(135deg,#16a34a,#15803d)">تأكيد</button><button type="button" style="flex:1;height:46px;border:0;border-radius:12px;font-weight:800;background:#e2e8f0;color:#334155">إلغاء</button></div></div>';
		document.body.appendChild(d);
		d.addEventListener('click', function (e) { var b = e.target.closest('button[data-op]'); if (b) demoOp(b.getAttribute('data-op'), b.getAttribute('data-i')); });
	}
	function demoOp(op, i) {
		var a = $q('#srd-a' + i), df = $q('#srd-d' + i); if (!a || !df) return;
		var row = a.closest('tr'), max = parseInt(row.querySelector('.default-Qty').getAttribute('data-max'), 10), cur = parseInt(a.textContent, 10) || 0;
		if (op === 'p') cur = Math.min(max, cur + 1); else if (op === 'm') cur = Math.max(0, cur - 1); else if (op === 'all') cur = max; else cur = 0;
		a.textContent = cur; df.textContent = max - cur;
		var bx = row.querySelector('.jm-rsn'); if (bx) bx.style.display = cur > 0 ? '' : 'none';
	}
	function cleanup() { var d = $q('#srDemo'); if (d) d.remove(); }
	function cardEl(sel) { return $q('#tableOrdersReturn tbody tr ' + sel) || $q('#tableOrdersReturn tbody tr'); }

	function steps() {
		var S = [
			{ sel: '#ordersReturn .jm-shell', icon: 'fa-undo-alt', t: 'استلام مرتجعات أمر البيع', b: 'هنا أوامر البيع اللي ممكن يرجع منها مرتجع (تم التسليم أو تسليم جزئي). اختار الأمر اللي وصلك مرتجعه.', act: function () { return wait(1200); } },
			{ sel: '#ordersReturn .oj-hd input[type=search], #ordersReturn .oj-hd .oj-sr, #ordersReturn .oj-hd', icon: 'fa-search', t: 'دوّر على الأمر', b: 'اكتب في البحث رقم الأمر أو اسم العميل أو رقم تليفونه، والقايمة بتتصفّى على طول.' },
			{ sel: '#tableOrdersReturn tbody tr:first-child', icon: 'fa-id-card', t: 'كل أمر في كارت', b: 'رقم الأمر وحالته فوق، وتحتهم العميل وتليفونه وعدد المنتجات والقطع والمحافظة، وتواريخ الإنشاء والشحن والتسليم. لو الأمر استبدال بتلاقي شارة "استبدال للأمر…".' },
			{ sel: '#tableOrdersReturn tbody tr:first-child td.jm-act', icon: 'fa-hand-pointer', t: 'زرّين الإجراء', b: '<b>عرض</b> يفتح تفاصيل الأمر. و<b>استلام مرتجع</b> (الأخضر) هو اللي بتبدأ منه. لو الزر باهت يبقى الأمر مش مؤهل للاستلام.' },
			{ sel: '#tableOrdersReturn tbody tr:first-child td.jm-act', hand: '#tableOrdersReturn tbody tr:first-child .returnProduct', icon: 'fa-undo-alt', t: 'اضغط "استلام مرتجع"', b: 'بتفتح نافذة فيها أصناف الأمر. (اللي هتشوفه الآن عرض تجريبي، ما بيتحفظش منه حاجة.)', act: function () { return wait(900).then(function () { openDemoDialog(); return wait(900); }); } },
			{ sel: '#srDemo tbody tr:first-child', late: true, icon: 'fa-columns', t: 'اقرأ الكارت', b: '<b>المطلوب</b>: كمية الصنف في الأمر. <b>يبقى مع العميل</b>: اللي مش راجع. <b>مرتجع مستلم</b>: اللي إنت هتستلمه فعلاً، وبتبدأ بصفر.', act: function () { return wait(500); } },
			{ sel: '#srDemo tbody tr:first-child td:last-child', late: true, hand: '#srDemo tbody tr:first-child [data-op=p]', icon: 'fa-plus', t: 'سجّل اللي وصلك', b: 'اضغط <b>+ واحد</b> مع كل قطعة استلمتها وراجعتها بإيدك. شوف "مرتجع مستلم" بيزيد و"يبقى مع العميل" بيقل.',
				act: function () { return wait(900).then(function () { demoOp('p', 1); return wait(900); }).then(function () { demoOp('p', 1); return wait(700); }); } },
			{ sel: '#srDemo tbody tr:first-child .jm-rsn', late: true, icon: 'fa-clipboard-check', t: 'حالة المرتجع وسببه', b: 'أول ما تسجّل قطع مرتجعة بيظهر الصندوق ده. اختار <b>سليم</b> أو <b>تالف</b>، وبعدين <b>سبب المرتجع</b> (مطلوب)، وتقدر تكتب ملاحظة. <b>الحالة والسبب بيتسجلوا للتقارير، والمرتجع بيدخل المخزن في الحالتين.</b>', act: function () { return wait(1200).then(function () { var d = $q('#srDemo tbody tr:first-child .jm-cond-d input'); if (d) d.checked = true; return wait(1200); }).then(function () { var g = $q('#srDemo tbody tr:first-child .jm-cond-g input'); if (g) g.checked = true; return wait(900); }); } },
			{ sel: '#srDemo tbody tr:last-child td:last-child', late: true, hand: '#srDemo tbody tr:last-child [data-op=all]', icon: 'fa-check-double', t: 'استلام الكل أو صفر', b: 'لو الصنف رجع كله اضغط <b>استلام الكل</b>. ولو ما رجعش خالص أو غلطت اضغط <b>صفر</b>. و"− واحد" بتنقص قطعة.',
				act: function () { return wait(900).then(function () { demoOp('all', 2); return wait(1000); }).then(function () { demoOp('zero', 2); return wait(700); }); } },
			{ sel: '#srDemoBtns', late: true, icon: 'fa-save', t: 'التأكيد', b: 'لما تخلص اضغط <b>تأكيد</b>. هيسألك تأكيد أخير فيه عدد القطع وقيمتها، وبعد الحفظ بتظهر لك رسالة بالملخص. المرتجع بيدخل المخزن وتتسجل له الحسابات تلقائيًا. <b>التجربة دي ما بتحفظش حاجة.</b>', act: function () { return wait(1500); } }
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

	// زر "شرح الشاشة" + تشغيل الجولة أول مرة فقط
	function ensureHelp() {
		var box = $q('#ordersReturn');
		if (!box || box.querySelector('.ovt-help')) return;
		if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
		var b = document.createElement('button'); b.type = 'button'; b.className = 'ovt-help'; b.title = 'شرح الشاشة بتجربة حيّة'; b.innerHTML = '<i class="fas fa-play-circle"></i> شرح الشاشة';
		b.style.cssText = 'position:static;margin:8px 10px 0 auto;z-index:5;width:auto;height:32px;padding:0 12px;border-radius:99px;font-size:13px;font-weight:800;display:flex;align-items:center;gap:6px;color:#fff;background:linear-gradient(135deg,#4f46e5,#7c3aed);border:0;box-shadow:0 3px 8px rgba(79,70,229,.35)';
		b.addEventListener('click', start); box.insertBefore(b, box.firstChild);
	}
	var wasVisible = false;
	setInterval(function () {
		var box = $q('#ordersReturn'), v = !!(box && vis(box));
		if (v && !wasVisible) {
			ensureHelp();
			if (!done()) setTimeout(function () { if (vis($q('#ordersReturn')) && !done() && $q('#tableOrdersReturn tbody tr')) start(); }, 1500);
		}
		wasVisible = v;
	}, 400);
})();
