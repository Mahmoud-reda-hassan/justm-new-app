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
		if (onReady && !init.done) { init.done = 1; onReady(); }
	}
	// عرض فوري من نسخة محفوظة بالمتصفح، وتحديثها بالخلفية (بدون انتظار السيرفر)
	var KEY = 'jmSupList', cached = null;
	try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
	var conv = function (d) { return (Array.isArray(d) ? d : []).map(function (x) { return { id: x.id, text: x.name }; }); };
	if (cached && cached.length) { init(cached, false); }
	else { $el.prop('disabled', true).empty().append('<option>جاري تحميل الموردين...</option>'); }
	var req = window.jmSupFetch || $.getJSON(urlApi, { CONTROL: 'supplierslist', query: '' });
	window.jmSupFetch = null;
	req.done(function (d) {
		var list = conv(d);
		try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
		if (!cached || !cached.length) { init(list, false); return; }
		if (JSON.stringify(list) !== JSON.stringify(cached)) {
			var v = $el.val();
			$el.empty().append('<option></option>').select2('destroy');
			init(list, false);
			if (v) { $el.val(v).trigger('change.select2'); }
		}
	}).fail(function () { if (!cached || !cached.length) { init([], true); } });
}
// بدء جلب الموردين عند تحميل الصفحة قبل فتح الشاشة
try { if (typeof urlApi !== 'undefined') { window.jmSupFetch = $.getJSON(urlApi, { CONTROL: 'supplierslist', query: '' }); } } catch (e) {}
