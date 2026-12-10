/* موظف خدمة العملاء: (1) بعد الضغط على رقم العميل وعودته للتطبيق يظهر سؤال "ما نتيجة المكالمة؟" ويُسجَّل الجواب
 * (2) تسجيل غياب الموظف عن الشاشة لو تجاوز المدة المحددة في الإعدادات. لا يعمل إلا لمن عنده قوائم التأكيد (ex1-4,13). */
(function () {
	'use strict';
	if (window.csCall) return;
	var PEND = 'csPendingCall_v1', SEEN = 'csLastActive_v1';
	var cfg = null, hidden = false, asking = false, fallbackT = null;
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
	var ls = { g: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, s: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, d: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };

	function post(control, data) {
		var fd = new FormData(); Object.keys(data || {}).forEach(function (k) { fd.append(k, data[k]); });
		return fetch(urlApi + '?CONTROL=' + control + '&ptype=1', { method: 'POST', body: fd }).then(function (r) { return r.json(); });
	}
	function pending() { try { return JSON.parse(ls.g(PEND) || 'null'); } catch (e) { return null; } }

	/* ---------- المكالمة ---------- */
	var RES = { 7: 'confirmed', 2: 'postponement', 4: 'no_answer', 5: 'cancelled', 13: 'cancelled', 6: 'recall' };
	function targets(oid) {
		var out = [];
		try {
			if (typeof orderlistDir === 'undefined' || typeof existsview === 'undefined' || typeof odata === 'undefined' || !odata[oid]) return out;
			var A = userlogin_data.uScript.Admin[orderlistDir];
			if (!A || A.transformation !== 'true') return out;
			for (var i = 0; i < existsview[1].length; i++) {
				var e = existsview[1][i];
				if (typeof Exists !== 'undefined' && Exists == e[0]) continue;
				if (A[e[3]] === 'true') out.push({ id: e[0], name: e[2] });
			}
		} catch (e) {}
		return out;
	}
	function css() {
		if (document.getElementById('csc-css')) return;
		var s = document.createElement('style'); s.id = 'csc-css';
		s.textContent = '.csc{direction:rtl;text-align:right}.csc .sub{color:#64748b;font-size:13px;margin-bottom:10px}.csc button{display:flex;align-items:center;gap:8px;width:100%;border:1px solid #e2e8f0;background:#fff;border-radius:12px;padding:10px 12px;margin-bottom:6px;font-family:inherit;font-size:14px;font-weight:700;color:#1e293b;cursor:pointer}' +
			'.csc button:hover{background:#eef2ff;border-color:#c7d2fe}.csc button.go{background:#16a34a;color:#fff;border-color:#16a34a}.csc button.sn{background:#fef3c7;border-color:#fde68a;color:#92400e}.csc button.sk{background:#f8fafc;color:#64748b;font-weight:600}.csc h6{font-size:12px;color:#64748b;margin:10px 0 6px}.csc small{font-weight:400;opacity:.8}';
		document.head.appendChild(s);
	}
	function finish(p, result, note, snooze, sec) {
		return post('CSCallLog', { oid: p.oid, result: result || '', sec: sec, note: note || '', snooze: snooze ? 1 : '' }).then(function (r) {
			ls.d(PEND); ls.s(SEEN, String(Date.now()));
			if (!r || r[0] !== 's') { if (window.Swal) Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر تسجيل المكالمة', confirmButtonText: 'حسنًا' }); return false; }
			return true;
		});
	}
	function afterSnooze(oid) {
		try { if (typeof removeOrderFromTable === 'function') removeOrderFromTable(oid); if (typeof removeOrderFromMemory === 'function') removeOrderFromMemory(oid); } catch (e) {}
		clearTimeout(window.__csSnoozeT);
		window.__csSnoozeT = setTimeout(function () { try { if (typeof fetchOrders === 'function' && typeof Exists !== 'undefined') fetchOrders(); } catch (e) {} }, ((cfg && cfg.snooze) || 15) * 60000 + 5000);
	}
	function transfer(p, t) {
		var o = odata[p.oid], ord = {}; ord[p.oid] = { olup: o.olup, OExists: o.OExists };
		var res = sendRequest(urlControl, { CONTROL: 'Redirect_Orders', ex_int: t.id, ex_str: t.name, osid: 0, ordersData: ord }, false);
		return res;
	}
	function ask() {
		var p = pending(); if (!p || asking || !window.Swal) return;
		if (window.Swal.isVisible && Swal.isVisible()) { setTimeout(ask, 1500); return; }
		asking = true; css();
		var sec = (p.out && p.back && p.back >= p.out) ? Math.round((p.back - p.out) / 1000) : Math.round((Date.now() - p.t) / 1000), tg = targets(p.oid); // مغادرة ← رجوع، وإلا من الضغط
		var intro = !ls.g('csCallIntro_v1'); if (intro) ls.s('csCallIntro_v1', '1');
		var h = '<div class="csc"><div class="sub">اختر ما حدث بعد المكالمة. لا يمكن إغلاق هذه النافذة بدون اختيار.</div>' +
			(intro ? '<div class="sub" style="background:#eef2ff;border-radius:10px;padding:8px 10px;color:#3730a3">جديد: بعد كل مكالمة من رقم العميل يظهر هذا السؤال عند رجوعك للتطبيق. ما تختاره يُسجَّل باسمك مع مدة المكالمة التقريبية، وخيارات التحويل هي المسموحة لك فقط. "أعد المحاولة" يخفي الأمر من قائمتك ويعيده بعد المدة المحددة.</div>' : '');
		if (tg.length) {
			h += '<h6>حوّل الأمر إلى</h6>';
			tg.forEach(function (t) { h += '<button type="button" data-k="t" data-id="' + (t.id | 0) + '" class="' + (t.id == 7 ? 'go' : '') + '"><i class="fas fa-arrow-left"></i>' + esc(t.name) + '</button>'; });
		}
		h += '<h6>أو</h6><button type="button" class="sn" data-k="sn"><i class="fas fa-clock"></i>أعد المحاولة بعد ' + ((cfg && cfg.snooze) || 15) + ' دقيقة <small>(يختفي الأمر ثم يعود)</small></button>' +
			'<button type="button" class="sk" data-k="sk"><i class="fas fa-phone-slash"></i>لم يتم الاتصال</button>' +
			(tg.length ? '' : '<div class="sub" style="margin-top:6px">لتحويل الأمر افتحه من قائمة التأكيد.</div>') + '</div>';
		Swal.fire({
			title: '📞 ما نتيجة المكالمة؟' + (p.so ? ' <small style="font-size:13px;color:#64748b">أمر #' + esc(p.so) + '</small>' : ''), html: h, showConfirmButton: false, allowOutsideClick: false, allowEscapeKey: false,
			didOpen: function () {
				var $p = $(Swal.getHtmlContainer());
				$p.on('click', 'button', function () {
					var k = $(this).data('k'), btn = $p.find('button').prop('disabled', true);
					if (k === 'sn') finish(p, 'call_later', 'إعادة محاولة', true, sec).then(function (ok) { asking = false; if (ok) { Swal.close(); afterSnooze(p.oid); } else btn.prop('disabled', false); });
					else if (k === 'sk') finish(p, '', 'لم يتم الاتصال', false, 0).then(function (ok) { asking = false; if (ok) Swal.close(); else btn.prop('disabled', false); });
					else {
						var id = $(this).data('id'), t = tg.filter(function (x) { return x.id == id; })[0];
						var r = null; try { r = transfer(p, t); } catch (e) { r = null; }
						var okT = r && r[0] !== 'error' && r[0] !== 'warning';
						finish(p, RES[id] || '', 'تحويل إلى ' + t.name + (okT ? '' : ' (لم يتم التحويل)'), false, sec).then(function (ok) {
							asking = false; btn.prop('disabled', false);
							if (!ok) return;
							if (okT) { Swal.close(); try { if (typeof updateOrders === 'function') updateOrders(true); } catch (e) {} }
							else Swal.fire({ icon: 'warning', title: 'لم يتم التحويل', text: (r && r[1]) || 'راجع شروط التحويل من الأمر نفسه', confirmButtonText: 'حسنًا' });
						});
					}
				});
			}
		});
	}
	function onTelClick() {
		if (!cfg || !cfg.cs) return;
		var oid = parseInt($(this).attr('data-oid'), 10); if (!(oid > 0)) return;
		var so = ''; try { if (typeof odata !== 'undefined' && odata[oid]) so = odata[oid].subOid || ''; } catch (e) {}
		ls.s(PEND, JSON.stringify({ oid: oid, so: so, t: Date.now() }));
		hidden = false; clearTimeout(fallbackT);
		fallbackT = setTimeout(function () { if (!hidden) ask(); }, 25000); // الكمبيوتر: لا ينتقل لتطبيق آخر غالبًا
	}
	function maybeAsk() { var p = pending(); if (p && cfg && cfg.cs && Date.now() - p.t > 3000) ask(); }

	/* ---------- الغياب ---------- */
	var lastTick = 0;
	function activity() {
		var now = Date.now();
		if (now - lastTick < 4000) return; lastTick = now;
		checkAbsence(now);
		ls.s(SEEN, String(now));
	}
	function checkAbsence(now) {
		if (!cfg || !cfg.track || pending()) return;
		var last = parseInt(ls.g(SEEN) || '0', 10);
		if (!last) return;
		var gap = Math.round((now - last) / 1000);
		if (gap >= cfg.minutes * 60) { ls.s(SEEN, String(now)); post('CSAbsenceReport', { away: gap }).catch(function () {}); }
	}

	function init() {
		post('CSPresenceConfig', {}).then(function (r) {
			if (!r || r[0] !== 's') return; cfg = r[1];
			if (!cfg.cs) return;
			$(document).on('click', 'a[href^="tel:"]', onTelClick);
			document.addEventListener('visibilitychange', function () {
				var pp = pending();
				if (document.hidden) { hidden = true; if (pp && !pp.out) { pp.out = Date.now(); ls.s(PEND, JSON.stringify(pp)); } }
				else { hidden = true; if (pp && pp.out && !pp.back) { pp.back = Date.now(); ls.s(PEND, JSON.stringify(pp)); } setTimeout(function () { maybeAsk(); activity(); }, 400); }
			});
			window.addEventListener('pagehide', function () { ls.s(SEEN, String(Date.now())); });
			['mousemove', 'keydown', 'touchstart', 'scroll', 'click'].forEach(function (e) { window.addEventListener(e, activity, { passive: true, capture: true }); });
			checkAbsence(Date.now()); ls.s(SEEN, String(Date.now()));
			setTimeout(maybeAsk, 1500);
		}).catch(function () {});
	}
	window.csCall = { ask: ask };
	if (window.jQuery) $(init); else document.addEventListener('DOMContentLoaded', init);
})();
