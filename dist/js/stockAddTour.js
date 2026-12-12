/* جولة شرح شاشة عرض أمر البيع (تظهر مرة واحدة لكل جهاز + زر "؟" لإعادتها) — عرض وتمييز فقط، بلا أي إجراء */
(function () {
	'use strict';
	if (window.__saTour) return; window.__saTour = true;
	var KEY = 'saAddTourDone_v1';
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

	function steps() {
		var m = isMobile();
		var S = [
			{ sel: '#addnewstock > .container', icon: 'fa-truck-loading', t: 'بيانات الإذن', b: 'اختار <b>المورد</b> الأول (ده الحقل الوحيد المطلوب هنا). الرقم المرجعي والملاحظات اختيارية، تلاقيهم تحت "تفاصيل إضافية".' },
			{ sel: '#addnewstock > .container', icon: 'fa-plus-circle', t: 'تفاصيل إضافية (اختياري)',
				b: 'لو عايز تسجّل <b>الرقم المرجعي</b> (رقم فاتورة المورد مثلًا) أو <b>ملاحظات</b>، اضغط زر "تفاصيل إضافية" فيظهروا. لو مش محتاجهم سيبهم زي ما هما، الإذن بيتحفظ عادي.',
				enter: function () { var f = $q('#addnewstock .jm-more-f'); if (f && !vis(f)) { var bt = $q('#jmMoreBtn'); if (bt) bt.click(); } },
				leave: function () { var f = $q('#addnewstock .jm-more-f'); if (f && vis(f)) { var bt = $q('#jmMoreBtn'); if (bt) bt.click(); } } },
			{ sel: '#jmPickBtn', hand: '#jmPickBtn', icon: 'fa-search', t: 'اختيار المنتج', b: 'اضغط هنا تفتح قايمة المنتجات بصورها. اختار الفئة أو ابحث بالاسم، وبعدين اضغط على المنتج.' },
			{ sel: '#jmPickBtn', icon: 'fa-barcode', t: 'أكتر من باركود للمنتج', b: 'بعد اختيار المنتج بتظهر باركوداته (المقاس واللون). علّم على <b>اللي وصلك منهم</b> أو اضغط "تحديد الكل"، وبعدين "إضافة المحدد". كل باركود بيتحط في صف لوحده.' },
			{ sel: '#jmPickBtn', icon: 'fa-layer-group', t: 'أكتر من منتج في نفس الإذن',
				b: 'مش لازم تقفل النافذة. بعد "إضافة المحدد" بترجع لقايمة المنتجات وتختار منتج تاني:<div style="line-height:2.1;margin-top:6px"><span style="display:inline-block;background:#eef2ff;color:#3730a3;border-radius:99px;padding:2px 10px;margin:2px 0;font-weight:800;font-size:12.5px">① اختار منتج</span> ← <span style="display:inline-block;background:#eef2ff;color:#3730a3;border-radius:99px;padding:2px 10px;margin:2px 0;font-weight:800;font-size:12.5px">② حدد باركوداته</span> ← <span style="display:inline-block;background:#eef2ff;color:#3730a3;border-radius:99px;padding:2px 10px;margin:2px 0;font-weight:800;font-size:12.5px">③ إضافة المحدد</span> ← <span style="display:inline-block;background:#eef2ff;color:#3730a3;border-radius:99px;padding:2px 10px;margin:2px 0;font-weight:800;font-size:12.5px">④ منتج تاني؟ كرر</span> ← <span style="display:inline-block;background:#eef2ff;color:#3730a3;border-radius:99px;padding:2px 10px;margin:2px 0;font-weight:800;font-size:12.5px">⑤ تم</span></div>' },
			{ sel: '#dtbl_wrapper, #dtbl', icon: 'fa-list-ol', t: 'الكميات والأسعار', b: 'كل باركود اتضاف بيظهر في صف. اكتب <b>الكمية</b> المستلمة، وعدّل <b>سعر الوحدة</b> لو مختلف. الإجمالي بيتحسب لوحده. وسلة الحذف تشيل الصنف.' },
			{ sel: '#jmAddBar', icon: 'fa-calculator', t: 'ملخص الإذن', b: 'عدد الأصناف وعدد القطع وإجمالي القيمة، بيتحدثوا مع كل تعديل.' },
			{ sel: '#btnSaveAddStock', icon: 'fa-save', t: 'الحفظ', b: 'لما تخلص اضغط <b>حفظ</b>. لازم كل صنف يكون له كمية، وأي صنف ناقص كميته بيتلون بالأصفر ونوصلك له.' }
		];
		return S.filter(function (s) { return vis($q(s.sel)); });
	}

	function start() {
		var list = steps(); if (!list.length || document.getElementById('ovt')) return;
		if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
		var root = document.createElement('div'); root.id = 'ovt';
		root.innerHTML = '<div class="ovt-back"></div><div class="ovt-spot"></div><i class="fas fa-hand-pointer ovt-hand"></i><div class="ovt-bub"></div>';
		document.body.appendChild(root);
		var spot = root.querySelector('.ovt-spot'), bub = root.querySelector('.ovt-bub'), hand = root.querySelector('.ovt-hand');
		var i = 0, timer = null, auto = null, dur = 3000, startedAt = 0, left = 0;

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
		function schedule(ms) {
			clearTimeout(auto); startedAt = Date.now(); left = ms;
			auto = setTimeout(function () { if (i >= list.length - 1) close(); else show(i + 1); }, ms);
		}
		function pause() { if (root.classList.contains('paused')) return; root.classList.add('paused'); clearTimeout(auto); left = Math.max(left - (Date.now() - startedAt), 600); }
		function resume() { if (!root.classList.contains('paused')) return; root.classList.remove('paused'); schedule(left); }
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
			// الانتقال التلقائي: من 2 إلى 5 ثواني حسب طول الشرح (اضغط على الفقاعة لإيقافه مؤقتًا)
			var plain = (s.t + ' ' + s.b).replace(/<[^>]+>/g, ''); dur = Math.max(2000, Math.min(5000, 1500 + plain.length * 28)); left = dur;
			bub.insertAdjacentHTML('beforeend', '<div class="ovt-prog" style="--d:' + dur + 'ms"><i></i></div>');
			root.classList.remove('paused'); schedule(dur);
			clearTimeout(timer);
			setTimeout(place, 60); timer = setTimeout(place, 520); setTimeout(place, 1100); setTimeout(place, 1500);
			if (s.enter) s.enter();
		}
		function close() {
			clearTimeout(auto); var s = list[i]; if (s && s.leave) s.leave();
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
		bub.addEventListener('pointerdown', function (e) { if (!e.target.closest('button')) pause(); });
		bub.addEventListener('pointerup', function (e) { if (!e.target.closest('button')) resume(); });
		bub.addEventListener('pointerleave', resume);
		window.addEventListener('resize', place); window.addEventListener('scroll', place, true); document.addEventListener('keydown', onKey);
		show(0);
	}

	// زر "؟" + تشغيل الجولة أول مرة فقط عند ظهور شاشة الإذن الجديد
	function ensureHelp() {
		var box = $q('#addnewstock > .container');
		if (!box || box.querySelector('.ovt-help')) return;
		if (!document.getElementById('ovt-css')) { var st = document.createElement('style'); st.id = 'ovt-css'; st.textContent = css; document.head.appendChild(st); }
		var b = document.createElement('button'); b.type = 'button'; b.className = 'ovt-help'; b.title = 'شرح الشاشة'; b.textContent = '؟';
		b.style.cssText = 'position:absolute;top:10px;left:12px;z-index:3;width:30px;height:30px';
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
