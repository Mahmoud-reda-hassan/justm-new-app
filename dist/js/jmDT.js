/*==========================================
*	jmDT.js — يبني نفس تصميم قائمة الأوامر لأي DataTable داخل صفحة عليها الكلاس jm-dt:
*	  1) هيدر نيلي: بحث + عدد الصفوف + عدّاد (معروض/الإجمالي/الصفحة) + الأزرار
*	  2) كل صف كارت: هيد متدرّج (أول عمود فيه بيانات = العنوان، والثاني = سطر فرعي) + حقول بعناوينها + أزرار الأكشن أسفل الكارت
*	لا يغيّر أي بيانات ولا أي دالة: ينقل عناصر الداتا تيبل نفسها (بحث/طول/أزرار) ولا يعدّل الأحداث.
*	لجدول عريض (أكثر من 8 أعمدة) أو لإبقائه جدولًا: ضع data-jm-mode="table" على <table>. للكروت إجبارًا: data-jm-mode="cards".
*	data-jm-head="2,3" لتحديد أرقام أعمدة الهيد (تبدأ من 1).
* ==========================================*/
(function () {
	if (window.jmDT) return;
	var $ = null;
	function txt(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }

	function shell(api, $c) {
		if ($c.data('jmShell')) return; $c.data('jmShell', 1);
		var $len = $c.find('.dt-length').first(), $srch = $c.find('.dt-search').first(), $btn = $c.find('.dt-buttons').first();
		var $w = $('<div class="jm-shell"><div class="oj-hd"><div class="oj-row"></div><div class="oj-stats"><div class="oj-tile"><b class="jm-t-shown">0</b><span>معروض</span></div><div class="oj-tile"><b class="jm-t-total">0</b><span>الإجمالي</span></div><div class="oj-tile"><b class="jm-t-page">1/1</b><span>الصفحة</span></div></div><div class="oj-btns"></div></div></div>');
		var $row = $w.find('.oj-row');
		if ($srch.length) {
			var $in = $('<input type="search" class="oj-q" placeholder="ابحث…" autocomplete="off">'), tm = null;
			$in.val(api.search());
			$in.on('input', function () { var v = this.value; clearTimeout(tm); tm = setTimeout(function () { if (api.search() !== v) api.search(v).draw(); }, 350); });
			$row.append($('<div class="oj-search"><i class="fas fa-search oj-mag"></i></div>').append($in));
		}
		if ($len.length) $row.append($('<div class="oj-len"></div>').append($len));
		var fl = null; try { fl = JSON.parse($(api.table().node()).attr('data-jm-flt') || 'null'); } catch (e) {}
		if (fl && fl.length) {
			var $f = $('<div class="oj-flt"></div>'), $tb = $(api.table().node());
			var cur = $tb.attr('data-jm-flt-val') || '';
			($tb.attr('data-jm-flt-noall') ? fl : [['', 'الكل']].concat(fl)).forEach(function (f, i) {
				$('<button type="button" class="oj-chip' + (f[0] === cur ? ' on' : '') + '"></button>').text(f[1]).on('click', function () {
					$f.children().removeClass('on'); $(this).addClass('on'); $tb.attr('data-jm-flt-val', f[0]); api.ajax.reload();
				}).appendTo($f);
			});
			$w.find('.oj-hd').append($f);
		}
		if ($btn.length) $w.find('.oj-btns').append($btn); else $w.find('.oj-btns').remove();
		if (!$row.children().length) $row.remove();
		$c.addClass('jm-shell-on').prepend($w);
	}

	function stats(api, $c) {
		try {
			var i = api.page.info();
			$c.find('.jm-t-shown').text(Math.max(0, i.end - i.start));
			$c.find('.jm-t-total').text(i.recordsDisplay);
			$c.find('.jm-t-page').text((i.pages ? i.page + 1 : 0) + '/' + i.pages);
		} catch (e) {}
	}

	function cards(tbl, api, $c) {
		var $t = $(tbl), mode = $t.attr('data-jm-mode'), ncols = api.columns().count();
		// auto: كروت على الموبايل وجدول على الكمبيوتر
		if (mode === 'auto') { mode = (window.matchMedia && window.matchMedia('(max-width: 767.98px)').matches) ? 'cards' : 'table'; $t.attr('data-jm-eff', mode); } 
		if (mode === 'table' || (mode !== 'cards' && mode !== 'rows' && ncols > 8)) { $t.removeClass('jm-cards'); return; }
		$t.addClass('jm-cards');
		if (mode === 'rows') {
			// سطر واحد لكل سجل (بدون كارت): نكتفي بتحديد خلية الأكشن
			$t.addClass('jm-rows');
			var hh = [], $hh = $c.find('.dt-scroll-head thead th, .dataTables_scrollHead thead th'); if (!$hh.length) $hh = $t.find('thead th');
			$hh.each(function () { hh.push(txt(this)); });
			$t.find('tbody tr').each(function () { $(this).children('td').each(function (i) { this.setAttribute('data-label', hh[i] || ''); if ($(this).find('button,.btn').length) this.classList.add('jm-act'); }); });
			if ($t.attr('data-jm-labels')) {
				// الاسم (عربي وتحته الإنجليزي) + باقي البنود بدجات باسم البند داخل كل بدج
				$t.find('tbody tr').each(function () {
					var $tr = $(this), $td = $tr.children('td'); if ($tr.hasClass('jm-bdone') || $td.length < 4 || $td.first().hasClass('dt-empty')) return;
					$tr.addClass('jm-bdone');
					var ar = txt($td[1]), en = txt($td[2]), esc = function (v) { return $('<div>').text(v).html(); }, bd = '';
					$td.each(function (i) { if (i < 3 || $(this).hasClass('jm-act') || $(this).find('button,.btn').length) return; var v = txt(this); if (v !== '') bd += '<span class="jm-bd"><i>' + esc(hh[i] || '') + '</i><b>' + esc(v) + '</b></span>'; });
					$($td[1]).html('<span class="jm-nm2">' + esc(ar) + '</span>' + (en ? '<small class="jm-en">' + esc(en) + '</small>' : ''));
					$($td[2]).addClass('jm-bds').html(bd);
					$td.each(function (i) { if (i > 2 && !$(this).hasClass('jm-act')) this.classList.add('jm-gone'); });
				});
			}
			return;
		}
		var heads = [], $h = $c.find('.dt-scroll-head thead th, .dataTables_scrollHead thead th');
		if (!$h.length) $h = $t.find('thead th');
		$h.each(function () { heads.push(txt(this).replace(/^<>$/, '')); });
		var want = ($t.attr('data-jm-head') || '').split(',').map(function (x) { return parseInt(x, 10) - 1; }).filter(function (x) { return x >= 0; });
		$t.find('tbody tr').each(function () {
			var $tds = $(this).children('td'); if ($tds.length < 2 || $tds.first().hasClass('dt-empty') || $tds.first().hasClass('dataTables_empty')) return;
			$tds.each(function (i) { this.setAttribute('data-label', heads[i] || ''); this.classList.remove('jm-h', 'jm-t', 'jm-hl', 'jm-act'); });
			var idx = want.slice();
			if (!idx.length) { for (var i = 0; i < $tds.length && idx.length < 2; i++) { if (heads[i] && txt($tds[i]) && !$($tds[i]).find('button,.btn,input').length) idx.push(i); } }
			idx.forEach(function (i, k) { var td = $tds[i]; if (!td) return; td.classList.add('jm-h'); if (k === 0) td.classList.add('jm-t'); if (k === idx.length - 1) td.classList.add('jm-hl'); });
			var $row = $(this);
			$row.children('td').each(function (i) { if (!this.classList.contains('jm-h') && !$(this).find('.jm-step').length && $(this).find('button,.btn,i.fa-edit,i.fa-trash').length) { this.classList.add('jm-act'); if (heads[i]) this.style.setProperty('--jm-lbl', '"' + heads[i].replace(/"/g, '') + '"'); } });
		});
	}

	function run(tbl, settings) {
		try {
			if (!document.body.classList.contains('jm-dt')) return;
			var api = new $.fn.dataTable.Api(settings), $c = $(api.table().container());
			if (document.body.classList.contains('jm-lite')) { if (tbl.getAttribute('data-jm-shell')) { shell(api, $c); stats(api, $c); } if (tbl.getAttribute('data-jm-mode') === 'cards') cards(tbl, api, $c); return; }
			shell(api, $c); stats(api, $c); cards(tbl, api, $c);
		} catch (e) { if (window.console) console.warn('jmDT', e); }
	}
	window.jmDT = { run: run };
	function hook() {
		if (!window.jQuery || !window.jQuery.fn.dataTable) return setTimeout(hook, 40);
		$ = window.jQuery;
		if (window.matchMedia) { var mq = window.matchMedia('(max-width: 767.98px)'), onmq = function () { $('table.dataTable[data-jm-mode="auto"]').each(function () { try { var st = new $.fn.dataTable.Api(this).settings()[0]; if (st) { $(this).removeClass('jm-cards'); run(this, st); } } catch (e) {} }); }; if (mq.addEventListener) mq.addEventListener('change', onmq); }
		$(document).on('preInit.dt init.dt draw.dt', function (e, s) { var t = e.target; if (t && t.tagName === 'TABLE' && s) run(t, s); });
		$('table.dataTable').each(function () { try { var s = new $.fn.dataTable.Api(this).settings()[0]; if (s) run(this, s); } catch (e) {} });
	}
	hook();
})();
