/* جولة شرح تحديث الدعم الفني: (1) صندوق التذاكر  (2) نافذة المحادثة
 * تظهر مرة واحدة لكل جهاز لكل جولة + زر "؟" لإعادتها. عرض وتمييز فقط، بلا أي إجراء على التذاكر. */
(function () {
	'use strict';
	if (window.scTour) return;
	var isMobile = function () { return window.matchMedia('(max-width: 991.98px)').matches; };
	var vis = function (el) { return el && el.getClientRects().length > 0; };
	var q = function (s) { return document.querySelector('.swal2-popup ' + s) || document.querySelector(s); };
	var KEYS = { inbox: 'scTourInbox_v1', chat: 'scTourChat_v1', nav: 'scTourNav_v1', bell: 'scTourBell_v1', alerts: 'scTourAlerts_v1', csperf: 'scTourCsPerf_v1' };
	var done = function (n) { try { return !!localStorage.getItem(KEYS[n]); } catch (e) { return false; } };
	var setDone = function (n) { try { localStorage.setItem(KEYS[n], '1'); } catch (e) {} };

	var css = '' +
	'#sct{position:fixed;inset:0;z-index:100000;direction:rtl;font-family:inherit}' +
	'#sct .sct-back{position:absolute;inset:0}' +
	'#sct .sct-spot{position:absolute;border-radius:16px;box-shadow:0 0 0 9999px rgba(15,23,42,.62);transition:top .45s cubic-bezier(.4,0,.2,1),left .45s cubic-bezier(.4,0,.2,1),width .45s cubic-bezier(.4,0,.2,1),height .45s cubic-bezier(.4,0,.2,1)}' +
	'#sct .sct-spot::after{content:"";position:absolute;inset:-4px;border:3px solid #818cf8;border-radius:19px;animation:sctPulse 1.5s ease-out infinite}' +
	'#sct .sct-bub{position:absolute;width:min(330px,calc(100vw - 24px));background:#fff;border-radius:18px;padding:14px 16px 12px;box-shadow:0 12px 34px rgba(15,23,42,.38);transition:top .45s cubic-bezier(.4,0,.2,1),left .45s cubic-bezier(.4,0,.2,1);animation:sctPop .35s ease both}' +
	'#sct .sct-txt{animation:sctSlide .35s ease both}' +
	'#sct .sct-ttl{font-weight:800;color:#3730a3;font-size:16px;display:flex;align-items:center;gap:8px}' +
	'#sct .sct-ttl i{width:30px;height:30px;border-radius:10px;background:#eef2ff;color:#4f46e5;display:grid;place-items:center;font-size:14px}' +
	'#sct .sct-body{color:#475569;margin-top:6px;line-height:1.8;font-size:14px}' +
	'#sct .sct-body b{color:#1e1b4b}' +
	'#sct .sct-ft{display:flex;align-items:center;justify-content:space-between;margin-top:12px}' +
	'#sct .sct-dots{display:flex;gap:5px}#sct .sct-dots span{width:7px;height:7px;border-radius:99px;background:#c7d2fe;transition:all .3s}#sct .sct-dots span.on{width:20px;background:#4f46e5}' +
	'#sct .sct-btns{display:flex;gap:6px;align-items:center}' +
	'#sct button{border:0;cursor:pointer;font-weight:800;font-size:13px;border-radius:11px;padding:8px 14px;font-family:inherit}' +
	'#sct .sct-skip,#sct .sct-prev{background:none;color:#64748b;padding:8px}' +
	'#sct .sct-next{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;box-shadow:0 4px 10px rgba(79,70,229,.35)}' +
	'#sct .sct-next.fin{background:linear-gradient(135deg,#16a34a,#15803d);box-shadow:0 4px 10px rgba(22,163,74,.35)}' +
	'#sct .sct-hand{position:absolute;font-size:30px;color:#4f46e5;filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 2px #fff) drop-shadow(0 3px 5px rgba(0,0,0,.4));z-index:2;transition:top .45s ease,left .45s ease;animation:sctTap 1.1s ease-in-out infinite;display:none;pointer-events:none}' +
	'.sct-help{width:30px;height:30px;border-radius:50%;border:0;background:rgba(255,255,255,.28);color:#fff;font-weight:800;line-height:1;cursor:pointer;flex:none;animation:sctHelp 2.2s ease-in-out infinite}' +
	'@keyframes sctPulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(1.07)}}' +
	'@keyframes sctPop{from{opacity:0;transform:scale(.85) translateY(10px)}}@keyframes sctSlide{from{opacity:0;transform:translateX(14px)}}' +
	'@keyframes sctTap{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-4px,-10px) scale(.92)}}' +
	'@keyframes sctHelp{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.6)}50%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}' +
	'@media (prefers-reduced-motion:reduce){#sct *,.sct-help{animation:none!important;transition:none!important}}';

	/* ---------- محتوى الجولتين (كله مطابق لما تفعله الشاشة فعلًا) ---------- */
	var TOURS = {
		alerts: function () {
			return [
				{ sel: '.al-kpi', icon: 'fa-chart-simple', t: 'الأرقام في الأعلى', b: 'اللوحة تعرض فقط ما تسمح به صلاحياتك وفرعك. <b>بنود تحتاج متابعة</b> = عدد أنواع التنبيهات اللي فيها شيء الآن · <b>عاجلة</b> = اللي لونها أحمر ويفضّل التصرف فيها أولًا · <b>سليمة</b> = أنواع تم فحصها ولا مشكلة فيها.' },
				{ sel: '.al-gt', icon: 'fa-layer-group', t: 'المجموعات', b: 'التنبيهات مرتبة في أقسام: <b>عاجل</b>، <b>المخزون</b>، <b>متابعة العمل</b>، <b>أحداث جديدة</b>. القسم الفاضي لا يظهر.' },
				{ sel: '.al-it', icon: 'fa-square-poll-horizontal', t: 'كارت التنبيه', b: 'الشريط الجانبي: <b style="color:#dc2626">أحمر</b> = عاجل، <b style="color:#d97706">برتقالي</b> = متابعة، <b style="color:#4f46e5">نيلي</b> = معلومة. الرقم الكبير = العدد، وتحت العنوان سطر يوضح التفاصيل.' },
				{ sel: '.al-it', hand: '.al-it .al-top', icon: 'fa-hand-pointer', t: 'افتح البند', b: 'اضغط على أي بند لعرض <b>أول 5 أسطر</b> منه (الأمر أو الصنف ومدة الانتظار). لو ظهر سهم ‹ في السطر تضغط عليه لفتح القائمة المناسبة (حسب صلاحيتك). الجولة هنا عرض فقط.',
					enter: function () { var it = q('.al-it'); if (it) setTimeout(function () { it.classList.add('open'); }, 700); },
					leave: function () { var it = q('.al-it'); if (it) it.classList.remove('open'); } },
				{ sel: '.al-b.rf', icon: 'fa-rotate', t: 'تحديث', b: 'يجلب الأرقام الآن. الجرس نفسه يتحدّث تلقائيًا كل 5 دقائق. ولا شيء هنا يغيّر بيانات الأوامر أو المخزون أو الحسابات — عرض فقط.' }
			];
		},
		csperf: function () {
			return [
				{ sel: '#cpBar', icon: 'fa-calendar-days', t: 'اختر الفترة', b: 'اليوم أو آخر 7 أو 30 يومًا أو <b>فترة محددة</b> (حتى 92 يومًا). الأرقام تتغير فورًا حسب الفترة.' },
				{ sel: '#cpTabs', icon: 'fa-people-group', t: 'خدمة العملاء / المناديب', b: 'تبويب <b>خدمة العملاء</b> يعتمد على <b>تحويلات الأوامر</b> (من سجل الأمر)، وتبويب <b>المناديب</b> يعتمد على سجل اتصالات وتأكيدات المندوب. وتبويب <b>يوم عمل</b> يعرض لكل موظف في يوم واحد: أول وآخر مكالمة، ساعات التواجد، الوقت الضايع، وجدول الحالات (دخل/خرج).' },
				{ sel: '.cp-kpi', icon: 'fa-chart-simple', t: 'الأرقام الإجمالية', b: 'ملخص الفترة كلها. <b>السرعة</b> = المدة بين إنشاء الأمر وأول مرة اتحرّك عليه.' },
				{ sel: '.cp-c, .cp-e', icon: 'fa-id-card', t: 'كارت الموظف', b: 'الكارت مقسّم أقسام: <b>شغله</b> و<b>سرعته</b> و<b>جودة تأكيداته</b> و<b>مكالماته</b> و<b>انضباطه</b>، وتحت كل عنوان سطر يشرح معناه. الشارة بجانب الاسم = نسبة الأوامر اللي أكدها واتسلّمت. <b style="color:#15803d">أخضر</b> 70%+ · <b style="color:#b45309">أصفر</b> 50-69% · <b style="color:#b91c1c">أحمر</b> أقل. لو <b>عينة صغيرة</b> لا تحكم بها.' },
				{ sel: '.cp-note', icon: 'fa-circle-info', t: 'قبل ما تحكم', b: 'هذه <b>مؤشرات للمتابعة</b> فقط. الشاشة للعرض ولا تغيّر أي بيانات.' }
			];
		},
		search: function () {
			return [
				{ sel: '.gs-in', icon: 'fa-magnifying-glass', t: 'البحث الموحد (جديد)',
					b: 'الخانة اللي في الشريط العلوي بقت <b>بحث حقيقي</b>. اكتب <b>رقم أمر</b> أو <b>موبايل</b> أو <b>اسم عميل</b> أو <b>اسم/كود منتج</b>، والنتائج تظهر وانت بتكتب (بعد حرفين، أو 3 أرقام).' },
				{ sel: '.gs-bd', icon: 'fa-layer-group', t: 'النتائج',
					b: 'مقسّمة أقسام: <b>أوامر</b> و<b>عملاء</b> و<b>منتجات</b> و<b>شاشات</b>، وتظهر أزرار تصفية فوقها لو في أكتر من قسم. <b>أمر</b>: اضغط <b>عرض</b> لفتح صندوق الأمر. <b>عميل</b>: اضغط لعرض أوامره. <b>منتج</b>: السعر ورصيد مخزن فرعك (بدون أي تكلفة).' },
				{ sel: '.gs-hd', icon: 'fa-shield-halved', t: 'حسب صلاحياتك',
					b: 'كل قسم يظهر <b>فقط</b> لو صلاحياتك تسمح، والأوامر <b>ضمن فرعك وقوائمك</b> المسموحة. والبحث <b>للعرض فقط</b> ولا يغيّر أي بيانات.' }
			];
		},
		bell: function () {
			return [
				{ sel: '#navAlerts', hand: '#navAlerts', icon: 'fa-bell', t: 'مركز التنبيهات الجديد',
					b: 'الجرس بقى <b>حقيقي</b>: بيجمع في مكان واحد اللي محتاج تصرف <b>حسب صلاحياتك وفرعك</b> — تذاكر دعم متأخرة، طلبات حذف، أوامر بدون مندوب، شحن متأخر، <b>نفاد ونقص المخزون</b>، أوامر قيد التأكيد قديمة وغيرها. الرقم عليه = عدد البنود اللي فيها تنبيه (أحمر لو فيه عاجل). عرض فقط ولا يغيّر أي بيانات.' }
			];
		},
		nav: function () {
			return [
				{ sel: '#navSupportInbox', hand: '#navSupportInbox', icon: 'fa-comments', t: 'زر الشات اتحدّث',
					b: 'الزر ده كان <b>تجريبي</b> بأسماء ورسائل وهمية، وبقى <b>حقيقي</b> دلوقتي: بيفتح <b>تذاكر الدعم الفعلية</b> (صندوق التذاكر). والرقم الأحمر عليه = عدد التذاكر اللي فيها رسائل <b>غير مقروءة</b> ويتحدّث تلقائيًا.' }
			];
		},
		inbox: function () {
			return [
				{ sel: '.sc-ihd1', icon: 'fa-headset', t: 'صندوق التذاكر الجديد',
					b: 'كل التذاكر المفتوحة في مكان واحد. تفتحه في أي وقت من زر الشات <b>💬</b> في الشريط العلوي، والرقم الأحمر عليه = عدد التذاكر اللي فيها رسائل <b>غير مقروءة</b>.' },
				{ sel: '.sc-kpi', icon: 'fa-chart-simple', t: 'الأرقام في الأعلى',
					b: '<b>تذاكر مفتوحة</b> · <b>متأخرة</b> (العميل ينتظر ردًا أكثر من 30 دقيقة) · <b>رسائل غير مقروءة</b> · و<b>بدون مسؤول</b> (لم يستلمها أحد من الفريق).' },
				{ sel: '.sc-fl', icon: 'fa-filter', t: 'الفلاتر',
					b: 'اضغط لتصفية القائمة: الكل، غير مقروءة، متأخرة، وكمان <b>تذاكري</b> و<b>بدون مسؤول</b> لو مفعّلة عندك. القائمة مرتبة بالأولوية ثم الأطول انتظارًا.' },
				{ sel: '.sc-it', icon: 'fa-comment-dots', t: 'كارت التذكرة',
					b: 'الشريط الجانبي: <b style="color:#dc2626">أحمر</b> = ينتظر الرد، <b style="color:#4f46e5">نيلي</b> = فيه رسائل غير مقروءة، <b style="color:#16a34a">أخضر</b> = تم الرد. الرقم داخل دائرة = عدد غير المقروء، و"منذ…" = مدة الانتظار. تحت الاسم: آخر رسالة، ونوع التذكرة، والأولوية، والمسؤول.' },
				{ sel: '.sc-it', hand: '.sc-it', icon: 'fa-hand-pointer', t: 'افتح المحادثة',
					b: 'اضغط على أي تذكرة لفتح محادثتها والرد عليها. (الجولة هنا عرض فقط ولا تفتح شيئًا.)' }
			];
		},
		chat: function () {
			var m = isMobile();
			return [
				{ sel: '.sc-hd', icon: 'fa-headset', t: 'رأس المحادثة', b: 'رقم التذكرة، وتحتها رقم الأمر ونوع الاستفسار وحالة التذكرة (مفتوحة / مغلقة). زر 💬 يعرض تذاكر نفس الأمر.' },
				{ sel: '.sc-body', icon: 'fa-comments', t: 'الرسائل', b: 'رسائلك في جهة ورسائل الطرف الآخر في الجهة المقابلة، مقسّمة بالأيام. علامة ✓ = وصلت و✓✓ = قُرئت. وتظهر هنا <b>كروت بيانات الأمر</b> وقرارات الدعم.' },
				{ sel: '.sc-seg', icon: 'fa-lock', t: 'رد أو ملاحظة داخلية', b: '<b>💬 رد للمسوّق</b> يصل للعميل. <b>🔒 ملاحظة داخلية</b> يراها فريق الإدارة فقط ولا يراها المسوّق.' },
				{ sel: '.sc-qk', icon: 'fa-bolt', t: 'قرارات سريعة', b: 'أزرار جاهزة (تم استعجال الشحن، إعادة محاولة التسليم…). هي <b>رسالة فقط</b> للمسوّق — لا تغيّر الأمر ولا المخزون ولا الحسابات، وتطلب منك تأكيدًا قبل الإرسال.' },
				{ sel: '.sc-compose', icon: 'fa-paper-plane', t: 'كتابة الرد', b: 'اكتب رسالتك واضغط إرسال ➤ أو Enter. زر <b>＋</b> (للإدارة) يرفق بيانات من الأمر (الأمر، السجل، الشحن، المنتجات) كأنها كروت، مع معاينة قبل الإرسال.' },
				m ? null : { sel: '.sc-side', icon: 'fa-folder-open', t: 'ملف الحالة (كمبيوتر)', b: 'وقت الفتح وأول رد، <b>المسؤول</b> (استلام التذكرة)، <b>الأولوية</b>، وتبويبات تعرض الأمر والسجل والشحن والمخزون، ويمكن إرسال أي قسم للمسوّق.' }
			].filter(Boolean);
		}
	};

	function start(name) {
		var list = TOURS[name]().filter(function (s) { return vis(q(s.sel)); });
		if (!list.length || document.getElementById('sct')) return;
		if (!document.getElementById('sct-css')) { var st = document.createElement('style'); st.id = 'sct-css'; st.textContent = css; document.head.appendChild(st); }
		var root = document.createElement('div'); root.id = 'sct';
		root.innerHTML = '<div class="sct-back"></div><div class="sct-spot"></div><i class="fas fa-hand-pointer sct-hand"></i><div class="sct-bub"></div>';
		document.body.appendChild(root);
		var spot = root.querySelector('.sct-spot'), bub = root.querySelector('.sct-bub'), hand = root.querySelector('.sct-hand');
		var i = 0, timer = null;

		function place() {
			var s = list[i], el = q(s.sel); if (!el) return;
			var r = el.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight;
			var top = Math.max(r.top - pad, 4), height = Math.min(r.height + pad * 2, vh - 8 - top);
			if (r.top - pad < 4) height = Math.min(r.bottom + pad, vh - 8) - top;
			spot.style.cssText = 'top:' + top + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + height + 'px';
			var bh = bub.offsetHeight || 170, bw = bub.offsetWidth || 330, below = vh - (top + height), above = top;
			var by = below >= bh + 16 ? top + height + 12 : (above >= bh + 16 ? top - bh - 12 : Math.max(vh - bh - 12, 8));
			if (below < bh + 16 && above < bh + 16) {
				by = Math.max(vh - bh - 12, 8); height = Math.max(Math.min(height, by - top - 10), 60);
				spot.style.cssText = 'top:' + top + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + height + 'px';
			}
			var bx = Math.min(Math.max(r.left + r.width / 2 - bw / 2, 12), vw - bw - 12);
			bub.style.top = by + 'px'; bub.style.left = bx + 'px';
			var h = s.hand && q(s.hand);
			if (h && vis(h)) { var hr = h.getBoundingClientRect(); hand.style.display = 'block'; hand.style.top = (hr.top + hr.height / 2) + 'px'; hand.style.left = (hr.left + hr.width / 2 - 8) + 'px'; } else { hand.style.display = 'none'; }
		}
		function show(n) {
			var pv = list[i]; if (pv && pv.leave && n !== i) pv.leave();
			i = n; var s = list[i], el = q(s.sel);
			el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
			var last = i === list.length - 1, dots = '';
			for (var k = 0; k < list.length; k++) dots += '<span class="' + (k === i ? 'on' : '') + '"></span>';
			bub.innerHTML = '<div class="sct-txt"><div class="sct-ttl"><i class="fas ' + s.icon + '"></i>' + s.t + '</div><div class="sct-body">' + s.b + '</div></div>' +
				'<div class="sct-ft"><div class="sct-dots">' + dots + '</div><div class="sct-btns">' +
				(last ? '' : '<button type="button" class="sct-skip">تخطي</button>') + (i > 0 ? '<button type="button" class="sct-prev">السابق</button>' : '') +
				'<button type="button" class="sct-next' + (last ? ' fin' : '') + '">' + (last ? '<i class="fas fa-check"></i> تمام، فهمت' : 'التالي') + '</button></div></div>';
			clearTimeout(timer); setTimeout(place, 60); timer = setTimeout(place, 520); setTimeout(place, 1100); setTimeout(place, 1500);
			if (s.enter) s.enter();
		}
		function close() {
			var cs = list[i]; if (cs && cs.leave) cs.leave();
			setDone(name); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); document.removeEventListener('keydown', onKey, true);
			root.style.transition = 'opacity .25s'; root.style.opacity = 0; setTimeout(function () { root.remove(); }, 260);
		}
		// Esc يغلق الجولة فقط (لا يغلق نافذة التذاكر خلفها)
		function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } }
		root.addEventListener('click', function (e) {
			var t = e.target.closest('button'); if (!t) return;
			if (t.classList.contains('sct-next')) { if (i >= list.length - 1) close(); else show(i + 1); }
			else if (t.classList.contains('sct-prev')) show(i - 1);
			else if (t.classList.contains('sct-skip')) close();
		});
		window.addEventListener('resize', place); window.addEventListener('scroll', place, true); document.addEventListener('keydown', onKey, true);
		show(0);
	}

	/* يُستدعى بعد عرض الشاشة: يضيف زر "؟" ويشغّل الجولة أول مرة فقط */
	window.scTour = function (name, helpHost) {
		setTimeout(function () {
			var host = q(helpHost);
			if (host && !host.querySelector('.sct-help')) {
				if (!document.getElementById('sct-css')) { var st = document.createElement('style'); st.id = 'sct-css'; st.textContent = css; document.head.appendChild(st); }
				var b = document.createElement('button'); b.type = 'button'; b.className = 'sct-help'; b.title = 'شرح الشاشة'; b.textContent = '؟';
				b.addEventListener('click', function () { start(name); });
				var x = host.querySelector('.sc-x, .al-b.x, .gs-x'); x ? host.insertBefore(b, x) : host.appendChild(b);
				if (x && x.classList.contains('sc-x')) b.style.marginInlineStart = 'auto', x.style.marginInlineStart = '8px';
			}
			if (!done(name)) start(name);
		}, 700);
	};
})();
