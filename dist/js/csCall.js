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
		s.textContent = '.csc{direction:rtl;text-align:right}.csc .sub{color:#64748b;font-size:13px;margin-bottom:10px}.csc h6{font-size:12px;color:#64748b;margin:10px 0 6px;font-weight:700}' +
			'.csg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cst{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:92px;border:0;border-radius:16px;color:#fff;font-family:inherit;font-weight:800;font-size:14px;padding:10px 6px;cursor:pointer;box-shadow:0 3px 8px rgba(15,23,42,.18)}.cst i{font-size:28px}.cst:active{transform:scale(.97)}.cst:disabled{opacity:.55}' +
			'.cst.g{background:#16a34a}.cst.a{background:#f59e0b}.cst.o{background:#f97316}.cst.r{background:#dc2626}.cst.b{background:#2563eb}.cst.k{background:#64748b}.cst.s{background:#0891b2}.cst.v{background:#7c3aed}' +
			'.csm{background:#ecfeff;border:1px solid #a5f3fc;border-radius:14px;padding:10px;margin-top:10px}.csm .row2{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.csm .ch{border:1px solid #67e8f9;background:#fff;color:#155e75;border-radius:99px;padding:6px 12px;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer}.csm .ch.on{background:#0891b2;color:#fff;border-color:#0891b2}.csm input{width:80px;border:1px solid #67e8f9;border-radius:10px;padding:5px;text-align:center;font-family:inherit}' +
			'#csw{position:fixed;z-index:9999;font-family:inherit;direction:rtl}' +
			'#csw .tab{position:fixed;top:210px;left:0;display:flex;flex-direction:column;align-items:center;gap:4px;background:#16a34a;color:#fff;border-radius:0 14px 14px 0;padding:10px 8px;box-shadow:3px 4px 12px rgba(15,23,42,.3);cursor:pointer;animation:cswp 1.6s infinite}#csw .tab i{font-size:20px}#csw .tab b{font-size:11px;font-variant-numeric:tabular-nums;direction:ltr}' +
			'#csw .panel{position:fixed;top:66px;left:10px;right:10px;background:#fff;border-radius:18px;box-shadow:0 10px 28px rgba(15,23,42,.35);overflow:hidden;display:none}#csw.open .panel{display:block}#csw.open .tab{display:none}' +
			'#csw .hd{background:#16a34a;color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center}#csw .hd .t{font-size:26px;font-weight:800;font-variant-numeric:tabular-nums;direction:ltr}#csw .hd .x{background:rgba(255,255,255,.2);border:0;color:#fff;border-radius:50%;width:32px;height:32px;font-size:16px}' +
			'#csw .bd{padding:12px 14px;color:#0f172a}#csw .bd .n{font-size:18px;font-weight:800}#csw .bd .o{font-size:13px;color:#64748b;margin:2px 0 12px}#csw .bd button.end{width:100%;background:#dc2626;color:#fff;border:0;border-radius:14px;padding:13px;font-family:inherit;font-weight:800;font-size:16px}' +
			'@keyframes cswp{0%,100%{box-shadow:3px 4px 12px rgba(15,23,42,.3)}50%{box-shadow:3px 4px 18px rgba(22,163,74,.9)}}';
		document.head.appendChild(s);
	}
	/* عدّاد المكالمة (مثل شاشة المندوب): يبدأ عند الرجوع للتطبيق، وزر "إنهاء المكالمة" يفتح اختيار القرار */
	function toast(t) {
		css(); $('#cstoast').remove();
		var $t = $('<div id="cstoast"></div>').text(t).css({ position: 'fixed', bottom: '90px', left: '12px', right: '12px', zIndex: 9999, background: '#0f172a', color: '#fff', borderRadius: '12px', padding: '10px 12px', fontSize: '13px', textAlign: 'center', direction: 'rtl', opacity: .94 }).appendTo(document.body);
		setTimeout(function () { $t.fadeOut(400, function () { $t.remove(); }); }, 2500);
	}
	var wTimer = null;
	function removeWidget() { clearInterval(wTimer); wTimer = null; $('#csw').remove(); }
	function showWidget() {
		var p = pending(); if (!p || document.getElementById('csw')) return;
		css();
		var $w = $('<div id="csw"><div class="tab" title="مكالمة جارية"><i class="fas fa-phone-volume"></i><b>00:00</b></div>' +
			'<div class="panel"><div class="hd"><div><div style="font-size:12px;opacity:.95"><i class="fas fa-phone-volume"></i> مكالمة جارية</div><div class="t">00:00</div></div><button type="button" class="x" aria-label="طي"><i class="fas fa-chevron-up"></i></button></div>' +
			'<div class="bd"><div class="n"></div><div class="o"></div><button type="button" class="end"><i class="fas fa-phone-slash"></i> إنهاء المكالمة</button></div></div></div>').appendTo(document.body);
		$w.find('.n').text(p.nm || 'العميل'); $w.find('.o').text(p.so ? 'أمر #' + p.so : '');
		var tick = function () { var q = pending(); if (!q) { removeWidget(); return; } var t0 = q.back || q.t || Date.now(), sec = Math.max(0, Math.round((Date.now() - t0) / 1000)), m = Math.floor(sec / 60), r = sec % 60, tx = (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; $w.find('.t,.tab b').text(tx); };
		tick(); wTimer = setInterval(tick, 1000);
		$w.find('.tab').on('click', function () { $w.addClass('open'); });
		$w.find('.x').on('click', function () { $w.removeClass('open'); });
		$w.find('.end').on('click', function () { removeWidget(); ask(); });
		if (!ls.g('csTabIntro_v1')) { ls.s('csTabIntro_v1', '1'); toast('اللسان الأخضر على الجانب: اضغط عليه لفتح المكالمة وإنهائها'); }
	}
	function finish(p, result, note, snooze, sec, mins) {
		return post('CSCallLog', { oid: p.oid, result: result || '', sec: sec, note: note || '', snooze: snooze ? 1 : '', mins: mins || '' }).then(function (r) {
			ls.d(PEND); ls.s(SEEN, String(Date.now()));
			if (!r || r[0] !== 's') { if (window.Swal) Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر تسجيل المكالمة', confirmButtonText: 'حسنًا' }); return false; }
			return true;
		});
	}
	function closeOrderView() { try { if ($('.DOV').is(':visible')) $('#btnback').trigger('click'); } catch (e) {} } // بعد التحويل/الإخفاء: الرجوع للقائمة لو شاشة عرض الأمر مفتوحة
	function afterSnooze(oid, mins) {
		try { if (typeof removeOrderFromTable === 'function') removeOrderFromTable(oid); if (typeof removeOrderFromMemory === 'function') removeOrderFromMemory(oid); } catch (e) {}
		clearTimeout(window.__csSnoozeT);
		window.__csSnoozeT = setTimeout(function () { try { if (typeof fetchOrders === 'function' && typeof Exists !== 'undefined') fetchOrders(); } catch (e) {} }, ((mins > 0 ? mins : (cfg && cfg.snooze) || 15)) * 60000 + 5000);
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
		var ICON = { 7: ['g', 'fa-check-circle'], 2: ['a', 'fa-calendar-plus'], 4: ['o', 'fa-phone-slash'], 5: ['r', 'fa-xmark'], 13: ['r', 'fa-user-slash'], 3: ['k', 'fa-box-open'], 1: ['b', 'fa-rotate-left'] };
		var mins = (cfg && cfg.snooze) || 15, maxM = (cfg && cfg.snoozeMax) || 720;
		var h = '<div class="csc"><div class="sub">اختر ما حدث بعد المكالمة. لا يمكن إغلاق هذه النافذة بدون اختيار.</div>' +
			(intro ? '<div class="sub" style="background:#eef2ff;border-radius:10px;padding:8px 10px;color:#3730a3">جديد: اضغط "إنهاء المكالمة" بعد ما تخلص، واختر القرار. ما تختاره يُسجَّل باسمك مع مدة المكالمة، وخيار الإخفاء يُرجع الأمر بعد المدة التي تحددها بلون مميز.</div>' : '');
		h += '<div class="csg">';
		tg.forEach(function (t) { var ic = ICON[t.id] || ['v', 'fa-arrow-left']; h += '<button type="button" class="cst ' + ic[0] + '" data-k="t" data-id="' + (t.id | 0) + '"><i class="fas ' + ic[1] + '"></i>' + esc(t.name) + '</button>'; });
		h += '<button type="button" class="cst s" data-k="sn"><i class="fas fa-clock"></i><span>إخفاء الأمر <b id="csmv">' + mins + '</b> د</span></button>' +
			'<button type="button" class="cst k" data-k="sk"><i class="fas fa-phone-slash"></i>لم يتم الاتصال</button></div>' +
			'<div class="csm"><div style="font-size:12px;color:#155e75;font-weight:700">مدة الإخفاء ثم يرجع الأمر بلون مميز:</div><div class="row2">' +
			[5, 15, 30, 60, 180].map(function (m) { return '<button type="button" class="ch' + (m === mins ? ' on' : '') + '" data-k="m" data-m="' + m + '">' + (m === 60 ? 'ساعة' : m > 60 ? (m / 60) + ' ساعات' : m + ' د') + '</button>'; }).join('') +
			'<button type="button" class="ch" data-k="mo">أخرى</button><input type="number" id="csmo" min="1" max="' + maxM + '" placeholder="دقائق" style="display:none"></div></div>' +
			(tg.length ? '' : '<div class="sub" style="margin-top:6px">لتحويل الأمر افتحه من قائمة التأكيد.</div>') + '</div>';
		Swal.fire({
			title: '📞 ما نتيجة المكالمة؟' + (p.so ? ' <small style="font-size:13px;color:#64748b">أمر #' + esc(p.so) + '</small>' : ''), html: h, showConfirmButton: false, allowOutsideClick: false, allowEscapeKey: false,
			didOpen: function () {
				var $p = $(Swal.getHtmlContainer());
				var setM = function (m) { m = Math.max(1, Math.min(maxM, parseInt(m, 10) || 0)); if (m < 1) return; mins = m; $p.find('#csmv').text(m); };
				$p.on('input change', '#csmo', function () { setM($(this).val()); $p.find('.ch').removeClass('on'); $p.find('[data-k=mo]').addClass('on'); });
				$p.on('click', 'button', function () {
					var k = $(this).data('k');
					if (k === 'm') { setM($(this).data('m')); $p.find('.ch').removeClass('on'); $(this).addClass('on'); $p.find('#csmo').hide(); return; }
					if (k === 'mo') { $p.find('.ch').removeClass('on'); $(this).addClass('on'); $p.find('#csmo').show().focus(); return; }
					var btn = $p.find('button').prop('disabled', true);
					if (k === 'sn') finish(p, 'call_later', 'إعادة محاولة ' + mins + ' د', true, sec, mins).then(function (ok) { asking = false; if (ok) { Swal.close(); afterSnooze(p.oid, mins); closeOrderView(); } else btn.prop('disabled', false); });
					else if (k === 'sk') finish(p, '', 'لم يتم الاتصال', false, 0).then(function (ok) { asking = false; if (ok) Swal.close(); else btn.prop('disabled', false); });
					else {
						var id = $(this).data('id'), t = tg.filter(function (x) { return x.id == id; })[0];
						var r = null; try { r = transfer(p, t); } catch (e) { r = null; }
						var okT = r && r[0] !== 'error' && r[0] !== 'warning';
						finish(p, RES[id] || '', 'تحويل إلى ' + t.name + (okT ? '' : ' (لم يتم التحويل)'), false, sec).then(function (ok) {
							asking = false; btn.prop('disabled', false);
							if (!ok) return;
							if (okT) { Swal.close(); closeOrderView(); try { if (typeof updateOrders === 'function') updateOrders(true); } catch (e) {} }
							else Swal.fire({ icon: 'warning', title: 'لم يتم التحويل', text: (r && r[1]) || 'راجع شروط التحويل من الأمر نفسه', confirmButtonText: 'حسنًا' });
						});
					}
				});
			}
		});
	}
	function onTelClick() {
		if (!cfg || !cfg.cs) return;
		var oid = parseInt($(this).attr('data-oid'), 10);
		if (!(oid > 0)) { var m = /^row-(\d+)$/.exec($(this).closest('tr[id^="row-"]').attr('id') || ''); oid = m ? parseInt(m[1], 10) : 0; } // احتياطي: رقم الأمر من صف القائمة
		if (!(oid > 0)) return;
		var so = '', nm = ''; try { if (typeof odata !== 'undefined' && odata[oid]) { so = odata[oid].subOid || ''; nm = odata[oid].CLIENT_NAME || ''; } } catch (e) {}
		ls.s(PEND, JSON.stringify({ oid: oid, so: so, nm: nm, t: Date.now() }));
		toast('تم تسجيل بداية المكالمة — بعد ما ترجع اضغط "إنهاء المكالمة"');
		removeWidget(); hidden = false; clearTimeout(fallbackT);
		fallbackT = setTimeout(function () { var q = pending(); if (q && q.oid === oid) showWidget(); }, 1500); // اللسان يظهر فورًا بعد الضغط (لا نعتمد على حدث الرجوع فقط، فبعض الهواتف لا تطلقه) // الكمبيوتر: لا ينتقل لتطبيق آخر غالبًا
	}
	function maybeAsk() { var p = pending(); if (p && cfg && cfg.cs && Date.now() - p.t > 3000) showWidget(); }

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
			document.addEventListener('click', function (e) {
				// زر "تحويل" أثناء مكالمة جارية لنفس الأمر: يفتح اختيار القرار ويُنهي المكالمة بدل شاشة التحويل العادية
				var tb = e.target && e.target.closest ? e.target.closest('#btnOservice') : null;
				if (tb && !tb.classList.contains('disble')) {
					var pp = pending(), bo = parseInt(tb.getAttribute('data-id'), 10);
					if (pp && bo > 0 && pp.oid === bo && !asking) { e.preventDefault(); e.stopPropagation(); removeWidget(); ask(); return; }
				}
			}, true);
			document.addEventListener('click', function (e) { var a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"]') : null; if (a) onTelClick.call(a); }, true); // مرحلة الالتقاط: لا يمنعها أي معالج آخر
			document.addEventListener('visibilitychange', function () {
				var pp = pending();
				if (document.hidden) { hidden = true; if (pp && !pp.out) { pp.out = Date.now(); ls.s(PEND, JSON.stringify(pp)); } }
				else { hidden = true; if (pp && pp.out && !pp.back) { pp.back = Date.now(); ls.s(PEND, JSON.stringify(pp)); } setTimeout(function () { maybeAsk(); activity(); }, 400); }
			});
			window.addEventListener('pagehide', function () { ls.s(SEEN, String(Date.now())); });
			window.addEventListener('pageshow', function () { setTimeout(maybeAsk, 400); });
			window.addEventListener('focus', function () { setTimeout(maybeAsk, 400); });
			['mousemove', 'keydown', 'touchstart', 'scroll', 'click'].forEach(function (e) { window.addEventListener(e, activity, { passive: true, capture: true }); });
			checkAbsence(Date.now()); ls.s(SEEN, String(Date.now()));
			setTimeout(maybeAsk, 1500);
		}).catch(function () {});
	}
	window.csCall = { ask: ask };
	if (window.jQuery) $(init); else document.addEventListener('DOMContentLoaded', init);
})();
