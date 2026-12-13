<?php
//AddStockPermission
?>
<script>document.body.classList.add("jm-dt","jm-lite","jm-keep");</script>
<div id="jmWiz" class="jm-wiz" dir="rtl">
	<div class="jm-wiz-bar"><span class="jm-wiz-fill"></span></div>
	<div class="jm-wiz-steps">
		<span class="jm-ws on" data-s="1"><i>1</i>نوع الإذن</span>
		<span class="jm-ws" data-s="2"><i>2</i>المخزن</span>
		<span class="jm-ws" data-s="3"><i>3</i>الأمر</span>
		<span class="jm-ws" data-s="4"><i>4</i>الاستلام</span>
	</div>
</div>
<!--view order data-->
<div class="card DOV" style="display:none;">   
        
</div>

<div id="publicStoId"  data-stoid ="null" ></div>
	<div id="SelectOrderType" class="warehouse container m-4 form-section p-5">
	    <h4 class="text-center mb-4">أختار نوع أذن الاستلام</h4>
	    <div class="row">
	    	<div id="2" class="col-md-3 col-sm-6 mb-4 p-2 text-center type-select">
	    		<div class="warehouse-card warehouse-3">
			    	<i class="fas fa-dolly"></i>
			        استلام منتجات من المورد
				</div>
			</div>
			<div id="1" class="col-md-3 col-sm-6 mb-4 p-2 text-center type-select">
	    		<div class="warehouse-card warehouse-1">
					<i class="fas fa-cart-shopping"></i>
					استلام مرتجع امر بيع
				</div>
			</div>
		</div>
	</div>
    
	<div id="SelectInventory" class="warehouse container m-4 form-section" style="display:none">
	    <h4 class="text-center mb-4">اختر المخزن</h4>
	    
	</div>

	<div id="PurchaseList" class="card PurchaseList form-section" style="display:none">
		<div class="card-header p-2">
			<ul id="Olhbtn" class="nav nav-pills">
				<!--<li class="nav-item"><a id="OLAll"			class="OLF nav-link" href="#All" 				  data-toggle="tab">الكل</a></li>-->
				<li class="nav-item"><a id="OLUnderReceipt" class="OLF nav-link" href="#PurchasesCompleted"   data-toggle="tab">قيد الاستلام</a></li>
				<li class="nav-item"><a id="OLCompleted"    class="OLF nav-link" href="#PurchasesCompleted"   data-toggle="tab">تم الاستلام</a></li>
			</ul>
		</div>
		<div class="card-body p-4">
			<table id="dputbl" data-jm-shell="1" data-jm-mode="cards" data-jm-head="2,3" data-jm-flt-noall="1" data-jm-flt-val="all" data-jm-flt='[["all","الكل"],["none","لم يُستلم"],["partial","الاستلام الجزئي"],["done","تم الاستلام"]]' class="table table-hover table-bordered table-striped  text-nowarp  w-100 col-sm-12 p-0 m-0">
			</table>
		</div>
	</div>

	<div id="ReceiveOrderPurchase" class="ReceiveOrderPurchase w-100 form-section" style="display:none;">
		<div class="container p-0">
			<div class="row invoice-info text-left m-0 p-0">
			</div>
		</div>
		<div class="row ml-0 mr-0 col-12">
			<div class="card card-info card-outline w-100">
		        <div class="card-body">
					<div id="jmRecvBar" class="jm-recv-bar">
						<div class="jm-recv-txt"><b id="jmRecvDone">0</b> من <b id="jmRecvAll">0</b> أصناف مكتملة</div>
						<div class="jm-recv-prog"><span id="jmRecvFill"></span></div>
						<button type="button" id="jmRecvAllBtn" class="jm-recv-all"><i class="fas fa-check-double"></i> استلام الكل</button>
					</div>
					<table id="tableROPU" data-jm-mode="cards" data-jm-head="2,1" data-id="" class="table tableROPU table-hover table-responsive table-bordered table-striped p-0 m-0 ">
						
					</table>
				</div>
			</div>
		</div>
	</div>

	<div id="addnewstock" class="form-section" style ="display:none">
        <div class="container">
		    <div class="row">
		        <div class="col-md-6 col-12">
		            <div class="form-group mt-0 zindexselect2">
		                <label for="suppliers" class="mb-1 mt-0">اختيار المورد</label>
		                <select id="suppliers" class="form-control mt-0 mb-0 suppliers  required"  placeholder="اختيار المورد">
		                    <option value="" disabled selected>اختر المورد</option>
		                    
		                </select>
		            </div>
		            <div class="form-group mt-0">
		                <label for="reference" class="mb-1 mt-0">الرقم المرجعي</label>
		                <input id="reference" type="text" class="form-control mt-0 mb-0 reference" placeholder="الرقم المرجعي">
		            </div>
		        </div>
		        <div class="col-md-6 col-12 mt-0">
		            <div class="form-group">
		                <label for="textbox" class="mb-1 mt-0">ملاحظات</label>
		                <textarea id="textbox" class="form-control pb-0 pt-0 textbox" rows="5" placeholder="اكتب ملاحظاتك هنا..."></textarea>
		            </div>
		        </div>
		    </div>
		</div>
        <div class="card card-info card-outline">
            <div class="card-body">
				<!-- search products-->
				<form id="itemForm" onsubmit="addNewItem(); return false;">
				    <div class="row pb-2">
				        <!-- حقل اختيار الصنف -->
				        <div id="proName" class="col-md-4 col-12 p-1 zindexselect2">
				            <button type="button" id="jmPickBtn" class="btn btn-block jm-pickbtn"><i class="fas fa-search"></i> اختيار المنتج (بحث واختيار الباركودات)</button>
				            <select id="itemName" class="form-control itemName" placeholder="كود/اسم الصنف" oninput="focusNext('unitprice')">
				                <!-- إضافة خيارات -->
				            </select>
				        </div>
				        
				        <!-- حقل سعر الشراء -->
				        <div class="col-md-3 col-6 p-1">
				            <input id="unitprice" type="text" class="form-control unitprice" pattern="[0-9]*" inputmode="numeric" onchange="focusNext('quantity')"  placeholder="سعر الواحده"/>
				        </div>
				
				        <!-- حقل الكمية  -->
				        <div class="col-md-3 col-6 p-1">
				            <input id="quantity" type="text" class="form-control quantity" pattern="[0-9]*" inputmode="numeric"  placeholder="الكمية"/>
				        </div>
				
				        <!-- زر الإضافة -->
				        <div class="col-md-2 col-12 p-1">
				            <button type="submit" id="addproform" onclick="" class="btn btn-info btn-block">إضافة</button>
				        </div>
				    </div>
				</form>
				<script>
						
						function focusNext(nextElementId) {
							document.getElementById(nextElementId).focus();
						}
						$(document).ready(function() {
						    $('#itemForm').on('submit', function(e) {
							    e.preventDefault(); // منع تحديث الصفحة
							    return 
							});
						});
				</script>
				<div id="jmAddBar" class="jm-recv-bar">
					<div class="jm-recv-txt"><b id="jmAddN">0</b> صنف · <b id="jmAddQ">0</b> قطعة</div>
					<div class="jm-recv-prog" style="background:transparent"></div>
					<div class="jm-recv-txt">الإجمالي <b id="jmAddV">0</b></div>
				</div>
				<table id="dtbl" data-jm-mode="cards" data-jm-head="2,1" class="table table-hover table-bordered table-striped  text-nowarp  w-100 col-sm-12 p-0 m-0">
				    <thead>
				        <tr>
				            <th>كود الصنف</th>
				            <th>اسم الصنف</th>
				            <th>سعر الوحده</th>
				            <th>الكمية</th>
				            <th>الاجمالى</th>
				        	<th>حذف</th>
				        </tr>
				    </thead>
				    <tbody>
				        <!-- سيتم إضافة الصفوف الجديدة هنا بواسطة JavaScript -->
				    </tbody>
				</table>
            </div>
        </div>
	</div>
	
	<!--<div id="ordersReturn" class="card ordersReturn w-100 form-section" style="display:none;">
		<div class="row ml-0 mr-0 col-12">
			<div class="card card-info card-outline w-100">
		        <div class="card-body">
					<table id="tableOrdersReturn" data-id="" class="table tableROPU table-hover table-responsive table-bordered table-striped p-0 m-0 ">
						
					</table>
				</div>
			</div>
		</div>
	</div>-->
	
	<div id="ordersReturn" class="card ordersReturn form-section"  style="overflow-x:auto;display:none">
		<div class="card-body p-2">
			<table id="tableOrdersReturn" data-jm-shell="1" data-jm-mode="cards" data-jm-head="1,2" class="table table-hover w-100 p-0 m-0">
				<thead>
					<tr>
						<th>رقم الأمر</th>
						<th>الحالة</th>
						<th>العميل</th>
						<th>التواريخ</th>
						<th>الإجراءات</th>
					</tr>
				</thead>
				<tbody>
				</tbody>
			</table>
		</div>
	</div>
	
	<script>
		var orderIssueStoId ;
		// جلب بيانات المخازن
		async function getInventoryData(orderType) {
			    const controller = new AbortController(); // لإنشاء كائن التحكم في الإلغاء
			    const signal = controller.signal;
			
			    // تحديد المهلة الزمنية (5 ثوانٍ)
			    const timeout = setTimeout(() => controller.abort(), 5000);
			
			    try {
			        let response = await fetch(`${urlApi}?CONTROL=getdropWarehouse&type=${orderType}`, { signal });
			        clearTimeout(timeout); // إيقاف المهلة إذا وصل الرد في الوقت المحدد
			        if (!response.ok) throw new Error("خطأ في جلب البيانات");
			        let stores = await response.json();
			        displayStores(stores, 'SelectInventory');
			    } catch (error) {
			        if (error.name === "AbortError") {
			            Swal.fire({
				            icon: 'error',
				            title: 'خطأ في الاتصال',
				            text: 'انتهى الوقت استغرق الخادم وقت طويل فى الرد . يرجى المحاولة لاحقًا.',
				        });
				    } else {
			            console.error("خطأ:", error);
			        }
			    }
			}
		// دالة عرض البيانات في المخازن فى الشاشة
		function displayStores(stores,elementID) {
			    const container = document.getElementById(elementID);
				$('#'+elementID+' .inv-select').remove();
				$('.btn-app-pade .btnBack').show();
				$('.btn-app-pade .btnBack').off('click').on('click', btnBack);
				
				showSection(elementID)
				$('#SelectOrderType').hide();
				//انشاء عرض المخازن
				Object.keys(stores).forEach((key, index) => {
					const [id, nun, name] = stores[key];
					// توليد اسم الكلاس ديناميكيًا
					const classNumber = (id % 10) || 10;
					const className = `warehouse-${classNumber}`;
					// إنشاء عنصر المستودع
					const warehouseDiv = document.createElement("div");
					warehouseDiv.id = id;
					warehouseDiv.className = "col-md-3 col-sm-6 mb-4 p-1 text-center inv-select";
					warehouseDiv.innerHTML = `<div class="warehouse-card ${className}">
												<i class="fas fa-warehouse"></i>
												${name}
											  </div>`;
					if (index % 4 === 0) {
						row = document.createElement("div");
						row.className = "row";
						container.appendChild(row);
					}
					// إضافة عنصر المستودع إلى الصف الحالي
					row.appendChild(warehouseDiv);
				});
				// اختيار المخزن
				$('.inv-select').click(function() {
					orderIssueStoId = $(this).attr('id');
					
					$('#publicStoId').data('stoid', orderIssueStoId);
					if(orderIssueType == 2){
						showSection('PurchaseList');
						$('#btnPlus').show();				
					}else if(orderIssueType == 1){
						showSection('ordersReturn');
					}
				})
			}
		$(document).ready(function () {
			$('.btn-app-pade').append('<button id="btnPlus"         class="btn btn-app-tools btnh text-dark btnPlus" style="display:none" onclick="addnewstock();" ><i class="fas fa-plus"></i><span class="btnname">جديد</span><span class="badge badge-danger navbar-badge onumBtnPay mr-2" ></span></button>');
			// اختيار النوع
			$('.type-select').click(function() {
				orderIssueType = $(this).attr('id');
				getInventoryData(orderIssueType);
				title = 'إذن ' + $(this).text();
				$('#tableTitle').html(title);
			})
	
		})
	</script>
<script src="/dist/js/jmSelect2.js?v=<?php echo is_file(__DIR__.'/../../dist/js/jmSelect2.js') ? filemtime(__DIR__.'/../../dist/js/jmSelect2.js') : 0; ?>"></script>
<script src="/dist/js/stockAddUX.js?v=<?php echo is_file(__DIR__.'/../../dist/js/stockAddUX.js') ? filemtime(__DIR__.'/../../dist/js/stockAddUX.js') : 0; ?>"></script>
<script src="/dist/js/stockAddTour.js?v=<?php echo is_file(__DIR__.'/../../dist/js/stockAddTour.js') ? filemtime(__DIR__.'/../../dist/js/stockAddTour.js') : 0; ?>"></script>
<script src="/dist/js/salesReturnTour.js?v=<?php echo is_file(__DIR__.'/../../dist/js/salesReturnTour.js') ? filemtime(__DIR__.'/../../dist/js/salesReturnTour.js') : 0; ?>"></script>