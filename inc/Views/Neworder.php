<?php include  $_SERVER["DOCUMENT_ROOT"].'/inc/Forms/addressOptionForm.php'; ?>
<!-- products list Template -->
<div id="productTemplate" style="display:none;">
	<div id="protemp">
		teeffyyttggg
	</div>
</div>
<!-- Main content -->
<section class="content">
    <!-- sreach form -->
    <div id="sreachform">
        <form id="fchcil" onsubmit="return false" method="POST">
            <div class="">
                <div class="col-md-10 offset-md-1">
                    <div class="form-group">
                        <div class="input-group input-group-lg">
                        	<input id="clisreach" type="text" class="form-control form-control-lg sreach"  inputmode="numeric" pattern="\d*" placeholder="رقم هاتف العميل"  value="" required>
                            <!--<input id="clisreach" type="number" class="form-control form-control-lg sreach" value="" placeholder="من فضلك ادخل رقم هاتف العميل" required>-->
                            <div class="input-group-append">
                                <button id="btnSearchClient" type="submit" class="btn btn-lg btn-default">
                                    <i class="fa fa-search"></i>
                                </button>
                                <button id="btnAddClient" type="submit" class="btn btn-lg btn-default " style="display: block;">
                                    <i class="fa fa-user-plus"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </form>
        
        <div id="ClintOrdersList" style="display:none;">
		    <table id="tblClintOrders" class="col-12 tbl table table-hover table-striped٦ m-0 text-table"style="width:100%;">
		    </table>
		    
		<hr>
	    </div>
	    <div class="alert-box pt-0 pb-0" style="display:none">
	    	<div class="alertanma m-2">
		        <i class="fas fa-exclamation-triangle alert-icon"></i>
		        <span class="">تنبيه : العميل له
		        <span class='ordercount'>3</span>
		        اوامر مسجله مسبقا اضغط للعرض
		    	</span>
	    	</div>
	    </div>
        <div id="result" style="display:none">
        </div>
    </div>
