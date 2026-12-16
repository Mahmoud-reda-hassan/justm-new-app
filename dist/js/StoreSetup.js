(function () {
	const url = `../../inc/controller/shipment.control.php`;
	const esc = (v) => $('<div>').text(v == null ? '' : v).html();
	let S = null;
	const ok = (b) => b ? '<span class="text-success">&#10003;</span>' : '<span class="text-danger">&#10007;</span>';
	const call = (data) => new Promise(res => $.post(url, data, res, 'json').fail(xhr => res(['error', 'خطأ', 'انقطع الاتصال (' + (xhr.status || 'بلا رد') + ')', []])));

	function render(d) {
		S = d;
		const items = [
			[true, 'الفرع الرئيسي: ' + esc(d.branch || 'غير محدد'), !!d.branch],
			[true, 'مخزن البيع (تلقائي من الفرع الرئيسي): ' + esc(d.warehouse || 'لا يوجد'), !!d.warehouse],
			[true, d.user ? 'مستخدم المتجر: ' + esc(d.user.name) + ' (رقم ' + d.user.id + ')' + (d.user.main_branch ? '' : ' <b class="text-danger">— مش في الفرع الرئيسي</b>') : (d.user_id_missing ? 'مستخدم المتجر المحفوظ مش موجود' : 'مستخدم المتجر: لم يُنشأ بعد'), !!d.user && d.user.main_branch],
			[true, 'نوع الأمر "متجر إلكتروني": ' + (d.order_type ? esc(d.order_type) : 'غير مضاف (بيتضاف عند التفعيل)'), !!d.order_type],
			[true, 'كتابة ملف الإعدادات: ' + (d.writable ? 'متاحة' : 'غير متاحة (راجع صلاحيات مجلد store)'), d.writable],
			[true, 'حالة المتجر: ' + (d.enabled ? '<b class="text-success">مفعّل</b>' : '<b>مقفول</b>'), d.enabled]
		];
		$('#ss-checks').html(items.map(i => `<li>${ok(i[2])} ${i[1]}</li>`).join(''));
		$('#ss-step1').show(); $('#ss-step2').show();
		$('#ss-create').prop('disabled', !!d.user || !d.branch);
		$('#ss-activate').prop('disabled', !d.user || !d.warehouse || !d.writable || d.enabled).toggle(!d.enabled);
		$('#ss-deactivate').toggle(d.enabled && !!d.can_deactivate); $('#ss-open').toggle(d.enabled);
		if (d.store_name) $('#ss-name').val(d.store_name);
	}
	async function load() {
		const res = await call({CONTROL: 'storeSetupStatus'});
		if (Array.isArray(res) && res[0] === 'success') render(res[3]);
		else $('#ss-checks').text((res && res[2]) || 'تعذر الفحص');
	}
	function result(res, okTitle) {
		if (Array.isArray(res) && res[0] === 'success') { Swal.fire({icon: 'success', title: okTitle || res[2]}); }
		else { Swal.fire({icon: 'error', title: 'خطأ', text: (res && res[2]) || 'فشل'}); }
		return load();
	}
	$('#ss-create').on('click', async function () {
		const r = await Swal.fire({icon: 'question', title: 'إنشاء مستخدم المتجر؟', text: 'هيتضاف مستخدم نظام جديد في الفرع الرئيسي.', showCancelButton: true, confirmButtonText: 'إنشاء', cancelButtonText: 'إلغاء'});
		if (!r.isConfirmed) return;
		const res = await call({CONTROL: 'storeSetupCreateUser', first: $('#ss-first').val(), last: $('#ss-last').val()});
		if (Array.isArray(res) && res[0] === 'success') {
			Swal.fire({icon: 'success', title: res[2], text: 'رقم المستخدم: ' + res[3].user_id + '. كمّل بزر "تفعيل المتجر".'});
			await load();
		} else { Swal.fire({icon: 'error', title: 'خطأ', text: (res && res[2]) || 'فشل'}); }
	});
	$('#ss-activate').on('click', async function () {
		const uid = (S.user && S.user.id) || 0;
		const r = await Swal.fire({icon: 'warning', title: 'تفعيل المتجر؟', text: 'هيتفتح /store للعملاء، وهيتضاف نوع أمر "متجر إلكتروني". هل أخذت نسخة احتياطية؟', showCancelButton: true, confirmButtonText: 'نعم، فعّل', cancelButtonText: 'إلغاء'});
		if (!r.isConfirmed) return;
		Swal.fire({title: 'جارٍ التفعيل...', allowOutsideClick: false, didOpen: () => Swal.showLoading()});
		result(await call({CONTROL: 'storeSetupActivate', user_id: uid, name: $('#ss-name').val()}), 'تم تفعيل المتجر');
	});
	$('#ss-deactivate').on('click', async function () {
		const r = await Swal.fire({icon: 'warning', title: 'إيقاف المتجر؟', text: 'العملاء مش هيقدروا يفتحوه. الأوامر القديمة بتفضل زي ما هي.', showCancelButton: true, confirmButtonText: 'إيقاف', cancelButtonText: 'إلغاء'});
		if (!r.isConfirmed) return;
		result(await call({CONTROL: 'storeSetupDeactivate'}), 'تم إيقاف المتجر');
	});
	load();
})();
