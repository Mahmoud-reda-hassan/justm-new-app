/*==========================================
*	علامة التحميل الموحّدة ثلاثية الأبعاد (Just-M)
*	- jmLoader.show('نص') / jmLoader.hide() / jmLoader.preview()
*	- اسم الشركة من window.JM_CO (يضعه navbar.php من الجلسة)
*	- WebGL (three.js يُحمَّل عند أول استخدام) وإن تعذّر أو كان الجهاز ضعيفًا: بطاقة CSS خفيفة
*	- معاينة: أضف ?jmload=1 لأي رابط (تظهر 8 ثوانٍ، والنقر يغلقها)
*	- تربط نفسها تلقائيًا بطبقة "جارى حفظ امر البيع" (.orderOv)
* ==========================================*/
(function () {
	if (window.jmLoader) return;
	var CO = String(window.JM_CO || 'Just-M');
	var NAME3D = /^[\x20-\x7E]+$/.test(CO) ? CO : 'Just-M';
	var weak = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
	var forceCss = /[?&]jmcss=1/.test(location.search);
	var root = null, host = null, txt = null, cap = null, shown = false, state = 'idle', G = null, raf = 0, keys = {};

	var css = '#jm3d{position:fixed;inset:0;z-index:10050;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(241,245,249,.5);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);direction:rtl;-webkit-tap-highlight-color:transparent}' +
		'#jm3d::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(79,70,229,.72),rgba(124,58,237,.72));opacity:0;transition:opacity .9s ease;pointer-events:none}#jm3d.jm-boot::before{opacity:1}#jm3d>*{position:relative}#jm3d .jmtx,#jm3d .jmcap{transition:color .9s ease}#jm3d.jm-boot .jmtx{color:#fff}#jm3d.jm-boot .jmcap{color:#e0e7ff}#jm3d.jm-boot .jmbar{background:rgba(255,255,255,.28)}' +
		'#jm3d .jmst{position:relative;width:min(340px,92vw);height:240px}' +
		'#jm3d canvas{position:absolute;left:0;top:0;width:100%!important;height:100%!important}' +
		'#jm3d .jmtx{margin-top:6px;color:#312e81;font:600 15px/1.5 system-ui,sans-serif;text-align:center;padding:0 16px}' +
		'#jm3d .jmcap{color:#4f46e5;font:13px system-ui,sans-serif;margin-top:2px}' +
		'#jm3d .jmbar{width:120px;height:4px;border-radius:2px;background:rgba(99,102,241,.2);overflow:hidden;margin-top:12px}' +
		'#jm3d .jmbar span{display:block;height:100%;width:40%;border-radius:2px;background:linear-gradient(90deg,#6366f1,#22d3ee);animation:jmbm 1.3s ease-in-out infinite}' +
		'@keyframes jmbm{from{transform:translateX(-100%)}to{transform:translateX(260%)}}' +
		'#jm3d .jmcard{position:absolute;left:50%;top:50%;width:230px;height:92px;margin:-46px -115px;border-radius:20px;overflow:hidden;padding:2px;box-shadow:0 20px 40px rgba(0,0,0,.5),0 0 30px rgba(99,102,241,.4);animation:jmtl 5s ease-in-out infinite;perspective:600px}' +
		'#jm3d .jmcard::before{content:"";position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px;background:conic-gradient(from 0deg,transparent 0 55%,#22d3ee 70%,#a78bfa 85%,#6366f1 95%,transparent 100%);animation:jmsp 2.2s linear infinite}' +
		'#jm3d .jmin{position:relative;height:100%;border-radius:18px;background:linear-gradient(145deg,#1e1b4b,#0f172a);display:flex;align-items:center;justify-content:center;overflow:hidden}' +
		'#jm3d .jmin b{font:800 28px/1 system-ui,sans-serif;direction:ltr;letter-spacing:1px;background:linear-gradient(135deg,#c7d2fe,#fff 45%,#a78bfa);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}' +
		'@keyframes jmsp{to{transform:rotate(360deg)}}@keyframes jmtl{0%,100%{transform:rotateX(12deg) rotateY(-16deg)}50%{transform:rotateX(-8deg) rotateY(16deg)}}' +
		'.orderOv{background:transparent!important}.orderOv>*{visibility:hidden}' +
		'#appBusy{background:transparent!important}#appBusy .ab-box{display:none!important}' +
		'.overlay{background:transparent!important}.jm-gen{visibility:hidden!important}div.dt-processing,div.dataTables_processing{background:transparent!important;border:0!important;box-shadow:none!important;opacity:0!important;pointer-events:none!important}#ovarlay{background:transparent!important}#ovarlay>*{visibility:hidden}#overlay2{background:transparent!important}#overlay2 .spinner{display:none!important}.table-overlay1{background:transparent!important}.table-overlay1>*{visibility:hidden}' +
		'.swal2-popup.swal2-loading,.swal2-popup.jm-ld{opacity:0!important}';

	/* مؤشرات التحميل الصغيرة (fa-spin / spinner-border / spinner-grow / مؤشر SweetAlert) تتحوّل كلها إلى بلاطة متدرجة تدور بعمق ثلاثي الأبعاد.
	   حجمها يتبع حجم المؤشر الأصلي (em)، ولا يُحذف أي عنصر ولا تتغير أي دالة. */
	var small = '@keyframes jmswing{0%,100%{transform:perspective(220px) rotateY(-34deg)}50%{transform:perspective(220px) rotateY(34deg)}}' +
		'.fa-spin,.fa-pulse{display:inline-block;animation:jmswing 1.6s ease-in-out infinite!important;font-family:system-ui,"Segoe UI",Tahoma,sans-serif!important;font-weight:800!important;font-style:normal;line-height:1;white-space:nowrap}' +
		'.fa-spin::before,.fa-pulse::before,.spinner-border::before,.spinner-grow::before{content:var(--jm-co,"M")!important;display:inline-block;font-family:inherit;font-weight:800;letter-spacing:.5px;background:linear-gradient(180deg,#c7d2fe 0%,#6366f1 55%,#4338ca 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 1px 0 #3730a3) drop-shadow(0 2px 0 #312e81) drop-shadow(0 3px 3px rgba(0,0,0,.28))}' +
		'.fa-spin::before,.fa-pulse::before{font-size:.8em}' +
		'.spinner-border,.spinner-grow{display:inline-block;width:auto!important;height:auto!important;border:0!important;background:none!important;box-shadow:none!important;opacity:1!important;font:800 1.15rem/1 system-ui,"Segoe UI",Tahoma,sans-serif;animation:jmswing 1.6s ease-in-out infinite!important;white-space:nowrap}' +
		'.spinner-border-sm,.spinner-grow-sm{font-size:.8rem}' +
		'.swal2-loader{width:2.2em!important;height:2.2em!important;border:0!important;border-radius:28%!important;background:linear-gradient(135deg,#6366f1,#7c3aed)!important;animation:jmswing 1.6s ease-in-out infinite!important}' +
		'@media (prefers-reduced-motion:reduce){.fa-spin,.fa-pulse,.spinner-border,.spinner-grow,.swal2-loader{animation:none!important}}';
	(function () {
		var sh = CO.length > 12 ? CO.split(/\s+/)[0] : CO;
		var st = document.createElement('style'); st.id = 'jm-spin-css';
		st.textContent = ':root{--jm-co:' + JSON.stringify(sh) + '}' + small;
		(document.head || document.documentElement).appendChild(st);
	})();

	var baseSt = null;
	function injectBase() { if (baseSt) return; baseSt = document.createElement('style'); baseSt.id = 'jm-base-css'; baseSt.textContent = css; (document.head || document.documentElement).appendChild(baseSt); }
	injectBase();

	function build() {
		if (root) return;
		root = document.createElement('div'); root.id = 'jm3d';
		root.innerHTML = '<div class="jmst"></div><div class="jmtx"></div><div class="jmcap"></div><div class="jmbar"><span></span></div>';
		document.body.appendChild(root);
		host = root.querySelector('.jmst'); txt = root.querySelector('.jmtx'); cap = root.querySelector('.jmcap');
		if (NAME3D !== CO) cap.textContent = CO;
		root.addEventListener('click', function () { if (root.getAttribute('data-prev')) { keys = {}; api.hide('prev'); } });
	}

	function cssFallback() {
		if (state === 'css' || state === 'gl') return;
		state = 'css';
		host.innerHTML = '<div class="jmcard"><div class="jmin"><b></b></div></div>';
		host.querySelector('b').textContent = NAME3D;
	}

	function loadScript(src, ok, bad) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }

	function failGL() { state = 'idle'; cssFallback(); state = 'css'; }

	function startGL() {
		if (state !== 'idle') return;
		state = 'loading'; cssFallback(); state = 'loading';
		if (weak || forceCss) { state = 'css'; return; }
		var go = function () {
			try {
				var T = window.THREE, W = host.clientWidth || 320, H = 240;
				var r = new T.WebGLRenderer({ antialias: true, alpha: true });
				r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setSize(W, H, false);
				r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2; r.outputEncoding = T.sRGBEncoding;
				var cam = new T.PerspectiveCamera(40, W / H, .1, 100); cam.position.set(0, .2, W < 420 ? 10.2 : 8.4);
				var es = new T.Scene(); es.background = new T.Color(0x1a1650);
				var pan = function (c, x, y, z, w, h, ry, rx) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry || 0; m.rotation.x = rx || 0; es.add(m); };
				pan(0xffffff, 0, 6, 0, 10, 10, 0, Math.PI / 2); pan(0x22d3ee, -6, 1, 2, 6, 5, Math.PI / 2); pan(0xa78bfa, 6, 1, -2, 6, 5, Math.PI / 2); pan(0xc7d2fe, 0, 0, -6, 12, 6, 0); pan(0x6366f1, 0, -6, 0, 12, 12, 0, Math.PI / 2); pan(0xffffff, 0, 2, 6, 6, 3, 0);
				var sc = new T.Scene(); sc.environment = new T.PMREMGenerator(r).fromScene(es, 0.02).texture;
				var l1 = new T.PointLight(0x22d3ee, 2.2, 30), l2 = new T.PointLight(0xa78bfa, 2.2, 30); sc.add(l1, l2);
				var g = new T.Group(); sc.add(g);
				var ring = function (R, c, o) { return new T.Mesh(new T.TorusGeometry(R, .03, 16, 200), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o || 1 })); };
				var rA = ring(2.7, 0x22d3ee), rB = ring(2.25, 0xa78bfa), rC = ring(3.1, 0x818cf8, .6); g.add(rA, rB, rC);
				var n = 220, p = new Float32Array(n * 3);
				for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), d = 3.3 + Math.random() * 1.8; p[i * 3] = d * Math.sin(b) * Math.cos(a); p[i * 3 + 1] = d * Math.sin(b) * Math.sin(a) * .7; p[i * 3 + 2] = d * Math.cos(b); }
				var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(p, 3));
				var pts = new T.Points(pg, new T.PointsMaterial({ color: 0xa5b4fc, size: .06, transparent: true, opacity: .8, depthWrite: false })); sc.add(pts);
				new T.FontLoader().load('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/fonts/helvetiker_bold.typeface.json', function (f) {
					try {
						var len = NAME3D.length, size = len > 8 ? 8 / len : 1;
						var geo = new T.TextGeometry(NAME3D, { font: f, size: size, height: .38 * size, curveSegments: 10, bevelEnabled: true, bevelThickness: .05 * size, bevelSize: .035 * size, bevelSegments: 5 }); geo.center();
						var mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x6366f1, metalness: 1, roughness: .18, envMapIntensity: 1.4 })); g.add(mesh);
						var oc = host.querySelector('.jmcard'); r.domElement.style.opacity = '0'; r.domElement.style.transition = 'opacity .6s ease'; host.appendChild(r.domElement); setTimeout(function () { r.domElement.style.opacity = '1'; if (oc) { oc.style.transition = 'opacity .5s ease'; oc.style.opacity = '0'; setTimeout(function () { if (oc.parentNode) oc.parentNode.removeChild(oc); }, 600); } }, 30);
						var t0 = performance.now();
						G = function () {
							var t = (performance.now() - t0) / 1000;
							l1.position.set(Math.cos(t * 1.3) * 4, Math.sin(t * .9) * 2, 3); l2.position.set(Math.cos(t * 1.1 + 3) * 4, Math.sin(t * 1.2 + 1) * 2, 3);
							mesh.rotation.y = Math.sin(t * .8) * .55; mesh.rotation.x = Math.sin(t * .6) * .12; mesh.position.y = Math.sin(t * 1.6) * .07;
							rA.rotation.set(1.2, t * .7, 0); rB.rotation.set(-.9, t * -1.1, t * .4); rC.rotation.set(1.45, 0, t * .3);
							pts.rotation.y = t * .08; g.rotation.y = Math.sin(t * .3) * .15; r.render(sc, cam);
						};
						state = 'gl'; if (shown) tick();
					} catch (e) { failGL(); }
				}, undefined, function () { failGL(); });
			} catch (e) { failGL(); }
		};
		if (window.THREE) go(); else loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', go, failGL);
	}

	function tick() { if (!shown || !G) { raf = 0; return; } G(); raf = requestAnimationFrame(tick); }

	/* الطبقة تغطي الشاشة كلها، ما عدا القائمة الجانبية إن كانت معروضة (فلا تُغطَّى ويبقى الضغط عليها ممكنًا) */
	function place() {
		var l = 0, rr = 0;
		try {
			var sb = document.querySelector('.main-sidebar');
			if (sb) {
				var q = sb.getBoundingClientRect(), vw = document.documentElement.clientWidth || window.innerWidth;
				var vis = Math.min(q.right, vw) - Math.max(q.left, 0);
				if (vis > 20 && q.height > 0 && getComputedStyle(sb).visibility !== 'hidden' && getComputedStyle(sb).display !== 'none') {
					if (q.left + q.width / 2 > vw / 2) rr = Math.max(0, Math.round(vw - q.left)); else l = Math.max(0, Math.round(q.right));
				}
			}
		} catch (e) {}
		root.style.inset = '0px ' + rr + 'px 0px ' + l + 'px';
	}
	function nk() { return Object.keys(keys).length; }
	var api = window.jmLoader = {
		show: function (text, key) {
			build(); keys[key || 'x'] = Date.now();
			if (key === 'boot' || key === 'nav') root.classList.add('jm-boot'); txt.textContent = text || 'جارٍ التحميل…'; root.style.display = 'flex'; shown = true; place();
			if (state === 'idle') startGL();
			if (state === 'gl' && !raf) tick();
		},
		hide: function (key) { if (!root) return; delete keys[key || 'x']; if (nk()) return; shown = false; root.style.display = 'none'; root.classList.remove('jm-boot'); root.removeAttribute('data-prev'); },
		why: function () { var o = {}, n = Date.now(); for (var k in keys) { o[k] = Math.round((n - keys[k]) / 1000) + 's'; } o.busy = (window.AppBusy && AppBusy.count) ? AppBusy.count() : 0; return o; }, // تشخيص: لماذا اللودر ظاهر الآن
		preview: function (ms) { build(); root.setAttribute('data-prev', '1'); api.show('هذه معاينة لعلامة التحميل — اضغط للإغلاق', 'prev'); setTimeout(function () { if (root.getAttribute('data-prev')) { keys = {}; api.hide('prev'); } }, ms || 8000); }
	};

	function ready(f) { if (document.body) f(); else document.addEventListener('DOMContentLoaded', f); }
	ready(function () {
		if (/[?&]jmload=1/.test(location.search)) api.preview(8000);
		/* تحميل الصفحة: يستلم من اللودر المبكر (header.php) ويبقى حتى تظهر البيانات */
		var early = document.getElementById('jm-early'), bootOn = false, bootT = Date.now(), bootTicks = 0;
		if (early) { bootOn = true; api.show('جارى تحميل الصفحة…', 'boot'); setTimeout(function () { var e = document.getElementById('jm-early'); if (e) e.remove(); }, 60); }
		/* الانتقال بين الصفحات: يظهر عند الضغط على رابط داخلي ويُلغى عند العودة (bfcache) أو بعد 10 ثوانٍ */
		document.addEventListener('click', function (ev) {
			var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
			if (!a || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
			var h = a.getAttribute('href') || '';
			if (!h || h.charAt(0) === '#' || /^(javascript|tel|mailto|sms|whatsapp):/i.test(h) || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-toggle') || a.hasAttribute('data-widget')) return;
			if (a.hostname && a.hostname !== location.hostname) return;
			/* نؤجل القرار لما بعد باقي المعالجات: لو أحدها منع الانتقال (تبديل داخل نفس الصفحة مثل كروت الأقسام) فلا لودر */
			setTimeout(function () { if (ev.defaultPrevented) return; api.show('جارى فتح الصفحة…', 'nav'); setTimeout(function () { api.hide('nav'); }, 10000); }, 0);
		}, false);
		window.addEventListener('pageshow', function (e) { if (e.persisted) { keys = {}; api.hide('nav'); } });
		/* حارس: لو بيانات الجدول ظاهرة ومفيش طلب للجدول شغال، وطبقات تحميل الجدول لسه ظاهرة أكتر من ~1.5 ثانية → تُخفى */
		var calmSince = 0;
		setInterval(function () {
			try {
				if (!window.jQuery || !jQuery.fn.dataTable || !jQuery.fn.dataTable.isDataTable('#tbl')) { return; }
				var soft = { tbl: 1, dtp: 1, gen: 1, page: 1, boot: 1 }, only = true, any = false;
				for (var k in keys) { any = true; if (!soft[k]) { only = false; } }
				if (!any || !only) { calmSince = 0; return; }
				var st = jQuery('#tbl').DataTable().settings()[0];
				var pend = st && st.jqXHR && st.jqXHR.readyState !== 4;
				var rows = jQuery('#tbl tbody tr').length > 0;
				if (pend || !rows || (window.AppBusy && AppBusy.count() > 0)) { calmSince = 0; return; }
				if (!calmSince) { calmSince = Date.now(); return; }
				if (Date.now() - calmSince > 500) {
					calmSince = 0;
					jQuery('.table-overlay1').stop(true, true).hide();
					bootOn = false;
					['tbl', 'dtp', 'gen', 'page', 'boot'].forEach(function (x) { api.hide(x); });
				}
			} catch (e) { /* لا شيء */ }
		}, 200);
		/* بعد رسم الجدول مباشرة: لو مفيش جلب بيانات شغال ولا طلب معلّق، نخفي لودر الجدول فورًا (من غير انتظار مهلة الهدوء) */
		function afterDraw() {
			setTimeout(function () {
				try {
					if (typeof isLoading !== 'undefined' && isLoading) return;
					var st = jQuery('#tbl').DataTable().settings()[0];
					if (st && st.jqXHR && st.jqXHR.readyState !== 4) return;
					if (window.AppBusy && AppBusy.count() > 0) return;
					jQuery('.table-overlay1').stop(true, true).hide();
					bootOn = false;
					['tbl', 'dtp', 'gen', 'page', 'boot'].forEach(function (x) { api.hide(x); });
				} catch (e) { /* لا شيء */ }
			}, 0);
		}
/* مؤشر المعالجة الأصلي لمكتبة DataTables يعمل كما هو (يظهر مع الطلب ويختفي مع رسم الجدول) لكن بشكل لودر الموقع */
		try {
			var nst = document.createElement('style');
			nst.textContent =
				'div.dataTables_processing,div.dt-processing{position:absolute!important;top:50%!important;left:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%)!important;width:auto!important;min-width:200px!important;height:auto!important;margin:0!important;padding:18px 28px 20px!important;border-radius:18px!important;border:1px solid rgba(99,102,241,.28)!important;background:linear-gradient(135deg,rgba(255,255,255,.97),rgba(238,242,255,.97))!important;box-shadow:0 18px 40px rgba(49,46,129,.3),0 0 0 4px rgba(99,102,241,.08)!important;color:#312e81!important;font:600 15px/1.5 system-ui,"Segoe UI",Tahoma,sans-serif!important;text-align:center!important;direction:rtl!important;z-index:50!important;opacity:1!important}' +
				'div.dt-processing>div{display:none!important}' +
				'div.dataTables_processing::after,div.dt-processing::after{content:"";display:block;width:130px;height:4px;border-radius:2px;margin:12px auto 0;background-color:rgba(99,102,241,.2);background-image:linear-gradient(90deg,#6366f1,#22d3ee);background-repeat:no-repeat;background-size:40% 100%;animation:jmdtbar 1.1s ease-in-out infinite}' +
				'@keyframes jmdtbar{0%{background-position:-60% 0}100%{background-position:160% 0}}' +
				'body.jm-quiet div.dataTables_processing,body.jm-quiet div.dt-processing{display:none!important}';
			document.head.appendChild(nst);
		} catch (e) {}
		var drawIv = setInterval(function () { if (window.jQuery) { clearInterval(drawIv); jQuery(document).on('draw.dt', '#tbl', afterDraw); } }, 200);
		/* تشخيص بالعين: أضف ?jmdbg=1 للرابط فيظهر تحت نص اللودر أسماء المفاتيح المسببة له */
		if (/[?&]jmdbg=1/.test(location.search)) setInterval(function () { if (cap && shown) { cap.textContent = Object.keys(keys).join(' , '); } }, 300);
		var genOn = false;
		var was = false, patched = false, tm = null, swl = false, tbl = false, pgl = false, dtp = false, dvS = 0, tvS = 0;
		function patchBusy() {
			if (patched || !window.AppBusy) return; patched = true;
			var os = AppBusy.show, oh = AppBusy.hide; if (AppBusy.count() > 0) api.show('جاري المعالجة...', 'busy');
			AppBusy.show = function () { os.apply(this, arguments); if (!tm && !keys.busy) { tm = setTimeout(function () { tm = null; if (AppBusy.count() > 0) api.show('جاري المعالجة...', 'busy'); }, 250); } };
			AppBusy.hide = function () { oh.apply(this, arguments); if (AppBusy.count() === 0) { if (tm) { clearTimeout(tm); tm = null; } api.hide('busy'); } };
		}
		setInterval(function () {
			patchBusy();
			if (root && shown) place();
			var nowT = Date.now(); for (var kk in keys) { if (kk !== 'prev' && nowT - keys[kk] > 45000) { delete keys[kk]; } } if (root && shown && !nk()) { shown = false; root.style.display = 'none'; }
			/* نوافذ SweetAlert في حالة تحميل (showLoading أو مؤشر دوران داخلها): تُخفى ويظهر jmLoader بنص النافذة */
			var pop = document.querySelector('.swal2-popup'), ld = false;
			if (pop && getComputedStyle(pop.parentNode).display !== 'none') {
				ld = pop.classList.contains('swal2-loading');
				if (!ld) { var sp = pop.querySelectorAll('.spinner-border, .spinner-grow, .fa-spin'); for (var z = 0; z < sp.length; z++) { if (!sp[z].closest('button, .btn, a, td, th, li, input, label, .swal2-actions') && !/-sm\b/.test(sp[z].className)) { ld = true; break; } } }
			}
			if (ld) {
				pop.classList.add('jm-ld');
				var h = pop.querySelector('.swal2-html-container'), tt = pop.querySelector('.swal2-title');
				var tx = ((h && h.innerText.trim()) || (tt && tt.innerText.trim()) || '').replace(/\s+/g, ' ').substring(0, 80);
				api.show(tx || 'جارٍ التحميل…', 'swal'); swl = true;
			} else { var jl = document.querySelectorAll('.jm-ld'); for (var q = 0; q < jl.length; q++) jl[q].classList.remove('jm-ld'); if (swl) { swl = false; api.hide('swal'); } }
			/* طبقتا تحميل الصفحة القديمتان (#ovarlay و #overlay2): تُستبدلان باللودر الموحّد */
			var pv = false, o1 = document.getElementById('ovarlay'), o2 = document.getElementById('overlay2');
			if (o1 && o1.getClientRects().length > 0 && getComputedStyle(o1).display !== 'none') pv = true;
			if (o2 && getComputedStyle(o2).display !== 'none' && o2.getClientRects().length > 0) pv = true;
			if (pv && !pgl) { pgl = true; api.show('جارى عرض البيانات…', 'page'); } else if (!pv && pgl) { pgl = false; api.hide('page'); }
			var dpr = document.querySelectorAll('div.dt-processing, div.dataTables_processing'), dv = false;
			for (var d = 0; d < dpr.length; d++) { if (dpr[d].style.display !== 'none' && dpr[d].getClientRects().length > 0) { dv = true; break; } }
			dv = false; /* مؤشر المكتبة نفسه هو اللودر (بشكل لودر الموقع) فلا نعرض اللودر ثلاثي الأبعاد */
			if (dv) { if (!dvS) dvS = Date.now(); } else dvS = 0;
			if (dv && !dtp && Date.now() - dvS >= 300) { dtp = true; api.show('جارى تحميل البيانات…', 'dtp'); } else if (!dv && dtp) { dtp = false; api.hide('dtp'); }
			var tbo = document.querySelectorAll('.table-overlay1'), tv = false;
			for (var k = 0; k < tbo.length; k++) { if (tbo[k].getClientRects().length > 0 && getComputedStyle(tbo[k]).display !== 'none') { tv = true; break; } }
			tv = false;
			if (tv) { if (!tvS) tvS = Date.now(); } else tvS = 0;
			if (tv && !tbl && Date.now() - tvS >= 300) { tbl = true; api.show('جارى تحميل البيانات…', 'tbl'); } else if (!tv && tbl) { tbl = false; api.hide('tbl'); }
			/* أي مؤشر دوران كبير ظاهر في الصفحة (خارج الأزرار والجداول) يُستبدل باللودر الموحّد */
			var gs = document.querySelectorAll('.spinner-border:not(.spinner-border-sm), .spinner-grow:not(.spinner-grow-sm), .fa-spin.fa-2x, .fa-spin.fa-3x, .fa-spin.fa-4x, .fa-spin.fa-5x'), gv = false;
			for (var gi = 0; gi < gs.length; gi++) {
				var ge = gs[gi];
				if (ge.closest('button, .btn, a, td, th, li, input, label, .swal2-popup, #jm3d, #jm-early, #appBusy, .dt-processing, .dataTables_processing, .login-box, #login')) continue;
				if (ge.getClientRects().length > 0 && getComputedStyle(ge).visibility !== 'hidden' || ge.classList.contains('jm-gen')) { ge.classList.add('jm-gen'); if (ge.getClientRects().length > 0) gv = true; }
			}
			if (gv && !genOn) { genOn = true; api.show('جارى تحميل البيانات…', 'gen'); } else if (!gv && genOn) { genOn = false; api.hide('gen'); }
			if (root && root.classList.contains('jm-boot') && !keys.nav && (document.readyState === 'complete' || Date.now() - bootT > 2500)) { root.classList.remove('jm-boot'); place(); }
			if (bootOn) {
				var busyN = (window.AppBusy && AppBusy.count) ? AppBusy.count() : 0;
				if (document.readyState === 'complete' && !pv && !dv && !tv && !busyN && !gv) bootTicks++; else bootTicks = 0;
				if (bootTicks >= 3 || Date.now() - bootT > 20000) { bootOn = false; api.hide('boot'); }
			}
			var els = document.querySelectorAll('.orderOv'), vis = false;
			for (var i = 0; i < els.length; i++) { if (els[i].getClientRects().length > 0) { vis = true; break; } }
			if (vis && !was) { was = true; api.show('جارى حفظ امر البيع…', 'ov'); }
			else if (!vis && was) { was = false; api.hide('ov'); }
		}, 150);
	});
})();
