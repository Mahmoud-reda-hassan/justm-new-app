/*==========================================
*	jmDT.js — يكتب اسم العمود (data-label) على كل خلية في جداول الصفحات اللي عليها الكلاس jm-dt
*	حتى تظهر بطاقات الموبايل بعناوينها. لا يغيّر أي بيانات ولا أكشن.
* ==========================================*/
(function () {
	if (window.jmDT) return;
	function label(tbl) {
		try {
			var $ = window.jQuery; if (!$ || !document.body.classList.contains('jm-dt')) return;
			var $t = $(tbl), $c = $t.closest('.dt-container, .dataTables_wrapper'), heads = [];
			var $h = $c.find('.dt-scroll-head thead th, .dataTables_scrollHead thead th');
			if (!$h.length) $h = $t.find('thead th');
			$h.each(function () { heads.push($(this).text().replace(/\s+/g, ' ').trim().replace(/^<>$/, '')); });
			$t.find('tbody tr').each(function () {
				$(this).children('td').each(function (i) { if (this.getAttribute('data-label') == null || this.getAttribute('data-jmdt')) { this.setAttribute('data-label', heads[i] || ''); this.setAttribute('data-jmdt', '1'); } });
			});
		} catch (e) {}
	}
	window.jmDT = { label: label };
	function hook() {
		if (!window.jQuery) return setTimeout(hook, 300);
		window.jQuery(document).on('init.dt draw.dt', function (e, s) { var t = e.target; if (t && t.tagName === 'TABLE') label(t); });
	}
	hook();
})();
