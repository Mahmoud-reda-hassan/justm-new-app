/*=====================================================================
 * newOrderShop.js — واجهة "المتجر" لشاشة أمر البيع (NewOrder / EditOrder)
 *
 * - لا تغيّر طريقة الحفظ: نفس مفاتيح localStorage (newOrder / itemarr / orderlog)
 *   ونفس شكل بيانات الصنف، ونفس طلب addOrder / updateOrder.
 * - خطوة العميل (بحث / تسجيل عميل جديد) تبقى كما هي في sreach_client.js.
 * - لإيقافها والرجوع للشاشة القديمة: أضف  &legacy=1  إلى الرابط.
 *===================================================================*/
(function ($) {
    'use strict';
    if (!$ || new URLSearchParams(location.search).get('legacy') === '1') return;

    var SH = { grp: 'all', cat: 'all', q: '', loaded: false, loading: false, cur: null, edit: null, sel: {}, code: null, av: 0 };

    /* ---------- أدوات ---------- */
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
    function jset(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
    function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
    function money(v) { return num(v).toLocaleString('en', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
    function stid() { var o = jget('newOrder', null); return o ? o.stoid : null; }
    var NOIMG = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Cdefs%3E%3ClinearGradient id=%22g%22 x1=%220%22 y1=%220%22 x2=%221%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23e7f1ff%22/%3E%3Cstop offset=%221%22 stop-color=%22%23b8d4fb%22/%3E%3C/linearGradient%3E%3ClinearGradient id=%22b%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%233d9bff%22/%3E%3Cstop offset=%221%22 stop-color=%22%230056b3%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%22400%22 height=%22300%22 fill=%22url%28%23g%29%22/%3E%3Ccircle cx=%22330%22 cy=%2250%22 r=%2270%22 fill=%22%23fff%22 opacity=%22.35%22/%3E%3Ccircle cx=%2260%22 cy=%22270%22 r=%2290%22 fill=%22%23fff%22 opacity=%22.3%22/%3E%3Cellipse cx=%22200%22 cy=%22232%22 rx=%2295%22 ry=%2212%22 fill=%22%230056b3%22 opacity=%22.15%22/%3E%3Cpath d=%22M110 120 200 78 290 120 290 205 200 245 110 205Z%22 fill=%22url%28%23b%29%22/%3E%3Cpath d=%22M110 120 200 162 290 120 200 78Z%22 fill=%22%238ec5ff%22/%3E%3Cpath d=%22M200 162 200 245 110 205 110 120Z%22 fill=%22%231f78e0%22 opacity=%22.55%22/%3E%3Cpath d=%22M200 162 200 245 290 205 290 120Z%22 fill=%22%230056b3%22 opacity=%22.35%22/%3E%3Cpath d=%22M155 99 245 141%22 stroke=%22%23fff%22 stroke-width=%227%22 stroke-linecap=%22round%22 opacity=%22.8%22/%3E%3C/svg%3E";
    function img(p) { return esc((p && p.PRO_IMG_LINK) || NOIMG); }
    function toast(t, m) { if (typeof Toast_fire === 'function') Toast_fire([t, m]); }
    function optText(it) {
        var o = it && it.OPTION_TEXT;
        return o && typeof o === 'object' ? Object.keys(o).map(function (k) { return o[k]; }).join(' | ') : '';
    }
    function codeStock(code, sid) {
        var s = code && code.STORSQTY ? num(code.STORSQTY[sid]) : 0;
        return s;
    }
    function isBooking(code, p) { return (code && code.BOOKING == 1) || (p && p.PER_BOOKING == 1); }

    /* ---------- تحميل المنتجات ---------- */
    function loadProductsAsync(cb) {
        if (SH.loaded) { cb(); return; }
        if (SH.loading) return;
        SH.loading = true;
        var o = jget('newOrder', {}) || {};
        var url = urlApi + '?CONTROL=ProductsData&start=0&sttype=' + encodeURIComponent(typeof ordertype !== 'undefined' ? ordertype : '') +
            (o.order_id ? '&orderid=' + encodeURIComponent(o.order_id) : '');
        $.ajax({ url: url, dataType: 'json', cache: false }).done(function (r) {
            if (r && r.PRODUCT) {
                window.productData = r.PRODUCT;
                SH.loaded = true;
                SH.loading = false;
                cb();
            } else { SH.loading = false; $('#shopGrid').html('<div class="shop-empty">تعذر تحميل المنتجات</div>'); }
        }).fail(function () { SH.loading = false; $('#shopGrid').html('<div class="shop-empty">تعذر تحميل المنتجات — تحقق من الاتصال</div>'); });
    }
    function products() { return window.productData && typeof window.productData === 'object' ? window.productData : {}; }

    /* ---------- الكتالوج ---------- */
    function stockLabel(p, sid) {
        var tot = 0, book = p.PER_BOOKING == 1;
        Object.keys(p.CODES || {}).forEach(function (k) { tot += codeStock(p.CODES[k], sid); });
        if (tot <= 0 && !book) return ['no', 'غير متوفر'];
        if (tot <= 0 && book) return ['lo', 'يُشحن عند التوفر'];
        if (tot <= 5) return ['lo', 'متبقي ' + tot + ' فقط'];
        return ['ok', 'متوفر'];
    }
    function grpOf(p) { return p.PARENT_ID ? String(p.PARENT_ID) : String(p.CAT_ID); }
    function grpName(p) { return p.PARENT_ID ? (p.PARENT_NAME || p.CAT_NAME) : p.CAT_NAME; }
    function paintCats() {
        var groups = {}, kids = {}, P = products();
        Object.keys(P).forEach(function (id) {
            var p = P[id], g = grpOf(p);
            groups[g] = grpName(p);
            if (p.PARENT_ID) { (kids[g] = kids[g] || {})[p.CAT_ID] = p.CAT_NAME; }
        });
        var h = '<button type="button" class="shop-chip' + (SH.grp === 'all' ? ' on' : '') + '" data-grp="all">الكل</button>';
        Object.keys(groups).forEach(function (g) {
            var on = String(SH.grp) === g;
            h += '<button type="button" class="shop-chip' + (on ? ' on' : '') + '" data-grp="' + esc(g) + '">' + esc(groups[g]) + (on && kids[g] ? ' <i class="fa-solid fa-angles-left"></i>' : '') + '</button>';
            if (on && kids[g]) {
                h += '<span class="shop-sep"></span>';
                Object.keys(kids[g]).forEach(function (c) {
                    h += '<button type="button" class="shop-chip sub' + (String(SH.cat) === c ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(kids[g][c]) + '</button>';
                });
                h += '<span class="shop-sep"></span>';
            }
        });
        $('#shopCats').html(h);
    }
    function paintGrid() {
        var sid = stid(), q = SH.q.toLowerCase(), h = '', n = 0, d = 0;
        Object.keys(products()).forEach(function (id) {
            var p = products()[id];
            if (SH.grp !== 'all' && grpOf(p) !== String(SH.grp)) return;
            if (SH.cat !== 'all' && String(p.CAT_ID) !== String(SH.cat)) return;
            var codes = Object.keys(p.CODES || {}).join(' ');
            if (q && (p.PRO_NAME + ' ' + p.CAT_NAME + ' ' + codes).toLowerCase().indexOf(q) < 0) return;
            var st = stockLabel(p, sid), price = (p.MINPRICE == p.MAXPRICE) ? money(p.MAXPRICE) : money(p.MINPRICE) + ' - ' + money(p.MAXPRICE);
            h += '<div class="shop-card' + (st[0] === 'no' ? ' is-out' : '') + '" data-pid="' + esc(id) + '" style="animation-delay:' + Math.min(d++ * 40, 600) + 'ms">' +
                '<div class="shop-img"><i class="img-bg" style="background-image:url(\'' + img(p) + '\')"></i><img loading="lazy" src="' + img(p) + '" alt=""></div>' +
                '<div class="shop-cb"><h4>' + esc(p.PRO_NAME) + '</h4><div class="shop-pr">' + price + ' ج</div>' +
                '<div class="shop-st ' + st[0] + '">' + st[1] + '</div>' +
                '<button type="button" class="shop-pick" ' + (st[0] === 'no' ? 'disabled' : '') + '>' + (st[0] === 'no' ? 'غير متاح' : 'اختيار') + '</button></div></div>';
            n++;
        });
        $('#shopGrid').html(h || '<div class="shop-empty">لا توجد منتجات مطابقة</div>');
    }
    function refreshCatalog() { loadProductsAsync(function () { paintCats(); paintGrid(); }); }

    /* ---------- السلة ---------- */
    function updateTotals(items) {
        var o = jget('newOrder', {}) || {}, tp = 0, n = 0;
        Object.keys(items).forEach(function (k) { var a = items[k]; tp += (num(a.CODE_PRICE) - num(a.dis)) * num(a.qty); n += num(a.qty); });
        var tot = tp + num(o.shipval);
        $('#orderprice').text(tp.toFixed(2));
        $('#ordertotal').text(tot.toFixed(2));
        $('#shopCount').text(n);$('#shopItemsN').text(Object.keys(items).length);
        $('#shopBarCount').text(n);
        $('#shopBarTotal').text(money(n > 0 ? tot : 0) + ' ج');$('#shopTopCount').text(n);
    }
    function cartHtml(items) {
        var html = '';
        Object.keys(items).forEach(function (k) {
            var a = items[k], unit = num(a.CODE_PRICE) - num(a.dis), q = parseInt(a.qty, 10) || 0;
            var p = products()[a.PRODUCT_ID] || {};
            if (!p.PRO_IMG_LINK && a.PRO_IMG_LINK) { p = {PRO_IMG_LINK: a.PRO_IMG_LINK}; }
            html += '<tr class="item itemorder shop-line" data-code="' + esc(a.PRO_CODE) + '"><td colspan="8">' +
                '<div class="sl"><div class="sl-img"><img src="' + img(p) + '" alt=""></div>' +
                '<div class="sl-info"><div class="sl-name">' + esc(a.PRO_NAME) + '</div>' +
                '<div class="sl-opt">' + esc(optText(a)) + ' <span class="sl-code">' + esc(a.PRO_CODE) + '</span></div>' +
                '<div class="sl-price">' + money(unit) + ' ج للقطعة' + (num(a.dis) > 0 ? ' <s>' + money(a.CODE_PRICE) + '</s>' : '') + '</div></div>' +
                '<div class="sl-side"><div class="sl-q"><button type="button" class="shop-minus" aria-label="إنقاص">−</button><b>' + q + '</b><button type="button" class="shop-plus" aria-label="زيادة">+</button></div>' +
                '<div class="sl-total">' + money(unit * q) + ' ج</div></div>' +
                '<div class="sl-act"><button type="button" class="shop-edit" aria-label="تعديل"><i class="fa fa-edit"></i></button>' +
                '<button type="button" class="shop-del" aria-label="حذف"><i class="fa fa-trash"></i></button></div></div></td></tr>';
        });
        updateTotals(items);
        if (!html) html = '<tr class="item itemorder"><td colspan="8"><div class="shop-empty">السلة فارغة — اختر منتجًا من القائمة</div></td></tr>';
        return html;
    }
    function repaintCart() {
        $('#itemorder .item').remove();
        $('#itemorder #addPorduct').before(cartHtml(jget('itemarr', {}) || {}));
    }
    // نفس عقد الدوال القديمة (تعيد HTML للصفوف وتحدّث الإجماليات)
    window.addPorductcook = function () {
        var items = jget('itemarr', {}) || {};
        localStorage.setItem('itemarr', JSON.stringify(items));
        if (!localStorage.getItem('orderlog')) localStorage.setItem('orderlog', '[]');
        localStorage.removeItem('swlitem');
        $('.item').remove();
        return cartHtml(items);
    };
    window.renderCartItems = function (items) { return cartHtml(items || {}); };

    function logPush(msg) { var l = jget('orderlog', []); if (!Array.isArray(l)) l = []; l.push(msg); jset('orderlog', l); }
    function saveItems(items) { jset('itemarr', items); repaintCart(); refreshCatalogStock(); }
    function refreshCatalogStock() { if (SH.loaded) paintGrid(); }

    $(document).on('click', '.shop-line .shop-plus, .shop-line .shop-minus', function () {
        var code = $(this).closest('.shop-line').data('code'), items = jget('itemarr', {}), a = items[code];
        if (!a) return;
        var d = $(this).hasClass('shop-plus') ? 1 : -1, q = parseInt(a.qty, 10) || 0, nq = q + d;
        if (nq < 1) return;
        var sid = stid(), stock = a.STORSQTY ? num(a.STORSQTY[sid]) : 0;
        if (d > 0 && !(a.BOOKING == 1) && nq > stock) { toast('w', 'الكمية المتاحة ' + stock + ' فقط'); return; }
        logPush('* تم تغيير الكمية من ' + q.toFixed(2) + ' إلى ' + nq.toFixed(2) + ' لـ ' + a.PRO_NAME);
        a.qty = nq.toFixed(2);
        saveItems(items);
    });
    $(document).on('click', '.shop-line .shop-del', function () {
        var code = $(this).closest('.shop-line').data('code'), items = jget('itemarr', {}), a = items[code];
        if (!a) return;
        logPush('* تم حذف المنتج ' + a.PRO_NAME + ' ' + optText(a) + ' - الكمية: ' + a.qty + ' - الخصم: ' + a.dis);
        delete items[code];
        saveItems(items);
    });
    $(document).on('click', '.shop-line .shop-edit, .shop-line .sl-name', function () {
        var code = $(this).closest('.shop-line').data('code'), a = (jget('itemarr', {}) || {})[code];
        if (a) openSheet(a.PRODUCT_ID, code);
    });

    /* ---------- ورقة المنتج ---------- */
    function groups(p) { return p.OPTION_GROUP && Object.keys(p.OPTION_GROUP).length ? p.OPTION_GROUP : null; }
    function cartQty(code, skip) {
        var it = (jget('itemarr', {}) || {})[code];
        return it && code !== skip ? parseInt(it.qty, 10) || 0 : 0;
    }
    function codeAvail(code, p) { return codeStock(code, stid()) - cartQty(code.PRO_CODE, SH.edit); }
    function matchCode(p) {
        var g = groups(p), codes = p.CODES || {};
        if (!g) { var k = Object.keys(codes)[0]; return k ? codes[k] : null; }
        var keys = Object.keys(g);
        if (!keys.every(function (x) { return SH.sel[x]; })) return null;
        var want = keys.map(function (x) { return String(SH.sel[x]); }).sort().join(',');
        var found = null;
        Object.keys(codes).forEach(function (k) {
            if ((codes[k].OPTION_VAL_ID || []).map(String).sort().join(',') === want) found = codes[k];
        });
        return found;
    }
    function optionAvailable(p, gid, vid) {
        var g = groups(p), codes = p.CODES || {}, ok = false;
        Object.keys(codes).forEach(function (k) {
            var c = codes[k], ids = (c.OPTION_VAL_ID || []).map(String);
            if (ids.indexOf(String(vid)) < 0) return;
            var good = Object.keys(g).every(function (h) { return h === String(gid) || !SH.sel[h] || ids.indexOf(String(SH.sel[h])) >= 0; });
            if (good && (codeAvail(c, p) > 0 || isBooking(c, p))) ok = true;
        });
        return ok;
    }
    function openSheet(pid, editCode) {
        var p = products()[pid];
        if (!p) { toast('w', 'المنتج غير متاح'); return; }
        if (!stid()) { toast('w', 'اختر العميل والعنوان أولًا'); return; }
        SH.cur = p; SH.edit = editCode || null; SH.sel = {}; SH.code = null;
        var g = groups(p), it = editCode ? (jget('itemarr', {}) || {})[editCode] : null;
        if (it && g) {
            Object.keys(g).forEach(function (gid) {
                (it.OPTION_VAL_ID || []).forEach(function (v) { if (g[gid].OPTION && g[gid].OPTION[v]) SH.sel[gid] = String(v); });
            });
        }
        var h = '<div class="ss-head"><i class="img-bg" style="background-image:url(\'' + img(p) + '\')"></i><img src="' + img(p) + '" alt=""></div><button type="button" class="ss-x" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button><div class="ss-scroll"><div class="ss-title"><h2>' + esc(p.PRO_NAME) + '</h2><div class="ss-cat">' + esc(p.CAT_NAME) + '</div></div><div class="ss-body">';
        if (g) Object.keys(g).forEach(function (gid) {
            h += '<div class="ss-grp"><b>' + esc(g[gid].GROUP_NAME) + '</b><div class="ss-opts" data-gid="' + esc(gid) + '">';
            Object.keys(g[gid].OPTION).forEach(function (vid) {
                h += '<button type="button" class="ss-o" data-vid="' + esc(vid) + '">' + esc(g[gid].OPTION[vid].VAL_NAME) + '</button>';
            });
            h += '</div></div>';
        });
        h += '<div class="ss-info" id="ssInfo">' + (g ? 'اختر الصفات لعرض السعر والمخزون' : '') + '</div>' +
            '<div class="ss-form"><div><label for="ssPrice" id="ssPriceL">السعر</label><input id="ssPrice" type="number" inputmode="decimal" min="0" step="any" disabled><div class="ss-err" id="ssErr"></div></div>' +
            '<div><label>الكمية</label><div class="ss-step"><button type="button" id="ssMinus" aria-label="إنقاص">−</button><input id="ssQty" type="number" inputmode="numeric" min="1" step="1" value="1"><button type="button" id="ssPlus" aria-label="زيادة">+</button></div></div></div>' +
            '<button type="button" class="ss-go" id="ssGo" disabled>' + (editCode ? 'حفظ التعديل' : 'أضف للسلة') + '</button></div></div></div>';
        $('#shopSheet').html(h);
        $('#shopOv').addClass('on');
        $('body').addClass('shop-lock');
        if (it) { $('#ssQty').val(parseInt(it.qty, 10) || 1); }
        paintSheet(it ? (num(it.CODE_PRICE) - num(it.dis)) : null);
    }
    function paintSheet(presetPrice) {
        var p = SH.cur, g = groups(p);
        if (g) $('#shopSheet .ss-opts').each(function () {
            var gid = String($(this).data('gid'));
            $(this).find('.ss-o').each(function () {
                var vid = String($(this).data('vid'));
                $(this).toggleClass('on', String(SH.sel[gid]) === vid).toggleClass('off', !optionAvailable(p, gid, vid));
            });
        });
        SH.code = matchCode(p);
        var c = SH.code, $i = $('#ssInfo'), $p = $('#ssPrice');
        if (!c) { $p.prop('disabled', true).val(''); $('#ssPriceL').text('السعر'); $('#ssGo').prop('disabled', true); return; }
        SH.av = codeAvail(c, p);
        var book = isBooking(c, p);
        $i.removeClass('ok lo no');
        if (SH.av > 8) $i.addClass('ok').html('<i class="fa-solid fa-circle-check"></i> متوفر بالمخزن');
        else if (SH.av > 0) $i.addClass('lo').html('<i class="fa-solid fa-triangle-exclamation"></i> متبقي ' + (+SH.av) + ' قطع فقط');
        else if (book) $i.addClass('lo').text('يُشحن عند توفر الكمية');
        else $i.addClass('no').text('غير متوفر حاليًا');
        $('#ssPriceL').text('السعر (من ' + money(c.LOWEST_PRICE) + ' إلى ' + money(c.CODE_PRICE) + ' ج)');
        $p.prop('disabled', false);
        if (presetPrice != null || $p.val() === '') $p.val(presetPrice != null ? presetPrice : c.CODE_PRICE);
        validateSheet();
    }
    function validateSheet() {
        var c = SH.code; if (!c) return;
        var price = num($('#ssPrice').val()), q = parseInt($('#ssQty').val(), 10), e = '', book = isBooking(c, SH.cur);
        if (!(price > 0)) e = 'اكتب السعر';
        else if (price > num(c.CODE_PRICE)) e = 'الحد الأقصى للسعر ' + money(c.CODE_PRICE) + ' ج';
        else if (price < num(c.LOWEST_PRICE)) e = 'الحد الأدنى للسعر ' + money(c.LOWEST_PRICE) + ' ج';
        else if (!(q >= 1)) e = 'الكمية لا تقل عن 1';
        else if (!book && q > SH.av) e = SH.av > 0 ? 'الكمية المتاحة ' + SH.av + ' فقط' : 'غير متوفر حاليًا';
        $('#ssPrice').toggleClass('bad', !!e && e.indexOf('الكمية') !== 0 && e.indexOf('غير') !== 0);
        $('#ssErr').text(e);
        $('#ssGo').prop('disabled', !!e);
    }
    function closeSheet() { $('#shopOv').removeClass('on'); $('body').removeClass('shop-lock'); SH.cur = null; SH.edit = null; }

    $(document).on('click', '#shopSheet .ss-o', function () {
        if ($(this).hasClass('off')) return;
        var gid = String($(this).parent().data('gid')), vid = String($(this).data('vid'));
        SH.sel[gid] = vid; $('#ssPrice').val('');
        paintSheet(null);
    });
    $(document).on('input change', '#ssPrice, #ssQty', validateSheet);
    $(document).on('click', '#ssPlus', function () { $('#ssQty').val((parseInt($('#ssQty').val(), 10) || 0) + 1); validateSheet(); });
    $(document).on('click', '#ssMinus', function () { $('#ssQty').val(Math.max(1, (parseInt($('#ssQty').val(), 10) || 2) - 1)); validateSheet(); });
    $(document).on('click', '#shopSheet .ss-x', closeSheet);
    $(document).on('click', '#shopOv', function (e) { if (e.target.id === 'shopOv') closeSheet(); });
    $(document).on('keydown', function (e) { if (e.key === 'Escape' && $('#shopOv').hasClass('on')) closeSheet(); });

    $(document).on('click', '#ssGo', function () {
        var p = SH.cur, c = SH.code; if (!p || !c) return;
        validateSheet(); if ($(this).prop('disabled')) return;
        var items = jget('itemarr', {}) || {}, price = num($('#ssPrice').val()), q = parseInt($('#ssQty').val(), 10);
        var before = cartQty(c.PRO_CODE, SH.edit), stock = codeStock(c, stid());
        var old = SH.edit ? items[SH.edit] : null;
        if (SH.edit) delete items[SH.edit];
        var ex = items[c.PRO_CODE], total = q + (ex ? parseInt(ex.qty, 10) || 0 : 0);
        if (!ex && typeof window.orderLimitMsg === 'function') {
            var lm = window.orderLimitMsg(jget('newOrder', {}), items, jget('orderlog', []), 1);
            if (lm) { if (old) items[SH.edit] = old; toast('e', lm); return; }
        }
        var item = $.extend({}, c, {
            qty: total.toFixed(2),
            dis: (num(c.CODE_PRICE) - price).toFixed(2),
            PRO_NAME: p.PRO_NAME, CAT_NAME: p.CAT_NAME, PRO_IMG_LINK: p.PRO_IMG_LINK || c.PRO_IMG_LINK || '',
            PRODUCT_ID: c.PRODUCT_ID || p.PRO_ID,
            OPTION_TEXT: c.OPTION_TEXT || {},
            STQTY: stock - before
        });
        var opt = optText(item);
        if (old) logPush('* تم تعديل المنتج ' + p.PRO_NAME + ' ' + opt + ' - الكمية: ' + item.qty + ' - الخصم: ' + item.dis);
        else if (ex) logPush('* تم تغيير الكمية من ' + parseFloat(ex.qty).toFixed(2) + ' إلى ' + item.qty + ' لـ ' + p.PRO_NAME);
        else logPush('* تم إضافة المنتج ' + p.PRO_NAME + ' - ' + opt + ' - الكمية: ' + item.qty + ' - الخصم: ' + item.dis);
        items[c.PRO_CODE] = item;
        var src = this.getBoundingClientRect();
        closeSheet();
        saveItems(items);
        flyTo(src, p);
        var $l = $('.shop-line[data-code="' + String(c.PRO_CODE).replace(/"/g, '') + '"]').addClass('flash');
        setTimeout(function () { $l.removeClass('flash'); }, 1400);
        bump();
    });
    function flyTo(r, p) {
        var t = ($(window).width() > 900 ? $('#shopSide') : $('#shopBar'))[0]; if (!t) return;
        var tr = t.getBoundingClientRect(), f = document.createElement('img');
        f.src = (p && p.PRO_IMG_LINK) || NOIMG; f.className = 'shop-fly';
        f.style.left = (r.left + r.width / 2 - 24) + 'px'; f.style.top = (r.top - 10) + 'px';
        document.body.appendChild(f);
        requestAnimationFrame(function () {
            f.style.transform = 'translate(' + (tr.left + tr.width / 2 - r.left - r.width / 2) + 'px,' + (tr.top - r.top) + 'px) scale(.25)';
            f.style.opacity = '.15';
        });
        setTimeout(function () { f.remove(); }, 900);
    }
    function bump() { var b = document.getElementById('shopBarCount'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }

    /* نفس واجهة الدالة القديمة: فتح المنتج أو التركيز على الكتالوج */
    window.handleAddProduct = function (id, code) {
        loadProductsAsync(function () {
            if (id && id !== 'undefined') openSheet(id, code && code !== 'undefined' ? code : null);
            else { var el = document.getElementById('shopSearch'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); } }
        });
    };

    /* إعادة ترتيب لوحة السلة (نفس العناصر والمعرّفات — أزرار التعديل داخل البطاقات بدل أشرطة مستقلة) */
    function restructureSide($form) {
        var $inv = $form.find('.invoice').first(), $info = $inv.find('.invoice-info').first();
        if (!$inv.length || !$info.length) return;
        // 1) صف الأسعار في سطر واحد، وزر تعديل الشحن في آخر السطر
        var ship = $('#shipping_rate').html() || '', tp = $('#orderprice').text() || '0.00', tt = $('#ordertotal').html() || '',
            $editShip = $('#edit_shipping').detach();
        var $sumRow = $('#orderprice').closest('.row');
        var $prices = $('<div id="shopPrices" class="shop-prices"><div class="spc"><small>قيمة الفاتورة</small><b id="orderprice">' + esc(tp) + '</b></div>' +
            '<div class="spc"><small>الشحن</small><b id="shipping_rate">' + ship + '</b></div>' +
            '<div class="spc tot"><small>الإجمالي</small><b id="ordertotal">' + tt + '</b></div><span class="sp-end"></span></div>');
        $sumRow.remove();
        $prices.find('.sp-end').append($editShip);
        $('#shopSide .shop-side-h').after($prices);
        // 2) بطاقة العميل: زر التعديل داخل البطاقة نفسها
        var $cust = $('<div class="sc-card sc-cust"></div>'), $editCli = $form.find('.editcliOrder').detach();
        $cust.append($editCli).append($('#clientStatuse').closest('address').detach());
        // 3) سطر الشحن: النص + زر التعديل في آخر السطر
        var $ship = $('<div class="sc-line sc-ship"></div>');
        $ship.append($('#shippingdate').detach()).append($form.find('.edit_shippingDate').detach());
        // 4) سطر الملاحظات: النص + أزرار الحذف والتعديل في آخر السطر
        var $note = $('<div class="sc-line sc-note"></div>');
        $note.append($('#clientComment').detach()).append($('<span class="sc-btns"></span>').append($form.find('.del_clientComment').detach()).append($form.find('.edit_clientComment').detach()));
        $info.removeClass('row').addClass('shop-info').empty().append($cust).append($ship).append($note);
        // 5) منطقة الأصناف: صندوق واضح بعنوان وتمرير داخلي
        var $tw = $inv.find('.table-responsive-sm').first(), $itemsRow = $tw.closest('.row');
        var $box = $('<section class="shop-items" aria-label="أصناف الأمر"><header><span><i class="fa-solid fa-basket-shopping"></i> الأصناف <b id="shopItemsN">0</b></span><button type="button" id="shopAddMore"><i class="fa-solid fa-plus"></i> إضافة صنف</button></header><div class="si-body"></div></section>');
        $box.find('.si-body').append($tw.detach());
        $itemsRow.empty().append($box);
    }
    $(document).on('click', '#shopAddMore', function () {
        $('#shopSide').removeClass('open'); $('body').removeClass('shop-lock');
        var el = document.getElementById('shopSearch'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
    });

    /* ---------- موعد الشحن وقيمة الشحن (نفس البيانات والسجل — واجهة أبسط) ---------- */
    function ymd(d) {
        var z = new Date(d); if (isNaN(z)) return '';
        return z.getFullYear() + '-' + ('0' + (z.getMonth() + 1)).slice(-2) + '-' + ('0' + z.getDate()).slice(-2);
    }
    function arDate(d) { try { return new Date(d).toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ymd(d); } }
    // نزيل المعالجات القديمة ونستبدلها (وإلا ظهرت النافذتان معًا)
    $(document).off('click', '.edit_shippingDate').on('click', '.edit_shippingDate', function () {
        var o = jget('newOrder', null); if (!o || typeof Swal === 'undefined') return;
        var min = new Date(addDays(new Date(), parseInt(o.shipDays, 10) || 0)), cur = new Date(o.shipDate);
        if (isNaN(cur) || cur < min) cur = min;
        var minS = ymd(min);
        function chip(label, n) { return '<button type="button" class="sd-chip" data-d="' + ymd(new Date(min.getTime() + n * 86400000)) + '">' + label + '</button>'; }
        Swal.fire({
            title: 'موعد الشحن',
            customClass: { popup: 'shop-swal' },
            html: '<div class="sd-note"><i class="fa-solid fa-circle-info"></i> أقرب موعد متاح: <b>' + esc(arDate(min)) + '</b></div>' +
                '<input id="sdDate" type="date" class="sd-input" min="' + minS + '" value="' + ymd(cur) + '">' +
                '<div class="sd-chips">' + chip('أقرب موعد', 0) + chip('بعد يوم', 1) + chip('بعد 3 أيام', 3) + chip('بعد أسبوع', 7) + '</div>' +
                '<label class="sd-check"><input type="checkbox" id="sdExact"' + (o.shipWaiting == 0 ? ' checked' : '') + '><span>تسليم الشحنة في الموعد المحدد بالضبط</span></label>',
            showCancelButton: true, confirmButtonText: 'تأكيد', cancelButtonText: 'إلغاء',
            didOpen: function () { $('.sd-chip').on('click', function () { $('#sdDate').val($(this).data('d')); }); },
            preConfirm: function () {
                var v = $('#sdDate').val();
                if (!v) { Swal.showValidationMessage('اختر تاريخ الشحن'); return false; }
                if (v < minS) { Swal.showValidationMessage('لا يمكن اختيار تاريخ قبل ' + arDate(min)); return false; }
                return { d: new Date(v + 'T00:00:00Z'), exact: $('#sdExact').is(':checked') };
            }
        }).then(function (r) {
            if (!r.isConfirmed || !r.value) return;
            var o2 = jget('newOrder', {}), before = $('#shippingdate').text();
            o2.shipDate = r.value.d; o2.shipWaiting = r.value.exact ? 0 : 1;
            var shown = shippingDateStr(o2.shipDate, o2.shipWaiting);
            logPush('* تم تغير حالة الشحن من : ' + before + ' الى : ' + shown);
            $('#shippingdate').html(shown);
            jset('newOrder', o2);
        });
    });
    $(document).off('click', '#edit_shipping').on('click', '#edit_shipping', function () {
        var o = jget('newOrder', null); if (!o || typeof Swal === 'undefined') return;
        var lo = parseInt(o.shiplow, 10) || 0, hi = parseInt(o.shipmax, 10) || 0, cur = parseInt(o.shipval, 10) || lo;
        Swal.fire({
            title: 'قيمة الشحن',
            customClass: { popup: 'shop-swal' },
            html: '<div class="sd-note"><i class="fa-solid fa-circle-info"></i> المسموح من <b>' + lo + '</b> إلى <b>' + hi + '</b> ج</div>' +
                '<div class="sv-row"><button type="button" id="svM" aria-label="إنقاص"><i class="fa-solid fa-minus"></i></button>' +
                '<input id="editshipval" type="number" inputmode="numeric" class="sd-input" min="' + lo + '" max="' + hi + '" step="1" value="' + cur + '">' +
                '<button type="button" id="svP" aria-label="زيادة"><i class="fa-solid fa-plus"></i></button></div>' +
                '<div class="sd-chips"><button type="button" class="sd-chip" data-v="' + lo + '">الحد الأدنى ' + lo + '</button><button type="button" class="sd-chip" data-v="' + cur + '">الحالي ' + cur + '</button><button type="button" class="sd-chip" data-v="' + hi + '">الحد الأقصى ' + hi + '</button></div>',
            showCancelButton: true, confirmButtonText: 'تأكيد', cancelButtonText: 'إلغاء',
            didOpen: function () {
                var $i = $('#editshipval');
                function chk() { var v = parseInt($i.val(), 10), bad = isNaN(v) || v < lo || v > hi; $i.toggleClass('bad', bad); return !bad; }
                $i.on('input change', chk);
                $('.sd-chip').on('click', function () { $i.val($(this).data('v')); chk(); });
                $('#svM').on('click', function () { $i.val(Math.max(lo, (parseInt($i.val(), 10) || lo) - 1)); chk(); });
                $('#svP').on('click', function () { $i.val(Math.min(hi, (parseInt($i.val(), 10) || lo) + 1)); chk(); });
            },
            preConfirm: function () {
                var v = parseInt($('#editshipval').val(), 10);
                if (isNaN(v) || v < lo || v > hi) { Swal.showValidationMessage('قيمة الشحن لا تقل عن ' + lo + ' ولا تزيد عن ' + hi); return false; }
                return v;
            }
        }).then(function (r) {
            if (!r.isConfirmed || r.value == null) return;
            var o2 = jget('newOrder', {}), price = parseFloat($('#orderprice').text()) || 0, old = num(o2.shipval);
            if (parseInt(r.value, 10) === parseInt(old, 10)) return;
            logPush('* تم تغير قيمة الشحن من ' + old.toFixed(2) + ' الى ' + parseInt(r.value, 10).toFixed(2));
            o2.shipval = parseInt(r.value, 10);
            $('#shipping_rate').html(parseFloat(o2.shipval).toFixed(2));
            $('#ordertotal').html((price + o2.shipval).toFixed(2));
            jset('newOrder', o2);
            updateTotals(jget('itemarr', {}) || {});
        });
    });

    /* ---------- نوافذ الشاشة بنفس الشكل (هاتف/عنوان/اسم/...) ---------- */
    if (typeof Swal !== 'undefined' && !Swal.__shopWrapped) {
        var _fire = Swal.fire;
        Swal.fire = function (a) {
            try {
                if (a && typeof a === 'object' && $('#sreachform:visible,#editClientData:visible,#addorderform:visible').length) {
                    a.customClass = $.extend({}, a.customClass);
                    if ((' ' + (a.customClass.popup || '') + ' ').indexOf(' shop-swal ') < 0) a.customClass.popup = ((a.customClass.popup || '') + ' shop-swal').trim();
                }
            } catch (e) { }
            return _fire.apply(this, arguments);
        };
        Swal.__shopWrapped = true;
    }

    /* ---------- شاشة البحث عن العميل (هيدر أزرق + خطوات + شريط بحث) ---------- */
    function heroHtml(id, title, sub) {
        return '<div id="' + id + '" class="cl-hero"><div class="cl-steps"><span class="on"><b>1</b>العميل</span><i></i><span><b>2</b>المنتجات</span><i></i><span><b>3</b>التأكيد</span></div>' +
            '<h2>' + title + '</h2><p class="cl-sub">' + sub + '</p></div>';
    }
    function setSub(t) { $('#clHero .cl-sub').text(t); }
    function dressSearch() {
        var $f = $('#fchcil'); if (!$f.length || $('#clHero').length) return;
        $f.before(heroHtml('clHero', 'اختيار العميل', 'ابحث برقم الهاتف أو أضف عميلًا جديدًا'));
        $f.find('#clisreach').before('<i class="fa-solid fa-phone cl-ph"></i>');
        $('#btnSearchClient').append('<span class="sf-t">بحث</span>');
        $('#btnAddClient').append('<span class="sf-t">عميل جديد</span>');
        // زر "عميل جديد" ينتقل تحت الشريط (نفس الزر ونفس المعالج) مع تلميح وفاصل "أو"
        $f.after('<div class="cl-after"><p class="cl-hint"><i class="fa-regular fa-lightbulb"></i> اكتب الرقم كما هو مسجّل تمامًا</p><div class="cl-or"><span>أو</span></div></div>');
        $('.cl-after').append($('#btnAddClient'));
        var $r = $('#result');
        if ($r.length && window.MutationObserver) new MutationObserver(function () {
            if ($r.find('.nf-add').length) return;
            if (!$.trim($r.html())) { setSub('ابحث برقم الهاتف أو أضف عميلًا جديدًا'); return; }
            if (/لا يوجد بيانات مسجلة لهذا الرقم/.test($r.text())) {
                var num = $('<div>').text($('#clisreach').val() || '').html();
                $r.html('<div class="nf-card"><div class="nf-ic"><i class="fa-solid fa-user-slash"></i></div><b>لا يوجد عميل مسجل بهذا الرقم</b>' +
                    '<div class="nf-num">' + num + '</div><p>سجّله الآن وسيتم تعبئة الرقم تلقائيًا</p><button type="button" class="nf-add"><i class="fa-solid fa-user-plus"></i> إضافة عميل جديد بهذا الرقم</button></div>');
                setSub('لا يوجد عميل بهذا الرقم');
            } else if ($r.find('#clientview').length) {
                setSub('تم العثور على العميل');
            }
        }).observe($r[0], { childList: true });
    }
    $(document).on('click', '.nf-add', function () { $('#btnAddClient').trigger('click'); });
    $(dressSearch);

    /* ---------- شاشة عميل جديد: هيدر + شريط حفظ/إلغاء ثابت (يستدعي نفس زرّي الحفظ والإلغاء الأصليين) ---------- */
    function dressAddClient() {
        var $f = $('#addClientform'); if (!$f.length || $('#cbBar').length) return;
        $f.prepend(heroHtml('clHero2', 'عميل جديد', 'أدخل بيانات العميل وعنوانه'));
        $f.append('<div id="cbBar" class="cb-bar"><button type="button" class="cb-save"><i class="fa-solid fa-check"></i> حفظ العميل</button><button type="button" class="cb-cancel">إلغاء</button></div>');
    }
    $(document).on('click', '#cbBar .cb-save', function () { $('#btnSave').first().trigger('click'); });
    $(document).on('click', '#cbBar .cb-cancel', function () { $('#btnCancel').first().trigger('click'); });
    $(dressAddClient);
    // تحسين عناوين الحقول بعد بناء النموذج (الحقول نفسها لا تتغير)
    function decorateAddClient() {
        var $f = $('#addClientform'); if (!$f.length) return;
        $f.find('label').each(function () {
            var $l = $(this), t = $.trim($l.text());
            if ($l.data('clDone')) return;
            if (t === 'بريد الكترونى') { $l.text('البريد الإلكتروني (اختياري)'); $l.data('clDone', 1); }
            else if (t === 'اسم العميل' || t === 'الهاتف' || t === 'الدولة' || t === 'المحافظة' || t === 'المدينة') { $l.append(' <em class="cl-req">*</em>'); $l.data('clDone', 1); }
            else if (t === 'العنوان' && $l.closest('.row').length) { $l.text('نوع العنوان'); $l.data('clDone', 1); }
        });
        var $w = $('#phoneDiv #whatsapp').closest('.d-flex');
        if ($w.length && !$('#phoneDiv .cl-wlbl').length) $w.before('<span class="cl-wlbl">الرقم مسجّل على:</span>');
        var $t = $('#cli_address');
        if ($t.length && !$t.prev('.cl-lbl').length) $t.before('<label class="cl-lbl">العنوان بالتفصيل <em class="cl-req">*</em></label>');
    }
    // الأزرار (واتساب/تليجرام/نوع العنوان) صارت تُنقر على الشكل نفسه بينما مربع الاختيار الأصلي مخفي: الضغط على النص يغيّر الاختيار
    $(document).on('click', '#addClientform .form-check-label', function (e) {
        var $i = $(this).prevAll('input.form-check-input').first();
        if (!$i.length || $i.prop('disabled')) return;
        e.preventDefault();
        if ($i.is(':radio')) { $i.prop('checked', true); } else { $i.prop('checked', !$i.prop('checked')); }
        $i.trigger('change');
    });
    // أيقونة نوع الهاتف داخل الحقل (تُحدَّد تلقائيًا من الرقم: جوال 010-015 ماعدا 013 | أرضي 02x-03x)
    function telKind(v) {
        v = String(v || '').replace(/\D/g, '');
        if (v.length < 3 || v.charAt(0) !== '0') return '';
        var c = parseInt(v.substr(0, 3), 10);
        if (c >= 10 && c <= 15 && c !== 13) return 'mobile';
        if (c >= 20 && c < 40) return 'land';
        return '';
    }
    function updateTelIcon() {
        var $i = $('#cli_tel'); if (!$i.length) return;
        var k = telKind($i.val()), $p = $('#phoneDiv');
        if (!$p.find('.cl-telico').length) $p.append('<span class="cl-telico" aria-hidden="true"></span>');
        var $ic = $p.find('.cl-telico');
        $ic.attr('class', 'cl-telico' + (k ? ' on ' + k : '')).html(k ? '<i class="fa-solid ' + (k === 'mobile' ? 'fa-mobile-screen-button' : 'fa-phone') + '"></i><small>' + (k === 'mobile' ? 'جوال' : 'أرضي') + '</small>' : '');
        var pos = $i.position();
        if (pos) $ic.css('top', pos.top + ($i.outerHeight() - 24) / 2);
    }
    $(document).on('input keyup change', '#cli_tel', function () { setTimeout(updateTelIcon, 0); });
    $(document).on('click', '#btnAddClient', function () { setTimeout(function () { decorateAddClient(); updateTelIcon(); }, 120); });

    /* ---------- الحافظة: اقتراح استخدام النص المنسوخ (واتساب/ماسنجر) في شاشة البحث ----------
       الحالات: granted (ممنوح: نقترح النص مباشرة) | prompt (لم يُسأل بعد: بطاقة شرح + شكل رسالة المتصفح) | denied (مرفوض: تنبيه صغير + شرح التفعيل) */
    (function () {
        var state = 'unknown', seen = '';
        try { seen = sessionStorage.getItem('clipSeen') || ''; } catch (e) { }
        function norm(t) { return String(t || '').replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6F0; }); }
        function hasPhone(t) { return /(?:\+?20|0020)?0?1[0125]\d{8}/.test(norm(t).replace(/[\s\-.]/g, '')); }
        function esc(t) { return $('<div>').text(t).html(); }
        function onSearch() { return $('#sreachform').is(':visible') && $('#fchcil').is(':visible'); }
        function seenSet(t) { seen = t; try { sessionStorage.setItem('clipSeen', t); } catch (e) { } }
        function closeCard() { $('#clipCard').remove(); }
        // شرح الاستخدام + مثال (يُستخدم في بطاقة الطلب وفي نافذة المعلومات)
        function whatHtml() {
            return '<div class="clp-sec"><b>بنستخدمها في إيه؟</b><p>لو نسخت بيانات العميل من واتساب أو ماسنجر، الصفحة تجهّز الاسم والهاتف والعنوان وتدوّر على العميل بدل ما تكتبهم بإيدك. بنقرأ الحافظة عند فتح الصفحة والرجوع لها فقط، ولا نحفظ منها شيئًا. وبتشوف البيانات وتأكدها قبل أي حفظ.</p></div>' +
                '<div class="clp-sec"><b>مثال</b><div class="clp-ex"><div class="clp-ex-in"><small>النص المنسوخ</small>أحمد إبراهيم 01125133341<br>حلوان - 15 شارع برهان</div>' +
                '<div class="clp-ex-arrow"><i class="fa-solid fa-arrow-down"></i></div>' +
                '<div class="clp-ex-out"><small>اللي بنجهّزه</small>الاسم: أحمد إبراهيم · الهاتف: 01125133341<br>المحافظة: القاهرة · المدينة: حلوان · العنوان: 15 شارع برهان</div></div></div>';
        }
        // لغة واجهة المتصفح: أسماء الخيارات في إعدادات المتصفح تظهر بها، فنكتبها بلغة المتصفح وبجانبها اللغة الأخرى
        var BL = String(navigator.language || 'ar').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
        function term(ar, en) { return BL === 'ar' ? '<b>' + ar + '</b> <span class="clp-alt">(' + en + ')</span>' : '<b>' + en + '</b> <span class="clp-alt">(' + ar + ')</span>'; }
        function howHtml() {
            return '<div class="clp-sec"><b>إزاي تفعّل الإذن؟</b><ol class="clp-steps">' +
                '<li><b>كروم على الكمبيوتر:</b> اضغط على أيقونة القفل 🔒 (أو ⚙) بجوار رابط الصفحة ← ' + term('إعدادات الموقع', 'Site settings') + ' ← ' + term('الحافظة', 'Clipboard') + ' ← ' + term('السماح', 'Allow') + '، ثم حدّث الصفحة.</li>' +
                '<li><b>كروم على الموبايل:</b> اضغط على أيقونة القفل بجوار الرابط ← ' + term('الأذونات', 'Permissions') + ' ← ' + term('الحافظة', 'Clipboard') + ' ← ' + term('السماح', 'Allow') + '.</li>' +
                '<li><b>الآيفون (سفاري):</b> مفيش إذن دائم؛ في كل مرة بتظهر فقاعة ' + term('لصق', 'Paste') + ' اضغط عليها.</li></ol></div>';
        }
        // شكل رسالة المتصفح التي ستظهر (بلغة المتصفح)
        function browserMock() {
            var ar = BL === 'ar';
            return '<div class="clp-bm" dir="' + (ar ? 'rtl' : 'ltr') + '"><div class="clp-bm-t"><i class="fa-solid fa-lock"></i> ' + esc(location.hostname) + ' <span>' + (ar ? 'يريد أن:' : 'wants to') + '</span></div>' +
                '<div class="clp-bm-b"><i class="fa-regular fa-clipboard"></i> ' + (ar ? 'يطّلع على النصوص والصور المنسوخة في الحافظة' : 'See text and images copied to the clipboard') + '</div>' +
                '<div class="clp-bm-a"><span class="alw">' + (ar ? 'السماح' : 'Allow') + '</span><span class="blk">' + (ar ? 'حظر' : 'Block') + '</span></div>' +
                '<div class="clp-bm-hint"><i class="fa-solid fa-hand-point-up"></i> ' + (ar ? 'اضغط «السماح»' : 'Tap “Allow”') + '</div></div>';
        }
        function card(kind, text) {
            if ($('#clipCard').length) return;
            var h = '<div id="clipCard" class="clp-ov"><div class="clp-box"><button type="button" class="clp-x" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button><div class="clp-ic"><i class="fa-regular fa-clipboard"></i></div>';
            if (kind === 'found') {
                var pv = $.trim(text).replace(/\s+/g, ' '); if (pv.length > 110) pv = pv.substr(0, 110) + '…';
                h += '<h3>وجدنا نصًا منسوخًا فيه رقم هاتف</h3><div class="clp-pv">' + esc(pv) + '</div>' +
                    '<p>عند الضغط على «استخدام النص» نقرأ منه الاسم والهاتف والعنوان وندوّر على العميل. بتشوف البيانات وتأكدها قبل أي حفظ.</p>' +
                    '<button type="button" class="clp-go" data-act="use"><i class="fa-solid fa-wand-magic-sparkles"></i> استخدام النص المنسوخ</button>';
            } else {
                h += '<h3>استخدم النص المنسوخ بضغطة واحدة</h3>' + whatHtml() +
                    '<div class="clp-sec"><b>هتظهر لك رسالة من المتصفح</b><p>بعد ما تضغط الزر الأخضر هيظهر مربع زي ده (الشكل قد يختلف قليلًا حسب المتصفح). اضغط ' + term('السماح', 'Allow') + ':</p>' + browserMock() +
                    '<p class="clp-mini">على الموبايل ممكن تظهر فقاعة صغيرة مكتوب عليها «لصق» بدل المربع، اضغط عليها.</p></div>' +
                    '<button type="button" class="clp-go" data-act="ask"><i class="fa-solid fa-paste"></i> تمام، اطلب الإذن</button>';
            }
            h += '<button type="button" class="clp-skip">متابعة بدون</button></div></div>';
            $('body').append(h);
            if (text) $('#clipCard').data('t', text);
        }
        // تنبيه صغير أعلى البحث (داخل الهيدر) عندما لا يوجد إذن
        function notice() {
            $('#clipNotice').remove();
            if (state === 'granted' || !$('#clHero').length) return;
            var msg = state === 'denied' ? 'الحافظة محظورة لهذا الموقع' : 'لم تسمح بقراءة الحافظة';
            $('#clHero').append('<button type="button" id="clipNotice" class="clp-note" data-act="info"><i class="fa-solid fa-triangle-exclamation"></i><span>' + msg + '</span><i class="fa-solid fa-circle-info clp-info"></i></button>');
        }
        function infoDialog() {
            var denied = state === 'denied';
            var html = '<div class="clp-dlg">' + (denied ? '<div class="clp-warn"><i class="fa-solid fa-triangle-exclamation"></i> الصلاحية غير موجودة، فلن يظهر لك النص المنسوخ تلقائيًا.</div>' : '') + whatHtml() + howHtml() + '</div>';
            Swal.fire({ title: 'الوصول للحافظة', html: html, showCancelButton: !denied ? true : false, showConfirmButton: !denied, confirmButtonText: 'السماح الآن', cancelButtonText: 'إغلاق', showCloseButton: true, width: 520 })
                .then(function (r) { if (r && r.isConfirmed) read(true); });
        }
        // قراءة الحافظة. gesture=true: بضغطة المستخدم (يظهر طلب الإذن إن لزم) | false: بصمت (فقط لو الإذن ممنوح)
        function read(gesture) {
            if (!navigator.clipboard || !navigator.clipboard.readText) { if (gesture) Swal.fire('غير مدعوم', 'متصفحك لا يدعم قراءة الحافظة. استخدم اللصق داخل خانة البحث.', 'info'); return; }
            navigator.clipboard.readText().then(function (t) {
                state = 'granted'; notice(); closeCard();
                t = t || '';
                if (!$.trim(t)) { if (gesture) Swal.fire({ icon: 'info', title: 'الحافظة فارغة', timer: 1800, showConfirmButton: false }); return; }
                if (!hasPhone(t)) { if (gesture) Swal.fire({ icon: 'info', title: 'النص المنسوخ لا يحتوي رقم هاتف', timer: 2200, showConfirmButton: false }); return; }
                if (gesture) { seenSet(t); if (window.useClipboardText) window.useClipboardText(t); return; }
                if (t === seen || !onSearch()) return;
                card('found', t);
            }).catch(function () {
                if (gesture) { state = 'denied'; closeCard(); notice(); }
            });
        }
        function check(silent) {
            if (!onSearch()) return;
            if (state === 'granted') read(false);
            else if (state !== 'denied' && !silent && !$('#clipCard').length) card('ask');
        }
        function init() {
            if (!$('#clHero').length) return;
            var go = function () { notice(); setTimeout(function () { check(false); }, 400); };
            if (navigator.permissions && navigator.permissions.query) {
                navigator.permissions.query({ name: 'clipboard-read' }).then(function (r) {
                    state = r.state; r.onchange = function () { state = r.state; notice(); };
                    go();
                }).catch(function () { go(); });
            } else go();
        }
        $(document).on('click', '#clipCard .clp-x,#clipCard .clp-skip', function () { var t = $('#clipCard').data('t'); if (t) seenSet(t); closeCard(); });
        $(document).on('click', '#clipCard .clp-go', function () { read(true); });
        $(document).on('click', '#clipNotice', function () { infoDialog(); });
        $(window).on('focus', function () { setTimeout(function () { check(true); }, 250); });
        $(document).on('visibilitychange', function () { if (!document.hidden) setTimeout(function () { check(true); }, 250); });
        $(function () { setTimeout(init, 600); });
    })();

    /* ---------- بناء الواجهة ---------- */
    function build() {
        var $form = $('#addorderform');
        if (!$form.length || $('#shopLayout').length) return;
        document.body.classList.add('shop-ui');
        var $wrap = $form.children('.overlay-wrapper').first();
        var $layout = $('<div id="shopLayout"></div>');
        var $main = $('<section id="shopMain" aria-label="المنتجات"><div class="shop-tools"><div class="shop-sw"><i class="fa-solid fa-magnifying-glass"></i><input id="shopSearch" type="search" placeholder="ابحث باسم المنتج أو الكود" autocomplete="off"></div><button type="button" id="shopTopCart" class="shop-top-cart" aria-label="السلة"><i class="fa-solid fa-cart-shopping"></i><span id="shopTopCount">0</span></button></div>' +
            '<div id="shopCats" class="shop-cats"></div><div id="shopGrid" class="shop-grid">' + new Array(6 + 1).join('<div class="shop-sk"></div>') + '</div></section>');
        var $side = $('<aside id="shopSide"><div class="shop-side-h"><b>السلة</b> <span class="shop-cnt"><span id="shopCount">0</span> قطعة</span><button type="button" id="shopSideClose" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button></div></aside>');
        $wrap.before($layout);
        $layout.append($main).append($side);
        $side.append($wrap);
        restructureSide($form);
        $('body').append('<div id="shopOv" class="shop-ov"><div id="shopSheet" class="shop-sheet" role="dialog" aria-modal="true"></div></div>' +
            '<button type="button" id="shopBar" class="shop-bar"><span><i class="fa-solid fa-cart-shopping"></i> السلة (<b id="shopBarCount">0</b>)</span><span id="shopBarTotal">0 ج</span></button>');
        $('#itemorder #addPorduct td label').text('+ إضافة صنف');
        $(document).on('input', '#shopSearch', function () { SH.q = this.value; paintGrid(); });
        $(document).on('click', '#shopCats .shop-chip', function () {
            if ($(this).is('[data-grp]')) { SH.grp = String($(this).data('grp')); SH.cat = 'all'; } else { var c = String($(this).data('cat')); SH.cat = (SH.cat === c) ? 'all' : c; }
            paintCats(); paintGrid();
        });
        $(document).on('click', '#shopGrid .shop-card:not(.is-out)', function () { openSheet($(this).data('pid')); });
        $(document).on('click', '#shopBar, #shopTopCart', function () { $('#shopSide').addClass('open'); $('body').addClass('shop-lock'); });
        $(document).on('click', '#shopSideClose', function () { $('#shopSide').removeClass('open'); $('body').removeClass('shop-lock'); });
        repaintCart();
        // نبدأ التحميل عند ظهور نموذج الأمر (بعد اختيار العميل)
        var started = false;
        function start() { if (started) return; if ($form.is(':visible')) { started = true; refreshCatalog(); repaintCart(); } }
        function fit() { var w = $form[0].offsetWidth; if (w > 0) document.body.classList.toggle('shop-narrow', w < 900); }
        function sync() { document.body.classList.toggle('shop-active', $form.is(':visible')); fit(); start(); }
        window.addEventListener('resize', fit);
        if (window.ResizeObserver) new ResizeObserver(fit).observe($form[0]);
        new MutationObserver(sync).observe($form[0], { attributes: true, attributeFilter: ['style', 'class'] });
        sync();
    }
    $(build);
})(window.jQuery);

/* ارتفاع الفوتر الثابت (لتثبيت شريط زر العميل فوقه على الموبايل) */
(function () {
    function setFt() {
        var f = document.querySelector('.main-footer');
        var h = f ? Math.round(f.getBoundingClientRect().height) : 0;
        document.documentElement.style.setProperty('--ftH', h + 'px');
    }
    $(setFt);
    $(window).on('resize orientationchange', setFt);
    $(function () { var f = document.querySelector('.main-footer'); if (f && window.ResizeObserver) { new ResizeObserver(setFt).observe(f); } });
})();
