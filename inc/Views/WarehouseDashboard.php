<?php
/*
 * لوحة أمين المخزن (جديدة) - لا تغيّر أي تقرير قديم.
 * تستخدم نفس نقاط البيانات الموجودة في reports.control.php:
 *   inventoryDailyReport / inventoryProDailyReport / inventoryDailyDetails / inventoryMovementProducts
 */
?>
<style>
#wdash .ltr{direction:ltr!important;unicode-bidi:isolate;display:inline-block}
#wdash .card-title{font-size:1rem}
#wdash .fbar{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer}
#wdash .fbar .t{font-weight:600}#wdash .fbar .t small{color:#6c757d;font-weight:400}
#wdash .per{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}
#wdash .per .btn{white-space:nowrap;border-radius:50rem;padding:.25rem .8rem}
#wdash .hero{background:linear-gradient(135deg,#fff 0%,#f3f8ff 100%)}
#wdash .hero .net{font-size:2.4rem;font-weight:700;line-height:1;direction:ltr!important;unicode-bidi:isolate;display:inline-block}
#wdash .hero .progress{height:14px;border-radius:7px}
#wdash .progress-bar.bg-success{background:#28a745!important}
#wdash .progress-bar.bg-danger{background:#dc3545!important}
#wdash .progress-bar{background-image:none!important}
#wdash .info-box{min-height:62px;padding:.3rem!important}
#wdash .info-box .info-box-icon{font-size:1.1rem!important;width:40px!important;border-radius:.25rem}
#wdash .info-box-number{font-size:1.05rem;margin:0!important;direction:ltr!important;unicode-bidi:isolate;text-align:start}
#wdash .pg{margin-bottom:12px}
#wdash .pg .pgl{display:flex;justify-content:space-between;font-size:.88rem;margin-bottom:2px}
#wdash .pg .pgl b{direction:ltr!important;unicode-bidi:isolate}
#wdash .dayc{cursor:pointer;border-right:4px solid #28a745}
#wdash .dayc.neg{border-right-color:#dc3545}
#wdash .dayc .d{font-weight:700}#wdash .dayc .v{font-size:.85rem;color:#6c757d}
#wdash .dayc b{direction:ltr!important;unicode-bidi:isolate;display:inline-block}
#wdash td.num{direction:ltr!important;unicode-bidi:isolate;text-align:center}
#wdash tr.dayrow{cursor:pointer}
#wdash .chips .btn{border-radius:50rem}
#wdash .pg[data-t]{cursor:pointer;border-radius:.25rem;padding:2px 4px}
#wdash .pg[data-t].sel{background:#e8f1ff;outline:1px solid #b8d4ff}
#wdash .tf{display:none;margin-bottom:8px}
#wdash .mchips{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px;-webkit-overflow-scrolling:touch}
#wdash .mchips .btn{white-space:nowrap;border-radius:50rem}
#wdash .empty{text-align:center;color:#6c757d;padding:24px 8px}
#wdash .dlist .list-group-item{cursor:pointer}
@media print{#wdash .no-print,.main-sidebar,.main-header,.main-footer{display:none!important}.content-wrapper{margin:0!important}}
</style>

<div id="wdash">

<div class="card card-outline card-primary mb-2 no-print"><div class="card-body py-2">
	<div class="fbar" data-toggle="collapse" data-target="#wdFlt" id="wdFbar">
		<span class="t"><i class="fas fa-filter text-primary"></i> <span id="wdStoreName">—</span> <small id="wdRangeTxt"></small></span>
		<span class="btn btn-sm btn-outline-primary">تعديل <i class="fas fa-chevron-down"></i></span>
	</div>
	<div class="per mt-2 d-none d-lg-flex" id="wdPerDesk"></div>
	<div id="wdFlt" class="collapse mt-2">
		<label class="small mb-1">المخزن</label>
		<select id="wdStore" class="form-control form-control-sm mb-2"></select>
		<div class="per d-lg-none" id="wdPerMob"></div>
	</div>
</div></div>

<div id="wdBody">
<div class="row">
	<div class="col-lg-5">
		<div class="card hero"><div class="card-body">
			<div class="d-flex justify-content-between align-items-end mb-2">
				<div><div class="text-muted small">صافي حركة الفترة</div><span class="net" id="wdNet">0</span></div>
				<div class="text-left small text-muted">رصيد آخر الفترة<br><b class="text-primary ltr" style="font-size:1.3rem" id="wdNow">0</b></div>
			</div>
			<div class="progress"><div class="progress-bar bg-success" id="wdBarIn" style="width:50%"></div><div class="progress-bar bg-danger" id="wdBarOut" style="width:50%"></div></div>
			<div class="d-flex justify-content-between small mt-1"><span class="text-success"><i class="fas fa-arrow-down"></i> وارد</span><span class="text-danger">منصرف <i class="fas fa-arrow-up"></i></span></div>
			<div class="row mt-3 mx-n1">
				<div class="col-6 col-xl-3"><div class="info-box mb-2 shadow-none border"><span class="info-box-icon bg-light text-secondary"><i class="fas fa-flag-checkered"></i></span><div class="info-box-content py-0"><span class="info-box-text small text-muted">أول الفترة</span><span class="info-box-number" id="wdOpen">0</span></div></div></div>
				<div class="col-6 col-xl-3"><div class="info-box mb-2 shadow-none border"><span class="info-box-icon bg-success"><i class="fas fa-arrow-down"></i></span><div class="info-box-content py-0"><span class="info-box-text small text-muted">وارد</span><span class="info-box-number" id="wdIn">0</span></div></div></div>
				<div class="col-6 col-xl-3"><div class="info-box mb-2 shadow-none border"><span class="info-box-icon bg-danger"><i class="fas fa-arrow-up"></i></span><div class="info-box-content py-0"><span class="info-box-text small text-muted">منصرف</span><span class="info-box-number" id="wdOut">0</span></div></div></div>
				<div class="col-6 col-xl-3"><div class="info-box mb-2 shadow-none border"><span class="info-box-icon bg-primary"><i class="fas fa-warehouse"></i></span><div class="info-box-content py-0"><span class="info-box-text small text-muted">آخر الفترة</span><span class="info-box-number" id="wdClose">0</span></div></div></div>
			</div>
		</div></div>

		<div class="card"><div class="card-header py-2"><h3 class="card-title">الرصيد والحركة اليومية</h3></div>
			<div class="card-body p-2"><canvas id="wdChart" height="150"></canvas></div></div>
	</div>

	<div class="col-lg-7">
		<div class="card"><div class="card-header py-2"><h3 class="card-title">الحركة حسب النوع</h3></div>
			<div class="card-body pb-1" id="wdTypes"><div class="empty">—</div></div></div>

		<div class="card"><div class="card-header py-2"><h3 class="card-title">أكثر الأصناف حركة</h3></div>
			<ul class="list-group list-group-flush" id="wdTop"><li class="list-group-item empty">—</li></ul></div>
	</div>
</div>

<div class="card"><div class="card-header py-2 d-flex justify-content-between align-items-center">
	<h3 class="card-title">الحركة اليومية</h3>
	<div class="no-print"><button class="btn btn-sm btn-outline-secondary" id="wdCsv" title="تصدير"><i class="fas fa-file-excel"></i></button> <button class="btn btn-sm btn-outline-secondary" id="wdPrint" title="طباعة"><i class="fas fa-print"></i></button></div></div>
	<div class="card-body p-2">
		<div class="chips mb-2 no-print">
			<button class="btn btn-sm btn-primary" data-f="all">الكل <span class="badge badge-light" id="wdCAll">0</span></button>
			<button class="btn btn-sm btn-outline-success" data-f="in">وارد <span class="badge badge-success" id="wdCIn">0</span></button>
			<button class="btn btn-sm btn-outline-danger" data-f="out">منصرف <span class="badge badge-danger" id="wdCOut">0</span></button>
		</div>
		<div class="tf no-print" id="wdTF"><span class="badge badge-info p-2" style="font-size:.85rem">نوع الحركة: <b id="wdTFName"></b> <a href="#" id="wdTFx" class="text-white mr-2">✕</a></span></div>
		<div class="d-none d-lg-block"><table class="table table-sm table-hover mb-0"><thead><tr><th>اليوم</th><th class="text-center">أول</th><th class="text-center text-success">وارد</th><th class="text-center text-danger">منصرف</th><th class="text-center">آخر</th><th></th></tr></thead><tbody id="wdRows"></tbody></table></div>
		<div class="d-lg-none" id="wdCards"></div>
	</div>
</div>
<div class="small text-muted mb-4">اضغط على اليوم لعرض حركاته، ثم على الحركة لعرض أصنافها.</div>
</div>

<!-- تفاصيل اليوم -->
<div class="modal fade" id="wdModal" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-scrollable"><div class="modal-content">
	<div class="modal-header py-2">
		<h5 class="modal-title" id="wdMTitle"></h5>
		<button type="button" class="close ml-0 mr-auto" data-dismiss="modal">&times;</button>
	</div>
	<div class="modal-body p-2">
		<button class="btn btn-sm btn-outline-secondary mb-2" id="wdMBack" style="display:none"><i class="fas fa-arrow-right"></i> رجوع للحركات</button>
		<div id="wdMBody"></div>
	</div>
</div></div></div>

</div>

<script>
(function(){
	var URL = '/inc/controller/reports.control.php';
	var IN_T  = [['supplier_receiving','استلام من مورد'],['refund_from_courier','استرداد من مندوب'],['return_shipp','مرتجع مندوب'],['return_change','مرتجع استبدال'],['return_sales','مرتجع بيع مباشر'],['settlement_in','تسوية وارد'],['transfer_in','تحويل وارد']];
	var OUT_T = [['supplier_return','مرتجع لمورد'],['shipping_to_courier','عهدة مندوب'],['direct_sales','بيع مباشر'],['settlement_out','تسوية منصرف'],['transfer_out','تحويل منصرف'],['reopen_out','صرف تصحيح مرتجع مندوب'],['scrap_out','صرف هالك']];
	var DAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
	var rows = [], filter = 'all', typeKey = null, mDir = 'all', mType = '', chart = null, curStore = '', curFrom = '', curTo = '', seq = 0;

	function n(v){ v = Number(v); return isFinite(v) ? v : 0; }
	function f(v){ return n(v).toLocaleString('en-US'); }
	function sg(v){ v = n(v); return (v>0?'+':(v<0?'−':'')) + Math.abs(v).toLocaleString('en-US'); }
	function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
	function sum(r, list){ var t=0; list.forEach(function(k){ t += n(r[k[0]]); }); return t; }
	function dayName(d){ var m = moment(d,'YYYY-MM-DD'); return DAYS[m.day()] + ' ' + m.format('DD/MM'); }
	function post(data, ok, fail){
		return $.ajax({url:URL, type:'POST', data:data, dataType:'json'}).done(ok).fail(function(){
			if(fail) fail(); else if(window.Swal) Swal.fire({icon:'error',title:'تعذر تحميل البيانات',confirmButtonText:'حسنًا'});
		});
	}
	function save(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
	function load(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }

	/* ===== الفترات ===== */
	var PER = [
		['today','اليوم',function(){return [moment(),moment()];}],
		['yest','أمس',function(){return [moment().subtract(1,'days'),moment().subtract(1,'days')];}],
		['d7','7 أيام',function(){return [moment().subtract(6,'days'),moment()];}],
		['m0','هذا الشهر',function(){return [moment().startOf('month'),moment().endOf('month')];}],
		['m1','الشهر الماضي',function(){return [moment().subtract(1,'month').startOf('month'),moment().subtract(1,'month').endOf('month')];}]
	];
	var curPer = 'm0';
	function drawPills(){
		var h = '';
		PER.forEach(function(p){ h += '<button type="button" class="btn btn-sm '+(p[0]===curPer?'btn-primary':'btn-outline-primary')+'" data-per="'+p[0]+'">'+p[1]+'</button>'; });
		h += '<button type="button" class="btn btn-sm '+(curPer==='custom'?'btn-primary':'btn-outline-secondary')+' wd-custom"><i class="far fa-calendar-alt"></i> مخصص</button>';
		$('#wdPerDesk,#wdPerMob').html(h);
		bindCustom();
	}
	function bindCustom(){
		$('#wdash .wd-custom').daterangepicker({
			autoUpdateInput:false, opens:'left', showDropdowns:true,
			startDate: moment(curFrom||undefined), endDate: moment(curTo||undefined),
			locale:{format:'YYYY-MM-DD',applyLabel:'تأكيد',cancelLabel:'إلغاء',fromLabel:'من',toLabel:'إلى',
				daysOfWeek:['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'],
				monthNames:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],firstDay:6}
		}, function(s,e){ curPer='custom'; setRange(s,e); drawPills(); reload(); });
	}
	function setRange(s,e){
		curFrom = s.format('YYYY-MM-DD'); curTo = e.format('YYYY-MM-DD');
		$('#wdRangeTxt').text('· ' + (curFrom===curTo ? s.format('DD/MM/YYYY') : s.format('DD/MM') + ' – ' + e.format('DD/MM')));
	}
	$(document).on('click','#wdash [data-per]',function(){
		curPer = $(this).data('per');
		var r = PER.filter(function(p){return p[0]===curPer;})[0][2]();
		setRange(r[0],r[1]); drawPills(); reload();
		if($(window).width()<992) $('#wdFlt').collapse('hide');
	});

	/* ===== تحميل ===== */
	function reload(){
		curStore = $('#wdStore').val();
		$('#wdStoreName').text($('#wdStore option:selected').text() || '—');
		if(!curStore || !curFrom) return;
		var my = ++seq;
		post({CONTROL:'inventoryDailyReport', store_id:curStore, date_from:curFrom, date_to:curTo}, function(d){
			if(my!==seq) return;
			rows = Array.isArray(d) ? d : [];
			rows.forEach(function(r){ r.reopen_out = 0; r.scrap_out = 0; });
			/* صرف تصحيح مرتجع مندوب: له استعلام مستقل، ولو فشل تُعرض الصفحة بدونه */
			$.ajax({url:URL, type:'POST', dataType:'json', data:{CONTROL:'inventoryOutTypesDaily', store_id:curStore, date_from:curFrom, date_to:curTo}})
			.done(function(x){
				if(my!==seq) return;
				(Array.isArray(x)?x:[]).forEach(function(e){ rows.forEach(function(r){ if(r.report_date===e.report_date){ r.reopen_out = n(e.reopen_out); r.scrap_out = n(e.scrap_out); r.settlement_out = Math.max(0, n(r.settlement_out) - r.scrap_out); } }); });
			}).always(function(){ if(my===seq) render(); });
		});
		$('#wdTop').html('<li class="list-group-item empty">جاري التحميل...</li>');
		post({CONTROL:'inventoryProDailyReport', store_id:curStore, date_from:curFrom, date_to:curTo}, function(d){
			if(my!==seq) return;
			renderTop(Array.isArray(d) ? d : []);
		}, function(){ $('#wdTop').html('<li class="list-group-item empty">تعذر التحميل</li>'); });
	}

	/* ===== العرض ===== */
	function render(){
		var tin=0, tout=0, typeSum={};
		rows.forEach(function(r){
			IN_T.concat(OUT_T).forEach(function(k){ typeSum[k[0]] = (typeSum[k[0]]||0) + n(r[k[0]]); });
		});
		IN_T.forEach(function(k){ tin += typeSum[k[0]]||0; });
		OUT_T.forEach(function(k){ tout += typeSum[k[0]]||0; });
		var open = rows.length ? n(rows[0].opening_balance) : 0;
		var close = rows.length ? n(rows[rows.length-1].closing_balance) : 0;
		var net = close - open;
		$('#wdNet').text(sg(net)).removeClass('text-success text-danger text-muted').addClass(net>0?'text-success':(net<0?'text-danger':'text-muted'));
		$('#wdNow').text(f(close)); $('#wdOpen').text(f(open)); $('#wdClose').text(f(close));
		$('#wdIn').text('+'+f(tin)); $('#wdOut').text('−'+f(tout));
		var tot = tin + tout;
		$('#wdBarIn').css('width', tot? (tin/tot*100)+'%':'0%').text(tin||'');
		$('#wdBarOut').css('width', tot? (tout/tot*100)+'%':'0%').text(tout||'');

		/* حسب النوع */
		var h = '', mx = 1;
		IN_T.concat(OUT_T).forEach(function(k){ mx = Math.max(mx, typeSum[k[0]]||0); });
		function line(k, isIn){
			var v = typeSum[k[0]]||0; if(!v) return '';
			return '<div class="pg'+(typeKey===k[0]?' sel':'')+'" data-t="'+k[0]+'" data-in="'+(isIn?1:0)+'"><div class="pgl"><span><i class="fas fa-arrow-'+(isIn?'down text-success':'up text-danger')+'"></i> '+k[1]+'</span><b class="'+(isIn?'text-success':'text-danger')+'">'+(isIn?'+':'−')+f(v)+'</b></div>'
				+ '<div class="progress"><div class="progress-bar '+(isIn?'bg-success':'bg-danger')+'" style="width:'+(v/mx*100)+'%"></div></div></div>';
		}
		IN_T.forEach(function(k){ h += line(k,true); });
		OUT_T.forEach(function(k){ h += line(k,false); });
		$('#wdTypes').html(h || '<div class="empty">لا توجد حركة في هذه الفترة</div>');

		drawChart();
		drawDays();
	}

	function drawChart(){
		if(typeof Chart === 'undefined') return;
		var labels = rows.map(function(r){ return moment(r.report_date,'YYYY-MM-DD').format('DD/MM'); });
		var inn = rows.map(function(r){ return sum(r,IN_T); });
		var out = rows.map(function(r){ return -sum(r,OUT_T); });
		var bal = rows.map(function(r){ return n(r.closing_balance); });
		if(chart){
			chart.data.labels = labels;
			chart.data.datasets[0].data = bal; chart.data.datasets[1].data = inn; chart.data.datasets[2].data = out;
			chart.update(); return;
		}
		chart = new Chart(document.getElementById('wdChart'),{type:'bar',data:{labels:labels,datasets:[
			{type:'line',label:'الرصيد',data:bal,borderColor:'#007bff',backgroundColor:'transparent',pointRadius:0,lineTension:.3,yAxisID:'b'},
			{label:'وارد',data:inn,backgroundColor:'#28a745',yAxisID:'m',stack:'s'},
			{label:'منصرف',data:out,backgroundColor:'#dc3545',yAxisID:'m',stack:'s'}]},
			options:{legend:{display:true,position:'bottom',labels:{boxWidth:10}},animation:false,
				scales:{xAxes:[{stacked:true,ticks:{maxTicksLimit:6},gridLines:{display:false}}],
					yAxes:[{id:'m',stacked:true,position:'right',ticks:{maxTicksLimit:4}},{id:'b',position:'left',gridLines:{display:false},ticks:{maxTicksLimit:4}}]}}});
	}

	function drawDays(){
		var cAll = rows.length, cIn=0, cOut=0;
		rows.forEach(function(r){ if(sum(r,IN_T)>0) cIn++; if(sum(r,OUT_T)>0) cOut++; });
		$('#wdCAll').text(cAll); $('#wdCIn').text(cIn); $('#wdCOut').text(cOut);
		var tIn = typeKey && IN_T.some(function(k){return k[0]===typeKey;});
		function vi(r){ return typeKey ? (tIn ? n(r[typeKey]) : 0) : sum(r,IN_T); }
		function vo(r){ return typeKey ? (tIn ? 0 : n(r[typeKey])) : sum(r,OUT_T); }
		var list = rows.slice().reverse().filter(function(r){
			if(typeKey) return n(r[typeKey])>0;
			return filter==='all' || (filter==='in' && vi(r)>0) || (filter==='out' && vo(r)>0);
		});
		if(typeKey){ var tn=''; IN_T.concat(OUT_T).forEach(function(k){ if(k[0]===typeKey) tn=k[1]; }); $('#wdTFName').text(tn); $('#wdTF').show(); } else { $('#wdTF').hide(); }
		if(!list.length){ $('#wdRows').html('<tr><td colspan="6" class="empty">لا توجد حركة</td></tr>'); $('#wdCards').html('<div class="empty">لا توجد حركة</div>'); return; }
		var t='', c='';
		list.forEach(function(r){
			var i=vi(r), o=vo(r), tot=i+o;
			var si = filter==='out' ? '<span class="text-muted">—</span>' : '+'+f(i);
			var so = filter==='in'  ? '<span class="text-muted">—</span>' : '−'+f(o);
			var ci = filter==='out' ? '' : '<b class="text-success">+'+f(i)+'</b> ';
			var co = filter==='in'  ? '' : '<b class="text-danger">−'+f(o)+'</b>';
			t += '<tr class="dayrow" data-d="'+esc(r.report_date)+'"><td>'+dayName(r.report_date)+'</td><td class="num">'+f(r.opening_balance)+'</td><td class="num text-success">'+si+'</td><td class="num text-danger">'+so+'</td><td class="num">'+f(r.closing_balance)+'</td><td><i class="fas fa-chevron-left text-muted"></i></td></tr>';
			c += '<div class="card dayc'+(i<o?' neg':'')+' mb-2 shadow-none border" data-d="'+esc(r.report_date)+'"><div class="card-body py-2 d-flex justify-content-between align-items-center"><div><div class="d">'+dayName(r.report_date)+'</div><div class="v"><span class="ltr">'+f(r.opening_balance)+' ← '+f(r.closing_balance)+'</span></div>'
				+ '<div class="progress mt-1" style="height:5px"><div class="progress-bar bg-success" style="width:'+(tot?i/tot*100:0)+'%"></div><div class="progress-bar bg-danger" style="width:'+(tot?o/tot*100:0)+'%"></div></div></div>'
				+ '<div class="text-left">'+ci+co+'</div></div></div>';
		});
		$('#wdRows').html(t); $('#wdCards').html(c);
	}
	function setChips(){
		$('#wdash .chips .btn').each(function(){
			var k=$(this).data('f'), col = k==='in'?'success':(k==='out'?'danger':'primary');
			$(this).attr('class','btn btn-sm '+(k===filter?'btn-'+col:'btn-outline-'+col));
			$(this).find('.badge').attr('class','badge '+(k===filter?'badge-light':'badge-'+col));
		});
	}
	$(document).on('click','#wdash .chips [data-f]',function(){
		filter = $(this).data('f'); typeKey = null;
		$('#wdash .pg[data-t]').removeClass('sel');
		setChips(); drawDays();
	});
	/* فلتر نوع الحركة: بالضغط على النوع في "الحركة حسب النوع" */
	$(document).on('click','#wdash .pg[data-t]',function(){
		var k = $(this).data('t');
		if(typeKey===k){ typeKey = null; filter = 'all'; }
		else { typeKey = k; filter = $(this).data('in')==1 ? 'in' : 'out'; }
		$('#wdash .pg[data-t]').removeClass('sel'); if(typeKey) $('#wdash .pg[data-t="'+typeKey+'"]').addClass('sel');
		setChips(); drawDays();
	});
	$(document).on('click','#wdTFx',function(e){ e.preventDefault(); typeKey=null; filter='all'; $('#wdash .pg[data-t]').removeClass('sel'); setChips(); drawDays(); });

	function renderTop(d){
		var m = {};
		d.forEach(function(r){
			var k = (r.PRO_NAME||'') + '|' + (r.OPT_JSON||'');
			if(!m[k]) m[k] = {name:r.PRO_NAME||'', opt:r.OPT_JSON||'', i:0, o:0};
			m[k].i += n(r.QTY_IN); m[k].o += n(r.QTY_OUT);
		});
		var arr = Object.keys(m).map(function(k){return m[k];}).sort(function(a,b){return (b.i+b.o)-(a.i+a.o);}).slice(0,5);
		if(!arr.length){ $('#wdTop').html('<li class="list-group-item empty">لا توجد حركة</li>'); return; }
		var h='';
		arr.forEach(function(x,i){
			h += '<li class="list-group-item d-flex justify-content-between align-items-center py-2"><span>'+(i+1)+') '+esc(x.name)+(x.opt?' <small class="text-muted">'+esc(x.opt)+'</small>':'')+'</span><span class="text-nowrap"><b class="text-success ltr">+'+f(x.i)+'</b> <b class="text-danger ltr">−'+f(x.o)+'</b></span></li>';
		});
		$('#wdTop').html(h);
	}

	/* ===== تفاصيل اليوم ===== */
	var LBL = {'REOPEN_RETURN_SHIPP':'صرف تصحيح مرتجع مندوب','SCRAP':'صرف هالك'};
	function tl(t){ return LBL[t] || t; }
	var dayList = [];
	$(document).on('click','#wdash [data-d]',function(){
		var d = $(this).data('d');
		mDir = filter; mType = '';
		$('#wdMTitle').text('حركات ' + dayName(d)); $('#wdMBack').hide(); $('#wdMBody').html('<div class="empty">جاري التحميل...</div>');
		$('#wdModal').modal('show');
		post({CONTROL:'inventoryDailyDetails', store_id:curStore, report_date:d}, function(r){
			dayList = Array.isArray(r) ? r : [];
			showDay();
		}, function(){ $('#wdMBody').html('<div class="empty">تعذر التحميل</div>'); });
	});
	function showDay(){
		$('#wdMBack').hide();
		var view = dayList.map(function(r,i){ return {r:r,i:i}; }).filter(function(x){
			var qi = n(x.r.QTY_IN), qo = n(x.r.QTY_OUT);
			if(mDir==='in' && !qi) return false;
			if(mDir==='out' && !qo) return false;
			return true;
		});
		/* أنواع الحركة الموجودة في هذا اليوم (حسب الاتجاه المختار) */
		var types = {}; view.forEach(function(x){ var t=tl(x.r.IM_MOVE_TYPE||'—'); types[t]=(types[t]||0)+1; });
		if(mType && !types[mType]) mType = '';
		var tk = Object.keys(types);
		var h = '<div class="mchips">'
			+ [['all','الكل','primary'],['in','وارد','success'],['out','منصرف','danger']].map(function(b){
				return '<button class="btn btn-sm '+(mDir===b[0]?'btn-'+b[2]:'btn-outline-'+b[2])+'" data-md="'+b[0]+'">'+b[1]+'</button>'; }).join('')
			+ '</div>';
		if(tk.length>1){
			h += '<div class="mchips"><button class="btn btn-sm '+(mType===''?'btn-secondary':'btn-outline-secondary')+'" data-mt="">كل الأنواع</button>'
				+ tk.map(function(t){ return '<button class="btn btn-sm '+(mType===t?'btn-secondary':'btn-outline-secondary')+'" data-mt="'+esc(t)+'">'+esc(t)+' <span class="badge badge-light">'+types[t]+'</span></button>'; }).join('')
				+ '</div>';
		}
		view = view.filter(function(x){ return !mType || tl(x.r.IM_MOVE_TYPE||'—')===mType; });
		var ti=0, to=0; view.forEach(function(x){ if(mDir!=='out') ti+=n(x.r.QTY_IN); if(mDir!=='in') to+=n(x.r.QTY_OUT); });
		h += '<div class="small text-muted mb-2">'+view.length+' حركة'+(mDir!=='out'?' · وارد <b class="text-success ltr">+'+f(ti)+'</b>':'')+(mDir!=='in'?' · منصرف <b class="text-danger ltr">−'+f(to)+'</b>':'')+'</div>';
		if(!view.length){ $('#wdMBody').html(h+'<div class="empty">لا توجد حركات</div>'); return; }
		h += '<div class="list-group dlist">';
		view.forEach(function(x){
			var r = x.r;
			h += '<a class="list-group-item list-group-item-action py-2" data-i="'+x.i+'"><div class="d-flex justify-content-between"><b>'+esc(r.ORDER_ID)+'</b><span class="text-nowrap">'
				+ (mDir!=='out' && n(r.QTY_IN)?'<b class="text-success ltr">+'+f(r.QTY_IN)+'</b> ':'') + (mDir!=='in' && n(r.QTY_OUT)?'<b class="text-danger ltr">−'+f(r.QTY_OUT)+'</b>':'') + '</span></div>'
				+ '<div class="small text-muted">'+esc(tl(r.IM_MOVE_TYPE))+(r.PARTNER_NAME?' · '+esc(r.PARTNER_NAME):'')+'</div></a>';
		});
		$('#wdMBody').html(h+'</div>');
	}
	$(document).on('click','#wdMBody [data-md]',function(){ mDir = $(this).data('md'); showDay(); });
	$(document).on('click','#wdMBody [data-mt]',function(){ mType = String($(this).data('mt')); showDay(); });
	$(document).on('click','#wdMBody .dlist [data-i]',function(){
		var r = dayList[$(this).data('i')]; if(!r) return;
		$('#wdMBack').show(); $('#wdMBody').html('<div class="empty">جاري التحميل...</div>');
		var dirs = []; if(n(r.QTY_IN) && mDir!=='out') dirs.push('IN'); if(n(r.QTY_OUT) && mDir!=='in') dirs.push('OUT');
		var all = [], left = dirs.length;
		if(!left){ $('#wdMBody').html('<div class="empty">لا توجد أصناف</div>'); return; }
		dirs.forEach(function(dir){
			post({CONTROL:'inventoryMovementProducts', im_id:r.IM_ID, dir:dir}, function(x){
				all = all.concat(Array.isArray(x)?x:[]);
				if(--left===0) showItems(r, all);
			}, function(){ if(--left===0) showItems(r, all); });
		});
	});
	function showItems(r, all){
		var h = '<div class="mb-2"><b>'+esc(r.ORDER_ID)+'</b><div class="small text-muted">'+esc(tl(r.IM_MOVE_TYPE))+(r.PARTNER_NAME?' · '+esc(r.PARTNER_NAME):'')+(r.IM_DETAILS?' · '+esc(r.IM_DETAILS):'')+'</div></div><ul class="list-group">';
		if(!all.length) h += '<li class="list-group-item empty">لا توجد أصناف</li>';
		all.forEach(function(x){
			var inn = x.IPM_TYPE_MOV==='وارد';
			h += '<li class="list-group-item d-flex justify-content-between py-2"><span>'+esc(x.PRO_NAME)+(x.OPT_JSON?' <small class="text-muted">'+esc(x.OPT_JSON)+'</small>':'')+'</span><b class="ltr '+(inn?'text-success':'text-danger')+'">'+(inn?'+':'−')+f(x.IPM_QTY)+'</b></li>';
		});
		$('#wdMBody').html(h+'</ul>');
	}
	$('#wdMBack').on('click', showDay);

	/* ===== تصدير وطباعة ===== */
	$('#wdPrint').on('click', function(){ window.print(); });
	$('#wdCsv').on('click', function(){
		var l = ['اليوم,أول الفترة,وارد,منصرف,آخر الفترة'];
		rows.forEach(function(r){ l.push([r.report_date,n(r.opening_balance),sum(r,IN_T),sum(r,OUT_T),n(r.closing_balance)].join(',')); });
		var a = document.createElement('a');
		a.href = URL_.createObjectURL(new Blob(['﻿'+l.join('\n')],{type:'text/csv;charset=utf-8'}));
		a.download = 'warehouse-' + curFrom + '_' + curTo + '.csv';
		document.body.appendChild(a); a.click(); document.body.removeChild(a);
	});
	var URL_ = window.URL || window.webkitURL;

	/* ===== بداية الصفحة ===== */
	$('#wdStore').on('change', function(){ save('wd_store', $(this).val()); reload(); });
	$(function(){
		var r = PER[3][2](); setRange(r[0], r[1]); drawPills();
		$.getJSON('/inc/Api.php?CONTROL=getdropWarehouse&ass=true', function(st){
			st = Array.isArray(st) ? st : [];
			var h=''; st.forEach(function(s){ h += '<option value="'+esc(s.ID)+'">'+esc(s.NAME)+'</option>'; });
			$('#wdStore').html(h);
			var last = load('wd_store');
			if(last && st.some(function(s){ return String(s.ID)===last; })) $('#wdStore').val(last);
			if(!st.length){ $('#wdStoreName').text('لا توجد مخازن متاحة'); $('#wdTypes').html('<div class="empty">لا توجد مخازن متاحة لك</div>'); return; }
			reload();
		});
	});
})();
</script>
