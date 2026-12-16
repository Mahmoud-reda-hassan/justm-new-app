/* سلة المتجر (في متصفح العميل) + اختيار خيارات المنتج */
(function () {
	'use strict';
	var KEY = 'jmStoreCart_v1';
	function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
	function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} badge(); }
	function count(c) { return c.reduce(function (n, i) { return n + i.qty; }, 0); }
	function badge() { var n = count(load()); document.querySelectorAll('[data-cart-n]').forEach(function (e) { e.textContent = n; e.style.display = n ? '' : 'none'; }); }
	function toast(t) { var e = document.getElementById('toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 1800); }
	function money(v) { v = Math.round(v * 100) / 100; return v.toLocaleString('en-US') + ' ج'; }
	function add(it) {
		var c = load(), f = c.filter(function (x) { return x.code === it.code; })[0];
		var q = (f ? f.qty : 0) + it.qty;
		if (it.avail != null && q > it.avail) { toast('المتاح من هذا الصنف ' + it.avail + ' فقط'); q = it.avail; if (f ? f.qty >= q : q <= 0) return false; }
		if (f) { f.qty = q; f.price = it.price; f.avail = it.avail; } else { it.qty = q; c.push(it); }
		save(c); sheet(it); return true;
	}
	function sheet(it) {
		var n = count(load()), sh = document.getElementById('sheet'), sd = document.getElementById('shade');
		if (!sh) { toast('تمت الإضافة للسلة'); return; }
		sh.innerHTML = '<h4>✓ تمت الإضافة للسلة</h4><p>' + String(it.name).replace(/</g, '&lt;') + (it.opts ? ' · ' + String(it.opts).replace(/</g, '&lt;') : '') + ' — في السلة دلوقتي ' + n + ' قطعة</p><div class="g2"><button class="s1" id="shClose">كمّل تسوّق</button><a class="s2" href="?p=cart">عرض السلة وإتمام الطلب</a></div>';
		sh.classList.add('on'); sd.classList.add('on');
		function close() { sh.classList.remove('on'); sd.classList.remove('on'); }
		document.getElementById('shClose').onclick = close; sd.onclick = close;
	}
	window.StoreCart = { load: load, save: save, add: add, money: money };

	document.addEventListener('click', function (e) {
		var b = e.target.closest('[data-quick]');
		if (b) { e.preventDefault(); add({ code: b.dataset.code, name: b.dataset.name, price: +b.dataset.price, img: b.dataset.img || '', opts: '', qty: 1, avail: +b.dataset.avail }); }
	});

	/* صفحة المنتج: اختيار الخيارات -> الكود */
	var box = document.getElementById('pdata');
	if (box) {
		var P = JSON.parse(box.textContent), sel = {}, qty = 1;
		var groups = {}; P.codes.forEach(function (c) { Object.keys(c.opts).forEach(function (g) { (groups[g] = groups[g] || {})[c.opts[g]] = 1; }); });
		var names = Object.keys(groups);
		function match(s) { return P.codes.filter(function (c) { return names.every(function (g) { return !s[g] || c.opts[g] === s[g]; }); }); }
		function cur() { var m = match(sel); return (names.every(function (g) { return sel[g]; }) || !names.length) ? m[0] : null; }
		function draw() {
			names.forEach(function (g) {
				var h = '';
				Object.keys(groups[g]).forEach(function (v) {
					var t = {}; for (var k in sel) t[k] = sel[k]; t[g] = v;
					var ok = match(t).some(function (c) { return c.avail > 0; });
					h += '<span class="opt' + (sel[g] === v ? ' on' : '') + (ok ? '' : ' x') + '" data-g="' + encodeURIComponent(g) + '" data-v="' + encodeURIComponent(v) + '">' + v.replace(/</g, '&lt;') + '</span>';
				});
				document.getElementById('og-' + names.indexOf(g)).innerHTML = h;
			});
			var c = cur(), btn = document.getElementById('addBtn'), buy = document.getElementById('buyBtn'), pr = document.getElementById('price'), st = document.getElementById('stk');
			if (buy) buy.disabled = !c || c.avail <= 0;
			if (!c) { btn.disabled = true; btn.textContent = 'اختار الخيارات'; st.textContent = ''; var ps = P.codes.map(function (x) { return x.price; }); pr.textContent = money(Math.min.apply(null, ps)); return; }
			pr.textContent = money(c.price);
			if (c.avail <= 0) { btn.disabled = true; btn.textContent = 'غير متوفر حاليًا'; st.textContent = ''; return; }
			if (qty > c.avail) qty = c.avail;
			btn.disabled = false; btn.textContent = 'أضف للسلة · ' + money(c.price * qty);
			st.textContent = c.avail < 6 ? 'باقي ' + c.avail + ' قطع فقط' : '';
			document.getElementById('qv').textContent = qty;
		}
		document.addEventListener('click', function (e) {
			var o = e.target.closest('.opt[data-g]');
			if (o) { var g = decodeURIComponent(o.dataset.g), v = decodeURIComponent(o.dataset.v); sel[g] = sel[g] === v ? undefined : v; draw(); }
			if (e.target.closest('#qm')) { qty = Math.max(1, qty - 1); draw(); }
			if (e.target.closest('#qp')) { var c = cur(); qty = c ? Math.min(c.avail, qty + 1) : qty + 1; draw(); }
			if (e.target.closest('#buyBtn')) {
				var c3 = cur(); if (!c3 || c3.avail <= 0) return;
				try { sessionStorage.setItem('jmBuyNow', JSON.stringify([{ code: c3.code, name: P.name, price: c3.price, img: P.img, opts: names.map(function (g) { return c3.opts[g]; }).join(' · '), qty: qty, avail: c3.avail }])); } catch (er) {}
				location.href = '?p=checkout&buy=1'; return;
			}
			if (e.target.closest('#addBtn')) {
				var c2 = cur(); if (!c2 || c2.avail <= 0) return;
				add({ code: c2.code, name: P.name, price: c2.price, img: P.img, opts: names.map(function (g) { return c2.opts[g]; }).join(' · '), qty: qty, avail: c2.avail });
			}
		});
		if (names.length === 0 && P.codes.length === 1) { /* منتج بكود واحد */ }
		names.forEach(function (g) { var v = Object.keys(groups[g]); if (v.length === 1) sel[g] = v[0]; });
		draw();
	}

	/* صفحة السلة */
	var cb = document.getElementById('cartBox');
	if (cb) {
		var render = function () {
			var c = load(), h = '', tot = 0;
			if (!c.length) { cb.innerHTML = '<div class="empty">السلة فاضية</div>'; document.getElementById('cartSum').style.display = 'none'; return; }
			c.forEach(function (i, ix) {
				tot += i.price * i.qty;
				h += '<div class="ci"><div class="t">' + (i.img ? '<img src="' + i.img.replace(/"/g, '') + '" alt="">' : '📦') + '</div><div class="n">' + i.name.replace(/</g, '&lt;') + (i.opts ? '<br><small>' + i.opts.replace(/</g, '&lt;') + '</small>' : '') + '<br><small>' + money(i.price) + ' للقطعة</small></div>' +
					'<div class="tot2"><span class="qty"><span class="qbtn" data-d="-1" data-i="' + ix + '">−</span><span>' + i.qty + '</span><span class="qbtn" data-d="1" data-i="' + ix + '">+</span></span><b>' + money(i.price * i.qty) + '</b><span class="qbtn" data-rm="' + ix + '" title="حذف">🗑️</span></div></div>';
			});
			cb.innerHTML = h; document.getElementById('cartSum').style.display = ''; document.getElementById('cartTot').textContent = money(tot);
		};
		cb.addEventListener('click', function (e) {
			var c = load(), d = e.target.closest('[data-d]'), r = e.target.closest('[data-rm]');
			if (d) { var it = c[+d.dataset.i]; it.qty = Math.max(1, Math.min(it.avail || 9999, it.qty + (+d.dataset.d))); save(c); render(); }
			if (r) { c.splice(+r.dataset.rm, 1); save(c); render(); }
		});
		render();
	}
	badge();
})();
