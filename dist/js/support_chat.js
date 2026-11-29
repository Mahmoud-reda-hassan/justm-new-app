/* واجهة شات الدعم الفني: فقاعات + كروت بيانات الأمر + قرارات + ملاحظات داخلية (للإدارة).
 * تعتمد على: jQuery، urlApi، sendRequest (من main.js/custom.js). لا تغيّر أي منطق في الخادم. */
window.SupportChat = (function () {
    'use strict';
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const state = { mode: 'reply', osid: 0, ptype: 0, lastDay: '', sel: {} };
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
        let out = '';
        const d = dayOf(x.OSTX_DATE);
        if (d && d !== state.lastDay) { state.lastDay = d; out += `<div class="sc-day"><span>${esc(dayLabel(d))}</span></div>`; }
        const mine = Number(x.OSTX_USER_TYPE) === Number(ptype);
        const who = mine ? '' : `<div class="sc-who">${esc(x.OSTX_UNAME || '')}</div>`;
        const meta = `<div class="sc-meta"><span>${esc(timeOf(x.OSTX_DATE))}</span>${mine && !x.OSTX_INTERNAL ? `<span class="sc-tick ${Number(x.OSTX_READ) ? 'rd' : ''}">${Number(x.OSTX_READ) ? '✓✓' : '✓'}</span>` : ''}</div>`;
        if (Number(x.OSTX_INTERNAL)) {
            return out + `<div class="sc-int"><small>🔒 ملاحظة داخلية — لا يراها المسوّق · ${esc(x.OSTX_UNAME || '')} ${esc(timeOf(x.OSTX_DATE))}</small>${x.OSTX_MSG}</div>`;
        }
        if (Number(x.OSTX_KIND) > 0 && x.OSTX_PAYLOAD) {
            return out + `<div class="sc-row ${mine ? 'me' : 'ot'}">${card(x.OSTX_PAYLOAD, `${x.OSTX_UNAME || 'الدعم'} · ${timeOf(x.OSTX_DATE)}`)}</div>`;
        }
        return out + `<div class="sc-row ${mine ? 'me' : 'ot'}"><div class="sc-msg">${who}<div class="sc-t">${x.OSTX_MSG}</div>${meta}</div></div>`;
    }
    // رسالة أرسلتها الآن (قبل إعادة التحميل)
    function localBubble(text, ok, internal) {
        const d = new Date(), p = n => String(n).padStart(2, '0');
        const x = { OSTX_DATE: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:00`, OSTX_USER_TYPE: state.ptype, OSTX_MSG: esc(text), OSTX_READ: 0, OSTX_INTERNAL: internal ? 1 : 0, OSTX_UNAME: 'أنا' };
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
        const $m = $root.find('.msgdir');
        Object.values(res.msg || {}).forEach(x => $m.append(bubble(x, ptype)));
    }

    /* ---------- اتصال بالخادم ---------- */
    const api = (obj) => (typeof sendRequest === 'function' ? sendRequest(urlApi, obj, false) : ['e', 'تعذّر الاتصال']);
    const notify = (r) => { try { if (typeof Toast_fire === 'function') Toast_fire(r); } catch (e) { /* */ } };
    function reload($root, osid, ptype) {
        return fetch(`${urlApi}?CONTROL=OrderServeiceCHAT&ptype=${ptype}&osid=${osid}`).then(r => r.json()).then(res => {
            state.lastDay = '';
            $root.find('.msgdir').empty();
            render($root, res, ptype);
            fillHeader($root, res, osid);
            const $m = $root.find('.msgdir'); $m.scrollTop($m.prop('scrollHeight'));
        });
    }

    /* ---------- أدوات الإدارة ---------- */
    function mountAdmin($root, osid, ptype) {
        state.osid = osid; state.ptype = ptype; state.mode = 'reply';
        if (Number(ptype) !== 1) return;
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

    return { esc, bubble, localBubble, card, render, fillHeader, reload, mountAdmin, state,
             isNote: () => state.mode === 'note' && Number(state.ptype) === 1 };
})();
