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
		'.cp-e{text-align:center;color:#94a3b8;padding:36px 0}.cp-note{font-size:12px;color:#64748b;margin-top:12px;line-height:1.8;background:#fff;border-radius:12px;padding:10px 12px;border:1px solid #e8edf5}';
	var st = { tab: 'cs', range: '7', from: '', to: '', data: null, busy: false };
	var $r;

	function fmtT(s) { if (s == null) return '—'; s = Math.round(s); if (s < 60) return s + ' ث'; var m = Math.round(s / 60); if (m < 60) return m + ' د'; var h = Math.floor(m / 60); m = m % 60; if (h < 48) return h + ' س ' + (m ? m + ' د' : ''); return Math.round(h / 24) + ' يوم'; }
	function pc(v) { return v == null ? '—' : v + '%'; }
	function qb(p, small, dec) {
		if (p == null) return '<span class="cp-q s">لا بيانات</span>';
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
		return '<span style="color:#b45309">' + (u.cEarly || 0) + ' (' + p(u.cEarly || 0) + ')</span> / ' + (u.cOk || 0) + ' / <span style="color:#b91c1c">' + (u.cLate || 0) + ' (' + p(u.cLate || 0) + ')</span>';
	}
	function csView(d) {
		var K = d.cs.kpi || {}, rows = d.cs.rows || [];
		var h = '<div class="cp-kpi">' + k(K.actions || 0, 'إجمالي التحويلات') + k(K.staff || 0, 'موظفون نشطون') + k(K.prep || 0, 'إلى قيد التجهيز') + k(K.courier || 0, 'إلى تأكيد المندوب') +
			k(fmtT(K.firstMed), 'وسيط زمن أول إجراء') + k(pc(K.qPct), 'جودة التأكيد (إجمالي)') + '</div>';
		if (!rows.length) return h + '<div class="cp-e">لا حركات تحويل في هذه الفترة</div>';
		h += '<div class="cp-grid">';
		rows.forEach(function (u) {
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span>' + qb(u.qPct, u.qSmall, u.qDecided) + '</h6>' +
				row('إجمالي التحويلات / أوامر مختلفة', u.total + ' / ' + u.orders) +
				row('إلى قيد التجهيز', u.prep) + row('إلى تأكيد المندوب', u.courier) + row('تأجيل / غير متوفر / لا يستجيب', u.hold) + row('إلغاء', u.cancel) + (u.other ? row('أخرى', u.other) : '') +
				row('وسيط زمن أول إجراء', fmtT(u.firstMed) + (u.firstN ? ' <small>(' + u.firstN + ' أمر)</small>' : '')) +
				row('قرارات محسومة (تسليم / مرتجع)', u.qDecided + ' (' + u.qGood + ' / ' + u.qBad + ')') +
				row('مكالمات مسجّلة / إعادة محاولة / لم يتصل', (u.calls || 0) + ' / ' + (u.retries || 0) + ' / ' + (u.skipped || 0)) +
				row('مدة المكالمة: مبكرة / طبيعية / متأخرة', callCls(u)) + (u.cDurAvg != null ? row('متوسط مدة المكالمة', fmtT(u.cDurAvg)) : '') +
				row('مرات الغياب عن الشاشة', (u.absN || 0) + (u.absN ? ' (' + fmtT(u.absSec) + ')' : '')) + '</div>';
		});
		return h + '</div>';
	}
	function dlView(d) {
		var K = d.couriers.kpi || {}, rows = d.couriers.rows || [];
		var h = '<div class="cp-kpi">' + k(K.actions || 0, 'إجمالي الاتصالات والرسائل') + k(K.couriers || 0, 'مناديب نشطون') + k(pc(K.confPct), 'نسبة التأكيد') + k(fmtT(K.firstMed), 'وسيط زمن أول اتصال') + k(pc(K.qPct), 'جودة التأكيد (إجمالي)') + '</div>';
		if (!rows.length) return h + '<div class="cp-e">لا اتصالات مناديب في هذه الفترة</div>';
		h += '<div class="cp-grid">';
		rows.forEach(function (u) {
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span>' + qb(u.qPct, u.qSmall, u.qDecided) + '</h6>' +
				row('مكالمات / رسائل', u.calls + ' / ' + u.msgs) + row('أوامر تم التواصل بشأنها', u.orders) + row('محاولات لكل أمر', u.attemptsPerOrder == null ? '—' : u.attemptsPerOrder) +
				row('تأكيد', u.conf + ' (' + pc(u.confPct) + ')') + row('لا رد / مغلق / رقم خطأ', u.nores + ' (' + pc(u.noresPct) + ')') + row('تأجيل / إعادة اتصال / إلغاء', u.post + ' / ' + u.recall + ' / ' + u.cancel) +
				row('مدة المكالمة: مبكرة / طبيعية / متأخرة', callCls(u)) + row('متوسط مدة المكالمة', fmtT(u.durAvg) + (u.durN ? ' <small>(' + u.durN + ')</small>' : '')) + row('وسيط زمن أول اتصال', fmtT(u.firstMed) + (u.firstN ? ' <small>(' + u.firstN + ' أمر)</small>' : '')) +
				row('قرارات محسومة (تسليم / مرتجع)', u.qDecided + ' (' + u.qGood + ' / ' + u.qBad + ')') + '</div>';
		});
		return h + '</div>';
	}
	function render() {
		var d = st.data, h = '<div class="cp"><div class="cp-hd" id="cpHd"><i class="fas fa-chart-line"></i><h5>أداء خدمة العملاء والمناديب</h5></div>';
		if (d && d.limits) h += '<div class="cp-note" style="margin:0 0 8px">حدود مدة المكالمة: <b>مبكرة</b> أقل من ' + fmtT(d.limits.min) + ' · <b>متأخرة</b> أكثر من ' + fmtT(d.limits.max) + (d.canSet ? ' <button type="button" id="cpLim" style="border:1px solid #c7d2fe;background:#eef2ff;color:#4338ca;border-radius:8px;padding:2px 10px;font-family:inherit;font-weight:700;cursor:pointer">تعديل</button>' : '') + '<br><small>المدة = من مغادرة التطبيق للاتصال حتى رجوعه. تُسجَّل أي نتيجة ولا يُمنع شيء؛ الحدود للتقييم فقط.</small></div>';
		h += '<div class="cp-bar" id="cpBar">';
		[['0', 'اليوم'], ['7', '7 أيام'], ['30', '30 يومًا'], ['c', 'فترة محددة']].forEach(function (x) { h += '<button type="button" data-r="' + x[0] + '" class="' + (st.range === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; });
		if (st.range === 'c') h += '<input type="date" id="cpFrom" value="' + esc(st.from) + '"><input type="date" id="cpTo" value="' + esc(st.to) + '"><button type="button" class="cp-go" id="cpGo">عرض</button>';
		h += '</div><div class="cp-tabs" id="cpTabs"><button type="button" data-t="cs" class="' + (st.tab === 'cs' ? 'on' : '') + '">خدمة العملاء</button><button type="button" data-t="dl" class="' + (st.tab === 'dl' ? 'on' : '') + '">المناديب</button></div>';
		if (st.busy) h += '<div class="cp-e"><i class="fas fa-spinner fa-spin"></i> جارٍ الحساب…</div>';
		else if (!d) h += '<div class="cp-e">لا بيانات</div>';
		else {
			(d.warn || []).forEach(function (w) { h += '<div class="cp-w"><i class="fas fa-triangle-exclamation"></i> ' + esc(w) + '</div>'; });
			h += '<div id="cpBody">' + (st.tab === 'cs' ? csView(d) : dlView(d)) + '</div>';
			h += '<div class="cp-note"><b>كيف تُقرأ الأرقام:</b> مؤشرات للمتابعة وليست حكمًا نهائيًا. <b>جودة التأكيد</b> = من الأوامر التي أرسلها الموظف للتجهيز (أو أكدها المندوب) وحُسم مصيرها، كم نسبة التي وصلت تسليم. الأوامر المفتوحة لا تدخل الحساب، والنسبة بعينة صغيرة (أقل من 20 قرارًا) لا يُعتمد عليها. <b>زمن أول إجراء</b> يُحسب للأوامر التي أُنشئت داخل الفترة فقط. مدة المكالمة من عدّاد المتصفح. مكالمات موظفي خدمة العملاء من هواتفهم لا تُسجَّل هنا، فالأرقام تعبّر عن <b>التحويلات</b> فقط.</div>';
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
		$r.on('click', '#cpTabs button', function () { st.tab = $(this).data('t'); render(); });
		if (window.scTour) return load();
		var sc = document.createElement('script'); sc.src = '/dist/js/supportTour.js?v=20261210u'; sc.onload = load; sc.onerror = load; document.head.appendChild(sc);
	}
	$(init);
})();
