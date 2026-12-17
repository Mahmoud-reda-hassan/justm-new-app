/* إتمام الطلب + صفحة التأكيد + التتبّع */
(function () {
	'use strict';
	var $ = function (id) { return document.getElementById(id); };
	var esc = function (v) { var d = document.createElement('div'); d.textContent = v == null ? '' : v; return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
	var money = function (v) { return (Math.round(v * 100) / 100).toLocaleString('en-US') + ' ج'; };
	var post = function (data) {
		var b = new URLSearchParams(data);
		return fetch('api.php', { method: 'POST', body: b, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).then(function (r) { return r.json(); });
	};
	var LS = function (k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };

	/* ===== إتمام الطلب ===== */
	var form = $('coForm');
	if (form) {
		var buy = /[?&]buy=1/.test(location.search), items = [];
		try { items = buy ? JSON.parse(sessionStorage.getItem('jmBuyNow') || '[]') : window.StoreCart.load(); } catch (e) { items = []; }
		var areas = [], city = null, busy = false;
		if (!items.length) { form.style.display = 'none'; $('coEmpty').style.display = 'block'; return; }
		var sub = items.reduce(function (n, i) { return n + i.price * i.qty; }, 0);
		$('coItems').innerHTML = items.map(function (i) {
			return '<div class="ci"><div class="t">' + (i.img ? '<img src="' + esc(i.img) + '" alt="">' : '📦') + '</div><div class="n">' + esc(i.name) + '×' + i.qty + (i.opts ? '<br><small>' + esc(i.opts) + '</small>' : '') + '</div><b>' + money(i.price * i.qty) + '</b></div>';
		}).join('');
		function sum() {
			$('sSub').textContent = money(sub);
			if (city) { $('sShip').textContent = money(city.rate); $('sTot').textContent = money(sub + city.rate); $('sEta').textContent = 'وصول متوقع خلال ' + (city.days || 2) + ' يوم'; }
			else { $('sShip').textContent = 'اختار مدينتك'; $('sTot').textContent = money(sub) + ' + شحن'; $('sEta').textContent = ''; }
		}
		sum();
		var last = LS('jmStoreCust'); if (last) { $('fName').value = last.name || ''; $('fPhone').value = last.phone || ''; $('fAddr').value = last.address || ''; }
		post({ action: 'areas' }).then(function (r) {
			if (!r.ok || !r.areas.length) { $('fGov').innerHTML = '<option value="">الشحن غير متاح حاليًا</option>'; return; }
			areas = r.areas;
			$('fGov').innerHTML = '<option value="">اختار المحافظة</option>' + areas.map(function (g) { return '<option value="' + g.id + '">' + esc(g.name) + '</option>'; }).join('');
			if (last && last.gov) { $('fGov').value = last.gov; fillCity(); if (last.city) { $('fCity').value = last.city; pick(); } }
			if (r.min_order && sub < r.min_order) showErr('أقل قيمة للطلب ' + money(r.min_order) + '.');
		}).catch(function () { showErr('تعذّر تحميل مناطق الشحن. حدّث الصفحة.'); });
		function fillCity() {
			var g = areas.filter(function (x) { return String(x.id) === $('fGov').value; })[0];
			$('fCity').disabled = !g; city = null; sum();
			$('fCity').innerHTML = g ? '<option value="">اختار المدينة / المنطقة</option>' + g.cities.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') : '<option value="">اختار المحافظة الأول</option>';
		}
		function pick() {
			var g = areas.filter(function (x) { return String(x.id) === $('fGov').value; })[0];
			city = g ? g.cities.filter(function (c) { return String(c.id) === $('fCity').value; })[0] || null : null; sum();
		}
		$('fGov').addEventListener('change', fillCity); $('fCity').addEventListener('change', pick);
		function showErr(m, el) { var e = $('coErr'); e.textContent = m; e.style.display = m ? 'block' : 'none'; if (m) { (el || e).scrollIntoView({ behavior: 'smooth', block: 'center' }); if (el) el.focus(); } }
		function bad(el, m) { el.style.borderColor = '#ef4444'; showErr(m, el); return false; }
		form.addEventListener('input', function (e) { if (e.target.classList.contains('fi')) e.target.style.borderColor = ''; });
		form.addEventListener('submit', function (e) {
			e.preventDefault(); if (busy) return; showErr('');
			var name = $('fName').value.trim(), phone = $('fPhone').value.replace(/[^\d٠-٩]/g, ''), addr = $('fAddr').value.trim();
			if (name.length < 3) return bad($('fName'), 'اكتب اسمك بالكامل.');
			if (!/^(\+?20|0020)?0?1[0125]\d{8}$/.test(phone.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }))) return bad($('fPhone'), 'رقم الموبايل غير صحيح (مثال: 01012345678).');
			if (!city) return bad($('fGov').value ? $('fCity') : $('fGov'), 'اختار المحافظة والمدينة.');
			if (addr.length < 8) return bad($('fAddr'), 'اكتب العنوان بالتفصيل (الشارع، رقم المبنى، الدور…).');
			busy = true; var btn = $('coBtn'); btn.disabled = true; btn.textContent = 'جاري تأكيد الطلب…';
			post({ action: 'order', payload: JSON.stringify({ name: name, phone: phone, city_id: city.id, address: addr, note: $('fNote').value, items: items.map(function (i) { return { code: i.code, qty: i.qty }; }) }) })
				.then(function (r) {
					if (r.ok) {
						LS('jmStoreCust', { name: name, phone: phone, address: addr, gov: $('fGov').value, city: $('fCity').value });
						LS('jmStoreLast', { no: r.order_no, phone: phone, total: r.total });
						if (buy) { try { sessionStorage.removeItem('jmBuyNow'); } catch (er) {} } else { window.StoreCart.save([]); }
						location.href = '?p=done'; return;
					}
					busy = false; btn.disabled = false; btn.textContent = 'تأكيد الطلب'; showErr(r.message || 'تعذّر حفظ الطلب.');
				}).catch(function () { busy = false; btn.disabled = false; btn.textContent = 'تأكيد الطلب'; showErr('انقطع الاتصال. اتأكد من النت وحاول تاني (قبل ما تعيد، راجع "تتبّع الطلب" عشان ما يتكررش).'); });
		});
	}

	/* ===== صفحة التأكيد ===== */
	if ($('doneBox')) {
		var l = LS('jmStoreLast');
		if (!l) { location.replace('./'); return; }
		$('dNo').textContent = l.no; $('dTot').textContent = money(l.total);
		$('dTrack').href = '?p=track&no=' + encodeURIComponent(l.no);
	}

	/* ===== التتبّع ===== */
	var tr = $('trForm');
	if (tr) {
		var q = new URLSearchParams(location.search), ll = LS('jmStoreLast');
		$('tNo').value = q.get('no') || (ll && ll.no) || ''; $('tPhone').value = (ll && ll.phone) || '';
		var steps = ['تم استلام الطلب', 'تم تأكيد الطلب', 'جاري التجهيز', 'خرج مع المندوب للتوصيل', 'تم التسليم'];
		var run = function () {
			$('trErr').style.display = 'none'; $('trRes').innerHTML = '';
			post({ action: 'track', phone: $('tPhone').value, order_no: $('tNo').value.trim() }).then(function (r) {
				if (!r.ok) { $('trErr').textContent = r.message; $('trErr').style.display = 'block'; return; }
				var o = r.order, h = '<div class="card"><h3>طلب رقم ' + esc(o.no) + ' <span class="tag ' + (o.bad ? 'r' : 'g') + '" style="float:left">' + esc(o.label) + '</span></h3><div class="tl">';
				steps.forEach(function (s, i) {
					var cls = o.bad ? (i === 0 ? 'd' : 'w') : (i < o.step ? 'd' : i === o.step ? 'c' : 'w');
					h += '<div class="st ' + cls + '"><i>' + (cls === 'd' ? '✓' : cls === 'c' ? '●' : '·') + '</i><b>' + s + '</b>' + (i === 0 ? '<small>' + esc(o.date) + '</small>' : '') + '</div>';
				});
				h += '</div></div><div class="card"><h3>محتويات الطلب</h3>' + o.items.map(function (i) { return '<div class="row"><span>' + esc(i.PRO_NAME) + ' ×' + esc(i.QTY) + '</span><b>' + money((i.PRICE - i.DISCOUNT) * i.QTY) + '</b></div>'; }).join('') +
					'<div class="row"><span>الشحن</span><b>' + money(o.shipping) + '</b></div><div class="row tot"><span>الإجمالي عند الاستلام</span><span>' + money(o.total) + '</span></div></div>';
				$('trRes').innerHTML = h;
			}).catch(function () { $('trErr').textContent = 'انقطع الاتصال، حاول تاني.'; $('trErr').style.display = 'block'; });
		};
		tr.addEventListener('submit', function (e) { e.preventDefault(); run(); });
		if ($('tNo').value && $('tPhone').value) run();
	}
})();
