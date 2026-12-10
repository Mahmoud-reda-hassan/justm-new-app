/* جولة شرح شاشة عرض أمر البيع (تظهر مرة واحدة لكل جهاز + زر "؟" لإعادتها) — عرض وتمييز فقط، بلا أي إجراء */
(function () {
	'use strict';
	if (window.__ovTour) return; window.__ovTour = true;
	var KEY = 'ovTourDone_v1';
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
	'@keyframes ovtFade{from{opacity:0}}@keyframes ovtPulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.07)}}' +
	'@keyframes ovtPopIn{from{opacity:0;transform:scale(.85) translateY(10px)}}@keyframes ovtSlide{from{opacity:0;transform:translateX(14px)}}' +
	'@keyframes ovtTap{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-4px,-10px) scale(.92)}}' +
	'@keyframes ovtHelp{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.6)}50%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}' +
	'@media (prefers-reduced-motion:reduce){#ovt *,.ovt-help{animation:none!important;transition:none!important}}';

	function $q(s) { return document.querySelector('.DOV ' + s) || document.querySelector(s); }

	function steps() {
		var m = isMobile();
		var S = [
			{ sel: '.ohc-top', icon: 'fa-receipt', t: 'رأس الأمر', b: 'رقم الأمر وحالته الحالية ومين عمله، وتحتهم الإجمالي ونوع الأمر والموقف الإداري.' },
			{ sel: '.ohc-client', icon: 'fa-user', t: 'بيانات العميل', b: 'الاسم والهاتف (اضغط زر الاتصال الأخضر للاتصال)، والعنوان، وموعد الشحن. الملاحظة بتظهر تحتها لو العميل كتب حاجة.' }
		];
		if (m) {
			S.push({ sel: 'tr.product-row', hand: 'tr.product-row .prm', icon: 'fa-box', t: 'بيانات المنتج',
				b: 'كل منتج في صف: اسمه ومواصفاته وسعره وتوفره. اضغط على ⋯ لإظهار الكمية والسعر والخصم والتسليم والمرتجع وزر أسباب الرفض.',
				enter: function () { var r = $q('tr.product-row'); if (r) setTimeout(function () { r.classList.add('open'); }, 900); },
				leave: function () { var r = $q('tr.product-row'); if (r) r.classList.remove('open'); } });
		} else {
			S.push({ sel: '.products-table-card', icon: 'fa-box', t: 'بيانات المنتجات', b: 'جدول المنتجات بالكمية والسعر والخصم والتوفر ونسبة التسليم والمرتجع، وزر أسباب الرفض لكل منتج.' });
		}
		S.push({ sel: '.order-summary-card', icon: 'fa-calculator', t: 'الملخص المالي', b: 'مجموع المنتجات + الشحن = الإجمالي النهائي.' });
		if (m) {
			S.push({ sel: '.sidebar-sticky', hand: '.os-fold-hd', icon: 'fa-route', t: 'حركة الشحن والإجراءات',
				b: 'مسار الأمر بيوريك وصل لفين. اضغط "تفاصيل مراحل الشحن والتسليم" لتاريخ كل حركة، و"آخر الإجراءات" لمعرفة مين عدّل إيه ومتى.',
				enter: function () { var f = $q('.os-fold'); if (f) setTimeout(function () { f.classList.add('open'); }, 900); },
				leave: function () { document.querySelectorAll('.DOV .os-fold.open').forEach(function (f) { f.classList.remove('open'); }); } });
		} else {
			S.push({ sel: '.sidebar-sticky', icon: 'fa-route', t: 'حركة الشحن والإجراءات', b: 'العمود الجانبي فيه مراحل الشحن والتسليم بتاريخها، وتحتها آخر الإجراءات اللي اتعملت على الأمر (مين عدّل إيه ومتى).' });
		}
		S.push({ sel: '.control-panel-card', icon: 'fa-hand-pointer', t: 'الإجراءات', b: 'تعديل الأمر أو تحويله أو حذفه، وزر الرجوع للقائمة. على الموبايل بتفضل ثابتة تحت وإنت بتمرر.' });
		return S.filter(function (s) { return vis($q(s.sel)); });
	}

	function start() {
		var list = steps(); if (!list.length || document.getElementById('ovt')) return;
		if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
		var root = document.createElement('div'); root.id = 'ovt';
		root.innerHTML = '<div class="ovt-back"></div><div class="ovt-spot"></div><i class="fas fa-hand-pointer ovt-hand"></i><div class="ovt-bub"></div>';
		document.body.appendChild(root);
		var spot = root.querySelector('.ovt-spot'), bub = root.querySelector('.ovt-bub'), hand = root.querySelector('.ovt-hand');
		var i = 0, timer = null;

		function place() {
			var s = list[i], el = $q(s.sel); if (!el) return;
			var r = el.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight;
			var top = Math.max(r.top - pad, 4), height = Math.min(r.height + pad * 2, vh - 8 - top + (r.top - pad < 4 ? 0 : 0));
			if (r.top - pad < 4) height = Math.min(r.bottom + pad, vh - 8) - top;
			spot.style.cssText = 'top:' + top + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + height + 'px';
			var bh = bub.offsetHeight || 170, bw = bub.offsetWidth || 330, below = vh - (top + height), above = top;
			var by = below >= bh + 16 ? top + height + 12 : (above >= bh + 16 ? top - bh - 12 : Math.max(vh - bh - 12, 8));
			if (below < bh + 16 && above < bh + 16) { // عنصر طويل: الفقاعة تحت والتمييز يُقصّر ليتسع لها
				by = Math.max(vh - bh - 12, 8); height = Math.max(Math.min(height, by - top - 10), 60);
				spot.style.cssText = 'top:' + top + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + height + 'px';
			}
			var bx = Math.min(Math.max(r.left + r.width / 2 - bw / 2, 12), vw - bw - 12);
			bub.style.top = by + 'px'; bub.style.left = bx + 'px';
			var h = s.hand && (document.querySelector('.DOV ' + s.hand) || document.querySelector(s.hand));
			if (h && vis(h)) { var hr = h.getBoundingClientRect(); hand.style.display = 'block'; hand.style.top = (hr.top + hr.height / 2) + 'px'; hand.style.left = (hr.left + hr.width / 2 - 8) + 'px'; } else { hand.style.display = 'none'; }
		}
		function show(n, dir) {
			var prev = list[i]; if (prev && prev.leave && n !== i) prev.leave();
			i = n; var s = list[i], el = $q(s.sel);
			var tall = el.getBoundingClientRect().height > window.innerHeight * 0.42;
			if (tall) el.style.scrollMarginTop = '14px';
			el.scrollIntoView({ behavior: 'smooth', block: tall ? 'start' : 'center' });
			var last = i === list.length - 1;
			var dots = ''; for (var k = 0; k < list.length; k++) dots += '<span class="' + (k === i ? 'on' : '') + '"></span>';
			bub.innerHTML = '<div class="ovt-txt"><div class="ovt-ttl"><i class="fas ' + s.icon + '"></i>' + s.t + '</div><div class="ovt-body">' + s.b + '</div></div>' +
				'<div class="ovt-ft"><div class="ovt-dots">' + dots + '</div><div class="ovt-btns">' +
				(last ? '' : '<button type="button" class="ovt-skip">تخطي</button>') + (i > 0 ? '<button type="button" class="ovt-prev">السابق</button>' : '') +
				'<button type="button" class="ovt-next' + (last ? ' fin' : '') + '">' + (last ? '<i class="fas fa-check"></i> تمام، فهمت' : 'التالي') + '</button></div></div>';
			clearTimeout(timer);
			setTimeout(place, 60); timer = setTimeout(place, 520); setTimeout(place, 1100); setTimeout(place, 1500);
			if (s.enter) s.enter();
		}
		function close() {
			var s = list[i]; if (s && s.leave) s.leave();
			setDone(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); document.removeEventListener('keydown', onKey);
			root.style.transition = 'opacity .25s'; root.style.opacity = 0; setTimeout(function () { root.remove(); }, 260);
		}
		function onKey(e) { if (e.key === 'Escape') close(); }
		root.addEventListener('click', function (e) {
			var t = e.target.closest('button'); if (!t) return;
			if (t.classList.contains('ovt-next')) { if (i >= list.length - 1) close(); else show(i + 1); }
			else if (t.classList.contains('ovt-prev')) show(i - 1);
			else if (t.classList.contains('ovt-skip')) close();
		});
		window.addEventListener('resize', place); window.addEventListener('scroll', place, true); document.addEventListener('keydown', onKey);
		show(0);
	}

	// يُستدعى بعد عرض الأمر: يضيف زر "؟" ويشغّل الجولة أول مرة فقط
	window.ovTourInit = function () {
		setTimeout(function () {
			var meta = $q('.ohc-meta');
			if (meta && !meta.querySelector('.ovt-help')) {
				if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
				var b = document.createElement('button'); b.type = 'button'; b.className = 'ovt-help'; b.title = 'شرح الشاشة'; b.textContent = '؟';
				b.addEventListener('click', start); meta.appendChild(b);
			}
			if (!done() && vis($q('.ohc-top'))) start();
		}, 700);
	};
})();