<!-- add client form -->
    <div id="addClientform" style="display:none">
        <div class="card mb-5">
            <div class="card-body">
                <form onsubmit="return false" method="POST">
                    <div class='row'>
                        <div id="coCli" class='col-sm-6'>
                            <div class="form-group">
                                <label for='COM_NAME'>اسم العميل</label>
                                <input type='text' class='form-control cli req' id="cli_name" name="cliname" placeholder='ادخل اسم العميل'>
                            </div>
                            <div id="cliTel"></div>
                            <div class="form-group">
                                <label for='comEmail'>بريد الكترونى</label>
                                <input type='email' class='form-control email cli' id='cli_email' name="cliemail" placeholder='أدخل البريد الإلكترونى'>
                            </div>
                        </div>
                        <div id="coAd" class='col-sm-6'></div>
                    </div>
                </form>
            </div>
        </div>
    </div>
    <div id="editClientData" style="display:none">
    </div>
    <div id="addorderform" style="display:none">
		<div class="overlay-wrapper"  >
				<div id="orderOv"class="overlay orderOv" style="display:none">
					<i class="fas fa-3x fa-sync-alt fa-spin"></i>
					<div class="text-bold pt-2">جارى حفظ امر البيع....</div>
				</div>
               <div class="invoice p-3 mb-3">
              <!-- title row -->
              <div class="row">
                <div class="col-12">
                  <h4>
                    <i class="fas fa-globe"></i> <span id='orderHeadr'>امر بيع جديد.</span>
                    <small id="dateNaw" class="float-right"></small>
                  </h4>
                </div>
                <!-- /.col -->
              </div>
              <!-- info row -->
              <div class="row invoice-info">
                <!-- <div class="col-sm-6 invoice-col">
                  <b>رقم امر البيع:</b> 4F3S8J<br>
                </div>
                <!-- /.col -->
                <div class="col-sm-12 invoice-col">
                    <div class="dropdown-divider"></div>
					<div class="row">
                        <div class="col-6"><b>بيانات العميل</b></div>
                        <div class="col-6 text-right">
                            <button id="#editclientfromOrder" class="btn btn-app editcliOrder" style="font-size: 9px; min-width: 30px; height: 30px !important;">
                                <i class="fa fa-edit "></i>
                            </button>
                        </div>
                    </div>
                  <address class="text-info">
                    <div id="clientStatuse" class="">
                         
                    </div>
                  </address>
                  <div class="dropdown-divider"></div>
                    <div class="row">
			            <div id="shippingdate" class="col-9 text-primary">
                        </div>
                        <div class="col-3 text-right">
                            <button id="edit_shippingDate" class="btn btn-app edit_shippingDate" style="font-size: 9px; min-width: 30px; height: 30px !important;">
                                <i class="fa fa-edit "></i>
                            </button>
                        </div>
                    </div>
                  </address>
                  <div class="dropdown-divider"></div>
				  <div class="row">
                        <div class="col-6"><b>ملاحظات</b></div>
                        <div class="col-6 text-right">
                            <button id="del_clientComment" class="btn btn-app del_clientComment" style="font-size: 9px; min-width: 30px; height: 30px !important;">
                                <i class="fa fa-close "></i>
                            </button>
							<button id="edit_clientComment" class="btn btn-app edit_clientComment" style="font-size: 9px; min-width: 30px; height: 30px !important;">
                                <i class="fa fa-edit"></i>
                            </button>
							
                        </div>
                  </div>
                  <address class="text-info">
                        <div id="clientComment" class="">
                          <span class="text-secondary">لايوجد ملاحظات حتى الان ....</span>
                        </div>
                  </address>
                 </div>
                <!-- /.col -->
              </div>
              <!-- /.row -->
              <!-- Table row -->
              <div class="row">
                <div class=" table-responsive-sm col-sm-12">
                  <table class="table table-hover table-bordered table-striped">
                    <thead class="bg-primary border">
                    <tr class ="text-nowarp">
                      <th class="col-sm-1 text-center">كود</th>
                      <th class="">الصنف</th>
                      <th class="col-sm-1 text-center">الكمية</th>
                      <th class="col-sm-1 text-center">السعر</th>
                      <th class="col-sm-1 text-center">الخصم</th>
                      <th class="col-sm-1 text-center">الاجمالى</th>
                      <th class="col-sm-1 text-center">تحرير</th>
                      <th class="col-sm-1 text-center">حذف</th>
                    </tr>
                    </thead>
                    <tbody id = "itemorder">
                    <tr id="addPorduct">
                      <td colspan="8" class="text-primary text-center"><label>إضافة صنف جديد</label></td>
                    </tr>
                    </tbody>
                  </table>
                </div>
                <!-- /.col -->

              </div>
              <!-- /.row -->

              <div class="row">
                <div class="col-sm-6"></div>
                <div class="col-sm-6">
                  <p class="lead">ملخص الحساب</p>
                  <div class="table-responsive">
                    <table class="table">
                      <tr>
                        <th style="width:50%">قيمة الفاتورة:</th>
                        <td id="orderprice" colspan="2" class="te">0</td>
                      </tr>
                      <tr>
                        <th>قيمة الشحن:</th>
                        <td id="shipping_rate" class="text-left"></td>
                        <td class="text-right"><button id="edit_shipping" class="btn btn-app edit_shipping" style="font-size: 9px; min-width: 30px; height: 30px !important;"><i class="fa fa-edit "></i></button></td>
                      </tr>
                      <tr>
                        <th>اجمالى:</th>
                        <td id="ordertotal" colspan="2"></td>
                      </tr>
                    </table>
                  </div>
                </div>
                <!-- /.col -->
              </div>
              <!-- /.row -->

              <!-- this row will not appear when printing -->
            <div class="row text-center no-print">
                <div class="col-12 text-center no-print">
                    <div class="order-foot mt-0 mb-5"> 

                    </div>
                </div>
            </div>
            <!-- /.invoice -->
			
        
    </div>
	</div>
	</div>
	<div id="DOL" class="card DOL" style="display: none;">
		<div class="card-body p-4">
        </div>
    </div>
	
	
