/* تحسينات سهولة الاستخدام لشاشة إذن الإضافة (عرض وتنقّل فقط — لا تغيّر الحفظ ولا أسماء الحقول) */
(function () {
	'use strict';
	if (window.__saUX) return; window.__saUX = true;
	var $ = window.jQuery; if (!$) return;

	function init() {
		var $box = $('#addnewstock > .container');
		if (!$box.length || $box.data('jmUx')) return false;
		$box.data('jmUx', 1);

		// 1) المورد هو الحقل المطلوب الوحيد؛ المرجع والملاحظات مطويّة تحت "تفاصيل إضافية"
		$('label[for="suppliers"]').html('اختيار المورد <span style="color:#dc2626">*</span>');
		var $row = $box.children('.row').first();
		var $more = $row.find('#reference').closest('.form-group').add($row.find('#textbox').closest('.col-md-6')).addClass('jm-more-f');
		var $btn = $('<button type="button" id="jmMoreBtn" class="jm-more-btn"><i class="fas fa-plus"></i> تفاصيل إضافية (اختياري): رقم مرجعي وملاحظات</button>');
		$box.append($('<div class="px-3 pb-1"></div>').append($btn));
		$more.hide();
		$btn.on('click', function () {
			var open = $more.first().is(':visible');
			$more.toggle(!open);
			$btn.find('i').attr('class', open ? 'fas fa-plus' : 'fas fa-minus');
		});

		// 2) حالة فاضية واضحة قبل إضافة أي صنف
		var $empty = $('<div id="jmAddEmpty" class="jm-add-empty"><i class="fas fa-boxes"></i><b>لسه ما أضفتش أصناف</b><span>اضغط "اختيار المنتج" فوق، اختار المنتج وحدد باركوداته، وبعدين اكتب الكمية لكل صنف.</span></div>');
		$('#jmAddBar').after($empty);
		return true;
	}

	function isDT() { return !!($.fn.dataTable && $.fn.dataTable.isDataTable && $.fn.dataTable.isDataTable('#dtbl')); }
	/* لا نستدعي DataTable() على جدول لم يُهيَّأ بعد: ذلك يهيّئه بإعدادات افتراضية فيفشل التهيئة الأصلية (Cannot reinitialise) */
	function rowsCount() { try { return isDT() ? $('#dtbl').DataTable().rows().count() : 0; } catch (e) { return 0; } }
	var last = 0;
	function onDraw() {
		var n = rowsCount();
		$('#jmAddEmpty').toggle(n === 0);
		// بعد إضافة أصناف جديدة: ركّز على أول كمية فاضية
		if (n > last) {
			setTimeout(function () {
				var $q = $('#dtbl .jm-q').filter(function () { return !this.value; }).first();
				if ($q.length && !$('.jm-pv').length) { $q.trigger('focus'); }
			}, 200);
		}
		last = n;
	}

	// Enter في خانة الكمية ينقل للكمية التالية
	$(document).on('keydown', '#dtbl .jm-q, #dtbl .jm-pr', function (e) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		var $all = $('#dtbl .jm-q'), i = $all.index($(this).hasClass('jm-q') ? this : $(this).closest('tr').find('.jm-q')[0]);
		var $next = $all.eq(i + 1);
		if ($next.length) $next.trigger('focus').trigger('select'); else $(this).trigger('blur');
	});
	// تحديد المحتوى عند التركيز لسهولة الكتابة فوق القيمة
	$(document).on('focus', '#dtbl .jm-in', function () { var el = this; setTimeout(function () { try { el.select(); } catch (e) {} }, 0); });

	// قبل الحفظ: لوّن الأصناف الناقصة وانتقل لأول واحد (بدون منع الحفظ — المنطق الأصلي هو اللي يقرر)
	$(document).on('click', '#btnSaveAddStock', function () {
		var $bad = $('#dtbl .jm-q').filter(function () { return !(parseInt(this.value, 10) > 0); }).closest('tr');
		$('#dtbl tbody tr').removeClass('jm-r-short'); $bad.addClass('jm-r-short');
		if ($bad.length) { var el = $bad.first()[0]; if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); $bad.first().find('.jm-q').trigger('focus'); }
		else if (!$('#suppliers').val()) { var s = document.getElementById('suppliers'); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
	});

	var t = setInterval(function () {
		if (!isDT()) { return; }
		if (init()) {
			try { $('#dtbl').on('draw.dt', onDraw); } catch (e) {}
			onDraw();
			clearInterval(t);
		}
	}, 300);
})();
