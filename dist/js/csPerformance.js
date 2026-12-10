/* شاشة أداء خدمة العملاء والمناديب: عرض فقط من بيانات موجودة (لا تغيّر أي بيانات). */
(function () {
	'use strict';
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
	var CSS =
		'.cp{direction:rtl;font-family:inherit;color:#1e293b}.cp *{box-sizing:border-box}' +
		'.cp-hd{background:linear-gradient(135deg,#4f46e5,#7c3aed);border-radius:18px;padding:14px 16px;color:#fff;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cp-hd h5{margin:0;font-weight:800;font-size:17px;flex:1;min-width:150px}' +
		'.cp-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:12px 0}.cp-bar button,.cp-tabs button{border:1px solid #e2e8f0;background:#fff;color:#475569;border-radius:10px;padding:6px 14px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit}' +
		'.cp-bar button.on,.cp-tabs button.on{background:#eef2ff;color:#4338ca;border-color:#c7d2fe}.cp-bar input[type=date]{border:1px solid #e2e8f0;border-radius:10px;padding:5px 8px;font-family:inherit;font-size:13px}' +
		'.cp-go{background:linear-gradient(135deg,#16a34a,#15803d)!important;color:#fff!important;border:0!important}' +
		'.cp-tabs{display:flex;gap:6px;margin-bottom:12px}.cp-tabs button{flex:1;padding:9px}' +
		'.cp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px}.cp-k{background:#fff;border:1px solid #e8edf5;border-inline-start:4px solid #6366f1;border-radius:14px;padding:10px 12px}.cp-k b{display:block;font-size:21px;font-weight:800;color:#1e1b4b}.cp-k small{color:#64748b;font-size:12px}' +
		'.cp-w{background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:12px;padding:8px 12px;font-size:12.5px;margin-bottom:8px}' +
		'.cp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}' +
		'.cp-c{background:#fff;border:1px solid #e8edf5;border-inline-start:4px solid #4f46e5;border-radius:16px;padding:12px 14px}.cp-c h6{margin:0 0 8px;font-weight:800;font-size:15px;display:flex;justify-content:space-between;gap:8px;align-items:center}' +
		'.cp-r{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px dashed #eef2f7;font-size:13px}.cp-r span{color:#64748b}.cp-r b{font-weight:700;text-align:left}' +
		'.cp-q{border-radius:8px;padding:2px 10px;font-size:12px;font-weight:800;white-space:nowrap}.cp-q.g{background:#dcfce7;color:#15803d}.cp-q.m{background:#fef3c7;color:#b45309}.cp-q.b{background:#fee2e2;color:#b91c1c}.cp-q.s{background:#f1f5f9;color:#64748b}' +
		'.cp-e{text-align:center;color:#94a3b8;padding:36px 0}.cp-s{border-top:1px solid #eef2f7;padding:8px 0 2px;margin-top:8px}.cp-st{font-weight:800;font-size:13px;color:#3730a3}.cp-st i{margin-inline-end:6px;color:#6366f1}.cp-sh{font-size:11.5px;color:#94a3b8;margin:2px 0 4px;line-height:1.6}.cp-t{width:100%;font-size:12.5px;border-collapse:collapse;margin:4px 0}.cp-t th{color:#64748b;font-weight:700;text-align:right;padding:3px 4px}.cp-t td{padding:4px;border-top:1px dashed #eef2f7}.cp-t td+td,.cp-t th+th{text-align:center;width:48px}.cp-nd{font-size:12px;color:#64748b;background:#f8fafc;border-radius:8px;padding:6px 8px;margin:4px 0;line-height:1.7}.cp-note{font-size:12px;color:#64748b;margin-top:12px;line-height:1.8;background:#fff;border-radius:12px;padding:10px 12px;border:1px solid #e8edf5}';
	var st = { tab: 'cs', range: '7', from: '', to: '', data: null, busy: false, day: '', dayData: null, dayBusy: false };
	var $r;

	function fmtT(s) { if (s == null) return '—'; s = Math.round(s); if (s < 60) return s + ' ث'; var m = Math.round(s / 60); if (m < 60) return m + ' د'; var h = Math.floor(m / 60); m = m % 60; if (h < 48) return h + ' س ' + (m ? m + ' د' : ''); return Math.round(h / 24) + ' يوم'; }
	function pc(v) { return v == null ? '—' : v + '%'; }
	function qb(p, small, dec) {
		if (p == null) return '<span class="cp-q s" title="لسه مفيش أوامر اتحسمت">لسه بدري للحكم</span>';
		if (small) return '<span class="cp-q s" title="عدد القرارات قليل (' + dec + ')">' + p + '% · عينة صغيرة</span>';
		return '<span class="cp-q ' + (p >= 70 ? 'g' : p >= 50 ? 'm' : 'b') + '">' + p + '%</span>';
	}
	function ymd(d) { var m = d.getMonth() + 1, x = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (x < 10 ? '0' : '') + x; }
	function dates() {
		var t = new Date(), to = ymd(t);
		if (st.range === 'c') return { from: st.from || to, to: st.to || to };
		var n = st.range === '0' ? 0 : parseInt(st.range, 10) - 1, f = new Date(t.getTime() - n * 86400000);
		return { from: ymd(f), to: to };
	}
	function load() {
		if (st.busy) return; st.busy = true; render();
		var d = dates();
		fetch(urlApi + '?CONTROL=CSPerformance&ptype=1&from=' + d.from + '&to=' + d.to).then(function (r) { return r.json(); }).then(function (r) {
			st.busy = false;
			if (r && r[0] === 's') st.data = r[1]; else { st.data = null; if (window.Swal) Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر التحميل', confirmButtonText: 'حسنًا' }); }
			render();
		}).catch(function () { st.busy = false; render(); });
	}
	function k(v, l) { return '<div class="cp-k"><b>' + v + '</b><small>' + l + '</small></div>'; }
	function row(l, v) { return '<div class="cp-r"><span>' + l + '</span><b>' + v + '</b></div>'; }

	function callCls(u) {
		var n = (u.cEarly || 0) + (u.cOk || 0) + (u.cLate || 0);
		if (!n) return '—';
		var p = function (x) { return Math.round(x * 100 / n) + '%'; };
		return '<span style="color:#b45309" title="قصيرة">' + (u.cEarly || 0) + ' (' + p(u.cEarly || 0) + ')</span> / ' + (u.cOk || 0) + ' / <span style="color:#b91c1c">' + (u.cLate || 0) + ' (' + p(u.cLate || 0) + ')</span>';
	}
	function hrs(s) { if (s == null) return '—'; s = Math.round(s); var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); if (m === 60) { h++; m = 0; } return (h ? h + ' س ' : '') + m + ' د'; }
	function loadDay() {
		if (st.dayBusy) return; st.dayBusy = true; render();
		fetch(urlApi + '?CONTROL=CSPerformance&ptype=1&day=' + encodeURIComponent(st.day)).then(function (r) { return r.json(); }).then(function (r) {
			st.dayBusy = false;
			if (r && r[0] === 's') st.dayData = r[1]; else { st.dayData = null; if (window.Swal) Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر التحميل', confirmButtonText: 'حسنًا' }); }
			render();
		}).catch(function () { st.dayBusy = false; render(); });
	}
	function dayView(d) {
		var L = d.limits || { max: 600 };
		var h = '<div class="cp-note" style="margin:0 0 10px">اليوم: <b>' + esc(d.day) + '</b>. <b>ساعات التواجد</b> = من أول حركة (مكالمة أو تحويل) لآخر حركة في اليوم. <b>الوقت الضايع</b> = أي زيادة في مدة المكالمة عن ' + fmtT(L.max) + '. <b>الصافي</b> = التواجد − الضايع. <small>(الغياب المسجّل بيظهر في التقرير العام ومش بيتخصم هنا.)</small></div>';
		if (!d.rows || !d.rows.length) return h + '<div class="cp-e">مفيش حركة في اليوم ده</div>';
		h += '<div class="cp-grid">';
		d.rows.forEach(function (u) {
			var stt = (u.statuses || []).map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + x.in + '</td><td>' + x.out + '</td></tr>'; }).join('');
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span><span class="cp-q g">صافي ' + hrs(u.netSec) + '</span></h6>' +
				sec('fa-clock', 'مواعيده', 'أول وآخر نشاط له في اليوم.',
					row('أول مكالمة / آخر مكالمة', (u.firstCall || '—') + ' / ' + (u.lastCall || '—')) + row('أول حركة / آخر حركة', u.firstAct + ' / ' + u.lastAct)) +
				sec('fa-hourglass-half', 'ساعات العمل', 'التواجد ناقص الوقت الضايع.',
					row('ساعات التواجد', hrs(u.spanSec)) + row('الوقت الضايع', '<span style="color:' + (u.wastedSec ? '#b91c1c' : 'inherit') + '">' + hrs(u.wastedSec) + '</span>' + (u.longCalls ? ' <small>(' + u.longCalls + ' مكالمة طويلة)</small>' : '')) + row('صافي ساعات العمل', hrs(u.netSec)) + row('مكالمات مسجّلة / تحويلات', u.calls + ' / ' + u.moves)) +
				((u.noresp || []).length ? sec('fa-phone-slash', 'عدم الرد والإلغاء', 'كام أمر حوّله للحالة دي، وكام محاولة اتصال اتسجّلت على الأمر قبل التحويل.',
					'<table class="cp-t"><thead><tr><th>الحالة</th><th>أوامر</th><th>محاولات</th><th>المتوسط</th><th>بلا محاولة</th></tr></thead><tbody>' +
					u.noresp.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + x.orders + '</td><td>' + x.attempts + '</td><td>' + x.avg + '</td><td' + (x.zero ? ' style="color:#b91c1c;font-weight:700"' : '') + '>' + x.zero + '</td></tr>'; }).join('') + '</tbody></table><div class="cp-nd">المحاولات = مكالمات اتسجّلت من التطبيق على الأمر (أي موظف) قبل لحظة التحويل. "بلا محاولة" = اتحوّل من غير ولا مكالمة مسجّلة (ممكن اتصل من موبايله).</div>') : '') +
				sec('fa-right-left', 'الحالات', 'دخل = كام أمر حوّلهم للحالة دي. خرج = كام أمر خرجوا منها بتحويله.',
					stt ? '<table class="cp-t"><thead><tr><th>الحالة</th><th>دخل</th><th>خرج</th></tr></thead><tbody>' + stt + '</tbody></table>' : '<div class="cp-nd">ما حوّلش أوامر.</div>') + '</div>';
		});
		return h + '</div>';
	}
	function sec(icon, title, help, body) { return '<div class="cp-s"><div class="cp-st"><i class="fas ' + icon + '"></i>' + title + '</div>' + (help ? '<div class="cp-sh">' + help + '</div>' : '') + body + '</div>'; }
	function qLine(u, who) {
		if (!u.qDecided) return '<div class="cp-nd">لسه مفيش أوامر ' + who + ' اتحسمت نتيجتها (تسليم أو مرتجع). النسبة هتظهر لما الأوامر تخلص.</div>';
		return row('اتسلّمت', u.qGood + ' من ' + u.qDecided) + row('اترفضت أو ارتجعت', u.qBad) + (u.qSmall ? '<div class="cp-nd">العدد قليل (أقل من 20)، فالنسبة غير مؤكدة.</div>' : '');
	}
	function csView(d) {
		var K = d.cs.kpi || {}, rows = d.cs.rows || [];
		var h = '<div class="cp-kpi">' + k(K.staff || 0, 'موظفين اشتغلوا') + k(K.actions || 0, 'إجمالي الإجراءات') + k(K.prep || 0, 'أوامر اتأكدت وراحت للتجهيز') + k(fmtT(K.firstMed), 'متوسط السرعة في أول تحرك على الأمر') + k(pc(K.qPct), 'نسبة اللي اتأكد واتسلّم') + '</div>';
		if (!rows.length) return h + '<div class="cp-e">مفيش حركة في الفترة دي</div>';
		h += '<div class="cp-grid">';
		rows.forEach(function (u) {
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span>' + qb(u.qPct, u.qSmall, u.qDecided) + '</h6>' +
				sec('fa-list-check', 'شغله في الفترة', 'كام أمر اتعامل معاه، وعمل فيهم إيه.',
					row('أوامر اتعامل معاها', u.orders) + row('إجراءات عملها', u.total + (u.total > u.orders ? ' <small>(حوّل بعضها أكتر من مرة)</small>' : '')) +
					row('أكّد وحوّل للتجهيز', u.prep) + row('أجّل / غير متوفر / لا يستجيب', u.hold) + row('ألغى', u.cancel) + row('حوّل لتأكيد المندوب', u.courier) + (u.other ? row('حالات أخرى', u.other) : '')) +
				sec('fa-bolt', 'سرعته', 'الوقت من إنشاء الأمر لحد أول مرة اتحرّك فيها. (محسوب للأوامر اللي اتعملت في الفترة بس)',
					u.firstN ? row('بيتحرك على الأمر الجديد بعد', fmtT(u.firstMed) + ' <small>(من ' + u.firstN + ' أمر)</small>') : '<div class="cp-nd">مفيش أوامر جديدة كفاية للحساب.</div>') +
				sec('fa-circle-check', 'جودة تأكيداته', 'من الأوامر اللي حوّلها للتجهيز واتحسمت: كام واحد اتسلّم فعلًا.', qLine(u, 'أكّدها')) +
				sec('fa-phone', 'مكالماته (من التطبيق)', 'بيتسجّل لما يضغط على رقم العميل. مكالمات موبايله العادية مش بتظهر.',
					(u.calls ? row('مكالمات مسجّلة', u.calls) + row('مدتها: قصيرة / عادية / طويلة', callCls(u)) + (u.cDurAvg != null ? row('متوسط المدة', fmtT(u.cDurAvg)) : '') + row('طلب إعادة محاولة', u.retries || 0) + row('قال "لم يتم الاتصال"', u.skipped || 0) : '<div class="cp-nd">ما سجّلش مكالمات بعد.</div>')) +
				sec('fa-user-clock', 'انضباطه', 'مرات غاب فيها عن الشاشة أكتر من المدة المحددة.',
					row('مرات الغياب', (u.absN || 0) + (u.absN ? ' <small>(إجمالي ' + fmtT(u.absSec) + ')</small>' : ''))) + '</div>';
		});
		return h + '</div>';
	}
	function dlView(d) {
		var K = d.couriers.kpi || {}, rows = d.couriers.rows || [];
		var h = '<div class="cp-kpi">' + k(K.couriers || 0, 'مناديب اتصلوا') + k(K.actions || 0, 'اتصال ورسايل') + k(pc(K.confPct), 'نسبة اللي أكّدوه') + k(fmtT(K.firstMed), 'متوسط السرعة لأول اتصال') + k(pc(K.qPct), 'نسبة اللي اتأكد واتسلّم') + '</div>';
		if (!rows.length) return h + '<div class="cp-e">مفيش اتصالات مناديب في الفترة دي</div>';
		h += '<div class="cp-grid">';
		rows.forEach(function (u) {
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span>' + qb(u.qPct, u.qSmall, u.qDecided) + '</h6>' +
				sec('fa-phone', 'اتصالاته', 'كام مرة اتصل وكام أمر تواصل بشأنه.',
					row('مكالمات / رسايل', u.calls + ' / ' + u.msgs) + row('أوامر تواصل بشأنها', u.orders) + row('محاولات لكل أمر', u.attemptsPerOrder == null ? '—' : u.attemptsPerOrder)) +
				sec('fa-clipboard-list', 'نتيجة اتصالاته', 'العميل كان رد وأكّد ولا لأ.',
					row('أكّد', u.conf + ' (' + pc(u.confPct) + ')') + row('ما ردّش / مقفول / رقم غلط', u.nores + ' (' + pc(u.noresPct) + ')') + row('أجّل', u.post) + row('اتصل تاني بعدين', u.recall) + row('ألغى', u.cancel)) +
				sec('fa-stopwatch', 'مدة المكالمات', 'من لحظة ما سابوا التطبيق لحد ما رجعوا.',
					row('قصيرة / عادية / طويلة', callCls(u)) + (u.durAvg != null ? row('متوسط المدة', fmtT(u.durAvg)) : '')) +
				sec('fa-bolt', 'سرعته', 'الوقت من وصول الأمر لتأكيد المندوب لحد أول اتصال.',
					u.firstN ? row('أول اتصال بعد', fmtT(u.firstMed) + ' <small>(من ' + u.firstN + ' أمر)</small>') : '<div class="cp-nd">مفيش بيانات كفاية.</div>') +
				sec('fa-circle-check', 'جودة تأكيداته', 'من الأوامر اللي أكّدها واتحسمت: كام واحد اتسلّم فعلًا.', qLine(u, 'أكّدها')) + '</div>';
		});
		return h + '</div>';
	}
	function render() {
		var d = st.data, h = '<div class="cp"><div class="cp-hd" id="cpHd"><i class="fas fa-chart-line"></i><h5>أداء خدمة العملاء والمناديب</h5></div>';
		if (d && d.limits) h += '<div class="cp-note" style="margin:0 0 8px">حدود مدة المكالمة: <b>قصيرة</b> أقل من ' + fmtT(d.limits.min) + ' · <b>طويلة</b> أكثر من ' + fmtT(d.limits.max) + (d.canSet ? ' <button type="button" id="cpLim" style="border:1px solid #c7d2fe;background:#eef2ff;color:#4338ca;border-radius:8px;padding:2px 10px;font-family:inherit;font-weight:700;cursor:pointer">تعديل</button>' : '') + '<br><small>المدة = من مغادرة التطبيق للاتصال حتى رجوعه. تُسجَّل أي نتيجة ولا يُمنع شيء؛ الحدود للتقييم فقط.</small></div>';
		var isDay = st.tab === 'day';
		if (isDay) h += '<div class="cp-bar" id="cpDayBar"><input type="date" id="cpDay" value="' + esc(st.day) + '"><button type="button" class="cp-go" id="cpDayGo">عرض</button></div>';
		h += isDay ? '' : '<div class="cp-bar" id="cpBar">';
		if (!isDay) [['0', 'اليوم'], ['7', '7 أيام'], ['30', '30 يومًا'], ['c', 'فترة محددة']].forEach(function (x) { h += '<button type="button" data-r="' + x[0] + '" class="' + (st.range === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; });
		if (!isDay && st.range === 'c') h += '<input type="date" id="cpFrom" value="' + esc(st.from) + '"><input type="date" id="cpTo" value="' + esc(st.to) + '"><button type="button" class="cp-go" id="cpGo">عرض</button>';
		h += (isDay ? '' : '</div>') + '<div class="cp-tabs" id="cpTabs"><button type="button" data-t="cs" class="' + (st.tab === 'cs' ? 'on' : '') + '">خدمة العملاء</button><button type="button" data-t="dl" class="' + (st.tab === 'dl' ? 'on' : '') + '">المناديب</button><button type="button" data-t="day" class="' + (st.tab === 'day' ? 'on' : '') + '">يوم عمل</button></div>';
		if (isDay) {
			if (st.dayBusy) h += '<div class="cp-e"><i class="fas fa-spinner fa-spin"></i> جارٍ الحساب…</div>';
			else if (!st.dayData) h += '<div class="cp-e">اختر يومًا واضغط عرض</div>';
			else { (st.dayData.warn || []).forEach(function (w) { h += '<div class="cp-w"><i class="fas fa-triangle-exclamation"></i> ' + esc(w) + '</div>'; }); h += dayView(st.dayData); }
		} else if (st.busy) h += '<div class="cp-e"><i class="fas fa-spinner fa-spin"></i> جارٍ الحساب…</div>';
		else if (!d) h += '<div class="cp-e">لا بيانات</div>';
		else {
			(d.warn || []).forEach(function (w) { h += '<div class="cp-w"><i class="fas fa-triangle-exclamation"></i> ' + esc(w) + '</div>'; });
			h += '<div id="cpBody">' + (st.tab === 'cs' ? csView(d) : dlView(d)) + '</div>';
			h += '<div class="cp-note"><b>مهم قبل ما تحكم:</b> الأرقام دي مؤشرات للمتابعة مش حكم نهائي. <b>نسبة اللي اتأكد واتسلّم</b> بتحسب الأوامر اللي خلصت بس (تسليم أو مرتجع)، والأوامر المفتوحة ما بتدخلش. لو العدد أقل من 20 النسبة غير مؤكدة. مكالمات الموظف من موبايله العادي مش بتتسجّل، الشاشة بتعرض اللي حصل <b>جوّه التطبيق</b> بس.</div>';
		}
		$r.html(h + '</div>');
		if (window.scTour && d) window.scTour('csperf', '#cpHd');
	}
	function init() {
		$r = $('#cpRoot'); if (!$r.length) return;
		var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
		$r.on('click', '#cpBar button[data-r]', function () { st.range = $(this).data('r') + ''; if (st.range === 'c') { var d = dates(); st.from = st.from || d.from; st.to = st.to || d.to; render(); } else load(); });
		$r.on('click', '#cpLim', function () {
			var L = st.data.limits;
			Swal.fire({ title: 'حدود مدة المكالمة (بالثواني)', html: '<div style="direction:rtl;text-align:right"><label>الحد الأدنى (أقل منه = مبكرة)</label><input id="lmMin" type="number" min="1" class="swal2-input" value="' + L.min + '"><label>الحد الأقصى (أكثر منه = متأخرة)</label><input id="lmMax" type="number" min="2" class="swal2-input" value="' + L.max + '"></div>',
				showCancelButton: true, confirmButtonText: 'حفظ', cancelButtonText: 'إلغاء', preConfirm: function () { return { min: $('#lmMin').val(), max: $('#lmMax').val() }; } })
				.then(function (r) {
					if (!r.isConfirmed) return;
					var fd = new FormData(); fd.append('min', r.value.min); fd.append('max', r.value.max);
					fetch(urlApi + '?CONTROL=CSCallLimits&ptype=1', { method: 'POST', body: fd }).then(function (x) { return x.json(); }).then(function (x) {
						if (!x || x[0] !== 's') Swal.fire({ icon: 'error', text: (x && x[1]) || 'تعذّر الحفظ', confirmButtonText: 'حسنًا' }); else { st.busy = false; load(); }
					});
				});
		});
		$r.on('click', '#cpGo', function () { st.from = $('#cpFrom').val(); st.to = $('#cpTo').val(); load(); });
		$r.on('click', '#cpTabs button', function () { st.tab = $(this).data('t'); if (st.tab === 'day') { if (!st.day) st.day = ymd(new Date()); if (!st.dayData) { loadDay(); return; } } render(); });
		$r.on('click', '#cpDayGo', function () { st.day = $('#cpDay').val() || ymd(new Date()); loadDay(); });
		if (window.scTour) return load();
		var sc = document.createElement('script'); sc.src = '/dist/js/supportTour.js?v=20261210x'; sc.onload = load; sc.onerror = load; document.head.appendChild(sc);
	}
	$(init);
})();
