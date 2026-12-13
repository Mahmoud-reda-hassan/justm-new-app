// كروت أقسام المراجعة والتأكيد تعمل كفلاتر: تبديل القسم داخل نفس الصفحة بدون إعادة تحميل (وإلا انتقال عادي)
window.addEventListener('load', function () { $(document).on('click', '.jm-exs .jm-ex', function (e) {
	var $a = $(this), n = String($a.data('exid'));
	if (e.ctrlKey || e.metaKey || e.shiftKey || e.which === 2) return;
	if (n === String(Exists)) { e.preventDefault(); return; }
	if (!$.fn.dataTable || !$.fn.dataTable.isDataTable('#tbl')) return;
	var t = $('#tbl').DataTable();
	if (!t.settings()[0].oFeatures.bServerSide) return; // وضع غير الخادم: انتقال عادي
	e.preventDefault();
	Exists = n;
	try { orderlistDir = 'orderlist_ex' + n; } catch (x) {}
	try { vieworderlistPram['ex'] = n; } catch (x) {}
	$('.jm-exs .jm-ex').removeClass('on'); $a.addClass('on');
	var name = $a.find('span').first().text();
	document.title = document.title.replace(/\|[^|]*$/, '| ' + name);
	$('.content-header h5, .breadcrumb-item.active').first().text(name);
	try { history.replaceState(null, '', '?Go=Orderlist&ty=1&ex=' + n); } catch (x) {}
	// تصفير فلاتر القسم السابق حتى لا تبقى مطبقة على القسم الجديد
	try { store_available = 0; } catch (x) {}
	try { if (window.ojFilters) { window.ojFilters.fieldSearch = null; window.ojFilters.prod = null; } } catch (x) {}
	try { $('#tbl thead .column-search, #tbl thead .select-search').val('').trigger('change.select2'); } catch (x) {}
	try { $('.dt-search input, .oj-search input, input[type=search]').val(''); t.search(''); } catch (x) {}
	t.page(0).ajax.reload(null, true);
});

	// تحريك الشريط بالماوس: عجلة الماوس أفقياً + السحب بالضغط المستمر (لا يعطل الضغط العادي على الكارت)
	var $st = $('.jm-exs'), el = $st[0];
	if (el) {
		el.addEventListener('wheel', function (ev) {
			if (el.scrollWidth <= el.clientWidth) return;
			if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { el.scrollLeft += ev.deltaY * (getComputedStyle(el).direction === 'rtl' ? -1 : 1); ev.preventDefault(); }
		}, { passive: false });
		var down = false, moved = false, sx = 0, sl = 0;
		$st.on('mousedown', function (ev) { if (ev.which !== 1) return; down = true; moved = false; sx = ev.pageX; sl = el.scrollLeft; });
		$(document).on('mousemove', function (ev) {
			if (!down) return;
			var dx = ev.pageX - sx;
			if (Math.abs(dx) > 5) { moved = true; $st.addClass('drag'); }
			if (moved) { el.scrollLeft = sl - dx; }
		}).on('mouseup', function () { down = false; setTimeout(function () { $st.removeClass('drag'); }, 0); });
		el.addEventListener('click', function (ev) { if (moved) { ev.preventDefault(); ev.stopImmediatePropagation(); moved = false; } }, true);
	}
});