</section>
<!--<script src="https://cdn.jsdelivr.net/npm/fuse.js@6.4.6/dist/fuse.min.js"></script>-->
<script>
document.addEventListener("DOMContentLoaded", () => {
    let lastClipboardContent = ""; // تخزين آخر بيانات الحافظة لمنع التكرار
    let inputField = document.getElementById("clisreach"); // حقل البحث
    let resultDiv = document.getElementById("result"); // الحاوية لعرض البيانات
	let clientData = "";
	// معالجة نص منسوخ (من اللصق في الخانة أو من زر/إشعار الحافظة): تحليل ← تأكيد ← بحث بكل الأرقام
	async function processClipboardText(clipboardText) {
	    clientData = await extractData(clipboardText); // هنا يجب استخدام await
		
	    if (clientData.phones.length === 0) {
	    	inputField.value ="";
	    	alert("البيانات التى ادخلتها لاتحتوى على رقم هاتف");
	    	return
	    }
	
	    lastClipboardContent = clipboardText;
	
	    Swal.fire({
	        title: "استخدام البيانات من الحافظة؟",
	        html: `<b>الاسم:</b> ${clientData.name || ""}<br>
	               <b>الدولة:</b> ${clientData.country || ""}<br>
	       		   <b>المحافظة:</b> ${clientData.governorate || ""}<br>
	               <b>المدينه:</b> ${clientData.city || ""}<br>
	               <b>العنوان:</b> ${clientData.address || "غير محدد"}<br>
	               <b>رقم الهاتف:</b> ${clientData.phones.join(" - ")}`,
	        icon: "question",
	        showCancelButton: true,
	        confirmButtonText: "نعم، استخدم البيانات",
	        cancelButtonText: "لا",
	        didOpen : ()=>{
	        	inputField.value ="";
	        }
	        
	    }).then(async (result) => {
	        if (result.isConfirmed) {
	            let foundPhone = await searchClient(clientData.phones);
				if (foundPhone) {
					console.log(foundPhone)
		            inputField.value = foundPhone || clientData.phones[0] || "";
		            inputField.dataset.clientData = JSON.stringify(clientData);
		        	
		        	inputField.blur(foundPhone);
		        	searchClientData()
		        	let pastedForDiff = clientData;
		        	offerNewPhones(function () { offerDiffs(pastedForDiff); })
				    console.log('تم العثور على الرقم:', foundPhone);
				} else {
					$('#btnAddClient').click();
				    console.log('لم يتم العثور على رقم');
				}
				
	        }else{
	        	inputField.value =""; 
	        	clientData = "";
	        }
	    })
	}
	window.useClipboardText = processClipboardText;
	inputField.addEventListener("paste",  async (event) => {
		// نقرأ النص الملصوق مباشرة من الحدث (بدون إذن الحافظة)، وإن لم يتوفر نستخدم الحافظة
		let clipboardText = (event.clipboardData && event.clipboardData.getData('text')) || await navigator.clipboard.readText();
		await processClipboardText(clipboardText);
	});
	$(document).on("click","#btnAddClient",function (){
		// باقي الأرقام الملصوقة (غير الأول) تُحفظ للعميل بعد حفظه
		window.extraNewPhones = clientData ? (clientData.phones || []).slice(1) : [];
		if(clientData){
			const cd = clientData;
			clientData = ""; // تُستخدم مرة واحدة فقط حتى لا تظهر بيانات قديمة في عميل جديد لاحقًا
			setTimeout(function () {
				$("#cli_name").val(cd.name || "").change();
				$("#cli_tel").val(cd.phones[0] || "").change();
				// الدولة ← المحافظة ← المدينة بالترتيب (كل قائمة تُحمَّل بعد تغيير السابقة)
				if (cd.country_id) { $("#addressCountry").val(cd.country_id).trigger('change'); }
				if (cd.gov_id)     { $("#addressGov").val(cd.gov_id).trigger('change'); }
				if (cd.city_id)    { $("#addressCity").val(cd.city_id).trigger('change'); }
				$("#cli_address").val(cd.address || "").change();
			}, 50);
		}
	});
	//جلب بيانات المدن والمحافظات لاستخدمها فى تحليل النصوص
	async function loadDatabase() {
	    return new Promise((resolve, reject) => {
	        let request = indexedDB.open("addressDB", 2);
	
	        request.onupgradeneeded = function (event) {
	            let db = event.target.result;
	
	            // التحقق من وجود الجداول (objectStores) وإنشاؤها عند الحاجة
	            if (!db.objectStoreNames.contains("countries")) {
	                let store = db.createObjectStore("countries", { keyPath: "CO_ID" });
	                store.createIndex("CO_NAME", "CO_NAME", { unique: false });
	            }
	
	            if (!db.objectStoreNames.contains("governorates")) {
	                let store = db.createObjectStore("governorates", { keyPath: "GOV_ID" });
	                store.createIndex("GOV_NAME", "GOV_NAME", { unique: false });
	            }
	
	            if (!db.objectStoreNames.contains("cities")) {
	                let store = db.createObjectStore("cities", { keyPath: "CI_ID" });
	                store.createIndex("CI_NAME", "CI_NAME", { unique: false });
	            }
	
	            console.log("📌 تم إنشاء/تحديث قاعدة البيانات في IndexedDB");
	        };
	
	        request.onsuccess = function (event) {
	            let db = event.target.result;
	            let transaction = db.transaction(["countries", "governorates", "cities"], "readonly");
	
	            let countriesStore = transaction.objectStore("countries");
	            let governoratesStore = transaction.objectStore("governorates");
	            let citiesStore = transaction.objectStore("cities");
	
	            let countriesRequest = countriesStore.getAll();
	            let governoratesRequest = governoratesStore.getAll();
	            let citiesRequest = citiesStore.getAll();
	
	            Promise.all([countriesRequest, governoratesRequest, citiesRequest].map(req => {
	                return new Promise((res, rej) => {
	                    req.onsuccess = () => res(req.result);
	                    req.onerror = () => rej("❌ خطأ أثناء استرجاع البيانات من IndexedDB");
	                });
	            }))
	            .then(([countries, governorates, cities]) => {
	                if (countries.length > 0 && governorates.length > 0 && cities.length > 0) {
	                    console.log("✅ تم تحميل البيانات من IndexedDB", { countries, governorates, cities });
	                    resolve({ countries, governorates, cities });
	                } else {
	                    console.log("⚠️ لا توجد بيانات، يتم جلبها من API...");
	                    fetch("../../inc/Api.php?CONTROL=getAddressDataUse")
	                        .then(response => response.json())
	                        .then(data => {
	                            let writeTransaction = db.transaction(["countries", "governorates", "cities"], "readwrite");
	                            let countriesStore = writeTransaction.objectStore("countries");
	                            let governoratesStore = writeTransaction.objectStore("governorates");
	                            let citiesStore = writeTransaction.objectStore("cities");
	
	                            data.countries.forEach(country => countriesStore.put(country));
	                            data.governorates.forEach(gov => governoratesStore.put(gov));
	                            data.cities.forEach(city => citiesStore.put(city));
	
	                            console.log("✅ تم حفظ البيانات في IndexedDB");
	                            resolve(data);
	                        })
	                        .catch(error => {
	                            console.error("❌ خطأ أثناء جلب البيانات من API:", error);
	                            reject(error);
	                        });
	                }
	            })
	            .catch(error => reject(error));
	        };
	
	        request.onerror = function () {
	            reject("❌ فشل الاتصال بـ IndexedDB");
	        };
	    });
	}
	//تحليل النص لاستخراج البيانات (الاسم/الهاتف/الدولة/المحافظة/المدينة/العنوان) — المنطق في dist/js/addressParser.js
	async function extractData(text) {
		let database = await loadDatabase(); // دول ومحافظات ومدن النظام
		return window.AddrParse.parse(text, database);
	}
	// البحث عن العميل باستخدام أرقام الهاتف
	async function searchClient(phones) {
		// يبحث بكل الأرقام (مطابقة حرفية). أول رقم يطابق عميل يُعتمد، والأرقام غير المسجلة تُعرض للحفظ كأرقام جديدة لنفس العميل
		window.pendingNewPhones = null;
		if (!phones.length) return null;
		let found = null, foundId = null, missing = [];
		for (let phone of phones) {
			let x = getClientData(0, 0, 0, phone);
			if (x !== undefined && x !== "") {
				let id = $('<div>').html(x).find('#btnEditName').attr('data-id');
				if (!found) { found = phone; foundId = id; }
				// رقم مسجل لعميل آخر: لا نضيفه ولا نعرضه
			} else {
				missing.push(phone);
			}
		}
		if (found && foundId && missing.length) {
			window.pendingNewPhones = { clientId: foundId, phones: missing };
		}
		return found;
	}
	// عرض رسالة للأرقام الجديدة بعد ظهور كارت العميل
	function offerNewPhones(next) {
		let p = window.pendingNewPhones;
		window.pendingNewPhones = null;
		if (!p || !p.phones.length) { if (next) { next(); } return; }
		setTimeout(function () {
			Swal.fire({
				title: "رقم جديد للعميل",
				html: "العميل مسجل، لكن الأرقام التالية غير مسجلة له:<br><b dir='ltr'>" + p.phones.join(" - ") + "</b><br>هل تريد حفظها للعميل؟",
				icon: "question",
				showCancelButton: true,
				confirmButtonText: "نعم، احفظ",
				cancelButtonText: "لا"
			}).then(function (r) {
				if (!r.isConfirmed) { if (next) { next(); } return; }
				let ok = 0, fail = 0;
				p.phones.forEach(function (ph) {
					let res = sendRequest(urlControl, {CONTROL: 'addClientTel', cli_id: p.clientId, cli_tel: ph,
						tel_type: 'هاتف جوال', whatsapp: '0', telegram: '0', defultTel: '0'});
					if (typeof res === 'string') { try { res = JSON.parse(res); } catch (e) { res = null; } }
					if (res && res[0] === 's') ok++; else fail++;
				});
				Swal.fire({icon: fail ? "warning" : "success", title: fail ? "تم حفظ " + ok + " وتعذر حفظ " + fail : "تم حفظ الرقم", timer: 1800, showConfirmButton: false})
					.then(function () { if (ok) searchClientData(); if (next) { setTimeout(next, ok ? 1500 : 0); } });
			});
		}, 1200);
	}

	/* مقارنة الاسم/العنوان الملصوق بالمسجل للعميل (بعد ظهور كارت العميل). لا يغيّر شيئًا إلا بموافقة المستخدم */
	function nrm(t) {
		return String(t || '').replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 1776; }).replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
			.replace(/[^ء-ي0-9a-zA-Z\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
	}
	function sameName(a, b) {
		a = nrm(a); b = nrm(b);
		if (!a || !b) return true;
		if (a === b) return true;
		let ta = a.split(' '), tb = b.split(' ');
		return ta.every(function (t) { return tb.indexOf(t) > -1; }) || tb.every(function (t) { return ta.indexOf(t) > -1; });
	}
	function escH(t) { return $('<div>').text(t == null ? '' : String(t)).html(); }
	function offerDiffs(pasted) {
		if (!pasted) return;
		let tries = 0;
		(function wait() {
			let $v = $('#result #clientview');
			if (!$v.length) { if (++tries < 25) { setTimeout(wait, 300); } return; }
			let cid = $v.find('#btnEditName').attr('data-id');
			let regName = $.trim($v.find('.widget-user-username').clone().children().remove().end().text());
			let regAdds = [];
			$v.find('label.form-check-label').each(function () { regAdds.push($.trim($(this).text())); });
			let newName = $.trim(pasted.name || ''), newAdd = $.trim(pasted.address || '');
			let canName = !!(window.userlogin_data && userlogin_data['admin'] == 1) && $v.find('#btnEditName').length > 0;
			let nameDiff = !!(newName && !sameName(regName, newName)); // الاختلاف يُعرض للجميع، وتعديل الاسم للإداري فقط
			let nameEdit = nameDiff && canName;
			let addrDiff = false;
			if (newAdd) {
				let na = nrm(newAdd), nc = nrm(pasted.city || '');
				addrDiff = !regAdds.some(function (l) {
					let nl = nrm(l);
					return (nl.indexOf(na) > -1 || na.indexOf(nl) > -1 || (na.length > 6 && nl.split(' ').filter(function (w) { return w.length > 2 && na.indexOf(w) > -1; }).length >= Math.min(3, na.split(' ').length))) && (!nc || nl.indexOf(nc) > -1);
				});
			}
			if (!nameDiff && !addrDiff) return;
			let canAdd = !!(addrDiff && pasted.city_id);
			let newAddFull = [newAdd, pasted.city, pasted.governorate, pasted.country].filter(Boolean).join(' - ');
			let html = '<div style="text-align:right">' +
				'<div style="border:1.5px solid #e2e8f0;border-radius:12px;margin-bottom:10px;overflow:hidden"><div style="background:#f1f5f9;padding:6px 10px;font-size:12px;font-weight:700;color:#475569">المسجل للعميل</div>' +
				(nameDiff ? '<div style="padding:8px 10px"><small class="text-muted">الاسم</small> ' + escH(regName) + '</div>' : '') +
				(addrDiff ? '<div style="padding:8px 10px"><small class="text-muted">العناوين</small><br>' + (regAdds.length ? regAdds.map(escH).join('<br>') : 'لا يوجد') + '</div>' : '') + '</div>' +
				'<div style="border:1.5px solid #e2e8f0;border-radius:12px;margin-bottom:10px;overflow:hidden;background:#fff8e1"><div style="background:#fef3c7;padding:6px 10px;font-size:12px;font-weight:700;color:#92400e">في النص الملصوق</div>' +
				(nameDiff ? '<div style="padding:8px 10px"><small class="text-muted">الاسم</small> ' + escH(newName) + '</div>' : '') +
				(addrDiff ? '<div style="padding:8px 10px"><small class="text-muted">العنوان</small> ' + escH(newAddFull) + '</div>' : '') + '</div>';
			let multi = nameEdit && canAdd;
			if (addrDiff && !canAdd) { html += '<div class="text-muted" style="font-size:12.5px">تعذر تحديد المدينة من النص. أضف العنوان يدويًا من زر + في العناوين.</div>'; }
			if (multi) {
				html += '<label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="dfAdd" checked> إضافة العنوان الجديد لعناوين العميل</label>' +
					'<label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="dfName"> تعديل اسم العميل إلى «' + escH(newName) + '»</label>';
			} else if (nameEdit) {
				html += '<label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="dfName"> تعديل اسم العميل إلى «' + escH(newName) + '»</label>';
			}
			if (nameDiff && !nameEdit) { html += '<div class="text-warning" style="font-size:13px;font-weight:700"><i class="fas fa-triangle-exclamation"></i> الاسم الملصوق مختلف عن المسجل. سيُستخدم الاسم المسجل، وتعديل الاسم متاح للإداري فقط.</div>'; }
			html += '<div class="text-muted" style="font-size:12px;margin-top:8px">لا يتغير شيء في بيانات العميل إلا إذا اخترت ذلك.</div></div>';
			Swal.fire({
				title: addrDiff && !nameDiff ? 'العنوان الملصوق مختلف' : (nameDiff && !addrDiff ? 'الاسم الملصوق مختلف' : 'بيانات مختلفة عن المسجل'),
				html: html,
				showCancelButton: canAdd || nameEdit,
				confirmButtonText: (canAdd && !nameEdit) ? 'إضافة هذا العنوان للعميل' : (multi || nameEdit ? 'تأكيد' : 'حسنًا'),
				cancelButtonText: (canAdd && !nameEdit) ? 'استخدام العنوان المسجل' : 'تجاهل واستخدام المسجل',
				preConfirm: function () {
					let doAdd = canAdd && (multi ? $('#dfAdd').is(':checked') : !nameEdit);
					let doName = nameEdit && $('#dfName').is(':checked');
					let done = [];
					if (doAdd) {
						let r = sendRequest(urlControl, {CONTROL: 'addClientAdd', cli_id: cid, addressCity: pasted.city_id, address_type: 'المنزل', cli_address: newAdd, defultAdd: '0'});
						if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
						if (!r || r[0] !== 's') { Swal.showValidationMessage((r && r[1]) || 'تعذر حفظ العنوان'); return false; }
						done.push('العنوان');
					}
					if (doName) {
						let r2 = $.ajax({url: urlApi, type: 'POST', async: false, dataType: 'json', data: {CONTROL: 'updateClientName', cli_id: cid, cli_name: newName}}).responseJSON;
						if (!r2 || r2[0] !== 's') { Swal.showValidationMessage('تعذر تعديل الاسم'); return false; }
						done.push('الاسم');
					}
					return done;
				}
			}).then(function (r) {
				if (r.isConfirmed && r.value && r.value.length) { searchClientData(); Toast_fire(['s', 'تم حفظ: ' + r.value.join(' و')]); }
			});
		})();
	}

	async function requestClipboardPermission() {
		    try {
		        // فحص حالة إذن الوصول للحافظة
		        let permissionStatus = await navigator.permissions.query({ name: "clipboard-read" });
		
		        if (permissionStatus.state === "granted") {
		            return true; // لديك الإذن بالفعل
		        } else if (permissionStatus.state === "prompt") {
		            // المستخدم بحاجة إلى الموافقة
		            alert("يرجى الضغط على زر السماح عند طلب الإذن.");
		            return false;
		        } else {
		            alert("تم رفض الإذن مسبقًا. يرجى السماح بقراءة الحافظة من إعدادات المتصفح.");
		            return false;
		        }
		    } catch (err) {
		        console.error("خطأ أثناء طلب الإذن:", err);
		        return false;
		    }
		}
	
	async function readClipboardData() {
	    let hasPermission = await requestClipboardPermission();
	    if (!hasPermission) return;
	
	    try {
	        let clipboardText = await navigator.clipboard.readText();
	        if (!clipboardText) {
	            alert("الحافظة فارغة!");
	            return;
	        }
	
	        let extractedData = extractData(clipboardText); // استدعاء دالة التحليل
	        console.log("📋 البيانات المستخرجة:", extractedData);
	        alert("تم استخراج البيانات بنجاح! تحقق من الكونسول.");
	
	    } catch (err) {
	        console.error("خطأ أثناء قراءة الحافظة:", err);
	        alert("تعذر قراءة البيانات من الحافظة.");
	    }
	}
	
});
</script>
                            
<script>document.body.classList.add("jm-no");</script>
