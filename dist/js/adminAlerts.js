/* مركز تنبيهات الإدارة (زر الجرس): عرض فقط — يقرأ ملخصًا من الخادم ولا يغيّر أي بيانات. */
window.AdminAlerts = (function () {
	'use strict';
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
	var ICON = { support: 'fa-headset', delreq: 'fa-trash-can', nocourier: 'fa-user-xmark', slowship: 'fa-truck-fast', outstock: 'fa-box-open', lowstock: 'fa-battery-quarter',
		shortage: 'fa-triangle-exclamation', unconfirmed: 'fa-hourglass-half', planover: 'fa-calendar-xmark', notprinted: 'fa-print', events: 'fa-rotate-left', absence: 'fa-user-clock' };
	var GROUPS = [['urgent', 'عاجل — يحتاج تصرفًا الآن', 'fa-bolt'], ['stock', 'المخزون', 'fa-boxes-stacked'], ['work', 'متابعة العمل', 'fa-list-check'], ['events', 'أحداث جديدة', 'fa-bell']];
	var SEVW = { high: 0, mid: 1, info: 2 };
	// صفحات القوائم المعروفة في القائمة الجانبية (ex → ty)
	var TY = { 0: 1, 1: 1, 2: 1, 7: 1, 8: 1, 12: 1, 9: 3 };

	var css = '' +
	'.swal2-container:has(.al-popup){background:rgba(30,27,75,.28)!important;-webkit-backdrop-filter:blur(8px) saturate(120%);backdrop-filter:blur(8px) saturate(120%)}' +
	'.al-popup{padding:0!important;background:transparent!important;box-shadow:none!important;width:min(96vw,640px)!important;max-height:92dvh}' +
	'.al-popup .swal2-html-container{margin:0!important;padding:0!important;overflow:visible!important}' +
	'.al-popup .swal2-close{display:none!important}' +
	'.al{direction:rtl;text-align:start;background:#f1f5f9;border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(30,27,75,.35);display:flex;flex-direction:column;max-height:92dvh;font-family:inherit}' +
	'.al-hd{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;padding:14px 14px 12px}' +
	'.al-h1{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:800;margin-bottom:10px}' +
	'.al-h1>i.al-ic{width:30px;height:30px;border-radius:10px;background:rgba(255,255,255,.2);display:grid;place-items:center;font-size:14px}' +
	'.al-h1 .al-sp{margin-inline-start:auto;display:flex;gap:8px}' +
	'.al-b{width:30px;height:30px;border:0;border-radius:50%;background:#fff;color:#4338ca;font-size:14px;cursor:pointer;display:grid;place-items:center;padding:0;box-shadow:0 2px 8px rgba(15,23,42,.25)}' +
	'.al-b.spin i{animation:alSpin .8s linear infinite}.al-b.x{font-size:22px;line-height:1}.al-b.x:hover{color:#dc2626}' +
	'.al-kpi{display:flex;gap:6px}.al-kpi>div{flex:1;background:rgba(255,255,255,.16);border-radius:12px;padding:7px 8px;text-align:center}' +
	'.al-kpi b{display:block;font-size:18px}.al-kpi span{font-size:10px;color:#e0e7ff}.al-kpi .bad b{color:#fecaca}' +
	'.alv-popup{padding:0!important;background:transparent!important;box-shadow:none!important;width:min(96vw,680px)!important;max-height:94dvh}.alv-popup .swal2-html-container{margin:0!important;padding:0!important;overflow:visible!important}.alv-popup .swal2-close{display:none!important}' +
	'.swal2-container:has(.alv-popup){background:rgba(30,27,75,.28)!important;-webkit-backdrop-filter:blur(8px) saturate(120%);backdrop-filter:blur(8px) saturate(120%)}' +
	'.alv{direction:rtl;text-align:start;background:#f1f5f9;border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(30,27,75,.35);display:flex;flex-direction:column;max-height:92dvh;font-family:inherit}' +
	'.alv-hd{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px}.alv-hd b{flex:1;min-width:0;font-size:15px}.alv-hd small{display:block;font-weight:400;opacity:.85;font-size:12px}' +
	'.alv-hd button{border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:12px;min-width:36px;height:36px;padding:0 10px;cursor:pointer;font-size:13px}.alv-hd button:hover{background:rgba(255,255,255,.3)}' +
	'.alv-tabs{display:flex;gap:6px;padding:10px 12px 0;overflow-x:auto}.alv-tabs button{flex:1;white-space:nowrap;border:1px solid #e2e8f0;background:#fff;color:#475569;border-radius:12px;padding:8px 10px;font-size:13px;font-weight:700;cursor:pointer}' +
	'.alv-tabs button.on{background:#eef2ff;color:#4f46e5;border-color:#c7d2fe}.alv-tabs span{font-weight:400;opacity:.7;margin-inline-start:3px}' +
	'.alv-bd{overflow:auto;padding:10px 12px 12px;min-height:160px}.alv-p{display:none}.alv-p.on{display:block}' +
	'.alv-c{background:#fff;border:1px solid #e8edf5;border-radius:14px;padding:10px 12px;margin-bottom:8px}.alv-c h6{margin:0 0 6px;font-size:13px;color:#4f46e5;font-weight:800}' +
	'.alv-kv{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px dashed #eef2f7;font-size:13px}.alv-kv:last-child{border:0}.alv-kv span{color:#64748b}.alv-kv b{text-align:end;word-break:break-word}' +
	'.alv-warn{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;border-radius:12px;padding:8px 10px;font-size:13px;font-weight:700;margin-bottom:8px}' +
	'.alv-row{background:#fff;border:1px solid #e8edf5;border-radius:12px;padding:8px 10px;margin-bottom:6px;font-size:13px}.alv-row small{display:block;color:#64748b}.alv-row .t{display:flex;justify-content:space-between;gap:8px}' +
	'.alv-empty{text-align:center;color:#94a3b8;padding:24px 0;font-size:13px}' +
	'.alv-ft{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;background:#fff;border-top:1px solid #e8edf5}.alv-ft button{flex:1;min-width:130px;border:0;border-radius:12px;padding:10px 12px;font-weight:700;font-size:13px;cursor:pointer;font-family:inherit}' +
	'.alv-ft .ok{background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff}.alv-ft .no{background:#fef2f2;color:#b91c1c}.alv-ft .ln{background:#eef2ff;color:#4f46e5}.alv-ft button:disabled{opacity:.5}' +
	'.al-v{border:0;background:#eef2ff;color:#4f46e5;border-radius:10px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;font-family:inherit}.al-v:hover{background:#e0e7ff}' +
	'.al-body{overflow:auto;padding:4px 12px 14px}' +
	'.al-gt{display:flex;align-items:center;gap:6px;margin:14px 2px 2px;font-size:12.5px;font-weight:800;color:#4338ca}' +
	'.al-it{position:relative;background:#fff;border:1px solid #e8edf5;border-radius:16px;margin-top:8px;box-shadow:0 1px 3px rgba(15,23,42,.05);overflow:hidden}' +
	'.al-it::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:4px;background:#6366f1}' +
	'.al-it.high::before{background:#ef4444}.al-it.mid::before{background:#f59e0b}.al-it.info::before{background:#6366f1}' +
	'.al-top{display:flex;align-items:center;gap:10px;padding:11px 12px;cursor:pointer}' +
	'.al-ico{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;flex:none;font-size:15px;background:#eef2ff;color:#4f46e5}' +
	'.al-it.high .al-ico{background:#fee2e2;color:#dc2626}.al-it.mid .al-ico{background:#fef3c7;color:#d97706}' +
	'.al-tx{flex:1;min-width:0}.al-tt{font-weight:800;color:#1e1b4b;font-size:13.5px;line-height:1.4}.al-hn{font-size:11.5px;color:#64748b;margin-top:2px}' +
	'.al-n{min-width:30px;height:30px;border-radius:10px;background:#4f46e5;color:#fff;font-weight:800;display:grid;place-items:center;padding:0 8px;font-size:14px}' +
	'.al-it.high .al-n{background:#dc2626}.al-it.mid .al-n{background:#d97706}' +
	'.al-chev{color:#94a3b8;font-size:12px;transition:transform .25s}.al-it.open .al-chev{transform:rotate(180deg)}' +
	'.al-rows{display:none;border-top:1px dashed #e2e8f0;background:#fafbff;padding:4px 12px 8px}.al-it.open .al-rows{display:block}' +
	'.al-r{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #eef2f7;font-size:12.5px;color:#334155}.al-r:last-child{border:0}' +
	'.al-r.lk{cursor:pointer}.al-r.lk:hover b{color:#4f46e5}.al-r b{flex:1;min-width:0;font-weight:700}.al-r small{display:block;color:#64748b;font-weight:400;margin-top:1px}' +
	'.al-r em{font-style:normal;font-size:11px;color:#64748b;white-space:nowrap}.al-r i{color:#6366f1}' +
	'.al-all{display:flex;gap:8px;padding:8px 0 4px}.al-all button{flex:1;border:0;border-radius:12px;padding:9px 12px;font-weight:700;font-size:13px;cursor:pointer;background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;font-family:inherit}' +
	'.al-more{font-size:11px;color:#94a3b8;padding:6px 0 0;text-align:center}' +
	'.al-ok{margin-top:14px;background:#fff;border:1px solid #e8edf5;border-radius:16px;padding:10px 12px;font-size:12px;color:#15803d}.al-ok span{display:inline-block;margin:3px 0 0 8px;color:#64748b}' +
	'.al-empty{text-align:center;padding:28px;color:#94a3b8;font-size:13px}.al-empty i{font-size:34px;color:#22c55e;display:block;margin-bottom:8px}' +
	'.al-ft{font-size:10.5px;color:#94a3b8;text-align:center;padding:8px 0 0}' +
	'@keyframes alSpin{to{transform:rotate(360deg)}}' +
	'@media (max-width:640px){.al-popup{width:calc(100vw - 20px)!important}}';

	function fmt(m) { if (m == null) return ''; return m < 1 ? 'الآن' : m < 60 ? 'منذ ' + m + ' د' : m < 1440 ? 'منذ ' + Math.floor(m / 60) + ' س' : 'منذ ' + Math.floor(m / 1440) + ' يوم'; }
	function perm(ex, act) {
		try { return userlogin_data.uScript.Admin['orderlist_ex' + ex][act] === 'true'; } catch (e) { return false; }
	}
	// رابط فتح الأمر نفسه: يلزم صلاحية عرض القائمة وعرض الأمر؛ وإلا نجرّب قائمة كل الأوامر (ex0) لو مسموحة. وإلا بلا رابط.
	function link(r) {
		if (r.act === 'inbox') return 'inbox';
		if (r.so == null || r.so === '') return null;
		var ex = null;
		if (TY[r.ex] != null && perm(r.ex, 'View_order_list') && perm(r.ex, 'View_order')) ex = r.ex;
		else if (perm(0, 'View_order_list') && perm(0, 'View_order')) ex = 0;
		if (ex === null) return null;
		return '?Go=Orderlist&ty=' + TY[ex] + '&ex=' + ex + '&open=' + encodeURIComponent(r.so);
	}

	function canView(r) { return r.oid > 0 && (perm(r.ex, 'View_order') || perm(0, 'View_order')); }
	function money(n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US'); }
	function kv(k, v) { return (v === '' || v == null) ? '' : '<div class="alv-kv"><span>' + k + '</span><b>' + esc(v) + '</b></div>'; }
	function post(data) {
		var fd = new FormData(); Object.keys(data).forEach(function (k) { fd.append(k, data[k]); });
		return fetch(urlApi + '?ptype=1', { method: 'POST', body: fd }).then(function (r) { return r.json(); });
	}
	function boxHtml(d, row) {
		var o = d.order, rows = function (a, f) { return a.length ? a.map(f).join('') : '<div class="alv-empty">لا يوجد</div>'; };
		var p1 = (o.delReq ? '<div class="alv-warn"><i class="fas fa-trash-can"></i> هذا الأمر عليه طلب حذف بانتظار قرار الإدارة</div>' : '') + (o.delReq && !o.canExec ? '<div class="alv-warn">لا يمكن حذفه نهائيًا لأنه مطبوع أو تجاوز مرحلة التجهيز — المتاح هو رفض الطلب فقط</div>' : '') +
			'<div class="alv-c"><h6>الأمر</h6>' + kv('رقم الأمر', '#' + o.no) + kv('حالة الأمر', o.status) + kv('الحالة الإدارية', o.exists || ('#' + o.ex)) + kv('تاريخ الإنشاء', o.created) + kv('موعد التسليم', o.planned) +
			kv('تاريخ الشحن', o.shipped) + kv('تاريخ التسليم', o.delivered) + kv('المندوب', o.courier) + kv('أنشأه', o.by) + kv('تمت طباعته', o.printed ? 'نعم' : 'لا') + kv('ملاحظات', o.comment) + '</div>' +
			'<div class="alv-c"><h6>العميل</h6>' + kv('الاسم', o.client) + kv('الهاتف', o.tel) + kv('هاتف آخر', o.tel2) + kv('المدينة', o.city) + kv('العنوان', o.address) + '</div>' +
			'<div class="alv-c"><h6>الحساب</h6>' + kv('قيمة المنتجات', money(o.sub)) + kv('الشحن', money(o.shipVal)) + kv('الإجمالي', money(o.total)) + '</div>';
		var p2 = rows(d.items, function (i) { return '<div class="alv-row"><div class="t"><b>' + esc(i.n) + '</b><b>' + money(i.l) + '</b></div><small>' + esc(i.code) + (i.o ? ' — ' + esc(i.o) + '' : '') + '</small><small>الكمية ' + i.q + ' × ' + money(i.p) + (i.d ? ' (خصم ' + money(i.d) + ')' : '') + (i.dq ? ' • مُسلَّم ' + i.dq : '') + (i.rq ? ' • مرتجع ' + i.rq : '') + '</small></div>'; });
		var p3 = rows(d.ship, function (m) { return '<div class="alv-row"><div class="t"><b>' + esc(m.x) + '</b><small>' + esc(m.d) + '</small></div>' + (m.by ? '<small>' + esc(m.by) + '</small>' : '') + '</div>'; });
		var p4 = rows(d.log, function (m) { return '<div class="alv-row"><div class="t"><b>' + esc(m.u || '—') + '</b><small>' + esc(m.d) + '</small></div><small style="color:#334155">' + esc(m.x) + '</small></div>'; });
		var lk = link({ so: o.no, ex: o.ex });
		var ft = (o.canDelete ? '<button type="button" class="no" data-act="reject"><i class="fas fa-ban"></i> رفض طلب الحذف</button>' + (o.canExec ? '<button type="button" class="ok" data-act="execute"><i class="fas fa-trash-can"></i> تنفيذ الحذف</button>' : '') : '') +
			(lk && lk !== 'inbox' ? '<button type="button" class="ln" data-act="goto" data-lk="' + esc(lk) + '"><i class="fas fa-up-right-from-square"></i> فتح في صفحة الأوامر</button>' : '');
		return '<div class="alv"><div class="alv-hd"><button type="button" class="bk" aria-label="رجوع"><i class="fas fa-arrow-right"></i></button><b>أمر #' + esc(o.no) + '<small>' + esc(o.client) + '</small></b><button type="button" class="x" aria-label="إغلاق">&times;</button></div>' +
			'<div class="alv-tabs"><button type="button" class="on" data-t="1">البيانات</button><button type="button" data-t="2">المنتجات<span>' + d.items.length + '</span></button><button type="button" data-t="3">حركة الشحن<span>' + d.ship.length + '</span></button><button type="button" data-t="4">السجل</button></div>' +
			'<div class="alv-bd"><div class="alv-p on" data-p="1">' + p1 + '</div><div class="alv-p" data-p="2">' + p2 + '</div><div class="alv-p" data-p="3">' + p3 + '</div><div class="alv-p" data-p="4">' + p4 + '</div></div>' +
			(ft ? '<div class="alv-ft">' + ft + '</div>' : '') + '</div>';
	}
	function ensureCss() { if (!document.getElementById('al-css')) { var st = document.createElement('style'); st.id = 'al-css'; st.textContent = css; document.head.appendChild(st); } }
	var backFn = null; // يحدد "رجوع" بعد الصندوق: افتراضيًا لوحة التنبيهات، ومن البحث: إغلاق الصندوق وتحديث النتائج
	function goBack() { var f = backFn; if (f) { f(); } else { open(); } }
	function openOrder(oid, back) {
		ensureCss(); // الصندوق قد يُفتح من البحث قبل فتح لوحة التنبيهات
		backFn = typeof back === 'function' ? back : null;
		Swal.fire({ html: '<div class="alv"><div class="alv-empty">جارى التحميل…</div></div>', showConfirmButton: false, showCloseButton: false, padding: 0, customClass: { popup: 'alv-popup' } });
		fetch(urlApi + '?CONTROL=AdminAlertOrder&ptype=1&oid=' + encodeURIComponent(oid)).then(function (r) { return r.json(); }).then(function (r) {
			if (!r || r[0] !== 's') { Swal.fire({ icon: 'warning', title: 'تعذّر عرض الأمر', text: (r && r[1]) || '', confirmButtonText: 'رجوع' }).then(function () { goBack(); }); return; }
			var d = r[1]; Swal.update({ html: boxHtml(d) });
			var $r = $(Swal.getHtmlContainer()).off('.alv');
			$r.on('click.alv', '.alv-tabs button', function () { var t = $(this).data('t'); $r.find('.alv-tabs button').removeClass('on'); $(this).addClass('on'); $r.find('.alv-p').removeClass('on').filter('[data-p="' + t + '"]').addClass('on'); });
			$r.on('click.alv', '.alv-hd .x', function () { Swal.close(); });
			$r.on('click.alv', '.alv-hd .bk', function () { goBack(); });
			$r.on('click.alv', '.alv-ft [data-act="goto"]', function () { window.location.href = $(this).data('lk'); });
			$r.on('click.alv', '.alv-ft [data-act="reject"],.alv-ft [data-act="execute"]', function () { doDelete(d.order, $(this).data('act')); });
		}).catch(function () { Swal.fire({ icon: 'error', title: 'تعذّر الاتصال', confirmButtonText: 'رجوع' }).then(function () { goBack(); }); });
	}
	function doDelete(o, mode) {
		var ex = mode === 'execute';
		Swal.fire({
			icon: 'warning', title: ex ? 'تنفيذ حذف الأمر #' + o.no : 'رفض طلب حذف الأمر #' + o.no, showCancelButton: true, reverseButtons: true,
			confirmButtonText: ex ? 'حذف نهائي' : 'رفض الطلب', cancelButtonText: 'رجوع', confirmButtonColor: ex ? '#dc2626' : '#16a34a',
			html: ex ? '<div style="text-align:right;direction:rtl">سيُحذف الأمر نهائيًا ولا يمكن التراجع.<br><label style="margin-top:10px;display:block"><input type="checkbox" id="alvOk"> أفهم أن الحذف لا رجعة فيه</label></div>' : '<div style="direction:rtl">سيعود الأمر لحالته العادية ويُسجَّل الرفض في سجل الأمر.</div>',
			didOpen: function () { if (ex) { var b = Swal.getConfirmButton(); b.disabled = true; document.getElementById('alvOk').addEventListener('change', function () { b.disabled = !this.checked; }); } }
		}).then(function (res) {
			if (!res.isConfirmed) { openOrder(o.oid); return; }
			post({ CONTROL: 'AdminAlertDelete', oid: o.oid, lup: o.lup, mode: mode }).then(function (r) {
				return Swal.fire(r[1] || '', r[2] || '', r[0] === 'error' ? 'error' : (r[0] === 'success' || r[0] === 's' ? 'success' : r[0]));
			}).catch(function () { Swal.fire('تعذّر الاتصال', '', 'error'); }).then(function () { goBack(); });
		});
	}

	// حذف كل طلبات الحذف المعروضة والمسموح بها: لكل أمر نجلب بياناته الحالية (lup) ثم ننفّذ عبر نفس الحارس على الخادم
	function deleteAll(d) {
		backFn = null;
		var it = (d.items || []).filter(function (x) { return x.key === 'delreq'; })[0]; if (!it) return;
		var list = (it.rows || []).filter(function (r) { return r.oid > 0 && r.xo && perm(r.ex, 'Delete_order') && canView(r); });
		var skip = (it.rows || []).filter(function (r) { return r.oid > 0 && !r.xo; }).length;
		if (!list.length) return;
		var extra = (skip ? '<br><small>' + skip + ' أمر مطبوع أو تجاوز التجهيز لا يُحذف نهائيًا (يُرفض طلبه من صندوق الأمر).</small>' : '') + (it.count > (it.rows || []).length ? '<br><small>يوجد ' + (it.count - it.rows.length) + ' طلب آخر خارج هذه القائمة لن يُحذف الآن.</small>' : '');
		Swal.fire({
			icon: 'warning', title: 'حذف ' + list.length + ' أمر نهائيًا؟', showCancelButton: true, reverseButtons: true, confirmButtonText: 'حذف الكل', cancelButtonText: 'رجوع', confirmButtonColor: '#dc2626',
			html: '<div style="text-align:right;direction:rtl">سيُنفَّذ حذف كل أوامر طلبات الحذف التي تملك صلاحية حذفها، ولا يمكن التراجع.' + extra + '<label style="margin-top:10px;display:block"><input type="checkbox" id="alAllOk"> أفهم أن الحذف لا رجعة فيه</label></div>',
			didOpen: function () { var b = Swal.getConfirmButton(); b.disabled = true; document.getElementById('alAllOk').addEventListener('change', function () { b.disabled = !this.checked; }); }
		}).then(function (res) {
			if (!res.isConfirmed) { goBack(); return; }
			var ok = 0, fail = [], i = 0;
			Swal.fire({ title: 'جارى الحذف…', html: '<b id="alProg">0 / ' + list.length + '</b>', allowOutsideClick: false, showConfirmButton: false, didOpen: function () { Swal.showLoading(); } });
			(function next() {
				if (i >= list.length) {
					var msg = 'تم حذف ' + ok + ' من ' + list.length + (fail.length ? '<br><small>تعذّر: ' + fail.map(esc).join('، ') + '</small>' : '');
					Swal.fire({ icon: fail.length ? 'warning' : 'success', title: 'انتهى الحذف', html: msg, confirmButtonText: 'حسنًا' }).then(function () { goBack(); });
					return;
				}
				var r = list[i++], el = document.getElementById('alProg'); if (el) el.textContent = i + ' / ' + list.length;
				fetch(urlApi + '?CONTROL=AdminAlertOrder&ptype=1&oid=' + encodeURIComponent(r.oid)).then(function (x) { return x.json(); }).then(function (x) {
					if (!x || x[0] !== 's' || !x[1].order.delReq || !x[1].order.canDelete || !x[1].order.canExec) throw 0;
					return post({ CONTROL: 'AdminAlertDelete', oid: r.oid, lup: x[1].order.lup, mode: 'execute' });
				}).then(function (x) { if (x && x[0] === 'success') ok++; else fail.push('#' + r.so); }).catch(function () { fail.push('#' + r.so); }).then(next);
			})();
		});
	}

	function fetchSummary() {
		return fetch(urlApi + '?CONTROL=AdminAlerts&ptype=1').then(function (r) { return r.json(); }).then(function (r) { return r && r[0] === 's' ? r[1] : null; });
	}

	function render(d) {
		var items = d.items.slice().sort(function (a, b) { return (SEVW[a.sev] - SEVW[b.sev]) || (b.count - a.count); });
		var act = items.filter(function (x) { return x.count > 0; }), ok = items.filter(function (x) { return x.count === 0; });
		var urgent = act.filter(function (x) { return x.sev === 'high'; }).length;
		var h = '<div class="al"><div class="al-hd"><div class="al-h1"><i class="fas fa-bell al-ic"></i><span>مركز التنبيهات</span><span class="al-sp">' +
			'<button type="button" class="al-b rf" title="تحديث"><i class="fas fa-rotate"></i></button><button type="button" class="al-b x" aria-label="إغلاق">&times;</button></span></div>' +
			'<div class="al-kpi"><div><b>' + act.length + '</b><span>بنود تحتاج متابعة</span></div><div class="' + (urgent ? 'bad' : '') + '"><b>' + urgent + '</b><span>عاجلة</span></div><div><b>' + ok.length + '</b><span>بنود سليمة</span></div></div></div><div class="al-body">';
		if (!act.length) h += '<div class="al-empty"><i class="fas fa-circle-check"></i>كل شيء تمام — لا توجد تنبيهات الآن</div>';
		GROUPS.forEach(function (g) {
			var list = act.filter(function (x) { return x.group === g[0]; });
			if (!list.length) return;
			h += '<div class="al-gt"><i class="fas ' + g[2] + '"></i>' + g[1] + '</div>';
			list.forEach(function (x) {
				var rows = (x.rows || []).map(function (r) {
					var lk = link(r);
					var cv = canView(r); return '<div class="al-r' + (lk || cv ? ' lk' : '') + '"' + (lk || cv ? ' data-lk="' + esc(lk || '') + '" title="' + (lk === 'inbox' ? 'افتح صندوق التذاكر' : 'عرض الأمر') + '"' : '') + '><b>' + esc(r.a) + (r.b ? '<small>' + esc(r.b) + '</small>' : '') + '</b>' +
						(r.m != null ? '<em>' + fmt(r.m) + '</em>' : '') + (cv ? '<button type="button" class="al-v" data-oid="' + (r.oid | 0) + '" data-so="' + esc(r.so) + '">عرض</button>' : '') + (lk ? '<i class="fas fa-chevron-left"></i>' : '') + (r.abs && x.canAck ? '<button type="button" class="al-v al-ack" data-id="' + (r.abs | 0) + '">تمت المراجعة</button>' : '') + '</div>';
				}).join('');
				var dn = x.key === 'delreq' ? (x.rows || []).filter(function (r) { return r.oid > 0 && r.xo && perm(r.ex, 'Delete_order') && canView(r); }).length : 0;
				var ackAll = (x.key === 'absence' && x.canAck) ? '<div class="al-all"><button type="button" class="al-delall al-ackall"><i class="fas fa-check-double"></i> تمت مراجعة الكل (' + x.count + ')</button></div>' : '';
				var all = ackAll || dn ? '<div class="al-all"><button type="button" class="al-delall"><i class="fas fa-trash-can"></i> حذف الكل (' + dn + ')</button></div>' : '';
				if (ackAll) all = ackAll;
				var more = x.count > (x.rows || []).length ? '<div class="al-more">يعرض أول ' + x.rows.length + ' من ' + x.count + '</div>' : '';
				h += '<div class="al-it ' + x.sev + '" data-k="' + esc(x.key) + '"><div class="al-top"><div class="al-ico"><i class="fas ' + (ICON[x.key] || 'fa-bell') + '"></i></div>' +
					'<div class="al-tx"><div class="al-tt">' + esc(x.title) + '</div>' + (x.hint ? '<div class="al-hn">' + esc(x.hint) + '</div>' : '') + '</div>' +
					'<div class="al-n">' + x.count + '</div><i class="fas fa-chevron-down al-chev"></i></div><div class="al-rows">' + all + rows + more + '</div></div>';
			});
		});
		if (ok.length) h += '<div class="al-ok"><i class="fas fa-circle-check"></i> سليمة الآن:' + ok.map(function (x) { return '<span>' + esc(x.title) + '</span>'; }).join('') + '</div>';
		if (d.cs && d.cs.canManage) h += '<div class="al-ft"><button type="button" class="al-v al-cfg"><i class="fas fa-user-clock"></i> مدة الغياب المسجَّلة: ' + (d.cs.minutes > 0 ? d.cs.minutes + ' دقيقة' : 'متوقفة') + ' (تعديل)</button></div>';
		h += '<div class="al-ft">آخر تحديث ' + esc(String(d.now || '').slice(0, 16)) + ' — التنبيهات للعرض، والحذف من صندوق الأمر فقط</div></div></div>';
		return h;
	}

	var d0 = null;
	function csPost(control, data) {
		var fd = new FormData(); Object.keys(data).forEach(function (k) { if (Array.isArray(data[k])) data[k].forEach(function (v) { fd.append(k + '[]', v); }); else fd.append(k, data[k]); });
		return fetch(urlApi + '?CONTROL=' + control + '&ptype=1', { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (r) {
			if (!r || r[0] !== 's') Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر التنفيذ', confirmButtonText: 'حسنًا' }); else open(true);
		});
	}
	function bind(root) {
		var $r = $(root).off('.al');
		$r.on('click.al', '.al-top', function () { $(this).closest('.al-it').toggleClass('open'); });
		$r.on('click.al', '.al-b.x', function () { Swal.close(); });
		$r.on('click.al', '.al-b.rf', function () { open(true); });
		$r.on('click.al', '.al-delall', function (e) { e.stopPropagation(); deleteAll(d0); });
		$r.on('click.al', '.al-ack', function (e) { e.stopPropagation(); csPost('CSAbsenceAck', { ids: [$(this).data('id')] }); });
		$r.on('click.al', '.al-ackall', function (e) { e.stopPropagation(); csPost('CSAbsenceAck', { all: 1 }); });
		$r.on('click.al', '.al-cfg', function (e) {
			e.stopPropagation();
			Swal.fire({ title: 'مدة الغياب (بالدقائق)', text: 'لو غاب الموظف عن الشاشة أكثر من هذه المدة يظهر تنبيه لمن عنده صلاحية المتابعة. اكتب 0 للإيقاف.', input: 'number', inputValue: (d0 && d0.cs) ? d0.cs.minutes : 15, inputAttributes: { min: 0, max: 1440, step: 1 }, showCancelButton: true, confirmButtonText: 'حفظ', cancelButtonText: 'إلغاء' })
				.then(function (r) { if (r.isConfirmed) csPost('CSAbsenceMinutes', { m: r.value }); });
		});
		$r.on('click.al', '.al-v:not(.al-ack):not(.al-cfg)', function (e) { e.stopPropagation(); openOrder($(this).data('oid')); });
		$r.on('click.al', '.al-r.lk', function () {
			var lk = $(this).data('lk'), v = $(this).find('.al-v');
			if (v.length) { openOrder(v.data('oid')); return; } // الضغط على صف الأمر يفتح الصندوق، وفتح صفحة الأوامر من داخله
			Swal.close();
			if (lk === 'inbox') { if (typeof loadSupportChat === 'function') loadSupportChat().then(function () { window.SupportChat && SupportChat.openInbox(); }); }
			else { window.location.href = lk; }
		});
	}

	function open(refresh) {
		ensureCss();
		var btn = document.querySelector('.al .al-b.rf'); if (btn) btn.classList.add('spin');
		var loading = '<div class="al"><div class="al-hd"><div class="al-h1"><i class="fas fa-bell al-ic"></i><span>مركز التنبيهات</span></div></div><div class="al-empty">جارى التحميل…</div></div>';
		if (!refresh) Swal.fire({ html: loading, showConfirmButton: false, showCloseButton: false, padding: 0, customClass: { popup: 'al-popup' } });
		return fetchSummary().then(function (d) {
			if (!d) { Swal.update({ html: '<div class="al"><div class="al-empty">تعذّر تحميل التنبيهات</div></div>' }); return; }
			d0 = d; Swal.update({ html: render(d) });
			bind(Swal.getHtmlContainer());
			setBadge(d);
			tour();
		}).catch(function () { Swal.update({ html: '<div class="al"><div class="al-empty">تعذّر تحميل التنبيهات</div></div>' }); });
	}

	var tourP = null;
	function tour() {
		tourP = tourP || new Promise(function (res) {
			if (window.scTour) return res(true);
			var sc = document.createElement('script'); sc.src = '/dist/js/supportTour.js?v=20261210u'; sc.onload = function () { res(true); }; sc.onerror = function () { res(false); };
			document.head.appendChild(sc);
		});
		tourP.then(function (ok) { if (ok && window.scTour) window.scTour('alerts', '.al-h1 .al-sp'); });
	}

	function setBadge(d) {
		var b = document.getElementById('navAlertsBadge'); if (!b || !d) return;
		b.textContent = d.active > 99 ? '99+' : d.active;
		b.className = 'badge navbar-badge ' + (d.high ? 'badge-danger' : 'badge-warning');
		b.style.display = d.active > 0 ? '' : 'none';
	}

	return { open: open, openOrder: openOrder, fetchSummary: fetchSummary, setBadge: setBadge };
})();
