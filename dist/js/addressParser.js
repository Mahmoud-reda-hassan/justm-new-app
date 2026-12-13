/**
 * تحليل نص عميل ملصوق (مثلاً من واتساب) إلى: الاسم / رقم الهاتف / الدولة / المحافظة / المدينة / العنوان.
 * دالة نقية بلا اعتماد على الصفحة: AddrParse.parse(text, {countries, governorates, cities})
 *   countries: [{CO_ID, CO_NAME}]  governorates: [{GOV_ID, COUNTRY_ID, GOV_NAME}]  cities: [{CI_ID, GOV_ID, CI_NAME}]
 * الناتج: {name, phones[], country_id, gov_id, city_id, country, governorate, city, address, ambiguousCity}
 */
(function (root) {
	'use strict';

	var AR_DIGITS = {'٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
		'۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'};

	function digits(s) { return String(s || '').replace(/[٠-٩۰-۹]/g, function (c) { return AR_DIGITS[c]; }); }

	/** توحيد الحروف: أ إ آ ← ا ، ى ← ي ، ة ← ه ، ؤ ← و ، ئ ← ي ، إزالة التشكيل والتطويل */
	function norm(s) {
		return digits(s).toLowerCase()
			.replace(/[ً-ٰٟـ]/g, '')
			.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
	}

	/** يقسم لكلمات (حروف عربية/لاتينية، أو أرقام) — يفصل الأرقام الملتصقة بالحروف مثل «ش٤٤بجوار» */
	function tokens(line) {
		var m = digits(line).match(/[ء-يٱ-ۓً-ْ]+|[A-Za-z]+|\d+/g) || [];
		return m.map(function (t) { return {raw: t, n: norm(t)}; });
	}

	/** صيغ الكلمة بعد إسقاط حرف جر/عطف ملتصق (بالمعادي، للقاهرة، والجيزة) */
	function variants(n) {
		var v = [n];
		if (n.length > 3 && /^[بلوفك]/.test(n)) {
			var r = n.slice(1);
			if (/^ال/.test(r) || r.length >= 3) { v.push(r); }
		}
		return v;
	}

	var NOISE = /^(اللون|لون|مقاس|المقاس|شامل|الشحن|حضرتك|الاجمالي|اجمالي|سعر|السعر|المطلوب|القطعه|الكميه|كميه|عدد|خصم|تحصيل|الدفع)$/;
	var GREET = /(السلام عليكم|ورحمه الله|وبركاته|صباح الخير|مساء الخير|تحياتي|شكرا)/g;
	var NAME_LABEL = /^(باسم|بسم|اسم|الاسم|العميل|العميله|المستلم|المستلمه|الاستاذ|الاستاذه|مدام|السيد|السيده)$/;
	var ADDR_CUE = /^(العنوان|عنوان|شارع|ش|بجوار|محافظه|مدينه|حي|شقه|الدور|دور|منطقه|قسم|مدخل|متفرع|امام|فوق|خلف|عماره|عمارة|برج|ميدان|طريق|كمبوند|مركز|قريه|نجع|عزبه|مساكن|حاره|ع|بالقرب|تقاطع|مول|محطه|مسجد|مدرسه|مستشفي|كوبري|بلوك|مجاوره|حارة)$/;
	function isCue(n) { return ADDR_CUE.test(n) || /^و?(عنوان|بعنوان)/.test(n); }
	var EDGE_LABEL = /^(العنوان|عنوان|و?عنواني|و?عنوانه|بعنوان|محافظه|مدينه|منطقه|حي|ب|في|ف|ال)$/;

	/* أسماء شائعة بالعامية لمدن أسماؤها الرسمية مختلفة */
	var COLLOQUIAL = {
		'السادس من اكتوبر': ['6 اكتوبر', 'ستة اكتوبر', 'سته اكتوبر', 'اكتوبر', '6 october'],
		'العاشر من رمضان': ['10 رمضان', 'عاشر رمضان'],
		'الشيخ زايد': ['زايد']
	};
	var DB_CACHE = null;
	function prepare(db) {
		if (DB_CACHE && DB_CACHE.src === db) { return DB_CACHE; }
		var govs = (db.governorates || []).map(function (g) {
			var full = norm(g.GOV_NAME).trim();
			var al = [full];
			if (/^ال/.test(full)) { al.push(full.slice(2)); }
			return {id: g.GOV_ID, co: g.COUNTRY_ID, name: g.GOV_NAME, aliases: al.filter(function (a) { return a.length >= 3; })};
		});
		var govNames = {};
		govs.forEach(function (g) { g.aliases.forEach(function (a) { govNames[a] = 1; }); });
		var cities = (db.cities || []).map(function (c) {
			var full = norm(c.CI_NAME).trim(), al = [full];
			var seg = full.split(/\s*-\s*/);
			if (seg.length > 1) {
				var last = seg[seg.length - 1].trim();
				if (govNames[last]) { al.push(seg[0].trim()); }   // «المطريه - الدقهليه»: الاسم هو الجزء الأول
				else { al.push(last); al.push(full.replace(/\s*-\s*/g, ' ')); }   // «القاهره الجديده - التجمع الثالث»
			}
			(COLLOQUIAL[full] || []).forEach(function (x) { al.push(x); });
			al.slice().forEach(function (a) {
				if (/^ال/.test(a)) { al.push(a.slice(2)); }
				var nd = a.replace(/\d+$/, '').trim(); if (nd !== a) { al.push(nd); }
				var nm = a.replace(/^(مدينه|حي)\s+/, ''); if (nm !== a) { al.push(nm); }
			});
			var uniq = {}; al.forEach(function (a) { if (a.length >= 3) { uniq[a] = 1; } });
			return {id: c.CI_ID, gov: c.GOV_ID, name: c.CI_NAME, aliases: Object.keys(uniq)};
		});
		var aliasCount = {};
		cities.forEach(function (c) { c.aliases.forEach(function (a) { (aliasCount[a] = aliasCount[a] || {})[c.id] = 1; }); });
		DB_CACHE = {src: db, govs: govs, cities: cities, aliasCount: aliasCount, countries: db.countries || []};
		return DB_CACHE;
	}

	/** يبحث عن alias (قد يكون عدة كلمات) داخل مصفوفة كلمات سطر؛ يرجع [{start,end}] */
	function findAlias(toks, alias) {
		var parts = alias.split(/\s+/), out = [];
		for (var i = 0; i + parts.length <= toks.length; i++) {
			var ok = true;
			for (var j = 0; j < parts.length; j++) {
				if (variants(toks[i + j].n).indexOf(parts[j]) < 0) { ok = false; break; }
			}
			if (ok) { out.push({start: i, end: i + parts.length}); }
		}
		return out;
	}

	function extractPhones(text) {
		var t = digits(text), res = [], seen = {};
		var re = /(?:\+?\s*20|0020)?[\s\-.()]*(0?1[0125](?:[\s\-.]?\d){8})(?!\d)/g, m;
		while ((m = re.exec(t))) {
			var d = m[1].replace(/\D/g, '');
			if (d.length === 10) { d = '0' + d; }
			if (d.length === 11 && /^01[0125]/.test(d) && !seen[d]) { seen[d] = 1; res.push(d); }
		}
		return res;
	}

	function stripPhones(line) {
		return digits(line).replace(/(?:\+?\s*20|0020)?[\s\-.()]*0?1[0125](?:[\s\-.]?\d){8}(?!\d)/g, ' ');
	}

	/* كلمات تمهيدية للهاتف تُحذف مع الرقم: «ويتصل على 0122…» ، «تليفون: 0122…» ، «رقمي 0122…» */
	var PHONE_VERB = /^(يتصل|ويتصل|اتصل|واتصل|كلم|وكلم|كلمني|وكلمني|رن|ورن|تواصل|وتواصل|للتواصل|اتصلوا)$/;
	var PHONE_LEAD = /^(تليفون|وتليفون|تلفون|رقم|رقمي|ورقم|ورقمي|هاتف|الهاتف|موبايل|واتس|واتساب|للتواصل|بالرقم|عالرقم|لو|مردش|ماردش|مجاوبش|رديش|او|تاني|الثاني|اخر|والرقم)$/;
	var PHONE_PREP = /^(على|علي|ع|ب)$/;
	/* كلمات تعليمات/ملاحظات لا تصلح اسمًا (لو مردش كلم / يوصل عند / قبل / بعد …) */
	var INSTR = /^(يتصل|ويتصل|اتصل|واتصل|كلم|وكلم|كلمني|رن|ورن|تواصل|لو|مردش|ماردش|مجاوبش|اذا|يوصل|ويوصل|اوصل|توصيل|وصل|توصل|قبل|بعد|عند|ممكن|ياريت|لحد|الظهر|الصبح|مساء|صباحا|مساءا|فقط|رقم|رقمي|تليفون|هاتف|او|تاني|اوعي|ملاحظات|ملاحظه)$/;
	function badName(toks) { return toks.some(function (t) { return INSTR.test(t.n); }); }
	function lineTokens(raw) {
		var withPh = digits(raw).replace(/(?:\+?\s*20|0020)?[\s\-.()]*0?1[0125](?:[\s\-.]?\d){8}(?!\d)/g, ' PHONEX ');
		var tk = tokens(withPh), out = [], i, j;
		var drop = {};
		for (i = 0; i < tk.length; i++) {
			if (tk[i].raw !== 'PHONEX') { continue; }
			drop[i] = 1;
			j = i - 1;
			while (j >= 0 && !drop[j]) {
				var n = tk[j].n;
				if (PHONE_LEAD.test(n)) { drop[j] = 1; j--; continue; }
				if (PHONE_PREP.test(n) && j > 0 && PHONE_VERB.test(tk[j - 1].n)) { drop[j] = 1; drop[j - 1] = 1; j -= 2; continue; }
				if (PHONE_VERB.test(n)) { drop[j] = 1; j--; continue; }
				break;
			}
		}
		var afterPhone = false;
		for (i = 0; i < tk.length; i++) {
			if (tk[i].raw === 'PHONEX') { afterPhone = true; continue; }
			if (!drop[i]) { if (afterPhone) { tk[i].ap = true; afterPhone = false; } out.push(tk[i]); }
		}
		return out;
	}

	function parse(text, db) {
		var P = prepare(db || {});
		var out = {name: '', phones: [], country_id: 0, gov_id: 0, city_id: 0, country: '', governorate: '', city: '', address: '', ambiguousCity: false};
		text = String(text || '');
		out.phones = extractPhones(text);

		var lines = text.split(/[\r\n]+/).map(function (l) { return l.trim(); }).filter(Boolean);
		var info = lines.map(function (raw) {
			var hadPhone = extractPhones(raw).length > 0;
			var tkn = tokens(norm(stripPhones(raw)).replace(GREET, ' '));
			var tk = lineTokens(raw);
			var cleanRaw = stripPhones(raw);
			var noise = tk.some(function (t) { return NOISE.test(t.n); });
			var mathOnly = /^[\d\s+\-*/x×=.,]+$/.test(cleanRaw.replace(/ج(نيه)?|جنيه|ريال/g, '').trim() || '0');
			return {raw: raw, tk: tk, hadPhone: hadPhone, noise: noise || (mathOnly && !hadPhone), greetOnly: tkn.length === 0 && tk.length > 0};
		});
		var work = info.filter(function (l) { return !l.noise && !l.greetOnly && l.tk.length; });

		/* 1) المحافظات المذكورة */
		var govHits = {};   // id -> {len, spans:[{line,start,end}]}
		work.forEach(function (l, li) {
			P.govs.forEach(function (g) {
				g.aliases.forEach(function (a) {
					findAlias(l.tk, a).forEach(function (sp) {
						var h = govHits[g.id] = govHits[g.id] || {g: g, len: 0, spans: []};
						h.len = Math.max(h.len, a.split(/\s+/).length * 10 + a.length);
						h.spans.push({line: li, start: sp.start, end: sp.end});
					});
				});
			});
		});
		var govIds = Object.keys(govHits);

		/* 2) المدن المذكورة (داخل المحافظة المذكورة إن وُجدت) */
		var cityHits = [];
		work.forEach(function (l, li) {
			P.cities.forEach(function (c) {
				if (govIds.length && !govHits[c.gov]) { return; }
				c.aliases.forEach(function (a) {
					findAlias(l.tk, a).forEach(function (sp) {
						cityHits.push({c: c, alias: a, line: li, start: sp.start, end: sp.end, score: a.split(/\s+/).length * 10 + a.length});
					});
				});
			});
		});
		/* لو المحافظة مذكورة ولا توجد مدينة بداخلها، نجرّب كل المدن (المحافظة قد تكون خاطئة/غير مذكورة صراحة) */
		var city = null, gov = null, citySpans = [];
		function pickCity(hits) {
			if (!hits.length) { return null; }
			hits.sort(function (a, b) { return b.score - a.score; });
			var best = hits[0];
			var cands = {};
			hits.filter(function (h) { return h.score === best.score; }).forEach(function (h) { cands[h.c.id] = h.c; });
			var ids = Object.keys(cands);
			if (ids.length > 1) { out.ambiguousCity = true; return null; }
			return {c: best.c, spans: hits.filter(function (h) { return h.c.id === best.c.id; })};
		}
		var picked = pickCity(cityHits);
		if (picked) { city = picked.c; citySpans = picked.spans; }

		if (city) {
			gov = P.govs.filter(function (g) { return g.id === city.gov; })[0] || null;
		} else if (govIds.length) {
			var ghs = govIds.map(function (id) { return govHits[id]; }).sort(function (a, b) { return b.len - a.len; });
			gov = ghs[0].g;
		}
		/* مدينة تخص محافظة أخرى غير المذكورة: نُبقي المحافظة المذكورة ونتجاهل المدينة */
		if (city && govIds.length && !govHits[city.gov]) { city = null; citySpans = []; gov = govIds.length ? govHits[govIds[0]].g : null; }

		if (gov) {
			out.gov_id = gov.id; out.governorate = gov.name;
			var co = P.countries.filter(function (c) { return c.CO_ID === gov.co; })[0] || P.countries[0];
			if (co) { out.country_id = co.CO_ID; out.country = co.CO_NAME; }
		}
		if (city) { out.city_id = city.id; out.city = city.name; }

		/* 3) مواضع الكلمات المستهلكة (محافظة/مدينة) لإزالتها من العنوان */
		var used = {};
		function mark(li, s, e) {
			used[li] = used[li] || {};
			var toks = work[li].tk;
			while (s > 0 && /^(محافظه|مدينه|منطقه|حي|قسم|مركز|ب|في)$/.test(toks[s - 1].n)) { s--; }
			for (var k = s; k < e; k++) { used[li][k] = 1; }
		}
		if (gov && govHits[gov.id]) { govHits[gov.id].spans.forEach(function (s) { mark(s.line, s.start, s.end); }); }
		citySpans.forEach(function (s) { mark(s.line, s.start, s.end); });

		/* 4) الاسم */
		var nameLine = -1, name = '', nameCount = 0, nameSkip = null;
		/* كلمة تسمية (باسم/اسم العميل/المستلم/للاستاذ…) في أي موضع: الاسم هو الكلمات التالية لها */
		var MID_LABEL = /^(باسم|بسم|اسم|الاسم|العميل|العميله|المستلم|المستلمه|الاستاذ|الاستاذه|للاستاذ|للاستاذه|للسيد|للسيده|صاحب|صاحبه)$/;
		var START_LABEL = /^(السيد|السيده|مدام|م)$/;
		work.forEach(function (l, li) {
			if (name) { return; }
			for (var i = 0; i < l.tk.length; i++) {
				var n = l.tk[i].n;
				if (!(MID_LABEL.test(n) || (i === 0 && START_LABEL.test(n)))) { continue; }
				var j = i + 1;
				while (j < l.tk.length && (MID_LABEL.test(l.tk[j].n) || /^(الاسم|اسم)$/.test(l.tk[j].n))) { j++; }
				var got = [];
				while (j < l.tk.length && got.length < 4) {
					var t = l.tk[j];
					if (/^\d+$/.test(t.n) || isCue(t.n) || (used[li] && used[li][j]) || MID_LABEL.test(t.n)) { break; }
					got.push(t); j++;
				}
				if (got.length) {
					name = got.map(function (t) { return t.raw; }).join(' '); nameLine = li;
					nameSkip = {}; for (var q = i; q < i + 1 + (j - i - 1); q++) { nameSkip[q] = 1; }
					nameSkip.line = li;
					break;
				}
			}
		});
		if (!name) {
			/* سطر فيه رقم الهاتف: الاسم هو الكلمات التي تسبق أول كلمة عنوان/مدينة/رقم */
			work.forEach(function (l, li) {
				if (name || !l.hadPhone) { return; }
				var pre = [];
				for (var k = 0; k < l.tk.length; k++) {
					var t = l.tk[k];
					if (/^\d+$/.test(t.n) || isCue(t.n) || (used[li] && used[li][k])) { break; }
					pre.push(t);
				}
				if (pre.length) {
					name = pre.map(function (t) { return t.raw; }).join(' '); nameLine = li; nameCount = pre.length;
				} else {
					/* الاسم بعد الرقم مباشرة: كلمات عادية حتى أول رقم/كلمة عنوان/مدينة */
					var ai = -1; for (var z = 0; z < l.tk.length; z++) { if (l.tk[z].ap) { ai = z; break; } }
					if (ai >= 0) {
						var aft = [];
						for (var y = ai; y < l.tk.length && aft.length < 4; y++) {
							var tt = l.tk[y];
							if (/^\d+$/.test(tt.n) || isCue(tt.n) || (used[li] && used[li][y])) { break; }
							aft.push(tt);
						}
						if (aft.length && !badName(aft)) {
							name = aft.map(function (t) { return t.raw; }).join(' '); nameLine = li;
							nameSkip = {line: li}; for (var w = ai; w < ai + aft.length; w++) { nameSkip[w] = 1; }
							return;
						}
					}
					/* الاسم بعد الرقم في نفس السطر (الرقم أولًا) */
					var rest = l.tk.filter(function (t) { return !/^\d+$/.test(t.n); });
					var isAddr = rest.some(function (t) { return isCue(t.n); }) || (used[li] && Object.keys(used[li]).length);
					if (rest.length && !isAddr && !badName(rest)) { name = rest.map(function (t) { return t.raw; }).join(' '); nameLine = li; }
				}
			});
		}
		if (!name) {
			/* أول سطر بلا أرقام ولا كلمات عنوان ولا مدينة/محافظة */
			work.forEach(function (l, li) {
				if (name) { return; }
				var hasDigit = l.tk.some(function (t) { return /^\d+$/.test(t.n); });
				var isAddr = l.tk.some(function (t) { return isCue(t.n); }) || (used[li] && Object.keys(used[li]).length);
				if (!hasDigit && !isAddr && !l.hadPhone && !badName(l.tk)) { name = l.tk.map(function (t) { return t.raw; }).join(' '); nameLine = li; }
			});
		}
		out.name = name.trim();

		/* 5) العنوان: الأسطر التي ليست اسمًا ولا بيانات شحن، بعد حذف المحافظة/المدينة والكلمات التمهيدية */
		var addr = [];
		work.forEach(function (l, li) {
			var kept = l.tk.filter(function (t, k) { return !(used[li] && used[li][k]) && !(li === nameLine && k < nameCount) && !(nameSkip && nameSkip.line === li && nameSkip[k]); });
			if (li === nameLine && !nameCount && !nameSkip) { return; }
			while (kept.length && EDGE_LABEL.test(kept[0].n)) { kept.shift(); }
			while (kept.length && EDGE_LABEL.test(kept[kept.length - 1].n)) { kept.pop(); }
			if (!kept.length) { return; }
			var hasCue = l.tk.some(function (t) { return isCue(t.n); });
			var hasDigit = kept.some(function (t) { return /^\d+$/.test(t.n); });
			var hasGeo = used[li] && Object.keys(used[li]).length;
			if (hasCue || hasDigit || hasGeo) { addr.push(kept.map(function (t) { return t.raw; }).join(' ')); }
		});
		out.address = addr.join(' - ').trim();
		return out;
	}

	var API = {parse: parse, norm: norm, extractPhones: extractPhones};
	if (typeof module !== 'undefined' && module.exports) { module.exports = API; }
	root.AddrParse = API;
})(typeof window !== 'undefined' ? window : this);
