/* البحث الموحد في القائمة الرئيسية (للإدارة): أوامر + عملاء + منتجات + اختصارات. قراءة فقط. */
window.GlobalSearch = (function () {
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
	var CSS =
		'.gs{position:fixed;inset:0;z-index:1055;background:rgba(30,27,75,.28);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:none;direction:rtl;font-family:inherit}.gs.on{display:block}' +
		'.gs-card{position:absolute;top:10px;left:50%;transform:translateX(-50%);width:min(96vw,620px);max-height:calc(100dvh - 20px);display:flex;flex-direction:column;background:#f1f5f9;border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(30,27,75,.35)}' +
		'.gs-hd{background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:10px 12px;display:flex;align-items:center;gap:8px}' +
		'.gs-in{flex:1;min-width:0;display:flex;align-items:center;gap:8px;background:#fff;border-radius:12px;padding:0 10px}.gs-in i{color:#4f46e5}' +
		'.gs-in input{flex:1;min-width:0;border:0;outline:0;background:transparent;padding:10px 0;font-size:15px;font-family:inherit;color:#1e293b}' +
		'.gs-x{border:0;background:rgba(255,255,255,.2);color:#fff;border-radius:12px;width:38px;height:38px;cursor:pointer;font-size:20px;line-height:1}.gs-x:hover{background:rgba(255,255,255,.32)}' +
		'.gs-chips{display:flex;gap:6px;padding:10px 12px 0;overflow-x:auto}.gs-chips button{border:1px solid #e2e8f0;background:#fff;color:#475569;border-radius:10px;padding:5px 12px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;font-family:inherit}.gs-chips button.on{background:#eef2ff;color:#4338ca;border-color:#c7d2fe}' +
		'.gs-bd{overflow:auto;padding:10px 12px 14px;min-height:90px}' +
		'.gs-h{font-size:12px;color:#64748b;margin:10px 0 6px;font-weight:700}.gs-h:first-child{margin-top:0}.gs-h i{margin-inline-end:4px}' +
		'.gs-r{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #e8edf5;border-inline-start:3px solid #6366f1;border-radius:12px;padding:8px 10px;margin-bottom:6px;font-size:13px;color:#1e293b}' +
		'.gs-r.c{cursor:pointer}.gs-r.c:hover{border-color:#c7d2fe;border-inline-start-color:#4f46e5}.gs-r.o{border-inline-start-color:#16a34a}.gs-r.o.del{border-inline-start-color:#dc2626}.gs-r.p{border-inline-start-color:#d97706}.gs-r.l{border-inline-start-color:#94a3b8}' +
		'.gs-r b{display:block;font-weight:700}.gs-r small{display:block;color:#64748b}.gs-r .gs-m{flex:1;min-width:0}.gs-r .gs-red{color:#dc2626;font-weight:700}' +
		'.gs-tag{background:#eef2ff;color:#4338ca;border-radius:8px;padding:3px 10px;font-size:12px;font-weight:700;white-space:nowrap}.gs-tag.z{background:#fef2f2;color:#b91c1c}.gs-tag.g{background:#f0fdf4;color:#15803d}' +
		'.gs-bk{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13px;font-weight:700;color:#4338ca;cursor:pointer;border:0;background:transparent;padding:0;font-family:inherit}' +
		'.gs-e{text-align:center;color:#94a3b8;padding:26px 0;font-size:13px}' +
		'.gs-tip{font-size:11.5px;color:#94a3b8;text-align:center;padding:6px 0 0}';

	var $ov = null, $in, $bd, $chips, last = null, tm = null, seq = 0, filter = 'all', view = 'results', clientName = '';

	function build() {
		if ($ov) return;
		var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
		$ov = $('<div class="gs" id="gs" role="dialog" aria-label="بحث"><div class="gs-card"><div class="gs-hd"><div class="gs-in"><i class="fas fa-search" aria-hidden="true"></i>' +
			'<input type="search" id="gsInput" autocomplete="off" placeholder="رقم أمر، موبايل، اسم عميل، منتج…" aria-label="بحث"></div><button type="button" class="gs-x" aria-label="إغلاق">&times;</button></div>' +
			'<div class="gs-chips" id="gsChips"></div><div class="gs-bd" id="gsBd"></div></div></div>').appendTo(document.body);
		$in = $ov.find('#gsInput'); $bd = $ov.find('#gsBd'); $chips = $ov.find('#gsChips');
		$ov.on('mousedown touchstart', function (e) { if (e.target === $ov[0]) close(); });
		$ov.on('click', '.gs-x', close);
		$(document).on('keydown.gs', function (e) { if (e.key === 'Escape' && $ov.hasClass('on') && !(window.Swal && Swal.isVisible())) close(); });
		$in.on('input', function () { view = 'results'; clearTimeout(tm); tm = setTimeout(run, 350); });
		$ov.on('click', '.gs-chips button', function () { filter = $(this).data('f'); render(last); });
		$ov.on('click', '.gs-r.o', function () { var oid = $(this).data('oid'); openOrder(oid); });
		$ov.on('click', '.gs-r.cl', function () { clientOrders($(this).data('id'), $(this).data('n')); });
		$ov.on('click', '.gs-r.l', function () { window.location.href = $(this).data('u'); });
		$ov.on('click', '.gs-bk', function () { view = 'results'; render(last); });
		bindSwipe();
		bind$();
	}
	function bind$() { /* نقطة امتداد */ }
	function bindSwipe() { /* لا شيء: الإغلاق بالزر أو بالضغط خارج الصندوق */ }

	function open(q) {
		build(); $ov.addClass('on'); document.body.style.overflow = 'hidden';
		if (typeof q === 'string') $in.val(q);
		view = 'results'; render(last);
		setTimeout(function () { $in.trigger('focus'); }, 50);
		if (!$in.val()) tour();
	}
	function close() { if (!$ov) return; $ov.removeClass('on'); document.body.style.overflow = ''; }

	function openOrder(oid) {
		if (!window.AdminAlerts || !AdminAlerts.openOrder) { Toast_safe('تعذّر فتح الأمر الآن'); return; }
		AdminAlerts.openOrder(oid, function () { Swal.close(); run(); }); // رجوع = إغلاق الصندوق وتحديث النتائج
	}
	function Toast_safe(m) { try { Swal.fire({ icon: 'warning', title: m, timer: 2000, showConfirmButton: false }); } catch (e) { /* لا شيء */ } }

	function api(qs) { return fetch(urlApi + '?CONTROL=AdminSearch&ptype=1&' + qs).then(function (r) { return r.json(); }); }

	function run() {
		var q = ($in.val() || '').trim();
		if (!q) { last = null; render(null); return; }
		var my = ++seq;
		$bd.html('<div class="gs-e"><i class="fas fa-spinner fa-spin"></i> جارى البحث…</div>');
		api('q=' + encodeURIComponent(q)).then(function (r) {
			if (my !== seq) return; // نتيجة قديمة
			if (!r || r[0] !== 's') { $bd.html('<div class="gs-e">' + esc((r && r[1]) || 'تعذّر البحث الآن') + '</div>'); return; }
			last = r[1]; view = 'results'; render(last);
		}).catch(function () { if (my === seq) $bd.html('<div class="gs-e">تعذّر الاتصال، حاول مرة أخرى</div>'); });
	}

	function ago(m) { if (m == null) return ''; return m < 1 ? 'الآن' : m < 60 ? 'منذ ' + m + ' د' : m < 1440 ? 'منذ ' + Math.floor(m / 60) + ' س' : 'منذ ' + Math.floor(m / 1440) + ' يوم'; }
	function money(n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US'); }

	function orderRow(o, showClient) {
		return '<div class="gs-r c o' + (o.del ? ' del' : '') + '" data-oid="' + (o.oid | 0) + '"><div class="gs-m"><b>أمر #' + esc(o.so) + '</b><small>' +
			(showClient && o.client ? esc(o.client) + ' — ' : '') + esc(o.status) + (o.exn ? ' • ' + esc(o.exn) : '') + (o.m != null ? ' • ' + ago(o.m) : '') + '</small>' +
			(o.del ? '<small class="gs-red">عليه طلب حذف</small>' : '') + '</div><span class="gs-tag">عرض</span></div>';
	}

	function render(d) {
		if (!$ov) return;
		$chips.empty();
		if (view === 'client') return; // عرض أوامر عميل يرسم نفسه
		var q = ($in.val() || '').trim();
		if (!d || !q) { $bd.html('<div class="gs-e"><i class="fas fa-magnifying-glass" style="font-size:26px;display:block;margin-bottom:8px;color:#a5b4fc"></i>ابحث برقم الأمر أو الموبايل أو اسم العميل أو المنتج</div>'); return; }
		var secs = [['orders', 'أوامر', 'fa-box'], ['clients', 'عملاء', 'fa-user'], ['products', 'منتجات', 'fa-cube'], ['links', 'شاشات', 'fa-compass']], present = [];
		secs.forEach(function (s) { if ((d[s[0]] || []).length) present.push(s); });
		if (!present.length) { $bd.html('<div class="gs-e">لا نتائج لـ «' + esc(d.q || q) + '»' + (d.q ? '' : '<br><small>اكتب حرفين على الأقل (أو 3 أرقام)</small>') + '</div>'); return; }
		if (present.length > 1) {
			var ch = '<button type="button" data-f="all" class="' + (filter === 'all' ? 'on' : '') + '">الكل</button>';
			present.forEach(function (s) { ch += '<button type="button" data-f="' + s[0] + '" class="' + (filter === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; });
			$chips.html(ch);
		} else { filter = 'all'; }
		var h = '';
		present.forEach(function (s) {
			if (filter !== 'all' && filter !== s[0] && present.length > 1) return;
			h += '<div class="gs-h"><i class="fas ' + s[2] + '"></i>' + s[1] + '</div>';
			(d[s[0]] || []).forEach(function (r) {
				if (s[0] === 'orders') h += orderRow(r, true);
				else if (s[0] === 'clients') h += '<div class="gs-r c cl" data-id="' + (r.id | 0) + '" data-n="' + esc(r.n) + '"><div class="gs-m"><b>' + esc(r.n) + '</b><small>' + esc(r.tel) + '</small></div><span class="gs-tag">' + (r.oc | 0) + ' أمر</span></div>';
				else if (s[0] === 'products') h += '<div class="gs-r p"><div class="gs-m"><b>' + esc(r.n) + '</b><small>' + esc(r.code) + (r.o ? ' — ' + esc(r.o) : '') + '</small><small>السعر ' + money(r.p) + '</small></div>' +
					(r.store ? '<span class="gs-tag ' + (r.q > 0 ? 'g' : 'z') + '">' + (r.q > 0 ? 'الرصيد ' + r.q : 'نفد') + '</span>' : '') + '</div>';
				else h += '<div class="gs-r c l" data-u="' + esc(r.u) + '"><i class="fas fa-up-right-from-square" style="color:#64748b"></i><div class="gs-m"><b>' + esc(r.t) + '</b></div></div>';
			});
		});
		$bd.html(h);
	}

	function clientOrders(id, name) {
		view = 'client'; $chips.empty();
		$bd.html('<button type="button" class="gs-bk"><i class="fas fa-arrow-right"></i> نتائج البحث</button><div class="gs-h"><i class="fas fa-user"></i>أوامر ' + esc(name) + '</div><div class="gs-e"><i class="fas fa-spinner fa-spin"></i></div>');
		api('client=' + encodeURIComponent(id)).then(function (r) {
			var rows = (r && r[0] === 's') ? (r[1].orders || []) : null;
			var body = rows === null ? '<div class="gs-e">تعذّر تحميل الأوامر</div>' : (rows.length ? rows.map(function (o) { return orderRow(o, false); }).join('') : '<div class="gs-e">لا أوامر ضمن نطاقك لهذا العميل</div>');
			$bd.html('<button type="button" class="gs-bk"><i class="fas fa-arrow-right"></i> نتائج البحث</button><div class="gs-h"><i class="fas fa-user"></i>أوامر ' + esc(name) + '</div>' + body);
		}).catch(function () { $bd.find('.gs-e').text('تعذّر الاتصال'); });
	}

	var tourP = null;
	function tour() {
		tourP = tourP || new Promise(function (res) {
			if (window.scTour) return res(true);
			var sc = document.createElement('script'); sc.src = '/dist/js/supportTour.js?v=20261210u'; sc.onload = function () { res(true); }; sc.onerror = function () { res(false); };
			document.head.appendChild(sc);
		});
		tourP.then(function (ok) { if (ok && window.scTour) window.scTour('search', '.gs-hd'); });
	}

	return { open: open, close: close };
})();
