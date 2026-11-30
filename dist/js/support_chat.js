/* واجهة شات الدعم الفني: فقاعات + كروت بيانات الأمر + قرارات + ملاحظات داخلية (للإدارة).
 * تعتمد على: jQuery، urlApi، sendRequest (من main.js/custom.js). لا تغيّر أي منطق في الخادم. */
window.SupportChat = (function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const state = { mode: 'reply', osid: 0, ptype: 0, lastDay: '', sel: {}, seen: new Set(), after: '', mineUnread: new Set(), me: null };
    const setMe = res => { if (res && res.me != null) state.me = String(res.me); };
    // قبل التحميل الأول: نصفّر المؤشرات
    function resetCursor() { state.seen = new Set(); state.after = ''; state.mineUnread = new Set(); state.lastDay = ''; }
    const TYPE_TITLE = { order: ['📋', 'بيانات الأمر'], log: ['🕘', 'سجل الأمر'], ship: ['🚚', 'حركة الشحن'], stock: ['📦', 'المنتجات والتوفر'] };
    const STATE_LBL = { ok: ['a', 'متاح'], low: ['l', 'كمية محدودة'], none: ['x', 'غير متاح'] };

    const dayOf = d => String(d || '').slice(0, 10);
    const timeOf = d => String(d || '').slice(11, 16);
    function dayLabel(d) {
        const t = new Date(), p = n => String(n).padStart(2, '0');
        const today = `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
        const y = new Date(t.getTime() - 864e5), yest = `${y.getFullYear()}-${p(y.getMonth() + 1)}-${p(y.getDate())}`;
        return d === today ? 'اليوم' : d === yest ? 'أمس' : d;
    }

    /* ---------- الكروت (البيانات كلها تمر عبر esc لأنها لقطة من الخادم) ---------- */
    function cardBody(p, admin) {
        if (!p) return '';
        if (p.t === 'order') {
            const kv = [['رقم الأمر', p.no], ['الحالة', p.status], ['العميل', p.client], ['المدينة', p.city], ['المندوب', p.courier || '—'],
                ['تاريخ الإنشاء', dayOf(p.created)], ['تاريخ الشحن', dayOf(p.shipped) || '—'], ['عدد الأصناف', p.items]];
            return `<div class="sc-kv">${kv.map(([k, v]) => `<b>${esc(k)}</b><span>${esc(v)}</span>`).join('')}</div>`;
        }
        if (p.t === 'log') {
            return `<div class="sc-tl">${(p.rows || []).map(r => `<div><span class="sc-dot"></span><span>${esc(r.x)}<i>${esc(r.d)}</i></span></div>`).join('') || '<div class="sc-empty">لا توجد حركات</div>'}</div>`;
        }
        if (p.t === 'ship') {
            return `<div class="sc-tl">${(p.rows || []).map(r => `<div><span class="sc-dot g"></span><span>${esc(r.x)}${r.by ? ' — ' + esc(r.by) : ''}<i>${esc(r.d)}</i></span></div>`).join('') || '<div class="sc-empty">لا توجد حركة شحن بعد</div>'}</div>`;
        }
        if (p.t === 'stock') {
            return (p.rows || []).map(r => {
                const s = STATE_LBL[r.s] || STATE_LBL.none;
                return `<div class="sc-pr"><span class="sc-n">${esc(r.n)}<i>${r.o ? esc(r.o) + ' · ' : ''}الكمية ${esc(r.q)}</i></span><span class="sc-st ${s[0]}">${s[1]}</span></div>`;
            }).join('') || '<div class="sc-empty">لا توجد منتجات</div>';
        }
        return '';
    }
    function card(p, meta, admin) {
        if (!p) return '';
        if (p.t === 'decision') {
            return `<div class="sc-card sc-dec ${p.code === 'rejected' ? 'no' : 'ok'}"><div class="sc-dh">${p.code === 'rejected' ? '✖' : '✔'} ${esc(p.text)}</div>${p.note ? `<div class="sc-dn">${esc(p.note)}</div>` : ''}<div class="sc-cf">${esc(meta)}</div></div>`;
        }
        const tt = TYPE_TITLE[p.t] || ['•', ''];
        return `<div class="sc-card"><div class="sc-ch">${tt[0]} ${esc(tt[1])}<small>${esc(meta)}</small></div>${cardBody(p, admin)}</div>`;
    }

    /* ---------- الفقاعات ---------- */
    function bubble(x, ptype) {
        if (x.OSTX_ID) {
            if (state.seen.has(x.OSTX_ID)) return '';        // وصلت من قبل
            state.seen.add(x.OSTX_ID);
        }
        // المؤشر من تواريخ الخادم فقط (ساعة جهازي قد تختلف عن ساعة الخادم وتجعل التحديث يتخطى رسائل جديدة)
        if (!x.__local && x.OSTX_DATE && String(x.OSTX_DATE) > state.after) state.after = String(x.OSTX_DATE);
        let out = '';
        const d = dayOf(x.OSTX_DATE);
        if (d && d !== state.lastDay) { state.lastDay = d; out += `<div class="sc-day"><span>${esc(dayLabel(d))}</span></div>`; }
        // رسالتي = أنا مرسلها (بالمستخدم وليس بنوع الصفحة، فمستخدمان من نفس النوع لا يختلطان)
        const me = state.me != null ? state.me : ((typeof userlogin_data !== 'undefined' && userlogin_data && userlogin_data.ui != null) ? String(userlogin_data.ui) : null);
        const mine = me !== null && x.OSTX_USER_ID != null ? String(x.OSTX_USER_ID) === me : Number(x.OSTX_USER_TYPE) === Number(ptype);
        if (mine && !Number(x.OSTX_READ) && x.OSTX_ID && !Number(x.OSTX_INTERNAL)) state.mineUnread.add(x.OSTX_ID);
        const who = mine ? '' : `<div class="sc-who">${esc(x.OSTX_UNAME || '')}</div>`;
        const meta = `<div class="sc-meta"><span>${esc(timeOf(x.OSTX_DATE))}</span>${mine && !x.OSTX_INTERNAL ? `<span class="sc-tick ${Number(x.OSTX_READ) ? 'rd' : ''}">${Number(x.OSTX_READ) ? '✓✓' : '✓'}</span>` : ''}</div>`;
        if (Number(x.OSTX_INTERNAL)) {
            return out + `<div class="sc-int"><small>🔒 ملاحظة داخلية — لا يراها المسوّق · ${esc(x.OSTX_UNAME || '')} ${esc(timeOf(x.OSTX_DATE))}</small>${x.OSTX_MSG}</div>`;
        }
        if (Number(x.OSTX_KIND) > 0 && x.OSTX_PAYLOAD) {
            return out + `<div class="sc-row ${mine ? 'me' : 'ot'}">${card(x.OSTX_PAYLOAD, `${x.OSTX_UNAME || 'الدعم'} · ${timeOf(x.OSTX_DATE)}`)}</div>`;
        }
        return out + `<div class="sc-row ${mine ? 'me' : 'ot'}" data-mid="${esc(x.OSTX_ID || '')}"><div class="sc-msg">${who}<div class="sc-t">${x.OSTX_MSG}</div>${meta}</div></div>`;
    }
    // رسالة أرسلتها الآن (قبل إعادة التحميل)
    function localBubble(text, ok, internal, id) {
        const d = new Date(), p = n => String(n).padStart(2, '0');
        const x = { OSTX_DATE: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:00`, OSTX_USER_TYPE: state.ptype, OSTX_MSG: esc(text), OSTX_READ: 0, OSTX_INTERNAL: internal ? 1 : 0, OSTX_UNAME: 'أنا', OSTX_ID: id || '', OSTX_USER_ID: state.me, __local: true };
        const h = bubble(x, state.ptype);
        return ok ? h : h.replace('sc-meta">', 'sc-meta"><span class="sc-fail">فشل الإرسال</span>');
    }

    /* ---------- الهيدر ---------- */
    function fillHeader($root, res, osid) {
        const msgs = Object.values(res.msg || {}), first = msgs[0] || {};
        const contact = Object.values(res.contact || {}).find(c => String(c.OS_ID) === String(osid)) || {};
        const closed = Number(first.OS_STATUSE != null ? first.OS_STATUSE : contact.OS_STATUSE) === 1;
        $root.find('.sc-title').text(`الدعم الفني — تذكرة #${osid}`);
        $root.find('.sc-chips').html(
            (first.SUB_ORDER_ID ? `<span class="sc-chip">أمر #${esc(first.SUB_ORDER_ID)}</span>` : '') +
            ((first.OST_TYPE || contact.OST_TYPE) ? `<span class="sc-chip">${esc(first.OST_TYPE || contact.OST_TYPE)}</span>` : '') +
            `<span class="sc-chip ${closed ? 'closed' : 'open'}">${closed ? '✓ مغلقة' : '● مفتوحة'}</span>`);
        $root.toggleClass('sc-is-closed', closed);
        return closed;
    }

    function render($root, res, ptype) {
        setMe(res);
        const $m = $root.find('.msgdir');
        Object.values(res.msg || {}).forEach(x => $m.append(bubble(x, ptype)));
    }

    /* ---------- التحديث الدوري: يجلب ما هو أحدث من آخر رسالة معروضة + حالة قراءة رسائلي ---------- */
    function pollUrl(osid, ptype) {
        const mine = Array.from(state.mineUnread).slice(0, 100).join(',');
        return `${urlApi}?CONTROL=OrderServeiceCHAT&ptype=${ptype}&osid=${osid}&after=${encodeURIComponent(state.after)}&mine=${encodeURIComponent(mine)}`;
    }
    function applyReads($root, reads) {
        (reads || []).forEach(id => {
            state.mineUnread.delete(id);
            $root.find('.sc-row[data-mid="' + String(id).replace(/"/g, '') + '"] .sc-tick').addClass('rd').text('✓✓');
        });
    }

    /* ---------- اتصال بالخادم ---------- */
    const api = (obj) => (typeof sendRequest === 'function' ? sendRequest(urlApi, obj, false) : ['e', 'تعذّر الاتصال']);
    const notify = (r) => { try { if (typeof Toast_fire === 'function') Toast_fire(r); } catch (e) { /* */ } };
    function reload($root, osid, ptype) {
        return fetch(`${urlApi}?CONTROL=OrderServeiceCHAT&ptype=${ptype}&osid=${osid}`).then(r => r.json()).then(res => {
            resetCursor();
            $root.find('.msgdir').empty();
            setMe(res);
            render($root, res, ptype);
            fillHeader($root, res, osid);
            const $m = $root.find('.msgdir'); $m.scrollTop($m.prop('scrollHeight'));
        });
    }

    /* ---------- أدوات الإدارة ---------- */
    function mountAdmin($root, osid, ptype, res) {
        state.osid = osid; state.ptype = ptype; state.mode = 'reply';
        if (Number(ptype) !== 1) return;
        mountSide($root, osid, ptype, res);
        $root.find('.sc-admin').show();
        $root.find('.sc-seg span').off('click').on('click', function () {
            state.mode = $(this).data('mode');
            $root.find('.sc-seg span').removeClass('on'); $(this).addClass('on');
            $root.find('.inmsgtext').attr('placeholder', state.mode === 'note' ? 'ملاحظة داخلية لا يراها المسوّق…' : 'اكتب ردك للمسوّق…');
            $root.find('.sc-compose').toggleClass('note', state.mode === 'note');
        });
        // قرارات سريعة: تأكيد داخل نفس الشاشة (بدون Swal حتى لا تُغلق المحادثة)
        $root.find('.sc-qk [data-dec]').off('click').on('click', function () {
            const code = $(this).data('dec'), label = $(this).text();
            const $c = $root.find('.sc-confirm');
            $c.html(`<span>إرسال قرار «${esc(label)}» للمسوّق؟ <em>(رسالة فقط — لا تغيّر الأمر أو المخزون أو الحسابات)</em></span><button class="ok">تأكيد</button><button class="no">إلغاء</button>`).show();
            $c.find('.no').on('click', () => $c.hide().empty());
            $c.find('.ok').on('click', () => {
                const r = api({ CONTROL: 'OrderServeiceDECISION', osid, code, ptype });
                $c.hide().empty(); notify(r); reload($root, osid, ptype);
            });
        });
        $root.find('.sc-plus').off('click').on('click', () => openSheet($root, osid, ptype));
    }

    function openSheet($root, osid, ptype) {
        const $s = $root.find('.sc-sheet');
        state.sel = {};
        $s.html(`<div class="sc-sh-h"><b>إرفاق من الأمر</b><button class="sc-x">✕</button></div>
            <div class="sc-sh-g">${Object.keys(TYPE_TITLE).map(k => `<label class="sc-opt" data-k="${k}"><input type="checkbox"><span class="ic">${TYPE_TITLE[k][0]}</span>${TYPE_TITLE[k][1]}</label>`).join('')}</div>
            <div class="sc-prev"><div class="sc-empty">اختر ما تريد إرساله لتراه كما سيظهر للمسوّق</div></div>
            <div class="sc-adminnote"></div>
            <button class="sc-send-sel" disabled>إرسال المحدد للمسوّق</button>`).show();
        $s.find('.sc-x').on('click', () => $s.hide().empty());
        const refresh = () => {
            const keys = Object.keys(state.sel).filter(k => state.sel[k]);
            $s.find('.sc-send-sel').prop('disabled', !keys.length).text(keys.length ? `إرسال المحدد للمسوّق (${keys.length})` : 'إرسال المحدد للمسوّق');
            $s.find('.sc-prev').html(keys.map(k => state.sel[k].html).join('') || '<div class="sc-empty">اختر ما تريد إرساله لتراه كما سيظهر للمسوّق</div>');
            $s.find('.sc-adminnote').html(keys.includes('stock') && state.sel.stock.nums ? `<div class="sc-nums"><b>أرقام دقيقة للإدارة فقط — لا تُرسل للمسوّق</b>${state.sel.stock.nums.map(n => `<div>${esc(n.name)}: متاح للمسوّق ${esc(n.user)} · فعلي ${esc(n.store)}</div>`).join('')}</div>` : '');
        };
        $s.find('.sc-opt input').on('change', function () {
            const k = $(this).closest('.sc-opt').data('k');
            if (!this.checked) { delete state.sel[k]; return refresh(); }
            fetch(`${urlApi}?CONTROL=OrderServeiceCARDPREVIEW&osid=${osid}&type=${k}&ptype=${ptype}`).then(r => r.json()).then(r => {
                if (r[0] !== 's') { notify(r); $(this).prop('checked', false); return; }
                state.sel[k] = { html: card(r[1], 'معاينة'), nums: r[2] };
                refresh();
            });
        });
        $s.find('.sc-send-sel').on('click', () => {
            const types = Object.keys(state.sel).filter(k => state.sel[k]);
            const r = api({ CONTROL: 'OrderServeiceCARDSEND', osid, types, ptype });
            if (r[0] !== 's') { notify(r); return; }
            $s.hide().empty(); reload($root, osid, ptype);
        });
    }

    /* ---------- لوحة ملف الحالة (كمبيوتر، للإدارة) ---------- */
    const PRI = { 0: 'منخفضة', 1: 'عادية', 2: 'عالية' };
    const mins = (a, b) => { const x = Date.parse(String(a).replace(' ', 'T')), y = Date.parse(String(b).replace(' ', 'T')); return isFinite(x) && isFinite(y) ? Math.max(0, Math.round((y - x) / 60000)) : null; };
    const fmtMin = m => m == null ? '—' : m < 60 ? `${m} د` : m < 1440 ? `${Math.floor(m / 60)} س ${m % 60} د` : `${Math.floor(m / 1440)} يوم`;
    function mountSide($root, osid, ptype, res) {
        if (window.innerWidth < 992 || $root.find('.sc-side').length) return;
        const meta = Object.values((res && res.contact) || {}).find(c => String(c.OS_ID) === String(osid)) || {};
        const $w = $root.find('.sc-wrap');
        $w.wrapInner('<div class="sc-main"></div>').addClass('sc-wide');
        $root.closest('.swal2-popup').addClass('sc-wide-popup');
        const hasMeta = meta.OS_PRIORITY !== undefined;
        const first = meta.OS_FIRST_REPLY_AT ? fmtMin(mins(meta.OS_DATE_OPEN, meta.OS_FIRST_REPLY_AT)) : null;
        $w.append(`<div class="sc-side">
            <div class="sc-sh1"><b>ملف الحالة</b></div>
            <div class="sc-case">
              <div><span>فُتحت</span><b>${esc(String(meta.OS_DATE_OPEN || '').slice(0, 16))}</b></div>
              <div><span>أول رد</span><b>${hasMeta ? (first ? 'بعد ' + esc(first) : 'لم يتم الرد بعد') : '—'}</b></div>
              <div><span>المسؤول</span><b class="sc-as">${esc(meta.ASSIGNED_NAME || 'بدون مسؤول')}</b></div>
              <div><span>الأولوية</span><b>${hasMeta ? `<select class="sc-pri">${[0, 1, 2].map(i => `<option value="${i}" ${Number(meta.OS_PRIORITY) === i ? 'selected' : ''}>${PRI[i]}</option>`).join('')}</select>` : '—'}</b></div>
              ${hasMeta ? `<div class="sc-casebtn"><button class="sc-take">استلام التذكرة</button><button class="sc-free">إلغاء الاستلام</button></div>` : '<div class="sc-casenote">المسؤول والأولوية والمؤقت يظهرون بعد تشغيل سكريبت التحديث.</div>'}
            </div>
            <div class="sc-tabs"><span data-k="order" class="on">الأمر</span><span data-k="log">السجل</span><span data-k="ship">الشحن</span><span data-k="stock">المخزون</span></div>
            <div class="sc-tabbody"></div>
            <div class="sc-sidefoot"><button class="sc-send-tab" disabled>إرسال هذا القسم للمسوّق</button></div>
        </div>`);
        const $side = $root.find('.sc-side');
        const setMeta = obj => { const r = api(Object.assign({ CONTROL: 'OrderServeiceMETA', osid, ptype }, obj)); notify(r); return r; };
        $side.find('.sc-take').on('click', () => { if (setMeta({ assign: 'me' })[0] === 's') $side.find('.sc-as').text('أنت'); });
        $side.find('.sc-free').on('click', () => { if (setMeta({ assign: 'none' })[0] === 's') $side.find('.sc-as').text('بدون مسؤول'); });
        $side.find('.sc-pri').on('change', function () { setMeta({ priority: $(this).val() }); });
        let cur = 'order';
        const load = k => {
            cur = k;
            $side.find('.sc-tabs span').removeClass('on').filter(`[data-k=${k}]`).addClass('on');
            const $b = $side.find('.sc-tabbody').html('<div class="sc-empty">جارى التحميل…</div>');
            $side.find('.sc-send-tab').prop('disabled', true);
            fetch(`${urlApi}?CONTROL=OrderServeiceCARDPREVIEW&osid=${osid}&type=${k}&ptype=${ptype}`).then(r => r.json()).then(r => {
                if (cur !== k) return;
                if (r[0] !== 's') { $b.html(`<div class="sc-empty">${esc(r[1])}</div>`); return; }
                let h = cardBody(r[1], true);
                if (k === 'stock' && r[2]) h += `<div class="sc-nums"><b>أرقام دقيقة للإدارة فقط — لا تُرسل للمسوّق</b>${r[2].map(n => `<div>${esc(n.name)}: متاح للمسوّق ${esc(n.user)} · للإدارة ${esc(n.admin)} · فعلي ${esc(n.store)}</div>`).join('')}</div>`;
                $b.html(h);
                $side.find('.sc-send-tab').prop('disabled', false);
            }).catch(() => $b.html('<div class="sc-empty">تعذّر التحميل</div>'));
        };
        $side.find('.sc-tabs span').on('click', function () { load($(this).data('k')); });
        $side.find('.sc-send-tab').on('click', () => {
            const r = api({ CONTROL: 'OrderServeiceCARDSEND', osid, types: [cur], ptype });
            if (r[0] !== 's') { notify(r); return; }
            reload($root, osid, ptype);
        });
        load('order');
    }

    /* ---------- صندوق وارد التذاكر (للإدارة) ---------- */
    const SLA_MIN = 30; // حد انتظار الرد قبل اعتبار التذكرة متأخرة
    function openInbox() {
        if (typeof Swal === 'undefined') return;
        Swal.fire({ html: '<div class="sc-empty" style="padding:30px">جارى تحميل التذاكر…</div>', showConfirmButton: false, showCloseButton: true, width: 'min(96vw, 760px)', padding: 0, customClass: { popup: 'sc-popup', htmlContainer: 'sc-htmlc' } });
        fetch(`${urlApi}?CONTROL=OrderServeiceINBOX&ptype=1`).then(r => r.json()).then(r => {
            if (r[0] !== 's') { Swal.update({ html: `<div class="sc-empty" style="padding:30px">${esc(r[1])}</div>` }); return; }
            const d = r[1], rows = d.rows;
            const late = x => x.waiting !== null && x.waiting >= SLA_MIN;
            const filters = [['all', 'الكل', () => true], ['unread', 'غير مقروءة', x => x.unread > 0], ['late', 'متأخرة', late]]
                .concat(d.meta ? [['mine', 'تذاكري', x => x.assignedTo === d.me], ['free', 'بدون مسؤول', x => !x.assignedTo]] : []);
            let cur = 'all';
            const kpi = `<div class="sc-kpi"><div><b>${rows.length}</b><span>تذاكر مفتوحة</span></div><div><b class="${rows.filter(late).length ? 'bad' : ''}">${rows.filter(late).length}</b><span>متأخرة (+${SLA_MIN} د)</span></div><div><b>${rows.reduce((a, x) => a + x.unread, 0)}</b><span>رسائل غير مقروءة</span></div>${d.meta ? `<div><b>${rows.filter(x => !x.assignedTo).length}</b><span>بدون مسؤول</span></div>` : ''}</div>`;
            const draw = () => {
                const f = filters.find(x => x[0] === cur)[2];
                const list = rows.filter(f).sort((a, b) => (b.priority - a.priority) || ((b.waiting || 0) - (a.waiting || 0)));
                $('#sc-inbox-list').html(list.map(x => `<div class="sc-it" data-oid="${x.oid}" data-osid="${x.osid}">
                    <div class="sc-av">${esc((x.who || '؟').trim().charAt(0))}</div>
                    <div class="sc-itb"><div class="sc-it1"><b>${esc(x.who)} — أمر #${esc(x.no)}</b>${x.unread ? `<em>${x.unread}</em>` : ''}<small>${x.waiting !== null ? 'منذ ' + esc(fmtMin(x.waiting)) : ''}</small></div>
                    <div class="sc-it2">${esc(x.last)}</div>
                    <div class="sc-it3">${late(x) ? '<span class="late">⏱ ينتظر الرد</span>' : x.waiting === null ? '<span class="ok">✓ تم الرد</span>' : ''}<span>${esc(x.type)}</span>${x.priority === 2 ? '<span class="hi">عالية</span>' : ''}${x.assignedName ? `<span class="me">👤 ${esc(x.assignedName)}</span>` : (d.meta ? '<span>بدون مسؤول</span>' : '')}</div></div></div>`).join('') || '<div class="sc-empty">لا توجد تذاكر</div>');
            };
            Swal.update({ html: `<div class="sc-inbox" style="direction:rtl">${kpi}<div class="sc-fl">${filters.map(f => `<span data-f="${f[0]}" class="${f[0] === 'all' ? 'on' : ''}">${f[1]}</span>`).join('')}</div><div id="sc-inbox-list"></div></div>` });
            draw();
            $('.sc-fl span').on('click', function () { cur = $(this).data('f'); $('.sc-fl span').removeClass('on'); $(this).addClass('on'); draw(); });
            $('#sc-inbox-list').on('click', '.sc-it', function () {
                const oid = $(this).data('oid'), osid = $(this).data('osid');
                Swal.close();
                if (typeof ticketView === 'function') ticketView(oid, osid, 1);
            });
        }).catch(() => Swal.update({ html: '<div class="sc-empty" style="padding:30px">تعذّر تحميل التذاكر</div>' }));
    }

    return { setMe, pollUrl, applyReads, resetCursor, openInbox, esc, bubble, localBubble, card, render, fillHeader, reload, mountAdmin, state,
             isNote: () => state.mode === 'note' && Number(state.ptype) === 1 };
})();
