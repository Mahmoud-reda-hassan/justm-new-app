/* ===== قائمة الموردين (Select2) سريعة: تُحمَّل مرة واحدة والبحث داخل المتصفح ===== */
function jmSupplierSelect($el, onReady) {
	var ph = 'اختر المورد';
	function init(list, remote) {
		var cfg = { placeholder: ph, allowClear: true, language: 'ar', width: '100%', dir: 'rtl', minimumResultsForSearch: 0, dropdownCssClass: 'jm-s2-dd', containerCssClass: 'jm-s2-ct' };
		if (remote) {
			cfg.ajax = { url: urlApi + '?CONTROL=supplierslist', method: 'GET', dataType: 'json', delay: 150, cache: true,
				data: function (p) { return { query: p.term }; },
				processResults: function (d) { return { results: d.map(function (x) { return { id: x.id, text: x.name }; }) }; } };
		} else { cfg.data = list; }
		$el.empty().append('<option></option>').prop('disabled', false).select2(cfg);
		if (onReady) onReady();
	}
	$el.prop('disabled', true).empty().append('<option>جاري تحميل الموردين...</option>');
	$.getJSON(urlApi, { CONTROL: 'supplierslist', query: '' }).done(function (d) {
		init((Array.isArray(d) ? d : []).map(function (x) { return { id: x.id, text: x.name }; }), false);
	}).fail(function () { init([], true); });
}

