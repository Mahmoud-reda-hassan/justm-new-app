/*
 * عرض المخزون كمصفوفة (لون × مقاس لكل منتج) — مكوّن مشترك:
 *  - شاشة أمر البيع (زر "المخزون")
 *  - لوحة المسوق (قسم "مخزون البيع")
 * الاستخدام: const inv = InvMatrix.create({container: '#box', getStore: () => id, qtyKey: () => 'USER_QTY'}); inv.load();
 * الخادم يتحقق أن المخزن "بيع مباشر" وإلا يستخدم مخزن بيع الفرع الرئيسي.
 */
(function () {
	if (!window.jQuery) { return; }
	const $ = window.jQuery;
	window.InvMatrix = {
		create: function (opts) {
			opts = opts || {};
    // ---- مساعدات ترتيب المقاس وكمية المخزون ----
    const SIZE_WORDS = ['xxs','xs','s','m','l','xl','xxl','xxxl','2xl','3xl','4xl','5xl','free','فري'];
    // مفتاح ترتيب المقاس: الأرقام أولاً بترتيب رقمي، ثم S/M/L.. ثم أي نص
    const sizeKey = (v) => {
        v = String(v || '').trim().toLowerCase();
        if (v === '') { return 'd'; }
        if (/^\d+(\.\d+)?$/.test(v)) { return 'a' + ('000000000' + Math.round(parseFloat(v) * 100)).slice(-9); }
        const w = SIZE_WORDS.indexOf(v);
        return w >= 0 ? 'b' + ('000' + w).slice(-3) : 'c' + v;
    };
    // مصدر بيانات المخزون (بدون جدول): يُحمَّل من السيرفر عند فتح الشاشة
    let invRows = [];
	// ================= عرض المخزون كمصفوفة: لون × مقاس لكل منتج =================
	{
		const LOW = 8;
		const esc = (v) => $('<div>').text(v == null ? '' : v).html();
		let filter = 'all', q = '';
		if (!$('#invStyle').length) {
			$('head').append('<style id="invStyle">' +
				'#invBar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}' +
				'#invBar input{flex:1;min-width:180px;border:1px solid #d9dee4;border-radius:10px;padding:8px 12px}' +
				'#invBar .ic{border:1px solid #d9dee4;background:#fff;border-radius:20px;padding:5px 13px;font-size:13px;cursor:pointer}#invBar .ic.on{background:#007bff;color:#fff;border-color:#007bff}' +
				'#invBar .sp{margin-inline-start:auto}' +
				'#invLeg{display:flex;gap:14px;font-size:12px;color:#6c757d;margin-bottom:10px;flex-wrap:wrap}#invLeg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-inline-end:5px;vertical-align:-1px}' +
				'.invc{background:#fff;border-radius:14px;box-shadow:0 1px 5px rgba(0,0,0,.14);padding:12px;margin-bottom:12px}' +
				'.invh{display:flex;align-items:center;gap:10px;margin-bottom:8px}.invh img{width:48px;height:48px;border-radius:10px;object-fit:cover;background:#f1f3f5}' +
				'.invh b{font-size:15px}.invh small{display:block;color:#6c757d;font-size:12px}.invt{margin-inline-start:auto;text-align:center;font-weight:800;color:#007bff;font-size:17px}.invt small{display:block;font-weight:400}' +
				'.invw{overflow-x:auto;-webkit-overflow-scrolling:touch}.invm{border-collapse:separate;border-spacing:3px;text-align:center;font-size:13px;min-width:100%}' +
				'.invm th{color:#6c757d;font-weight:600;font-size:12px;white-space:nowrap;padding:0 4px}.invm td.c{text-align:right;font-weight:700;white-space:nowrap;padding:0 6px}' +
				'.invm td.q{border-radius:7px;padding:7px 8px;font-weight:800;min-width:38px}.invm .ok{background:#d9f2e0;color:#17692f}.invm .lo{background:#fff1c9;color:#8a5a00}.invm .no{background:#fbdada;color:#a31c1c}.invm .na{color:#c5ccd3}' +
				'.inve{text-align:center;color:#6c757d;padding:24px}' +
				'.invpv{display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#f1f6ff;border:1px solid #cfe2ff;border-radius:10px;padding:7px 9px;margin-bottom:8px;font-size:12.5px}.invpv span{color:#6c757d}.invsel{border:1px solid #9ec5fe;border-radius:8px;padding:3px 8px;font-weight:700;color:#0056b3;background:#fff;max-width:46%}' +
				'.invfl{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:12px}.invfl span{color:#6c757d}.invf{border:1px solid #d9dee4;border-radius:14px;padding:2px 10px;background:#fff;cursor:pointer}.invf.on{background:#007bff;color:#fff;border-color:#007bff}.invg{font-weight:700;margin:8px 4px 2px;color:#0056b3;font-size:12.5px}' +
				'</style>');
		}
		if (!$('#invBar').length) {
			$(opts.container).prepend(
				'<div id="invBar"><input type="search" id="invQ" placeholder="اكتب الاسم + اللون + المقاس معًا، مثال: بنطلون اسود 34" title="اكتب أكثر من كلمة: اسم المنتج ثم أي صفة (لون، مقاس، ...) أو جزءًا من الباركود، وتظهر الأصناف المطابقة فقط">' +
				'<button type="button" class="ic on" data-f="all">الكل</button><button type="button" class="ic" data-f="low">قليل</button><button type="button" class="ic" data-f="out">نافد</button>' +
				'</div>' +
				'<div id="invLeg"><span><i style="background:#d9f2e0"></i>متوفر</span><span><i style="background:#fff1c9"></i>قليل (' + LOW + ' فأقل)</span><span><i style="background:#fbdada"></i>نافد</span></div>' +
				'<div id="invMatrix"></div>');
		}
		const cls = (n) => n <= 0 ? 'no' : (n <= LOW ? 'lo' : 'ok');
		// اختيار المستخدم لكل منتج: أي صفة صفوف / أعمدة / تجميع (يُحفظ في المتصفح) + تصفية الصفات الزيادة
		let saved = {}; try { saved = JSON.parse(localStorage.getItem('invPivot') || '{}') || {}; } catch (e) { saved = {}; }
		const flt = {};
		const persist = () => { try { localStorage.setItem('invPivot', JSON.stringify(saved)); } catch (e) {} };
		function pivotFor(key, names) {
			const sv = saved[key] || {}, ok = (x) => x === '' || names.indexOf(x) >= 0;
			let r = sv.r != null && ok(sv.r) ? sv.r : (names.filter(function (x) { return /لون/.test(x); })[0] || names[0] || '');
			let c = sv.c != null && ok(sv.c) && sv.c !== r ? sv.c : (names.filter(function (x) { return x !== r && /مقاس|size/i.test(x); })[0] || names.filter(function (x) { return x !== r; })[0] || '');
			let g = sv.g != null && ok(sv.g) && sv.g !== r && sv.g !== c ? sv.g : (names.filter(function (x) { return x !== r && x !== c; })[0] || '');
			return {r: r, c: c, g: g};
		}
		const pairs = (row) => String(row.OPT_JSON || '').split('|').map(function (part) {
			const i = part.indexOf(':'); return i < 0 ? null : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
		}).filter(function (x) { return x && x[0]; });
		const cmp = (a, b) => { const x = sizeKey(a === '—' ? '' : a), y = sizeKey(b === '—' ? '' : b); return x < y ? -1 : x > y ? 1 : String(a).localeCompare(String(b), 'ar'); };
		const selHtml = (k, role, label, names, cur, withNone) => '<span>' + label + ':</span><select class="invsel" data-k="' + esc(k) + '" data-role="' + role + '">' +
			(withNone ? '<option value=""' + (cur === '' ? ' selected' : '') + '>— بدون —</option>' : '') +
			names.map(function (n) { return '<option value="' + esc(n) + '"' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>';
		// توحيد الحروف العربية والإنجليزية للبحث (أ/إ/آ=ا، ة=ه، ى=ي، تجاهل التشكيل وحالة الأحرف)
		const norm = (v) => String(v == null ? '' : v).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
		function build() {
			const rows = invRows;
			const qk = (opts.qtyKey ? opts.qtyKey() : 'USER_QTY'), g = {};
			rows.forEach(function (r) {
				const key = String(r.PRO_ID || r.PRO_NAME);
				const o = g[key] || (g[key] = {key: key, name: r.PRO_NAME, img: r.PRO_IMG_LINK, names: [], list: [], total: 0});
				const n = parseInt(r[qk]) || 0, m = {};
				pairs(r).forEach(function (x) { m[x[0]] = x[1]; if (o.names.indexOf(x[0]) < 0) { o.names.push(x[0]); } });
				o.list.push({m: m, n: n, code: r.PRO_CODE}); o.total += n;
			});
			const toks = norm(q).split(/\s+/).filter(Boolean);
			let h = '';
			Object.keys(g).sort(function (a, b) { return String(g[a].name).localeCompare(String(g[b].name), 'ar'); }).forEach(function (k) {
				const o = g[k], pv = pivotFor(k, o.names), extras = o.names.filter(function (x) { return x !== pv.r && x !== pv.c && x !== pv.g; });
				const fl = flt[k] = flt[k] || {};
				Object.keys(fl).forEach(function (nm) { if (extras.indexOf(nm) < 0) { delete fl[nm]; } });
				// بحث متعدد الكلمات: كلمات الاسم تحدد المنتج، وباقي الكلمات (لون/مقاس/باركود) تحدد الأصناف المعروضة
				let match = o.list;
				if (toks.length) {
					const nm = norm(o.name), rest = toks.filter(function (t) { return nm.indexOf(t) < 0; });
					match = o.list.filter(function (v) {
						const code = norm(v.code), vals = Object.keys(v.m).map(function (x) { return norm(v.m[x]); });
						// الصفة تُطابق من بداية كلمتها (28 لا تطابق 128GB)، والباركود يُطابق بأي جزء منه
						return rest.every(function (t) {
							return code.indexOf(t) >= 0 || vals.some(function (val) { return val.split(/[\s\-_/]+/).some(function (w) { return w.indexOf(t) === 0; }); });
						});
					});
					if (!match.length) { return; }
				}
				if (filter === 'low' && !match.some(function (v) { return v.n > 0 && v.n <= LOW; })) { return; }
				if (filter === 'out' && !match.some(function (v) { return v.n <= 0; })) { return; }
				const vis = match.filter(function (v) { return Object.keys(fl).every(function (nm) { return !fl[nm] || v.m[nm] === fl[nm]; }); });
				const groups = {};
				vis.forEach(function (v) { const gk = pv.g ? pv.g + ': ' + (v.m[pv.g] || '—') : ''; (groups[gk] = groups[gk] || []).push(v); });
				let t = '', nr = {}, nc = {};
				Object.keys(groups).sort().forEach(function (gk) {
					const R = {}, C = {}, cell = {};
					groups[gk].forEach(function (v) {
						const rv = pv.r ? (v.m[pv.r] || '—') : '—', cv = pv.c ? (v.m[pv.c] || '—') : 'الكمية';
						R[rv] = 1; C[cv] = 1; nr[rv] = 1; nc[cv] = 1; (cell[rv + '\u0001' + cv] = cell[rv + '\u0001' + cv] || {n: 0, code: v.code}).n += v.n;
					});
					const rs = Object.keys(R).sort(cmp), cs = Object.keys(C).sort(cmp);
					if (gk) { t += '<div class="invg">' + esc(gk) + '</div>'; }
					t += '<table class="invm"><tr><th>' + esc(pv.r) + '</th>' + cs.map(function (z) { return '<th>' + esc(z) + '</th>'; }).join('') + '</tr>';
					rs.forEach(function (c) {
						t += '<tr><td class="c">' + esc(c) + '</td>' + cs.map(function (z) {
							const v = cell[c + '\u0001' + z];
							if (!v) { return '<td class="na">—</td>'; }
							const hide = (filter === 'low' && !(v.n > 0 && v.n <= LOW)) || (filter === 'out' && v.n > 0);
							return '<td class="q ' + cls(v.n) + '" title="' + esc(v.code) + '"' + (hide ? ' style="opacity:.28"' : '') + '>' + v.n + '</td>';
						}).join('') + '</tr>';
					});
					t += '</table>';
				});
				if (!vis.length) { t = '<div class="inve">لا توجد أصناف بهذه التصفية</div>'; }
				let ctl = '';
				if (o.names.length >= 2) {
					ctl = '<div class="invpv">' + selHtml(k, 'r', 'الصفوف', o.names, pv.r, false) + selHtml(k, 'c', 'الأعمدة', o.names, pv.c, true) + (o.names.length >= 3 ? selHtml(k, 'g', 'تجميع', o.names, pv.g, true) : '') + '</div>';
				}
				let fh = '';
				extras.forEach(function (nm) {
					const vals = []; o.list.forEach(function (v) { if (v.m[nm] && vals.indexOf(v.m[nm]) < 0) { vals.push(v.m[nm]); } });
					fh += '<div class="invfl"><span>تصفية ' + esc(nm) + ':</span><button type="button" class="invf' + (!fl[nm] ? ' on' : '') + '" data-k="' + esc(k) + '" data-n="' + esc(nm) + '" data-v="">الكل</button>' +
						vals.sort(cmp).map(function (vv) { return '<button type="button" class="invf' + (fl[nm] === vv ? ' on' : '') + '" data-k="' + esc(k) + '" data-n="' + esc(nm) + '" data-v="' + esc(vv) + '">' + esc(vv) + '</button>'; }).join('') + '</div>';
				});
				const info = o.names.length ? o.names.length + ' صفات: ' + esc(o.names.join(' · ')) : 'بدون صفات';
				h += '<div class="invc"><div class="invh"><img src="' + esc(o.img || '../../img/default-150x150.png') + '" alt=""><div><b>' + esc(o.name) + '</b><small>' + info + '</small></div><div class="invt">' + o.total + '<small>إجمالي</small></div></div>' + ctl + fh + '<div class="invw">' + t + '</div></div>';
			});
			$('#invMatrix').html(h || '<div class="inve">لا توجد نتائج مطابقة</div>');
		}
		$(document).on('change', '.invsel', function () {
			const k = String($(this).data('k')), role = $(this).data('role'), val = this.value;
			const row = invRows.filter(function (r) { return String(r.PRO_ID || r.PRO_NAME) === k; });
			const names = []; row.forEach(function (r) { pairs(r).forEach(function (x) { if (names.indexOf(x[0]) < 0) { names.push(x[0]); } }); });
			const cur = pivotFor(k, names), next = {r: cur.r, c: cur.c, g: cur.g};
			if (val !== '') { ['r', 'c', 'g'].forEach(function (x) { if (x !== role && next[x] === val) { next[x] = cur[role]; } }); }
			next[role] = val; if (!next.r) { next.r = cur.r === val ? cur.r : cur.r; }
			saved[k] = next; persist(); build();
		});
		$(document).on('click', '.invf', function () {
			const k = String($(this).data('k')); (flt[k] = flt[k] || {})[$(this).data('n')] = String($(this).data('v')); build();
		});
		$(document).on('input', '#invQ', function () { q = this.value; build(); });
		$(document).on('click', '#invBar [data-f]', function () { filter = $(this).data('f'); $('#invBar [data-f]').removeClass('on'); $(this).addClass('on'); build(); });
			return {
			load: function (done) {
				const st = opts.getStore ? opts.getStore() : 0;
				$.ajax({url: opts.url || '../../inc/Api.php', type: 'POST', dataType: 'json', data: Object.assign({CONTROL: 'getInventory', stoid: st || 0, ptype: 2, ex: 2}, opts.extra ? opts.extra() : {})})
					.done(function (r) { invRows = (r && r.data) || []; build(); if (done) { done(); } })
					.fail(function () { $('#invMatrix').html('<div class="inve">تعذر تحميل المخزون</div>'); });
			},
			render: function () { build(); },
			rows: function () { return invRows; }
		};
	}
		}
	};
})();
