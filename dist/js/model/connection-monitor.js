const responseTimeout = 20000;
const REQUEST_DELAY = 5000;   // طلب fetch بطيء بعد 5 ثواني يشغّل الفحص
const XHR_SLOW_MS = 10000;    // طلب XHR بطيء بعد 10 ثواني يشغّل الفحص
const XHR_ABORT_MS = 120000;  // قطع الطلب بعد دقيقتين (كان 40 ثانية)
const RECHECK_MS = 15000;     // إعادة الفحص وقت المشكلة (كان 5 ثواني)
const HOST_PROBE = '/ping.json'; // ملف ثابت بدون PHP أو قاعدة بيانات
const NET_PROBE = 'https://www.google.com/generate_204';
let pingInProgress = false;
let lastStatus = null;



/**
* دالة لعرض رسالة خطأ اسفل navbar.
* @param {string} title - عنوان الرسالة.
* @param {string} text - نص الرسالة.
* 
*/
const displayError = function (type = 'w', title, text) {
    const $msg = $('#notificationMSG');

    // إزالة الكلاسات القديمة
    $msg.removeClass('bg-warning bg-danger bg-success');

    $msg.find('.notification-icon').removeClass('fa-times fa-check fa-exclamation-triangle');

    // إضافة النوع
    if (type === 'e') {
        $msg.addClass('bg-danger');
        $msg.find('.notification-icon').addClass('fa-times');
    } else if (type === 'w') {
        $msg.addClass('bg-warning');
        $msg.find('.notification-icon').addClass('fa-exclamation-triangle');
    } else if (type === 's') {
        $msg.addClass('bg-success');
        $msg.find('.notification-icon').addClass('fa-check');
    }

    // تحديث النص
    $msg.find('.notification-title').html(title);
    $msg.find('.notification-message').html(text);

    // إذا مش ظاهر بالفعل، نعمل fadeIn
    if (!$msg.is(':visible')) {
        $msg.stop(true, true).fadeIn();
    }
    // نلغي أي fadeOut سابق
    clearTimeout(window.__notifyTimer);

    // نخلي الرسالة تبقى موجودة **ولا تختفي إلا لو تم تغيير الحالة**
    window.__notifyTimer = setTimeout(() => {
        // هنا ممكن نخلي fadeOut اختياري فقط لو type == 's' (success)
        if(type === 's') {
            $msg.fadeOut();
        }
    }, responseTimeout); // أو خلي responseTimeout = كبير جدًا للخطأ
};

