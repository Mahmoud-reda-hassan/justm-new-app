/* ===== قائمة الموردين (Select2) سريعة: تُحمَّل مرة واحدة والبحث داخل المتصفح ===== */
function jmSupplierSelect($el, onReady) {
	var ph = 'اختر المورد';
	function init(list, remote) {
		var cfg = { placeholder: ph, allowClear: true, language: 'ar', width: '100%', dir: 'rtl', minimumResultsForSearch: 0 };
		if (remote) {
			cfg.ajax = { url: urlApi + '?CONTROL=supplierslist', method: 'GET', dataType: 'json', delay: 150, cache: true,
				data: function (p) { return { query: p.term }; },
				processResults: function (d) { return { results: d.map(function (x) { return { id: x.id, text: x.name }; }) }; } };
		} else { cfg.data = list; }
		$el.empty().append('<option></option>').prop('disabled', false).select2(cfg);
		try { var s2 = $el.data('select2'); if (s2) { s2.$container.addClass('jm-s2-ct'); s2.$dropdown.addClass('jm-s2-dd'); } } catch (e) {} /* بدل dropdownCssClass/containerCssClass (غير متوفرة في نسخة select2 4.0 المرفقة) */
		if (onReady && !init.done) { init.done = 1; onReady(); }
	}
	// عرض فوري من نسخة محفوظة بالمتصفح، وتحديثها بالخلفية (بدون انتظار السيرفر)
	var KEY = 'jmSupList', cached = null, fresh = false;
	try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); fresh = !!sessionStorage.getItem(KEY + 'S'); } catch (e) {}
	var conv = function (d) { return (Array.isArray(d) ? d : []).map(function (x) { return { id: x.id, text: x.name }; }); };
	if (cached && cached.length) { init(cached, false); if (fresh) { return; } }
	else { $el.prop('disabled', true).empty().append('<option>جاري تحميل الموردين...</option>'); }
	var req = $.getJSON(urlApi, { CONTROL: 'supplierslist', query: '' });
	req.done(function (d) {
		var list = conv(d);
		try { localStorage.setItem(KEY, JSON.stringify(list)); sessionStorage.setItem(KEY + 'S', '1'); } catch (e) {}
		if (!cached || !cached.length) { init(list, false); return; }
		if (JSON.stringify(list) !== JSON.stringify(cached)) {
			var v = $el.val();
			$el.empty().append('<option></option>').select2('destroy');
			init(list, false);
			if (v) { $el.val(v).trigger('change.select2'); }
		}
	}).fail(function () { if (!cached || !cached.length) { init([], true); } });
}
