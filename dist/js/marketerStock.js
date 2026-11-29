/*
 * لوحة المسوق: قسم "مخزون البيع"
 *  - الافتراضي: مخزن البيع في الفرع الرئيسي
 *  - لو فيه أكتر من مخزن بيع: اختيار "حسب المخزن" أو "حسب خط السير" (والمخزن يتحدد من خط السير)
 */
(function () {
	$(function () {
		if (!$('#mkStock').length || !window.InvMatrix) { return; }
		const esc = (v) => $('<div>').text(v == null ? '' : v).html();
		const api = '../../inc/Api.php';
		if (!$('#mkStyle').length) {
			$('head').append('<style id="mkStyle">' +
				'#mkStock .mk-mode{display:flex;gap:6px;margin-bottom:8px}#mkStock .mk-m{border:1px solid #d9dee4;border-radius:20px;padding:4px 14px;font-size:13px;background:#fff;cursor:pointer}#mkStock .mk-m.on{background:#007bff;color:#fff;border-color:#007bff}' +
				'#mkStock .mk-scroll{height:420px;max-height:60vh;overflow-y:auto;overflow-x:hidden;padding-left:4px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}' +
				'#mkStock .mk-sel{width:100%;border:1px solid #9ec5fe;border-radius:10px;padding:9px 12px;font-weight:700;color:#0056b3;background:#f1f6ff;margin-bottom:6px}#mkStock .mk-hint{font-size:12px;color:#6c757d;margin-bottom:10px;line-height:1.7}' +
				'</style>');
		}
		let store = 0, mode = 'store', S = null, qk = '';
		const inv = window.InvMatrix.create({container: '#mkStockBody', getStore: function () { return store; }, qtyKey: function () { return 'QTY_' + qk; }, extra: function () { return {dash: 1, page: $('#mkStock').data('page')}; }});
		const _load = inv.load; inv.load = function (d) { _load(function () { if (window.__qTotals) { window.__qTotals(); } if (d) { d(); } }); };
		const storeName = (id) => { let n = ''; S.branches.forEach(function (b) { b.stores.forEach(function (s) { if (s.id === id) { n = b.name + ' — ' + s.name; } }); }); return n; };
		const save = () => { try { localStorage.setItem('mkStockSel', JSON.stringify({store: store, mode: mode, zone: $('#mkZoneSel').val() || ''})); } catch (e) {} };
		function setStore(id) {
			store = id; $('#mkStockLabel').text(storeName(id)); save(); inv.load();
			$('#mkHint').html(mode === 'zone' ? 'المخزن المحدد من خط السير: <b>' + esc(storeName(id)) + '</b>' : 'اختر <b>خط السير</b> ليتحدد المخزن تلقائيًا، أو اختر المخزن مباشرة.');
		}
		$.ajax({url: api, type: 'POST', dataType: 'json', data: {CONTROL: 'getInventoryScopes', page: $('#mkStock').data('page')}}).done(function (r) {
			S = r;
			const qm = (S.qty && S.qty.modes) || []; qk = (S.qty && S.qty.default) || '';
			const qTotals = () => { const rows = inv.rows(); qm.forEach(function (x) { let t = 0; rows.forEach(function (r) { t += parseInt(r['QTY_' + x.key]) || 0; }); $('.mk-q[data-q="' + x.key + '"]').html(esc(x.label) + ' <small>(' + t + ')</small>'); }); };
			const qLabel = () => { const m = qm.filter(function (x) { return x.key === qk; })[0]; $('#mkQtyLabel').text(m ? 'الكمية: ' + m.label : ''); };
			try { const sq = localStorage.getItem('mkQty'); if (sq && qm.some(function (x) { return x.key === sq; })) { qk = sq; } } catch (e) {}
			window.__qTotals = qTotals; qLabel();
			if (qm.length > 1) {
				$('#mkQtyMode').html(qm.map(function (x) { return '<button type="button" class="mk-m mk-q' + (x.key === qk ? ' on' : '') + '" data-q="' + x.key + '">' + esc(x.label) + '</button>'; }).join('')).show();
				$(document).on('click', '#mkStock .mk-q', function () { qk = $(this).data('q'); $('.mk-q').removeClass('on'); $(this).addClass('on'); try { localStorage.setItem('mkQty', qk); } catch (e) {} qLabel(); inv.render(); });
			}
			const flat = []; S.branches.forEach(function (b) { b.stores.forEach(function (s) { flat.push({id: s.id, label: b.name + (b.main ? ' (الرئيسي)' : '') + ' — ' + s.name}); }); });
			if (!flat.length) { $('#mkStockLabel').text('لا يوجد مخزن بيع'); $('#mkStockBody').html('<div class="text-center text-muted p-4">لا يوجد مخزن من نوع "بيع مباشر" معرّف.</div>'); return; }
			store = S.default_store;
			let savedSel = {}; try { savedSel = JSON.parse(localStorage.getItem('mkStockSel') || '{}') || {}; } catch (e) {}
			if (flat.length > 1) {
				$('#mkStoreSel').html(flat.map(function (f) { return '<option value="' + f.id + '">' + esc(f.label) + '</option>'; }).join(''));
				$('#mkZoneSel').html(S.zones.map(function (z) { return '<option value="' + z.id + '" data-s="' + z.store_id + '">' + esc(z.name) + ' ← ' + esc(storeName(z.store_id)) + '</option>'; }).join(''));
				if (!S.zones.length) { $('.mk-m[data-m="zone"]').hide(); }
				if (savedSel.store && flat.some(function (f) { return f.id === savedSel.store; })) { store = savedSel.store; }
				mode = savedSel.mode === 'zone' && S.zones.length ? 'zone' : 'store';
				$('#mkStoreSel').val(store);
				if (mode === 'zone' && savedSel.zone) { $('#mkZoneSel').val(savedSel.zone); }
				$('.mk-m[data-m]').removeClass('on').filter('[data-m="' + mode + '"]').addClass('on');
				$('#mkStoreSel').toggle(mode === 'store'); $('#mkZoneSel').toggle(mode === 'zone');
				$('#mkStockCtl').show();
				$(document).on('click', '#mkStock .mk-m[data-m]', function () {
					mode = $(this).data('m'); $('.mk-m[data-m]').removeClass('on'); $(this).addClass('on');
					$('#mkStoreSel').toggle(mode === 'store'); $('#mkZoneSel').toggle(mode === 'zone');
					if (mode === 'zone') { setStore(parseInt($('#mkZoneSel option:selected').data('s'), 10) || store); } else { setStore(parseInt($('#mkStoreSel').val(), 10)); }
				});
				$(document).on('change', '#mkStoreSel', function () { setStore(parseInt(this.value, 10)); });
				$(document).on('change', '#mkZoneSel', function () { setStore(parseInt($(this).find('option:selected').data('s'), 10)); });
				if (mode === 'zone') { store = parseInt($('#mkZoneSel option:selected').data('s'), 10) || store; }
			}
			setStore(store);
		}).fail(function () { $('#mkStockLabel').text('تعذر التحميل'); });
	});
})();