if (!window.__networkMonitorInstalled) {
	window.__networkMonitorInstalled = true;

	const originalFetch = window.fetch;   // الفحص نفسه يستعمل الأصلي كي لا يُحسب كطلب بطيء
	let slowPending = 0;                  // عدد الطلبات البطيئة التي ما زالت شغالة
	let recheckTimer = null;

	// يقيس زمن استجابة رابط صغير. null = فشل أو انتهت المهلة
	function probe(url, opts, timeout) {
		return new Promise(function (resolve) {
			const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
			const t0 = performance.now();
			const timer = setTimeout(function () { if (ctl) ctl.abort(); resolve(null); }, timeout);
			originalFetch(url, Object.assign({ cache: 'no-store', signal: ctl ? ctl.signal : undefined }, opts))
				.then(function () { clearTimeout(timer); resolve(performance.now() - t0); })
				.catch(function () { clearTimeout(timer); resolve(null); });
		});
	}

	// القرار: h = زمن ملف الهوست، n = زمن الإنترنت الخارجي (null = فشل)، busy = هل فيه طلبات بطيئة شغالة
	function decide(h, n, busy) {
		if (h === null && n === null) return ['no-internet', 'e', 'لا يوجد إنترنت', 'أنت متصل بالشبكة لكن لا يوجد اتصال بالإنترنت'];
		if (h === null)               return ['server-down', 'w', 'السيرفر غير متاح', 'الإنترنت يعمل لكن لا يمكن الوصول للسيرفر'];
		if (h > 1500 && n !== null && n > 1500) return ['slow-internet', 'w', 'الإنترنت بطيء', 'Ping: ' + Math.round(h) + 'ms'];
		if (h > 1500)                 return ['slow-server', 'w', 'الاتصال بالسيرفر بطيء', 'Ping: ' + Math.round(h) + 'ms'];
		if (busy)                     return ['server-busy', 'w', 'السيرفر مشغول', 'الاتصال سليم لكن السيرفر بيستغرق وقت في الرد على الطلب'];
		return ['good', 's', 'الاتصال مستقر', 'Ping: ' + Math.round(h) + 'ms'];
	}
	window.__netDecide = decide;

	async function checkFullNetworkStatus() {
		if (pingInProgress) return;
		pingInProgress = true;
		try {
			if (!navigator.onLine) {
				lastStatus = 'no-internet';
				displayError('e', 'لا يوجد اتصال', 'تحقق من الاتصال بالانترنت');
			} else {
				const r = await Promise.all([
					probe(HOST_PROBE + '?t=' + Date.now(), {}, 10000),
					probe(NET_PROBE, { mode: 'no-cors' }, 10000)
				]);
				const d = decide(r[0], r[1], slowPending > 0);
				// لا نعرض "مستقر" إلا لو كان فيه مشكلة معروضة قبلها
				if (d[0] !== 'good' || (lastStatus && lastStatus !== 'good')) displayError(d[1], d[2], d[3]);
				lastStatus = d[0];
			}
		} catch (err) {
			console.error('Error in network check:', err);
		} finally {
			pingInProgress = false;
			scheduleRecheck();
		}
	}

	// نكرر الفحص طالما فيه مشكلة أو طلب بطيء شغال
	function scheduleRecheck() {
		clearTimeout(recheckTimer);
		if (lastStatus && lastStatus !== 'good' || slowPending > 0) {
			recheckTimer = setTimeout(checkFullNetworkStatus, RECHECK_MS);
		}
	}

	// عند انتهاء آخر طلب بطيء والشريط ظاهر: فحص سريع لإزالته
	function slowEnded() {
		slowPending = Math.max(0, slowPending - 1);
		if (slowPending === 0 && lastStatus && lastStatus !== 'good') {
			clearTimeout(recheckTimer);
			recheckTimer = setTimeout(checkFullNetworkStatus, 300);
		}
	}

	// ===== fetch =====
	window.fetch = function (...args) {
		let slow = false;
		const timer = setTimeout(function () {
			slow = true; slowPending++;
			checkFullNetworkStatus();
		}, REQUEST_DELAY);
		return originalFetch.apply(this, args).finally(function () {
			clearTimeout(timer);
			if (slow) slowEnded();
		});
	};

	// ===== XMLHttpRequest (jQuery / DataTables) =====
	const originalOpen = XMLHttpRequest.prototype.open;
	XMLHttpRequest.prototype.open = function (method, url, ...rest) {
		this._url = url;
		return originalOpen.apply(this, [method, url, ...rest]);
	};

	const originalSend = XMLHttpRequest.prototype.send;
	XMLHttpRequest.prototype.send = function (...args) {
		const xhr = this;
		let slow = false;
		const slowTimer = setTimeout(function () {
			slow = true; slowPending++;
			checkFullNetworkStatus();
		}, XHR_SLOW_MS);
		const abortTimer = setTimeout(function () {
			xhr.abort();
			console.warn('XHR request aborted due to timeout:', xhr._url);
		}, XHR_ABORT_MS);

		xhr.addEventListener('loadend', function () {
			clearTimeout(slowTimer);
			clearTimeout(abortTimer);
			if (slow) slowEnded();
		});
		return originalSend.apply(this, args);
	};

	window.addEventListener('offline', function () {
		lastStatus = 'no-internet';
		displayError('e', 'لا يوجد اتصال', 'تحقق من الاتصال بالانترنت');
	});
	window.addEventListener('online', function () {
		checkFullNetworkStatus();
	});
}
