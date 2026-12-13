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
	t.page(0).ajax.reload(null, true);
});
});
