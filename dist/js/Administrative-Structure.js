$(document).ready(function () {
    var NOUSER = 0;
    // ===== جدول الوظائف (تصميم جديد) =====
    var $tbl = $('#tbl'), $card = $tbl.closest('.card');
    $tbl.removeClass('cell-border table table-striped table-bordered text-center text-nowrap display').addClass('pe-list');
    $card.addClass('pe-listcard');
    $card.before(
        '<div id="peListHead" class="pe-lhead"><div class="pe-lic"><i class="fa-solid fa-sitemap"></i></div><div><h2>الهيكل الإداري</h2><p>الوظائف وصلاحيات كل وظيفة</p></div>'+
        '<button type="button" id="peAdd" class="pe-add"><i class="fa-solid fa-plus"></i><span>إضافة وظيفة</span></button></div>'+
        '<div class="pe-stats"><div class="pe-st"><i class="fa-solid fa-id-badge" style="background:#e7f1ff;color:#007bff"></i><div><b id="stRoles">-</b><span>وظيفة</span></div></div>'+
        '<div class="pe-st"><i class="fa-solid fa-users" style="background:#e8f7ec;color:#28a745"></i><div><b id="stUsers">-</b><span>مستخدم مرتبط</span></div></div>'+
        '<div class="pe-st"><i class="fa-solid fa-user-slash" style="background:#fff3cd;color:#d39e00"></i><div><b id="stFree">-</b><span>وظيفة بدون مستخدمين</span></div></div></div>'+
        '<div class="pe-ltools"><div class="pe-lsearch"><i class="fa-solid fa-magnifying-glass"></i><input id="peListQ" placeholder="ابحث باسم الوظيفة..."></div>'+
        '<span class="pe-lpill on" data-n="0"><i class="fa-solid fa-list"></i> الكل</span><span class="pe-lpill" data-n="1"><i class="fa-solid fa-user-slash"></i> بدون مستخدمين</span></div>'+
        '<div id="peBulk" class="pe-bulk" style="display:none"><i class="fa-solid fa-circle-check"></i><span id="peBulkN"></span><button type="button" id="peBulkDel"><i class="fa-solid fa-trash"></i> حذف المحدد</button></div>');
    table = $tbl.DataTable({
        processing: true,
        serverSide: true,
        autoWidth: false,
        dom: 'rtip',
        language: {processing:'جاري التحميل...', info:'عرض _START_–_END_ من _TOTAL_', infoEmpty:'لا توجد وظائف', infoFiltered:'', emptyTable:'لا توجد وظائف', zeroRecords:'لا توجد نتائج مطابقة', paginate:{previous:'السابق', next:'التالي'}},
        pageLength: 10,
        ordering: true,
        columns: [
            {orderable: false, searchable: false, className: 'pe-c1', title: '<input id=select-all type=checkbox class=pe-cb>'},
            {className: 'pe-c2', title: 'الوظيفة'},
            {className: 'pe-c3', title: 'المستخدمون'},
            {orderable: false, className: 'pe-c4', title: 'الأقسام المسموحة'},
            {orderable: false, className: 'pe-c5', title: 'إجراءات'}
        ],
        order: [],
        ajax: {url: `${urlApi}?CONTROL=getlistUserGroup`, type: 'GET', async: true,
            data: function(d){ d.nouser = NOUSER; }}
    });
    $tbl.on('xhr.dt', function(e, settings, json){
        if(json && json.stats){ $('#stRoles').text(json.stats.roles); $('#stUsers').text(json.stats.users); $('#stFree').text(json.stats.free); }
        $('#peBulk').hide();
    });
    var qT; $(document).on('input','#peListQ',function(){ var v=this.value; clearTimeout(qT); qT=setTimeout(function(){ table.search(v).draw(); },300); });
    $(document).on('click','.pe-lpill',function(){ $('.pe-lpill').removeClass('on'); $(this).addClass('on'); NOUSER=parseInt($(this).attr('data-n'),10); table.ajax.reload(); });
    $(document).on('click','#peAdd',function(){ openEditor('new',''); });
    function bulkBar(){ var n=$('#tbl tbody input.pe-cb:checked').length; $('#peBulk').toggle(n>0); $('#peBulkN').text('تم تحديد '+n+(n===1?' وظيفة':' وظائف')); }
    $(document).on('change click','#tbl input.pe-cb, #select-all',function(){ setTimeout(bulkBar,0); });
    $(document).on('click','#peBulkDel',function(){ $('#btnDelete').prop('disabled',false).trigger('click'); });
    $(document).on('click','.pe-del1',function(){ $('#tbl tbody input.pe-cb').prop('checked',false); $('#select-all').prop('checked',false); var id=$(this).attr('data-id'); $('#tbl tbody input#'+id).prop('checked',true); $('#btnDelete').prop('disabled',false).trigger('click'); });

    /* ============ محرر الصلاحيات (بدون SweetAlert2) ============ */
    // ترتيب الأقسام والشاشات = ترتيب المنيو الجانبي
    var MENU = [
        {t:'لوحة التحكم', i:'fa-gauge', g:[{h:'', s:[['dashboard','لوحة التحكم']]}]},
        {t:'الطلبات والدعم', i:'fa-headset', g:[
            {h:'', s:[['orderlist_ex0','تتبع طلبات العملاء']]},
            {h:'المراجعة والتأكيد (حالات الطلب)', s:[['orderlist_ex1'],['orderlist_ex2'],['orderlist_ex3'],['orderlist_ex4'],['orderlist_ex13'],['orderlist_ex5'],['orderlist_ex6']]},
            {h:'خدمات الدعم', s:[['SupportAfterSales','خدمة ما بعد البيع'],['SupportOrders','طلبات المنسقين والعملاء'],['orderlist_ex12','طلبات اتصال المندوبين'],['orderlist_os2'],['CSPerformance','أداء خدمة العملاء والمناديب'],['CSAbsence','متابعة غياب موظفي خدمة العملاء']]}]},
        {t:'المبيعات', i:'fa-cart-shopping', g:[{h:'بيع مباشر', s:[['NewOrder','إنشاء أمر بيع'],['selseReport','تقرير حركة المبيعات والتسليمات']]}]},
        {t:'المنتجات', i:'fa-box-open', g:[{h:'', s:[['Product-Categories','الأقسام'],['ProductOption','خيارات المنتجات'],['Products','عرض المنتجات']]}]},
        {t:'المخازن', i:'fa-warehouse', g:[
            {h:'التجهيز والشحن', s:[['orderlist_ex7','طلبات قيد التجهيز'],['orderlist_ex8','طلبات تم التجهيز'],['orderlist_ex9','طلبات قيد الشحن'],['OrdersCustody','تسوية عهدة المندوبين'],['orderlist_ex10']]},
            {h:'المعاملات المخزنية', s:[['StockReceipt','إذن استلام مخزني'],['StockIssue','إذن صرف مخزني'],['StockTransfer','إذن تحويل مخزني'],['CourierReopen','رد أوامر المندوب للمخزن']]},
            {h:'جرد ومطابقة', s:[['StockAudit','جرد ومطابقة المخزون']]},
            {h:'تقارير', s:[['CriticalItemsReport','تقرير الأصناف الحرجة'],['DelegatesShipmentReport','تقرير حركة عهدة المندوبين'],['DelegatesInventoryReport','تقرير حركة الاستلامات المخزنية'],['suppliersQtyReport','تقرير استلامات الموردين']]}]},
        {t:'الحسابات', i:'fa-coins', g:[
            {h:'الموظفين والشركاء', s:[['PaymentsReceipt','استلام عهدة المندوبين']]},
            {h:'الشؤون المالية', s:[['PaymentDisbursement','إذن صرف نقدية'],['CashReceiptVouchers','إذن استلام نقدية']]},
            {h:'تقارير', s:[['AccountStatementSupplier','كشف حساب مورد'],['AccountStatementClient','كشف حساب عميل'],['AccountStatementMarketer','كشف حساب مسوق'],['AccountStatementDelivery','كشف حساب موظف شحن'],['Reports','تقارير عامة'],['GlLedger','الأستاذ العام']]}]},
        {t:'الإعدادات', i:'fa-gears', g:[
            {h:'إعدادات جغرافية', s:[['Countries','الدول'],['Gov','المحافظات'],['City','المدن'],['Local-Shipping','إعداد الشحن المحلي'],['International-Shipping','إعداد الشحن الدولي']]},
            {h:'إعدادات عامة', s:[['Enterprise','المؤسسة'],['Administrative-Structure','الهيكل الإداري'],['Branches','بيانات الفروع'],['Warehouse','بيانات المخازن'],['Users','المستخدمين'],['Clients','بيانات العملاء'],['Suppliers','بيانات الموردين'],['ShippingCompanies','شركات الشحن']]}]},
        {t:'صلاحيات خاصة', i:'fa-user-shield', g:[{h:'', s:[['UserSpecificPermissions','صلاحيات مخصصة للمستخدم']]}]}
    ];
    var DANGER = {'Delete':1,'Delete_order':1,'Cancel order':1,'customer not contacted':1};
    function esc(x){return $('<div>').text(x==null?'':String(x)).html();}
    function on(v){return v===true||v==='true'||v===1||v==='1';}

    var PE = null; // حالة المحرر

    function buildSections(per, lang){
        var used = {}, secs = [];
        MENU.forEach(function(sec){
            var groups = [];
            sec.g.forEach(function(g){
                var scr = [];
                g.s.forEach(function(x){
                    var k = x[0];
                    if(!per[k]) return;
                    used[k]=1;
                    scr.push({k:k, n: x[1] || (lang[k] || k)});
                });
                if(scr.length) groups.push({h:g.h, s:scr});
            });
            if(groups.length) secs.push({t:sec.t, i:sec.i, g:groups});
        });
        var rest = Object.keys(per).filter(function(k){return !used[k];});
        if(rest.length) secs.push({t:'أخرى', i:'fa-ellipsis', g:[{h:'', s:rest.map(function(k){return {k:k,n:lang[k]||k};})}]});
        return secs;
    }
    function actLabel(k2){ return (PE.lang[k2] && PE.lang[k2]!==false) ? PE.lang[k2] : k2; }

    function counts(sec){
        var c=0,t=0;
        sec.g.forEach(function(g){g.s.forEach(function(x){Object.keys(PE.per[x.k]).forEach(function(a){t++; if(on(PE.per[x.k][a])) c++;});});});
        return [c,t];
    }
    function total(){
        var c=0,t=0; PE.secs.forEach(function(s){var r=counts(s);c+=r[0];t+=r[1];}); return [c,t];
    }
    function paintNav(){
        $('#peNav').html(PE.secs.map(function(s,i){
            var r=counts(s);
            return '<a data-i="'+i+'" class="'+(i===PE.cur && !PE.q?'on':'')+'"><i class="fa-solid '+s.i+'"></i>'+esc(s.t)+'<span class="c '+(r[0]?'some':'')+'">'+r[0]+'/'+r[1]+'</span></a>';
        }).join(''));
        var r=total(); $('#peSum').html('<i class="fa-solid fa-shield-halved"></i> '+r[0]+' من '+r[1]+' صلاحية');
    }
    function scrHtml(x){
        var acts=Object.keys(PE.per[x.k]), c=0;
        acts.forEach(function(a){if(on(PE.per[x.k][a]))c++;});
        return '<div class="pe-scr" data-k="'+esc(x.k)+'"><div class="t"><b>'+esc(x.n)+'</b><small>'+c+' من '+acts.length+' مفعّل</small><button type="button" class="pe-all" data-k="'+esc(x.k)+'">'+(c===acts.length?'إلغاء الكل':'تحديد الكل')+'</button></div><div class="pe-acts">'+
            acts.map(function(a){var v=on(PE.per[x.k][a]);
                return '<label class="pe-sw '+(v?'on':'')+(DANGER[a]?' dng':'')+'"><input type="checkbox" class="q" data-k1="'+esc(x.k)+'" data-k2="'+esc(a)+'" '+(v?'checked':'')+'><span class="k"></span>'+esc(actLabel(a))+'</label>';}).join('')+'</div></div>';
    }
    function paintMain(){
        var q=$.trim(PE.q).toLowerCase(), h='', any=false;
        PE.secs.forEach(function(sec,i){
            if(!q && !PE.onlySel && i!==PE.cur) return;
            var body='';
            sec.g.forEach(function(g){
                var inner='';
                g.s.forEach(function(x){
                    var hit=!q || (x.n+' '+g.h+' '+sec.t).toLowerCase().indexOf(q)>-1 || Object.keys(PE.per[x.k]).some(function(a){return actLabel(a).toLowerCase().indexOf(q)>-1;});
                    if(!hit) return;
                    if(PE.onlySel && !Object.keys(PE.per[x.k]).some(function(a){return on(PE.per[x.k][a]);})) return;
                    inner+=scrHtml(x);
                });
                if(inner) body+=(g.h?'<div class="pe-grp">'+esc(g.h)+'</div>':'')+inner;
            });
            if(body){any=true;h+='<div class="pe-sec"><h3><i class="fa-solid '+sec.i+'"></i>'+esc(sec.t)+'<button type="button" class="pe-secall" data-i="'+i+'">تحديد الكل / إلغاء</button></h3>'+body+'</div>';}
        });
        $('#peMain').html(h || '<div class="pe-empty"><i class="fa-regular fa-face-meh fa-2x"></i><p>لا توجد نتائج مطابقة</p></div>');
    }
    function paintAll(){paintNav();paintMain();}

    var opening = false;
    function openEditor(id, name){
        id = (!id || id === 'new') ? 'new' : String(id);
        if(opening) return;
        opening = true;
        // طلب غير متزامن: الصفحة لا تتجمد أثناء تحميل الصلاحيات
        $('#btnNew,#peAdd,.pe-e').addClass('disabled').css('opacity',.6);
        $.ajax({url:urlControl, type:'POST', dataType:'json', data:{'CONTROL':'permissionArray','data_id':id,'format':'json'}})
         .done(function(data){ opening=false; $('#btnNew,#peAdd,.pe-e').removeClass('disabled').css('opacity',''); showEditor(id, name, data); })
         .fail(function(){ opening=false; $('#btnNew,#peAdd,.pe-e').removeClass('disabled').css('opacity',''); Toast_fire(['e','تعذر تحميل الصلاحيات']); });
    }
    function showEditor(id, name, data){
        if(!data || typeof data!=='object' || !data.per){ Toast_fire(['e','تعذر تحميل الصلاحيات']); return; }
        PE = {id:id, per:data.per, lang:data.lang||{}, cur:0, q:'', onlySel:false, name:name||''};
        PE.secs = buildSections(PE.per, PE.lang);
        var $card = $('#tbl').closest('.card');
        $card.hide(); $('#peListHead,.pe-stats,.pe-ltools,#peBulk').hide();
        $('#permEditor').remove();
        $card.after(
         '<div id="permEditor"><div class="pe-top"><div><div class="pe-crumb">الإعدادات ‹ الهيكل الإداري</div><h2>'+(id==='new'?'إضافة وظيفة جديدة':'تعديل وظيفة')+'</h2></div>'+
         '<div class="pe-name"><div><i class="fa-solid fa-id-badge" style="color:#007bff"></i><input id="peName" type="text" placeholder="اسم الوظيفة" maxlength="100"></div><div class="pe-err" id="peNameErr"></div></div><div class="pe-sum" id="peSum"></div></div>'+
         '<div class="pe-layout"><div class="pe-nav" id="peNav"></div><div><div class="pe-tools"><div class="pe-search"><i class="fa-solid fa-magnifying-glass"></i><input id="peQ" placeholder="ابحث عن شاشة أو صلاحية..."></div><span class="pe-pill on" data-f="all"><i class="fa-solid fa-list"></i> الكل</span><span class="pe-pill" data-f="sel"><i class="fa-solid fa-check"></i> المحدد فقط</span></div><div id="peMain"></div></div></div>'+
         '<div class="pe-foot"><span class="pe-hint"><i class="fa-solid fa-circle-info"></i> الصلاحيات الجديدة تسري على المستخدمين بعد إعادة دخولهم.</span><span class="pe-msg" id="peMsg"></span><div style="display:flex;gap:10px"><button type="button" class="pe-btn pe-cancel" id="peCancel">إلغاء</button><button type="button" class="pe-btn pe-save" id="peSave"><i class="fa-solid fa-floppy-disk"></i> حفظ الوظيفة</button></div></div></div>');
        $('#peName').val(PE.name);
        paintAll();
        window.scrollTo(0,0);
    }
    function closeEditor(){ $('#permEditor').remove(); $('#tbl').closest('.card').show(); $('#peListHead,.pe-stats,.pe-ltools').show(); PE=null; }

    $(document).on('click','#btnNew',function(){ openEditor($(this).attr('data-id'), $(this).attr('data-name')||''); });
    $(document).on('click','#peCancel',closeEditor);
    $(document).on('click','#peNav a',function(){ PE.cur=parseInt($(this).attr('data-i'),10); PE.q=''; $('#peQ').val(''); PE.onlySel=false; $('.pe-pill').removeClass('on').first().addClass('on'); $('#peNav a').removeClass('on'); $(this).addClass('on'); paintMain(); });
    var qTimer;
    $(document).on('input','#peQ',function(){ var v=$(this).val(); clearTimeout(qTimer); qTimer=setTimeout(function(){ PE.q=v; paintAll(); },180); });
    $(document).on('click','.pe-pill',function(){ $('.pe-pill').removeClass('on'); $(this).addClass('on'); PE.onlySel = $(this).attr('data-f')==='sel'; paintAll(); });
    // تحديث سريع بدون إعادة رسم الصفحة كلها
    function refreshScreen(k){
        var $s=$('.pe-scr[data-k="'+k.replace(/"/g,'\\"')+'"]'); if(!$s.length) return;
        var acts=Object.keys(PE.per[k]), c=0; acts.forEach(function(a){ if(on(PE.per[k][a])) c++; });
        $s.find('.t small').text(c+' من '+acts.length+' مفعّل');
        $s.find('.pe-all').text(c===acts.length?'إلغاء الكل':'تحديد الكل');
    }
    function setSwitch($lbl, v){ $lbl.toggleClass('on', v).find('input').prop('checked', v); }
    $(document).on('change','#peMain input.q',function(){
        var k=$(this).attr('data-k1'), v=$(this).is(':checked');
        PE.per[k][$(this).attr('data-k2')] = v;
        setSwitch($(this).closest('.pe-sw'), v);
        refreshScreen(k); paintNav(); $('#peMsg').text('');
    });
    $(document).on('click','.pe-all',function(){
        var k=$(this).attr('data-k'), acts=Object.keys(PE.per[k]), all=acts.every(function(a){return on(PE.per[k][a]);});
        acts.forEach(function(a){PE.per[k][a]=!all;});
        $(this).closest('.pe-scr').find('.pe-sw').each(function(){ setSwitch($(this), !all); });
        refreshScreen(k); paintNav(); $('#peMsg').text('');
    });
    $(document).on('click','.pe-secall',function(){
        var sec=PE.secs[parseInt($(this).attr('data-i'),10)], all=true;
        sec.g.forEach(function(g){g.s.forEach(function(x){Object.keys(PE.per[x.k]).forEach(function(a){if(!on(PE.per[x.k][a]))all=false;});});});
        sec.g.forEach(function(g){g.s.forEach(function(x){Object.keys(PE.per[x.k]).forEach(function(a){PE.per[x.k][a]=!all;}); });});
        $(this).closest('.pe-sec').find('.pe-sw').each(function(){ setSwitch($(this), !all); });
        $(this).closest('.pe-sec').find('.pe-scr').each(function(){ refreshScreen($(this).attr('data-k')); });
        paintNav(); $('#peMsg').text('');
    });
    $(document).on('input','#peName',function(){ $(this).removeClass('bad'); $('#peNameErr').text(''); });
    $(document).on('click','#peSave',function(){
        var name=$.trim($('#peName').val()), n=0, script={'Admin':{}};
        Object.keys(PE.per).forEach(function(k1){
            script.Admin[k1]={};
            Object.keys(PE.per[k1]).forEach(function(k2){ var v=on(PE.per[k1][k2]); script.Admin[k1][k2]=v; if(v)n++; });
        });
        var bad=false;
        if(name===''){ $('#peName').addClass('bad').focus(); $('#peNameErr').text('من فضلك قم بإدخال اسم الوظيفة'); bad=true; }
        if(n===0){ $('#peMsg').text('من فضلك قم بتحديد صلاحية واحدة على الأقل'); bad=true; }
        if(bad) return;
        var $b=$(this).prop('disabled',true);
        var par={"CONTROL": PE.id==='new'?'AddUserGroup':'updateUserGroup',"data-id":PE.id,"uname":name,"script":script};
        var res=sendRequest(urlControl,par);
        $b.prop('disabled',false);
        if(res && res[2]=="23000"){ $('#peName').addClass('bad').focus(); $('#peNameErr').text('هناك وظيفة أخرى مسجلة بنفس الاسم'); return; }
        if(res && res[0]==='s'){ closeEditor(); table.ajax.reload(); Toast_fire(res); }
        else if(res && res[0]==='w'){ Toast_fire(res); closeEditor(); }
        else { $('#peMsg').text((res && res[1]) ? res[1] : 'تعذر الحفظ'); }
    });

    /* ============ حذف (تأكيد بدون SweetAlert2) ============ */
    $(document).on('click','#btnDelete',function(){
        var id=[], names=[];
        $('tbody :checked').each(function(){ if($(this).attr('id')!=='select-all'){ id.push($(this).attr('id')); names.push($.trim($(this).attr('data-name') || $(this).parents('tr').children().eq(1).text())); } });
        if(!id.length) return;
        var $ov=$('<div class="pe-ov"><div class="pe-dlg"><h4>هل أنت واثق من حذف الوظائف التالية؟</h4><ul>'+names.map(function(n){return '<li>'+esc(n)+'</li>';}).join('')+'</ul><div class="warn"><i class="fa-solid fa-triangle-exclamation"></i> في حال تأكيد الحذف لا يمكن استعادة البيانات مرة أخرى</div><div class="row2"><button type="button" class="pe-btn pe-cancel" data-a="no">إغلاق</button><button type="button" class="pe-btn pe-save" style="background:#dc3545" data-a="yes">تأكيد الحذف</button></div></div></div>').appendTo('body');
        $ov.on('click','[data-a]',function(){
            var yes=$(this).attr('data-a')==='yes'; $ov.remove();
            if(!yes) return;
            var x=sendRequest(urlControl,{'CONTROL':'deleteUserGroup','data-id':id.join()});
            if(x && x[0]==='s'){ table.ajax.reload(); Toast_fire(x); }
            else if(x && x[0]=='e' && x[2]=="23000"){ Toast_fire(['e','الوظيفة مرتبطة بمستخدمين ولا يمكن حذفها']); }
            else { Toast_fire(x||['e','تعذر الحذف']); }
        });
        $('tr :checkbox').each(function(){ this.checked=false; $('#btnDelete').prop('disabled',true); });
    });
});