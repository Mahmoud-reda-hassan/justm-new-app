const urlvo = `../../inc/controller/viewOrders.control.php`;
var newItemArray		={};
var tableSalesReturn =null;
var tableROPU = $('#tableROPU').DataTable({
 		dom: '<"wrapper"t>',
    	searching: true,
    	ordering: false,
    	processing: true,
    	serverSide: false,
        data: [],
        rowCallback: function (row, data) {
        	var w = parseInt(data['QTY'] - data['QTY_SUPPLIED']), q = parseInt(data['RECEIVE_QTY']) || 0;
        	row.classList.toggle('jm-r-ok', q >= w); row.classList.toggle('jm-r-short', q > 0 && q < w);
        },
        drawCallback: function () { try { jmRecvSummary(); } catch (e) {} },
        columns: [
            { data: 'PRODUCT_CODE', title: 'كود الصنف' },
			{
				orderable: false,
				className: 'text-left text-nowrap',
				render: (data, type, row, meta) => {
					return `
					<div class="tdrest tdproName">${row['PRODUCT_NAME']}</div>
					<a class="tdrest text-nowrap text-info tdproOption">${row['PRODUCT_ATTRIBUTES'] ?? ''}</a>`
				},
				title: 'الصنف'
			},
            {
				orderable: false,
				className: 'text-center text-nowrap',
				render: (data, type, row, meta) => {
					return parseInt(row['QTY'] - row['QTY_SUPPLIED']);
				},
				title: 'قيد الاستلام'
			},
            { 
            	data:'RECEIVE_QTY',
            	className: 'text-center text-nowrap', 
            	title: 'المستلم',
            	render: function (data, type, row) {
            		// العرض: عدّاد + / − وحالة (مكتمل/ناقص)؛ غير ذلك يعيد القيمة كما هي (الحفظ يقرأ RECEIVE_QTY من البيانات)
            		if (type !== 'display') return data;
            		var w = parseInt(row['QTY'] - row['QTY_SUPPLIED']), q = parseInt(data) || 0, st = q >= w ? '<span class="jm-rs ok">مكتمل</span>' : (q > 0 ? '<span class="jm-rs mid">ناقص ' + (w - q) + '</span>' : '<span class="jm-rs none">لم يُستلم</span>');
            		return '<div class="jm-step"><button type="button" class="jm-sm" aria-label="إنقاص">−</button><b>' + q + '</b><button type="button" class="jm-sp" aria-label="زيادة">+</button></div>' + st;
            	}
            },
            {
				orderable: false,
				className: 'text-center text-nowrap',
				render: (data, type, row, meta) => {
					return `
					<button id="btnEdit" type="button" data-oid="${row['ORDER_ID']}" class="btn btn-app-row btn-xs bg-primary btnEdit h-80 f-5 m-1">
						<i class="fas fa-edit"></i>
					</button>`
				},
				title: 'تحرير'
			},
        ]
    });

const urlcontrol	= `../../inc/controller/inventory.control.php`,
	 urlpurchase	= `../../inc/controller/purchases.control.php`,
	 urlinv	= `../../inc/controller/inventory.control.php`,
	 urlship = "../../inc/controller/shipment.control.php",
	 datatableObj	= {'CONTROL':'listPurchasesDT'},

	 // اخفاء كل الاقسام واظهار القسم المطلوب
	 showSection = function(id) {
		$('.form-section').hide();
		$('#' + id).fadeIn();
	 },
	 // التراجع عن اختيار النوع
	 btnBack =function () {
	 	
				if ($('#SelectInventory').is(':visible') || $('#PurchaseList').is(':visible') || $('#ordersReturn').is(':visible')) {
					$('.btn-app-pade .btnBack').hide();
					$('.form-section, .btnPlus').hide();
					$('#SelectInventory .inv-select').remove();
					showSection('SelectOrderType');
				}else if($('#tableList').is(':visible')){
					$('.form-section').hide();
					showSection('SelectInventory');
				}
 	 }
	 addnewstock = function(){
	 		$('.btnBack').hide();
			$('.btnSaveAddStock, .btnCancel').show();
			$('#PurchaseList , .btnPlus').hide();
			$('#addnewstock').show();
	 }
	 viewPurchaseList = function () {
		if (!$('#PurchaseList').is(':visible')) {
			$('#PurchaseList, .btnBack, .btnPlus').show();
			$('.ReceiveOrderPurchase, .btnCancel, .btnPurchaseList, #addnewstock, .btnSaveAddStock').hide();
			var tablePUR = $('#dputbl').DataTable();
			tablePUR.ajax.reload();     
		}else{
			$('.btnBack , .btnPlus').hide();
			$('.btnSaveAddStock, .btnCancel').show();
			$('#PurchaseList').hide();
			$('#addnewstock').show();
			
		}
	
	 },
	 sendTableDataToServer  = async function () {
	    if ($('#addnewstock').is(':visible')) {
	    	savAddNewStock();
	    }else if ($('#ReceiveOrderPurchase').is(':visible')) {
	    	const oid	 = $('#ReceiveOrderPurchase .tableROPU').attr('data-id');
	    	const suppid = $('#ReceiveOrderPurchase .tableROPU').attr('data-suppid');
	    	updatePurchaseorderStock(oid,suppid);
	    }
	 
	},
//===================Received purchase order====================
	// عرض اوامر الشراء فى الجدول
	viewOrderPurchase = function (d) {
		let textClass = 'danger';
		let textClass1 = 'danger';
		if (d['SUPPLIED_STATUSE'] === 'مكتمل') {
			textClass = 'success';
		} else if (d['SUPPLIED_STATUSE'] === 'جزئى') {
			textClass = 'warning';
		}
		if (d['PAYMENT_STATUSE'] === 'مدفوع') {
			textClass1 = 'success';
		}
		const pro = d['PRODUCT_DETAILS'];
		let rowsPro = '';
		for (let key in pro) {
			let dt = pro[key],
			bgc = '';
			if (dt['RETURNED_QTY'] > 0) {
				bgc = 'bg-danger';
			}
			rowsPro += `<tr class="w-100 ${bgc}">
							<td class="text-nowrap col-4 pr-4 text-left">
								<div class="tdrest tdproName">${dt['PRODUCT_NAME']}</div>
								<a class="tdrest text-info tdproOption">${dt['PRODUCT_ATTRIBUTES']}</a>
							</td>
							<td class="tdrest col-1 text-center">${dt['QTY']}</td>
							<td class="tdrest col-1 text-center">${dt['UNIT_PRICE']}</td>
							<td class="tdrest col-1 text-center">${dt['QTY'] * dt['UNIT_PRICE']}</td>
							<td class="tdrest col-1 text-center">${dt['QTY_SUPPLIED']}</td>
							<td class="tdrest col-1 text-center">${dt['QTY'] - dt['QTY_SUPPLIED']}</td>
						</tr>`
		}
		return (`<div class="card-body DOVDATA" style="display: block;">
					<div class="invoice">
								<!-- title row -->
								<div class="row m-1">
									<div class="col-sm-12 text-left mt-2">
										<h4>
											<i class="fas fa-globe"></i>
											<span id="orderid"> امر توريد رقم - ${d['ORDER_ID']}</span>
											<small id="orderdate" class="float-right"></small>
										</h4>
									</div>
									<!-- /.col -->
								</div>
								<!-- info row -->
								<div class="row invoice-info text-left m-1">
									<div class="col-sm-6 invoice-col">
										<address>
											<a id="obyuname"><strong>المورد : </strong>${d['SUP_NAME']}</a>
											<br>
											<a id="ouphone"><strong>الهاتف : </strong>${d['TEL_NUMBER']}</a>
											<br>
											<a id="ouemail"><strong>البريد الالكتروني : </strong>${d['SUP_EMAIL']}</a>
											<br>
											<a id="odate"><strong>تاريخ الانشاء : </strong>${d['CREATE_AT']}</a>
											<br>
											<a id="ostatuse" class="text-${textClass}"><strong>الاستلام : </strong>${d['SUPPLIED_STATUSE']}</a>
											<br>
											<a id="ostatuse" class="text-${textClass1}"><strong>السـداد : </strong>${d['PAYMENT_STATUSE']}</a>
										</address>
									</div>
									<div class="col-sm-6 invoice-col">
										<address>
											<a id="ouaddress"><strong>ملاحظات : </strong>${d['NOTE']}</a>
											<br>
											<a id="oucomm"></a>
										</address>
									</div>
									<!-- /.col -->
								</div>
								<!--Sales order product display template-->
								<div class="row ml-0 mr-0">
									<table class="table table-hover table-responsive table-bordered table-striped w-100 col-sm-12 p-0 m-0 ">
										<thead class="bg-secondary w-100 text-center">
											<tr>
											<th class="text-nowrap text-center">اسم المنتج</th>
											<th class="text-nowrap text-center">الكميه</th>
											<th class="text-nowrap text-center">سعر الشراء</th>
											<th class="text-nowrap text-center">اجمالى السعر</th>
											<th class="text-nowrap text-center">الكميه المستلمة</th>
											<th class="text-nowrap text-center">الكميه المنتظرة</th>
											</tr>
										</thead>
										<tbody class="bg-light productOrder-View"><tr class="item itemorder bg-info">
											${rowsPro}
										</tbody>
									</table>
								</div>
								<div class="row bg-light border ml-0 mr-0 mb-1">
									<div class="col-sm-6">
								</div>
								<!--subtotal-->
								<div class="col-sm-6">
									<p class="text-left pt-2"><b>ملخص الحساب</b></p>
									<div class="">
									<table class="table">
										<tbody>
											<tr>
												<th class="w-50">قيمة الفاتورة:</th>
												<td colspan="2" class="te suptotal">${d['TOTAL_ORDER_PRICE']}</td>
											</tr>
											<tr>
												<th>المدفوع:</th>
												<td colspan="2" class="shipval">${d['TOTAL_PAYMENTS'] > 0 ? d['TOTAL_PAYMENTS'] : '0.00'}</td>
											</tr>
											<tr>
												<th>المتبقى:</th>
												<td colspan="2" class="total">${parseInt(parseInt(d['TOTAL_ORDER_PRICE']) - (parseInt(d['TOTAL_PAYMENTS']) > 0 ? parseInt(d['TOTAL_PAYMENTS']):'0.00')).toFixed(2)}</td>
											</tr>
										</tbody>
									</table>
								</div>
							</div>
							<hr>
						</div>
						<!--/Sales order product display template-->
					</div>
				</div>`);
	},
	// عرض منتجات قيد الاستلام فى الجدول
	ReceiveOrder = async function  (d) {
	 	let waitingQty = [];
	 	let i = 0;
		for(let k in d['PRODUCT_DETAILS']){
			const pd = d['PRODUCT_DETAILS'][k];
			if(pd.QTY_SUPPLIED < pd.QTY){
				pd.RECEIVE_QTY = 0;
				waitingQty.push(pd);
				i++
			};
		};
		if(Object.keys(waitingQty).length<=0){
			Toast_fire(['w','هذا الامر تم استلامه بالكامل مسبقاً']);
		}
		let textClass = 'danger';
		let textClass1 = 'danger';
		if (d['SUPPLIED_STATUSE'] === 'مكتمل') {
			textClass = 'success';
		} else if (d['SUPPLIED_STATUSE'] === 'جزئى') {
			textClass = 'warning';
		}
		if (d['PAYMENT_STATUSE'] === 'مدفوع') {
			textClass1 = 'success';
		}
		$('.invoice-info').html('');
		$('.invoice-info').html(`
		<div id="orderData" class="col-sm-6 invoice-col">
					<address>
						<a id="obyuname" data-suppid ="${d['SUPPLIER_ID']}"><strong>المورد : </strong>${d['SUP_NAME']}</a>
						<br>
						<a id="ouphone"><strong>الهاتف : </strong>${d['TEL_NUMBER']}</a>
						<br>
						<a id="ouemail"><strong>البريد الالكتروني : </strong>${d['SUP_EMAIL']}</a>
						<br>
						<a id="odate"><strong>تاريخ الانشاء : </strong>${d['CREATE_AT']}</a>
						<br>
						<a id="ostatuse" class="text-${textClass}"><strong>الاستلام : </strong>${d['SUPPLIED_STATUSE']}</a>
						<br>
						<a id="ostatuse" class="text-${textClass1}"><strong>السـداد : </strong>${d['PAYMENT_STATUSE']}</a>
					</address>
				</div>
				<div class="col-sm-6 invoice-col">
					<address>
						<a id="ouaddress" class="mt-0 pt-0"><strong>ملاحظات : </strong>
							<button id="AddComment" class="btn btn-app position-relative AddComment" style="right:67%; margin-top:0; min-width: 30px; height: 30px !important;">
								<i class="fa fa-plus"></i>
							</button>
							<br>
							<div class="row border border-light col-sm-12 p-0 m-0 h-100">
								<div class="text-nowrap border badge-gray5 m-0 p-0 border-light bg-ligh overflow-auto w-100" style="height:95px;">
									<ul class="actionOrderloop text-left m-1 p-1">
										${d['NOTE']} 
									</ul>
								</div>
							</div>
						</a>
					</address>
				</div>`);
		$('.PurchaseList ,.btnBack , .btnPlus').hide();
	 	$('.ReceiveOrderPurchase ,.btnCancel, .btnSaveAddStock').show();
	 	
	 	//btnBack 
		//	btnCancel
		
	 	tableROPU.clear();              		 // حذف جميع البيانات الحالية
	    tableROPU.rows.add(waitingQty);			 // إضافة البيانات الجديدة
	    tableROPU.draw();               		 // إعادة عرض الجدول
	
	 },
	// حفظ المنتجات المستلمه من امر البيع
	updatePurchaseorderStock = async function (oid,suppid){
	 	if(!oid || oid ==''){
	    	Swal.fire({
	            icon: 'error',
	            title: 'خطاء',
	            text: 'لايمكن العثور على رقم امر البيع',
	        });
	        return false;
	    }
	 	var tableuppu = $('#tableROPU').DataTable();
	 	var tablePUR = $('#dputbl').DataTable();
	    const tableData = [];
	    // جمع البيانات من الجدول
	    tableuppu.rows().every(function() {
	        var data = this.data();
	        var receivedQty= parseInt(data["RECEIVE_QTY"]);
	        // التحقق من أن الكمية صالحة
	        if (isNaN(receivedQty) || receivedQty <= 0) {
	            Toast_fire([
	                'e',
	                'تأكد من إدخال كميات صحيحة لكل منتج'
	            ]);
	            
	            return ; // إنهاء التكرار
	       
	        }
	
	        tableData.push({
	        	'ORDER_ID'			 : oid,
	            'PRO_CODE'  		 : data["PRODUCT_CODE"],
	            'QTY'				 : receivedQty,
	            'QTY_SUPPLIED'		 : receivedQty
	        });
	        
	    });
		
	    // التحقق مما إذا كانت البيانات فارغة
	    if (tableData.length === 0) {
	        Swal.fire({
	            icon: 'warning',
	            title: 'لا يوجد منتجات مسجلة',
	            text: 'يرجى إضافة منتجات قبل الحفظ',
	        });
	        return false;
	    }
	    
	    // إرسال البيانات إلى الخادم
	    try {
	    	let obj = {
	    		 'CONTROL'	  : 'SuppliedStock',
	    		 'ORDER_ID'	  : oid,
	    		 'SUPPLIER_ID': suppid,
		         'PRODUCTS'	  : tableData
	    	};
		    let response = await sendRequest(urlcontrol, obj);
		    // التعامل مع الرد
		    
		    if (response[0] === 'success') {
		    	tableuppu.clear();   
		        tablePUR.ajax.reload();
		        viewPurchaseList();
		    }
		    responseMsg(response);
	    } catch (error) {
	        console.error('خطأ أثناء الإرسال:', error);
	        Swal.fire({
	            icon: 'error',
	            title: 'خطأ في الاتصال',
	            text: 'حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة لاحقًا.',
	        });
	    }
	 },
	//===================add purchase order====================
	// التعامل مع خيارات المنتج والمواصفات
	handleProductOptions = async function (product) {
	    const iGroup = product.product['OPTION_GROUP'];
	    const iCodes = product.product['CODES'];
	    if (Object.keys(iGroup).length) {
	        return renderOptionSelectors(iGroup, iCodes, product);
	    } else {
	        //setupDefaultProduct(iCodes, product);
	        let icodeArr = typeof iCodes[0] === "string" ? JSON.parse(iCodes[0]) : iCodes[0];
	        return prepareProductData(icodeArr, product);
	    }
	},
	// عرض قائمة الخيارات عند وجود مواصفات
	renderOptionSelectors = async function (iGroup, iCodes, product) {
	    const loadingHtml = `
	            <div id="swl-productes" data-id="${product.id}" data-code="${product.text}">
	                <div class="spinner-grow" style="margin-top:25px;" role="status">
	                    <span class="sr-only">Loading...</span>
	                </div>
	                <div style="font-size:8px;">
	                    <span>جارى عرض البيانات...</span>
	                </div>
	            </div>`;
	   const result = await Swal.fire({
		    	title: 'إختار المنتج',
		    	html: loadingHtml,
		    	showCancelButton: true,
		    	confirmButtonText: 'تأكيد',
		        cancelButtonText: 'إلغاء',
		        didOpen: () => {
		            	setTimeout(function (){
		            		let selectors = '';
						    for (const groupKey in iGroup) {
						        let group = typeof iGroup[groupKey] === 'string' ? JSON.parse(iGroup[groupKey]) : iGroup[groupKey];						       // group = JSON.parse(group);
						        selectors += `
						            <div class="form-group">
						                <label>${group.oName}</label>
						                <select class="form-control op select2">
						                    <option value="" selected>اختار ${group.oName}</option>
						                    ${Object.values(group.values).map(option => `<option value="${option.ID}">${option.VAL}</option>`).join('')}
						                </select>
						            </div>`;
						    }
						    $("#swl-productes").html(selectors);
						    // التعامل مع تغيير الخيارات
						   /* $(document).on('change', '#swl-productes .op', function () {
						        handleOptionChange(iCodes, product);
						    });*/
		            	},500);
		            },
		        preConfirm: ()=>{
		        	return handleOptionChange(iCodes, product);
		        }
	    });
	    
	    if (result.isConfirmed && Object.values(result.value).length > 0) {
	        return result.value; // Return the selected options array
	    } else {
	        return []; // Return an empty array if the user cancels or doesn't select anything
	    }
	},
	// التعامل مع تغيير الخيارات
	handleOptionChange = async function (iCodes, product) {
	    const selectedOptions = $('#swl-productes .op').map((_, el) => parseInt($(el).val())).get();
	    const productCode = findMatchingCode(iCodes, selectedOptions);
	    if (productCode) {
	       return  prepareProductData(productCode, product);
	    } else {
	       return [];
	    }
	    
	},
	// البحث عن الكود المطابق للخيارات المحددة
	findMatchingCode = function (iCodes, selectedOptions) {
	    for (const codeKey in iCodes) {
	    	iCodeSet = typeof iCodes[codeKey] === "string" ? JSON.parse(iCodes[codeKey]) : iCodes[codeKey];
	    	
	        const codeOptions = typeof iCodeSet['VID'] === 'string' ? JSON.parse(iCodeSet['VID']) : iCodeSet['VID'];
	        const matching = arraysMatch(codeOptions, selectedOptions);
	        if (matching) {
	            return typeof iCodes[codeKey] === 'string' ?JSON.parse(iCodes[codeKey]) : iCodes[codeKey];
	        }
	    }
	    return null;
	},
	// التحقق من تطابق المصفوفات
	arraysMatch = function (arr1, arr2) {
	    if (arr1.length !== arr2.length) return false;
	    const sortedArr1 = [...arr1].sort();
	    const sortedArr2 = [...arr2].sort();
	    return sortedArr1.every((val, index) => {
	        // تطابق مع تجاهل المسافات وحساسية الحالة، وتحويل النوع
	        return String(val).trim().toLowerCase() === String(sortedArr2[index]).trim().toLowerCase();
	    });
	},
	// إعداد بيانات المنتج
	prepareProductData = async function (code, product) {
	    const arr = {
			'itemCode' :code.PRO_CODE,
			'itemName' :product.text,
			'option'   :code.OPTIONS? code.OPTIONS:'',
			'costPrice':code.PURCHASE_PRICE,
			'sellPrice':code.SELL_PRICE,
			'maxstock' :code.MAX_STOCK,
			'minstock' :code.MIN_STOCK
		};
		return arr;
	},
	// اضافة صنف الى الجدول
	addNewItem = function () {
	    // الحصول على القيم من الحقول
	    var x = newItemArray;
	    var quantity = parseInt($('#itemForm #quantity').val(), 10);
		var unitprice = parseInt($('#itemForm #unitprice').val(), 10);
	    // التحقق من أن الحقول غير فارغة
	    if (x.itemCode && x.itemName && x.costPrice && quantity) {
	        var addtable = $('#dtbl').DataTable();
	        var rowIndex = null;
	        
	        // البحث عن المنتج في الجدول
	        addtable.rows().every(function(rowIdx, tableLoop, rowLoop) {
	            var data = this.data();
	            
	            if (data["0"] == x.itemCode) { // التحقق من تطابق itemCode
	                rowIndex = rowIdx;
	                return false; // التوقف عن البحث عند إيجاد المنتج
	            }
	        });
	
	        if (rowIndex !== null) {
	            // إذا كان المنتج موجودًا، تحديث الكمية وحذف السطر القديم
	            var existingData = addtable.row(rowIndex).data();
	            var newQuantity = parseInt(existingData["3"], 10) + parseInt(quantity,10);
	            addtable.row(rowIndex).remove().draw(false); // إزالة السطر القديم
	
	            // إضافة السطر مرة أخرى كأحدث سطر مع الكمية الجديدة
	            addtable.row.add({
	                "0": x.itemCode,
	                "1": `<div class='text-nowrap text-left'><div class=''>${x.itemName}</div><a class="badge text-info">${x.option}</a></div>`,
	                "2": unitprice,
	                "3": newQuantity,
	                "4": (unitprice * newQuantity),
	                "5": `<button onclick="removeItem(this)" class="btn btn-app-row btn-xs bg-danger w-100 h-100 f-5"><i class="fas fa-trash"></i></button>`
	            }).draw(false);
	        } else {
	            // إذا لم يكن المنتج موجودًا، يتم إضافته كمنتج جديد
	            addtable.row.add({
	                "0": x.itemCode,
	                "1": `<div class='text-nowrap text-left'><div class=''>${x.itemName}</div><a class="badge text-info">${x.option}</a></div>`,
	                "2": unitprice,
	                "3": quantity,
	                "4": (unitprice * quantity),
	                "5":`<button onclick="removeItem(this)" class="btn btn-app-row btn-xs bg-danger w-100 h-100 f-5"><i class="fas fa-trash"></i></button>`
	            }).draw(false);
	        }
	
	        // إعادة تعيين الحقول
	        $('#quantity').val('');
	        $('#unitprice').val('');
	        $('#itemName').val(null).trigger('change');
	        $('#itemName').select2('open');
	    } else {
	        alert('يرجى تعبئة جميع الحقول');
	    }
	};
	// حذف جميع الاصناف من الجدول
	cleardata = function () {
	    var addtable = $('#dtbl').DataTable();
	    addtable.clear().draw(); // إزالة كل السجلات وتحديث الجدول
	    $('.textbox,.reference,.quantity,.unitprice').val('').change();
	    $('itemName')// الكود يتم تنفيذه بعد الإجراء المطلوب
		$('#itemName,#suppliers').val(null).trigger('change');
	},
	// حذف الصنف من الجدول
	removeItem = function (button) {
	    var addtable = $('#dtbl').DataTable();
	    addtable.row($(button).parents('tr')).remove().draw();
	},
	// التأكد من الحقول
	validateRequiredFields = function () {
	    let isValid = true;
	    $('.required').each(function () {
	        const field = $(this);
	        // التحقق من وجود الحقل وقيمته
	        if (field.val()) {
	            field.removeClass('is-invalid');
	
	            // إزالة رسالة الخطأ إن وجدت
	            const existingError = field.next('.invalid-feedback');
	            if (existingError.length > 0) {
	                existingError.remove();
	            }
	        } else {
	            isValid = false;
	            field.addClass('is-invalid');
	
	            // إضافة رسالة الخطأ فقط إذا لم تكن موجودة
	            if (field.next('.invalid-feedback').length === 0) {
	                field.after(
	                    $('<div>')
	                        .addClass('invalid-feedback')
	                        .css({
	                            color: 'red', // لون الخط أحمر
	                            fontSize: '12px', // خط صغير
	                        })
	                        .text('هذا الحقل مطلوب.')
	                );
	            }
	        }
	    });
	
	    return isValid; // إرجاع حالة التحقق
	},
	
	savAddNewStock = async function () {
	 	var addtable = $('#dtbl').DataTable();
	    const tableData = [];
	    var jmBadQty = false;
	    // جمع البيانات من الجدول
	    addtable.rows().every(function() {
	        var data = this.data();
	        var quantity = parseInt(data[3]);
			var costPrice = data[2];
			var qtySupp = 0;
	        // التحقق من أن الكمية صالحة
	        if (isNaN(quantity) || quantity <= 0) {
	            Toast_fire([
	                'e',
	                'تأكد من إدخال كميات صحيحة لكل منتج'
	            ]);
	            jmBadQty = true;
	            return ; // إنهاء التكرار
	        }
		
			if(Go==='AddStock'){
		   		qtySupp = quantity;
		    }
		    tableData.push({
		            'PRO_CODE'  		 : data["0"],
		            'PURCHASE_UNIT_PRICE': costPrice,
		            'QTY'				 : quantity,
		            'QTY_SUPPLIED'		 : qtySupp
		    });
	    });
	
	    if (jmBadQty) { return false; } // لا نحفظ جزءًا من الأصناف فقط: كل صنف لازم له كمية
	    // التحقق مما إذا كانت البيانات فارغة
	    if (tableData.length === 0) {
	        Swal.fire({
	            icon: 'warning',
	            title: 'لا يوجد منتجات مسجلة',
	            text: 'يرجى إضافة منتجات قبل الحفظ',
	        });
	        return false;
	    }
	    if(!$('#suppliers').val() || $('#suppliers').val() ==''){
	    	Swal.fire({
	            icon: 'warning',
	            title: 'نعتذر',
	            text: 'برجاء اختيار المورد اولا!',
	        });
	        return false;
	    }
	
	    // إرسال البيانات إلى الخادم
	    try {
	    	var vrf = validateRequiredFields();
	    	let obj = {
	    		 'CONTROL'	  : 'AddStockAndPurchises',
	    		 'STOID'      : orderIssueStoId,
		         'SUPPLIER_ID': $('#suppliers').val(),
		         'REFERENCE'  : $('#reference').val(),
		         'COMMENT'    : $('#textbox').val(),
		         'PRODUCTS'	  : tableData
	    	}
	  
	    	if(vrf){
		        let response = await sendRequest(urlcontrol, obj);
		
		        // التعامل مع الرد
		        responseMsg(response);
	
		        if (response[0] === 'success') {
		            cleardata();
		        }
	    	}else{
	    		Toast_fire([
			         'e',
					 'جميع الحقول المحدده بـ اللون الاحمر مطلوبة'
		    	]);
	    	}
	    } catch (error) {
	        console.error('خطأ أثناء الإرسال:', error);
	        Swal.fire({
	            icon: 'error',
	            title: 'خطأ في الاتصال',
	            text: 'حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة لاحقًا.',
	        });
	    }
	 };
	
	
	function increaseQty (productId,index) {
		  $('.swal2-html-container .btn').blur();
		  var maxqty = document.getElementById('max-qty-'+ index + '-' + productId);
		  var d = document.getElementById('difference-qty-'+ index + '-'+productId);
		  var e = document.getElementById('approved-qty-'+ index + '-' + productId);
		  var currentValue = parseFloat(e.innerHTML);
		  var max = parseInt(maxqty.dataset.maxqty);
		  if (currentValue < max) {
			e.innerHTML = parseFloat(currentValue + 1);
			d.innerHTML = parseFloat(max - (currentValue + 1))
		  }
	};
	function increaseQtyAll (productId,index) {
		$('.swal2-html-container .btn').blur();
	  var maxqty = document.getElementById('max-qty-'+ index + '-' + productId);
	  var d = document.getElementById('difference-qty-'+ index + '-'+productId);
	  var e = document.getElementById('approved-qty-'+ index + '-' + productId);
	  var max = parseInt(maxqty.dataset.maxqty);
	  e.innerHTML = max;
	  d.innerHTML =0;
	};
	function increaseQtyAllPublic () {
		$('.swal2-html-container .btn').blur();
		var trElements = document.querySelectorAll(".table-swel tbody tr");
		// حلقة للتكرار على كل عنصر tr
		let i = 0;
		trElements.forEach(function(trElement) {
			var code   = trElement.getAttribute('data-code');
			var d = document.getElementById('difference-qty-'+i+'-'+code);
			var maxqty = document.getElementById('max-qty-'+i+'-' + code);
			var e = document.getElementById('approved-qty-'+i+'-' + code);
			var max = parseInt(maxqty.dataset.maxqty);
			e.innerHTML = max;
			d.innerHTML = 0;
			i++;
		})
	};
	function decreaseQty (productId,index) {
		$('.swal2-html-container .btn').blur();
	  var d = document.getElementById('difference-qty-'+ index + '-'+productId);
	  var e = document.getElementById('approved-qty-'+ index + '-' + productId);
	  var maxqty = document.getElementById('max-qty-'+ index + '-' + productId);
	  var max = parseInt(maxqty.dataset.maxqty);
	  var currentValue = parseFloat(e.innerHTML);
	  if (currentValue > 0) {
		e.innerHTML = parseFloat(currentValue - 1);
		d.innerHTML = parseFloat(max - (currentValue - 1));
	  }
	};
	function decreaseQtyAll (productId,index) {
		$('.swal2-html-container .btn').blur();
	  var d = document.getElementById('difference-qty-'+ index + '-'+productId);
	  var e = document.getElementById('approved-qty-'+ index + '-' + productId);
	  var maxqty = document.getElementById('max-qty-'+ index + '-' + productId);
	  var max = parseInt(maxqty.dataset.maxqty);
	  e.innerHTML = 0;
	  d.innerHTML = max;
	};
	function decreaseQtyAllPublic () {
		$('.swal2-html-container .btn').blur();
			var trElements = document.querySelectorAll(".table-swel tbody tr");
		// حلقة للتكرار على كل عنصر tr
		let i = 0;
		trElements.forEach(function(trElement) {
			var code   = trElement.getAttribute('data-code');
			var d = document.getElementById('difference-qty-'+i+'-'+code);
			var e = document.getElementById('approved-qty-'+i+'-' + code);
			var maxqty = document.getElementById('max-qty-'+i+'-' + code);
			var max = parseInt(maxqty.dataset.maxqty);
			e.innerHTML = 0;
			d.innerHTML = max;
			i++;
			
		})
	};

	function saveShipApproved(parmm) {
		return $.ajax({
			url: urlship,
			type: 'POST',
			async:true,
			dataType: 'json',
			data: parmm
		});
	};
	async function ShipmentApproved	(order) {
		objdata = {}
		objdata[order.oid] = order
		//let deliveryid = objdata[order.oid]['shipUid']
		
	console.log(order);
		if(userlogin_data['uScript']['Admin'][orderlistDir]['ShipmentApproved'] == "true"){
			
			if(order.OStat > 2 || order.custstat =='FREEZE'){
				Swal.fire({
					title: 'تأكيد!',
					html: 'جارى عرض البيانات ...',
					//html : htm, 
					icon : 'question',
					showCancelButton: true,
					showDenyButton: true,
					cancelButtonText: 'الغاء',
					confirmButtonText:'موافق',
					denyButtonText:'تصحيح',
					didOpen: () =>{
						Swal.showLoading();
						$(".swal2-cancel").hide();
						$(".swal2-deny").hide();
						rq = $.ajax({
							url: urlship,
							headers: {
								//'Authorization':'Basic xxxxxxxxxxxxx',
								//'X-CSRF-TOKEN':'xxxxxxxxxxxxxxxxxxxx',
								//'Content-Type':'application/json'
							},
							async: true,
							type: 'POST',
							data: {
								"CONTROL": "DirectSaleDelivery",
								"order_id": objdata,
								//'deliveryid': deliveryid
								},
							dataType: 'json'
						});
						
						rq.done(function (response, statuse) {
							console.log(response);
							if(response.type==="success"){
								let trHtml = '';
								$(".swal2-title").html("هل تريد انشاء اذن استلام للمرتجعات التاليه؟")
								renderProductsTable(response);
								$('.swal2-html-container .btn-success').hide();
								$('.swal2-html-container .btn-danger').hide();
								$(".swal2-html-container thead").addClass('bg-black');
								$(".swal2-html-container table").css('font-size','1.2rem');
								$(".swal2-html-container th:nth-child(2), .swal2-html-container td:nth-child(2)").hide();
								$(".swal2-html-container th:nth-child(3), .swal2-html-container td:nth-child(3)").hide();
								$(".swal2-html-container th:nth-child(5), .swal2-html-container td:nth-child(5)").hide();
								
								$(".swal2-html-container tbody tr").each(function() {
									var salary = $(this).find("td:nth-child(4)").text().trim(); // جلب قيمة العمود 
									if (salary > 0) {
										trHtml += `<tr>`+ $(this).html() +`</tr>`; // إخفاء الصف إذا كان المرتجع اكبر من صفر
									}
								});  
								
								$('.swal2-html-container').hide();
								$('.swal2-html-container').html(`
										<table class="table bg-inf table-swel-ex table-hover table-responsive text-nowrap table-striped w-100 col-sm-12 p-0 m-0 " style="display:inline-table;font-size: 1rem;">
											<thead class="bg-black col-sm-12">
												<tr class="">
													<th class="col-sm-8">المنتج</th>
													<th class="col-sm-4">المرتجع</th>
												</tr>
											</thead>
											<tbody class="bg-light">
											${trHtml}
											</tbody>
										</table>`);
								Swal.hideLoading();
								
								$('.swal2-html-container').show();
								$(".swal2-cancel").show();
								if(order.custstat !='FREEZE'){
									$(".swal2-deny").show();
								}
							}else if(response[0]==="warning"){
								responseMsg(response);
							}
						});
						rq.fail(function (xhr, textStatus) {
							Swal.fire(
								'نأسف',
								'نعتذر حدث خطاء غير معروف اثناء تنفيذ هذا الاجراء ',
								'error'
							)
						});
					},
				}).then((result) => {
					if(result.isConfirmed){
						const res2 = sendRequest(urlship, {
										'CONTROL':'approvedShip',
										'oid':order['order_id'],
										'odata':order,
										'delivery_id':order['shipUid'],
										'lastUpdate' : lastUpdate
									}, false);
						responseMsg(res2);
						updateOrders();
						
					}
					if(result.isDenied && order.custstat !='FREEZE'){
						ShipmentDelivery(objdata);
					}else if(result.isDenied && order.custstat =='FREEZE'){
						responseMsg(['warning','تنبيه',
						'لايمكن تصحيح تسليمات المندوب - امر البيع مجمد بعهدة المندوب']);
					}
				})
			} else { 
				Toast_fire(['i','حالة امر البيع لا تسمح بتنفيذ هذا الاجراء']);
				
				//ShipmentDelivery(objdata);
			}
		}else{
			Toast_fire(['w','ليس لديك صلاحية لاستلام مرتجعات امر البيع']);
			
		}
	 };
	function createShipmentObject(orderId, parsed) {
		let { objApprov, objExApprov, objReject, objExReject, qtyApp, ExqtyApp, qtyDef, ExqtyDef, shipp_products} = parsed;
		let approvedBTN = true;
		let reapp = "";
		let qty_rejected = 0;
		let qty_returned = 0;
		let oExchange = null;
		if (qtyApp > 0 && qtyApp === qtyDef) {
			//reapp = "تسليم امر البيع بالكامل";
		} else if (qtyApp > 0) {
			//reapp = "تسليم امر البيع بشكل جزئي";
			//qty_rejected++;
		} else {
			//qty_rejected++;
		}
		if(ExqtyDef>0){
			//reapp += " و ";
		}
		if (ExqtyApp > 0 && ExqtyApp === ExqtyDef) {
			reapp += "مرتجع كامل لمنتجات امر البيع";
			qty_returned++;
		} else if (ExqtyApp > 0) {
			reapp += "مرتجع جزئي لمنتجات امر البيع";
			qty_returned++;
		} else if(ExqtyDef > 0){
		   // reapp += " و ";
		    approvedBTN = false;
			reapp +='رفض العميل تسليم المرتجعات';
			
		}
		const allowedKeys = ['oid', 'shipUid', 'custstat', 'olup', 'EXCHANGE', 'EXCHANGE_SUPID'];

		if (Object.keys(orderId).length) {
			for (const key in orderId) {
				const original = orderId[key];
				const filtered = {};
				allowedKeys.forEach(k => {
					if (original.hasOwnProperty(k)) {
						filtered[k] = original[k];
					}
				});
				oExchange= orderId[key].EXCHANGE
				orderId[key] = filtered;
			}
		}

		let objrq = {
				lines: parsed.exLines || [],
				units: ExqtyApp,
				odata: orderId,
				oapp: objApprov,
				orej: objReject,
				shipp: shipp_products,
				reapp,
				utype: ptype,
				qty_rejected,
				qty_returned,
				exchange: oExchange ? {
					exid: oExchange,
					oapp: parsed['objExApprov'],
				} : null
		};
		return objrq;
	};
	function parseShipmentTable() {
		let objApprov = objReject = {}, 
		shipp_products =[],
		qtyApp = qtyDef = err = 0;
		let objExApprov = objExReject = {}, 
			ExqtyApp = ExqtyDef = Exerr = 0;
		var exMissing = 0, exLines = [];
			
		document.querySelectorAll(".table-swel tbody tr").forEach(tr => {
			let oid = tr.dataset.oid;
			let code = tr.dataset.code;
			let did = tr.dataset.did;
			let dQty = parseFloat(tr.querySelector(".default-Qty").innerText);
			let aQty = parseFloat(tr.querySelector(".approved-Qty").innerText);
			let proName = tr.querySelector(".proname").innerText;

			qtyDef += dQty;
			qtyApp += aQty;
			
			if (aQty <= dQty && aQty >= 0 && code) {
				shipp_products.push({
					'ORDER_ID'    : oid,
					'PRO_CODE'    : code,
					'productData' : {'appQty' : aQty, 'defqty' : dQty , 'recqty' : null},
					'DELIVERY_ID' : did,
					'TYPE'        : 'SELSE'
				});
					
				objApprov[code] = {
					'oid': oid, 
					'code': code ,
					'defqty': dQty, 
					'appQty': aQty,
					'proData': proName
				};
				
				/*if (dQty > aQty) {
					objReject[code] = { 
						'oid': oid, 
						'code': code ,
						'defqty': dQty, 
						'appQty': aQty, 
						'proData': proName };
				}*/
			} else {
				err++;
			}
		});
		
		
		document.querySelectorAll(".table-swel-ex tbody tr").forEach(tr => {
			let Exoid           = tr.dataset.oid;
			let Excode          = tr.dataset.code;
			let did 			= tr.dataset.did;
			let ExOrderQty      = tr.dataset.default;
			let ExDeliveredQty  = parseFloat(tr.dataset.delivered);
			let ExDifferenceQty = parseFloat(tr.querySelector(".difference-Qty").innerText);
			let ExReturnedQty   = parseFloat(tr.querySelector(".approved-Qty").innerText);
			let ExproName       = tr.querySelector(".proname").innerText;

			ExqtyDef += ExDeliveredQty;
			ExqtyApp += ExReturnedQty;

			if (ExReturnedQty <= ExDeliveredQty && ExReturnedQty >= 0 && Excode != 'null') {
				var rsel = tr.querySelector('.jm-rs-sel'), rnote = tr.querySelector('.jm-rs-note'), rcond = tr.querySelector('.jm-cond input:checked');
				var reasonId = (rsel && rsel.value) ? rsel.value : '';
				var condV = rcond ? rcond.value : 'GOOD';
				if (ExReturnedQty > 0) {
					if (jmReturnReasons.length && !reasonId) { exMissing++; tr.classList.add('jm-r-short'); } else { tr.classList.remove('jm-r-short'); }
					exLines.push({
						name: (tr.querySelector('.tdproName') || {}).innerText || '',
						qty: ExReturnedQty,
						val: ExReturnedQty * (parseFloat(tr.dataset.price) || 0),
						cond: condV,
						reason: (rsel && rsel.selectedIndex > 0) ? rsel.options[rsel.selectedIndex].text : ''
					});
				}
				shipp_products.push({
					'ORDER_ID'	  : Exoid,
					'PRO_CODE'    : Excode,
					'productData' : {'appQty' : ExReturnedQty, 'defqty' : ExOrderQty, 'recqty' : ExDeliveredQty },
					'DELIVERY_ID' : did,
					'TYPE'		  : 'REFUND',
					'REASON_ID'   : reasonId,
					'CONDITION'   : condV,
					'COMMENT'     : rnote ? rnote.value.trim() : ''
				});
				
				objExApprov[Excode] = {
					'Exoid'     	 : Exoid, 
					'Excode'    	 : Excode, 
					'ExOrderQty'     : ExOrderQty, 
					'ExDeliveredQty' : ExDeliveredQty, 
					'ExDifferenceQty': ExDifferenceQty, 
					'ExReturnedQty'  : ExReturnedQty
				};
			} else {
				Exerr++;
			}
		});
		
		return { objApprov, objExApprov, objReject, objExReject, qtyApp, ExqtyApp, qtyDef, ExqtyDef, Exerr, err,shipp_products, exMissing, exLines };
	};

	// ===== بيانات المرتجع: حالة (سليم/تالف) + سبب (من نفس أسباب الرفض) =====
	var jmReturnReasons = [];
	function jmReasonOpts() {
		var h = '<option value="">— اختر سبب المرتجع —</option>';
		jmReturnReasons.forEach(function (r) { h += '<option value="' + r.ID + '">' + String(r.REASON).replace(/</g, '&lt;') + '</option>'; });
		return h;
	}
	function jmRsnSync() {
		document.querySelectorAll('.table-swel-ex tbody tr').forEach(function (tr) {
			var q = parseFloat((tr.querySelector('.approved-Qty') || {}).innerText) || 0;
			var box = tr.querySelector('.jm-rsn');
			if (box) box.style.display = q > 0 ? '' : 'none';
		});
	}
	$(document).on('click', '.swal2-html-container .btn', function () { setTimeout(jmRsnSync, 0); });

	//تجهيز بيانات المنتجات لعرضها على العميل
	function renderProductsTable(data_products) {
		  index = 0
		  let products = data_products.products;
		  let returned = data_products.returned;
		  let html = "";

		  if (returned.length){
		
			  html += `
				<div class="bg-danger1 refhide">
					<h4 class="mt-2 bg-danger refhide">إستلام مرتجعات أمر البيع<h4>
					<table class="table bg-inf table-swel-ex table-hover table-responsive text-nowrap table-striped w-100 col-sm-12 p-0 m-0 " style="font-size: 1rem;">
						<thead class="bg-light refhide">
							<tr class="">
								<th class="col-4">المنتج</th>
								<th class="col-2 badge-gry10">المطلوب</th>
								<th class="col-2 badge-green10">التسليم</th>
								<th class="col-2 badge-red10">المرتجع</th>
								<th class="col-4"><+-></th>
							</tr>
						</thead>
						<tbody class="bg-light">`;
		
			  returned.forEach(prod => {
				const difference = prod.delivered_qty - prod.returned_qty;
			   //	<--<td class="badge-gry10 w-50"><h5 class="Exdefault-Qty" data-maxqty=12"${prod.qty}" id="default-qty-${prod.code}" >${prod.qty}</h5></td>-->
			   
				html += `
					<tr data-oid="${prod.oid}" data-code="${prod.code}" data-default="${prod.qty}" data-delivered="${prod.delivered_qty}" data-difference="${difference}" data-did="${prod.did}" data-price="${prod.price||0}">
						<td class="text-nowrap productname text-left">
							<div class="proname">
								<div class=" tdrest tdproName">${prod.name}</div>
								<a class="tdrest text-info tdproOption p-0 m-0" style="font-size:0.79rem;margin-bottom:5px">${Array.isArray(prod.option) ? prod.option.join(" | ") : prod.option.replace(/,/g, " | ")}</a>
							</div>
						</td>
						<td class="badge-gry10 w-50"><h5 class="default-Qty" data-maxqty="${prod.delivered_qty}" id="max-qty-${index}-${prod.code}">${prod.qty}</h5></td>
						<td class="ExdifQty bg-success w-50"><h5 class="difference-Qty" data-code="${prod.code}" id="difference-qty-${index}-${prod.code}">${difference}</h5></td>
						<td class="ExappQty bg-danger w-50"><h5 class="approved-Qty" data-code="${prod.code}" id="approved-qty-${index}-${prod.code}">${prod.returned_qty}</h5></td>
						<td class="jm-rsn" style="display:none">
							<div class="jm-rsn-t"><i class="fas fa-clipboard-check"></i> بيانات المرتجع (مطلوبة)</div>
							<div class="jm-cond">
								<label class="jm-cond-g"><input type="radio" name="jmc-${index}" value="GOOD" checked><span>سليم</span></label>
								<label class="jm-cond-d"><input type="radio" name="jmc-${index}" value="DAMAGED"><span>تالف</span></label>
							</div>
							<select class="jm-rs-sel">${jmReasonOpts()}</select>
							<input type="text" class="jm-rs-note" maxlength="200" placeholder="ملاحظة (اختياري)">
						</td>
						<td class="p-0">
							<div class="btn-group1" style="margin:-1px;">
								<button type="button" class="btn" onclick="increaseQty(${prod.code},${index})">
									<i class="fa-solid fa-plus text-primary"></i>
								</button>
								<button type="button" class="btn" onclick="decreaseQty(${prod.code},${index})">
									<i class="fa-solid fa-minus text-primary"></i>
								</button>
							</div>
							<div class="btn-group1" style="margin:-1px;">
								<button type="button" class="btn" onclick="increaseQtyAll(${prod.code},${index})">
									<i class="fa-solid fa-check text-success"></i>
								</button>
								<button type="button" class="btn" onclick="decreaseQtyAll(${prod.code},${index})">
									<i class="fa-solid fa-xmark text-danger"></i>
								</button>
							</div>
						</td>
					</tr>`;
					index++;
			  });
			
			  html += `</tbody></table></div>`;
		  }
		  $(".swal2-html-container").html(html);
	}
	function loadOrderDetails(orderId) {
		return $.ajax({
			url: urlship,
			type: 'GET',
			async:true,
			dataType: 'json',
			data: {
				CONTROL: "ReturnOfProducts",
				order_id: orderId,
			}
		});
	};
	function ShipmentDelivery(orderId) {
		checkIntrnet();
		Swal.fire({
			title: " ",
			html: 'جارى عرض البيانات ...',
			showCancelButton: true,
			confirmButtonText: 'تأكيد',
			cancelButtonText: 'إلغاء',
			customClass: {
				actions: 'my-actions',
				confirmButton: 'order-1',
				cancelButton: 'order-2 right-gap',
			},
			didOpen: () => {
				Swal.showLoading();
				let rowCount = 0;
				$(".swal2-cancel").hide();
				var jmRsnReq = $.ajax({url: urlship, type: 'GET', dataType: 'json', data: {CONTROL: 'getRejectionReasons'}}).then(function (r) { jmReturnReasons = Array.isArray(r) ? r : []; }, function () { jmReturnReasons = []; return $.Deferred().resolve(); });
				$.when(jmRsnReq).always(function () { return loadOrderDetails(orderId).done(response => {

					if (response.type == "success") {
						
						$(".swal2-title").html("تأكيد تسليم امر البيع");
						renderProductsTable(response);
						$(".swal2-cancel").show();
						Swal.hideLoading();
					} else {

						Swal.fire(response.type, response.title, response.message);
						Swal.hideLoading();
					}
					rowCount = $('.swal2-html-container tbody tr').length;
					jmRsnSync();
					
				}).fail(() => { 
					Swal.fire('نأسف', 'حدث خطأ غير معروف أثناء التنفيذ', 'error');
				}); });
				
			
			},
			preConfirm: () => {
				const parsed = parseShipmentTable();
				console.log(parsed);
				if (parsed.err > 0) {
					Swal.showValidationMessage('لا يمكن تسليم كمية أكثر من المطلوب أو أقل من الصفر');
					return false;
				}
				if (parsed.exMissing > 0) {
					Swal.showValidationMessage('اختر سبب المرتجع لكل صنف مستلم (الأصناف المميزة بالأحمر)');
					var bad = document.querySelector('.table-swel-ex tr.jm-r-short');
					if (bad) bad.scrollIntoView({block: 'center', behavior: 'smooth'});
					return false;
				}
				return createShipmentObject(orderId, parsed);
			}
		}).then(result => {
			if (result.isConfirmed) {
			   
				var jmLn = result.value.lines || [], jmTot = 0, jmU = 0;
				jmLn.forEach(function (l) { jmTot += l.val; jmU += l.qty; });
				var jmHtml = '<div><p>سوف يتم ' + result.value.reapp + '؟</p>';
				if (jmU > 0) {
					jmHtml += '<div class="jm-sum"><b>' + jmU + '</b> قطعة · قيمتها <b>' + jmTot.toFixed(2) + '</b></div>' +
						'<div class="jm-sum-n">هتدخل المخزن وتتسجل في الحسابات (قيد مرتجع) مباشرة.</div>';
				}
				jmHtml += '</div>';
				Swal.fire({
					title: 'تأكيد',
					icon: 'question',
					html: jmHtml,
					showCancelButton: true,
					confirmButtonText: 'حفظ',
					cancelButtonText: 'إلغاء',
					preConfirm: () => {
						let data = orderId[Object.keys(orderId)[0]];
						data.items = result.value.shipp;
						
						return {
							CONTROL: "returnedOrderSales",
							odata: result.value.odata,
							data : data,
							oshipp: {
								ship: result.value.shipp,
								oapp: result.value.oapp,
								orej: result.value.orej,
								reapp: result.value.reapp,
								ptype: result.value.utype
							},
							exchange: result.value.exchange,
							ShipApproved: false,
							urlControl: Go
						};
					}
				}).then(confirmRes => {
					if (confirmRes.isConfirmed) {
						let finalData = confirmRes.value;
						
							Swal.fire({
								title: 'جارى الحفظ',
								icon: '',
								html: 'من فضلك انتظر ...',
								allowOutsideClick: false,
								didOpen: () => {
									Swal.showLoading();
									saveShipApproved(finalData).done(response => { 
										Swal.hideLoading();
										if (response[0] === 'success') {
											var okLn = result.value.lines || [], tq = 0, tv = 0, lh = '';
											okLn.forEach(function (l) {
												tq += l.qty; tv += l.val;
												lh += '<div class="jm-ok-r"><b>' + String(l.name).replace(/</g, '&lt;') + '</b><span>' + l.qty + ' قطعة · ' +
													(l.cond === 'DAMAGED' ? '<em class="jm-bad">تالف</em>' : '<em class="jm-good">سليم</em>') +
													(l.reason ? ' · ' + String(l.reason).replace(/</g, '&lt;') : '') + '</span></div>';
											});
											Swal.fire({
												title: 'تم استلام المرتجع',
												icon: 'success',
												html: '<div class="jm-ok"><div class="jm-ok-t"><div><small>القطع</small><b>' + tq + '</b></div><div><small>القيمة</small><b>' + tv.toFixed(2) + '</b></div></div>' +
													lh + '<div class="jm-ok-n">دخلت المخزن وتسجلت في الحسابات (قيد مرتجع).</div></div>',
												confirmButtonText: 'إغلاق'
											}).then(function () { updateOrders(true); });
										} else {
											responseMsg(response);
											updateOrders(true);
										}
									}).fail(() => {
										updateOrders(true);
										Swal.fire('نأسف', 'حدث خطأ غير معروف أثناء التنفيذ', 'error');
									});
									
								},
							});
						
					}
				});
			}
		});
	};







$(document).ready(function() {
	$('.btn-app-pade').append('<button id="btnSaveAddStock" class="btn btn-app-tools btnh text-dark btnSaveAddStock" onclick="sendTableDataToServer();" style="display:none"><i class="fas fa-save"></i><span class="btnname">حفظ</span><span class="badge badge-danger navbar-badge onumBtnPay mr-2" ></span></button>');
	$('.btn-app-pade').append(`<button id="btnPurchaseList" class="btn btn-app-tools btnh text-dark btnPurchaseList" onclick="viewPurchaseList();" style="display:none"><i class="fas fa-th-list"></i><span class="btnname">الاوامر</span><span class="badge badge-danger navbar-badge onumBtnPay mr-2" ></span></button>`);
	$('.btn-app-pade').append('<button id="btnBack"         class="btn btn-app-tools btnh text-dark btnBack" style="display:none" onclick="btnBack();" style="display:none;" ><i class="fas fa-arrow-left"></i><span class="btnname">الرجوع</span><span class="badge badge-danger navbar-badge onumBtnPay mr-2" ></span></button>');
    $('.btn-app-pade').append('<button id="btnCancel"       class="btn btn-app-tools btnh text-dark btnCancel" style="display:none" onclick="viewPurchaseList();" ><i class="fas fa-times"></i><span class="btnname">الغاء</span><span class="badge badge-danger navbar-badge onumBtnPay mr-2" ></span></button>');
	showSection('SelectOrderType');
try {

//===================add purchase order====================

		 
	$('#dtbl').DataTable({
	    	dom: '<"wrapper"t>',
	    	processing: true,
		    serverSide: false,
		    columns: [
		        { data: "0", title: 'كود الصنف' },
		        { data: "1", title: 'اسم الصنف' },
		        { data: "2", title: 'سعر الوحده', render: function (d, t) { return t === 'display' ? '<input type="number" inputmode="decimal" min="0" step="any" class="jm-in jm-pr" value="' + (d === undefined || d === null ? '' : d) + '">' : d; } },
		        { data: "3", title: 'الكمية', render: function (d, t) { return t === 'display' ? '<input type="number" inputmode="numeric" min="0" step="1" class="jm-in jm-q" placeholder="0" value="' + (parseInt(d, 10) > 0 ? parseInt(d, 10) : '') + '">' : d; } },
		        { data: "4", title: 'الاجمالى' },
		        { data: "5", title: 'حذف' }
		    ],
		    drawCallback: function () { try { jmAddSummary(); } catch (e) {} },
		    buttons: [],
	});
	
	// حقل اختيار المورد Select2
    (function jmSupInit() { if (window.jmSupplierSelect) { jmSupplierSelect($('#suppliers')); } else { $(window).one('load', jmSupInit); } })();
    
    // حقل اختيار المنتج select2
	$('#itemName').select2({
	    placeholder: 'ابحث عن المنتج',
	    allowClear: true,
	    language: 'ar',
	    selectionCssClass: 'form-control',
	    width: '100%',
	    dir: 'rtl',
	    ajax: {
	        url: `${urlApi}?CONTROL=Productlist`, 
	        dataType: 'json',
	        delay: 500, // تأخير الطلب لتقليل التحميل
            data: function(params) {
                return {
                    query: params.term // مصطلح البحث
                };
            },
	        processResults: function(data) {
	            return {
	                results: data.map(function(product) {
	                    return {
	                        id: product.id,
	                        text: product.name, // استخدام المفتاح الصحيح للنص
	                        product: {
	                            OPTION_GROUP: product.OPTION_GROUP,
	                            CODES: product.CODES
	                        }
	                    };
	                })
	            };
	        }
	    },
	    templateResult: function(data) {
	        if (!data.id) {
	            return data.text;
	        }
	
	        // عرض الاسم في القائمة
	        return data.text;
	    }
	});
	
	// عند اختيار المنتج
	$('#itemName').on('select2:select',async function(e) {
	    $('#itemForm .unitprice,.quantity').val('');
	    jmPickVariants(e.params.data);
	    return 
	});

//===================Received purchase order====================



	var tablePU = $('#dputbl').DataTable({
	    ajax: {
	        url: urlpurchase,
	        data: function (d) { $.extend(d, datatableObj); d.jmFlt = $('#dputbl').attr('data-jm-flt-val') || 'all'; },
	        type: 'POST'
	    },
	    autoWidth: true, // تعيين العرض التلقائي إلى false
	    scrollX: true, // تمكين التمرير الأفقي
	    scrollY: '600px', // تحديد ارتفاع الجدول
	    scrollCollapse: true, // تمكين تقليص الجدول عند الحاجة
	    processing: true,
	    serverSide: true,
	    columns: [
	        {
	            orderable: false,
	            render: (data, type, row, meta) => {
	                return `
	                <button id="btnOview1" type="button" data-id="${row['ORDER_ID']}" class="btn btn-app-row btn-xs bg-primary dt-control h-80 f-5 m-1">
	                    <i class="fas fa-eye"></i>
	                </button>`;
	            },
	            title: 'عرض',
	            className: 'text-center text-nowrap'
	        },
	        {
	            data: 'ORDER_ID',
	            orderable: true,
	            title: 'الامر',
	            className: 'text-center text-nowrap'
	        },
	        {
	            data: 'SUP_NAME',
	            orderable: true,
	            title: 'المورد',
	            className: 'text-center text-nowrap'
	        },
	        {
	            orderable: false,
	            render: (data, type, row, meta) => {
	                let payStColor = 'danger', suppStColor = payStColor;
	                if (row['PAYMENT_STATUSE'] === 'مسدد') {
	                    payStColor = 'success';
	                }
	                if (row['SUPPLIED_STATUSE'] === 'مكتمل') {
	                    suppStColor = 'success';
	                } else if (row['SUPPLIED_STATUSE'] === 'جزئى') {
	                    suppStColor = 'warning';
	                }
	                return `
	                <span class="badge badge-${payStColor} w-100">
	                    حالة السداد: ${row['PAYMENT_STATUSE']}
	                </span>
	                <br>
	                <span class="badge badge-${suppStColor} w-100">
	                    حالة الاستلام: ${row['SUPPLIED_STATUSE']}
	                </span>`;
	            },
	            title: 'الحاله',
	            className: 'text-center text-nowrap'
	        },
	       /* {
	            data: 'TOTAL_ORDER_PRICE',
	            orderable: true,
	            title: 'الاجمالى',
	            className: 'text-center text-nowrap'
	        },*/
	        {
	            data: 'QTY_ORDER_TOTAL',
	            orderable: true,
	            title: 'الكميه المطلوبة',
	            className: 'text-center text-nowrap'
	        },
	        {
	           // data: 'QTY_ORDER_WAITING',
	            orderable: true,
	            render: (data, type, row, meta) => {
	            	let tclass ="text-success", value = row['QTY_ORDER_WAITING'];
					if (value > 0 ){
					  tclass = "text-danger"; // استبدال NaN بالصفر
					}
	            	return `<span class="${tclass}">${value}</span>`;
	            },
	            title: 'كميه قيد الاستلام',
	            className: 'text-center text-nowrap'
	        },
	        {
	            orderable: false,
	            render: (data, type, row, meta) => {
	            	
	            	let disabled='';
	            	if (!row['SUPPLIED_STATUSE'] || row['SUPPLIED_STATUSE'] === 'مكتمل'){
	            		disabled = 'disabled'
	            	}
	                return `
	                <button id="ReceiveOrder" type="button" data-id="${row['ORDER_ID']}" data-suppid="${row['SUPPLIER_ID']}" class="btn btn-app-row btn-xs bg-info h-80 f-5 m-1" ${disabled}>
	                    <i class="fas fa-hand-holding-medical"></i>
	                </button>`;
	            },
	            title: 'استلام',
	            className: 'text-center text-nowrap'
	        }
	    ],
	    buttons: [
		        {
		            text: 'تحديث البيانات',
		            action: function ( e, dt, node, config ) {
		                dt.ajax.reload();
		            }
		        }
		    ],
		order  : [[1,'desc']]
	}).on('draw', function() {
		// هذه سيتم تشغيله بعد اكتمال عرض البيانات
		if (!$('#Olhbtn li a.active.show').length) {
			$('#OLUnderReceipt').addClass('active show');
		}
		tablePU.columns.adjust(); // إعادة ضبط الأعمدة بعد الته
	});
    
    tablePU.on('click', '.dt-control', function (e) {
		let tr = e.target.closest('tr');
		let row = tablePU.row(tr);
		// Hide all open rows
		tablePU.rows().every(function() {
		    if (this.child.isShown() && this.index() !== row.index()) {
		        this.child.hide();
		    }
		});
		if (row.child.isShown()) {
		        // This row is already open - close it
		        row.child.hide();
		} else {
		        // Open this row
		        row.child(viewOrderPurchase(row.data())).show();
		}
		    
	});
	
	tablePU.on('click', '#ReceiveOrder', function (e) {
		let tr = e.target.closest('tr');
		let row = tablePU.row(tr);
		$('#ReceiveOrderPurchase .tableROPU').attr('data-id',$(this).attr('data-id'));
		$('#ReceiveOrderPurchase .tableROPU').attr('data-suppid',$(this).attr('data-suppid'));
		ReceiveOrder(row.data());
	});
    
    // عند الضغط على زر تحرير
	tableROPU.on('click', '.btnEdit', function () {
	    // الحصول على بيانات الصف
	    var rowData = tableROPU.row($(this).closest('tr')).data();
		
	    // تحديد الكمية قيد الاستلام
	    var waitingQty = parseInt(rowData['QTY'] - rowData['QTY_SUPPLIED']).toFixed(2);
	
	    // عرض مربع الحوار بـ SweetAlert
	    Swal.fire({
	        title: 'تعديل الكمية المستلمة',
	        input: 'number',
	        inputLabel: `الكمية قيد الاستلام: ${waitingQty}`,
	        inputAttributes: {
	            min: 1,
	            step: 1
	        },
	        inputPlaceholder: 'أدخل الكمية المستلمة',
	        showCancelButton: true,
	        confirmButtonText: 'موافق',
	        cancelButtonText: 'إلغاء',
	        preConfirm: (inputValue) => {
	            if (inputValue === '' || inputValue === null) {
	                Swal.showValidationMessage('الرجاء إدخال الكمية المستلمة');
	                return false;
	            }
	            if (parseInt(inputValue) > parseInt(waitingQty)) {
	                Swal.showValidationMessage(`الكمية لا يمكن أن تتجاوز ${waitingQty}`);
	                return false;
	            }
	            return inputValue;
	        }
	    }).then((result) => {
	        if (result.isConfirmed) {
	            var newQty = result.value;
	
	            // تحديث البيانات في DataTable
	            rowData['RECEIVE_QTY'] = parseInt(newQty);
	
	            // إعادة رسم الجدول لعرض التعديلات
	            tableROPU.row($(this).closest('tr')).data(rowData).draw();
	
	            // تحديث البيانات في الخادم (مثال)
	            //updateOrderQuantity(rowData['ORDER_ID'], newQty);
	        }
	    });
	});
	
	$(document).on("click", ".OLF", function () {
	    let tabId = $(this).attr('id'); // حفظ قيمة ID الخاصة بالعنصر الذي تم النقر عليه
	    // تحديث URL
	    tablePU.ajax.url(urlpurchase);
	    // تحديث البيانات التي يتم إرسالها
	    tablePU.settings()[0].ajax.data = function (d) {
	        d.tab = tabId; // استخدام القيمة المحفوظة
	        d.CONTROL = 'listPurchasesDT';
	        d.jmFlt = $('#dputbl').attr('data-jm-flt-val') || 'all';
	        return d;
	    };
	    // إعادة تحميل الجدول
	    tablePU.ajax.reload(null, false);
	});
}catch(error){
	console.log(error);
}finally {
    // Optional: Code that will always execute, regardless of an error
}

//===================SalesReturn=======================
	tableSalesReturn = $('#tableOrdersReturn').DataTable({
	    ajax: {
	        url: urlvo,
	        data: {'CONTROL':'SalesReturn','ptype':1},
	        type: 'POST'
	    },
	    autoWidth: false,
	    processing: true,
	    serverSide: true,
	    columns: [
	            { // رقم الأمر (عنوان الكارت) + استبدال
	                data: 'subOid',
	                className: 'text-center',
	                render: (data, type, row) => {
	                    if (type !== 'display') return data;
	                    let ex = row['EXCHANGE'] ? `<span class="jm-bd jm-bd-w">استبدال للأمر ${row['EXCHANGE_SUPID']}</span>` : '';
	                    return `<span class="jm-oid">${data}</span>${ex}`;
	                }
	            },
	            { // الحالة
	                data: 'STA_NAME',
	                className: 'text-center',
	                render: (data, type, row) => {
	                    if (type !== 'display') return data;
	                    return `<span class="jm-hs badge badge-${String(row['COLOR_CLASS'] || 'light').trim()}">${data}</span>${row['EXISTS_NAME'] ? `<div class="jm-rt-ln"><span class="badge badge-${row['EXISTS_COLOR'] || 'light'}"><i class="fa-solid fa-display"></i> ${row['EXISTS_NAME']}</span></div>` : ''}`;
	                }
	            },
	            { // العميل + ملخص المنتجات والموقع
	                data: 'CLIENT_NAME',
	                className: 'text-right',
	                render: (data, type, row) => {
	                    if (type !== 'display') return data;
	                    return `
	                    <div class="jm-rt">
	                        <div class="jm-rt-nm"><i class="fas fa-user"></i> ${data} <span class="jm-rt-ph">${window.telLink(row['TELEPHONE'],row['TELEPHONE2'])}</span></div>
	                        <div class="jm-rt-ln"><i class="fas fa-shopping-cart"></i> ${row['PRODUCTS_COUNT']} منتج · ${row['PRO_QTY']} قطعة · ${row['PRICE']} ج</div>
	                        <div class="jm-rt-ln"><i class="fa fa-map-location-dot"></i> ${row["GOV_NAME"]} - ${row["CI_NAME"]}${row['ZName'] ? ' · <i class="fas fa-truck-fast"></i> ' + row['ZName'] : ''}</div>
	                    </div>`;
	                }
	            },
	            { // التواريخ
	                data: 'DELIVERY_DATE',
	                className: 'text-right',
	                render: (data, type, row) => {
	                    if (type !== 'display') return data;
	                    return `
	                    <div class="jm-rt">
	                        <div class="jm-rt-ln"><i class="far fa-calendar-plus"></i> إنشاء: ${row['DATE_CREATED']}</div>
	                        <div class="jm-rt-ln"><i class="fa-solid fa-right-from-bracket"></i> شحن: ${row['SHIPPING_DATE']}</div>
	                        <div class="jm-rt-ln"><i class="fa-solid fa-handshake"></i> تسليم: ${row['DELIVERED_DATE']}</div>
	                    </div>`;
	                }
	            },
	            {
		                data : 'BUTTONS',
		                //title: 'تحرير',
		                orderable: false,
		                className: 'text-center text-nowrap',
		                render: (data, type, row) => {
		                		/*return [
									'oid'       => $use == true ? $orderData["ORDER_ID"] : "",
									'oclass'    => $use == true ? "text-primary border" : "text-secondary border",
									'available' => $use == true ? "" : "disabled",
									'elid'      => 'btnOview',
									'icon'      => 'fa-solid fa-eye',
									'msgnotification' => ""
								];*/
							let adminsupport = "",
								msgnotification = "",
								clasRowSpan = "",
								return_BTNs = "";
							if((row['OSid'] > 0 && row['OSStatu'] == 0) || row['OSMsgc'] > 0){
								if(row['OSMsgc']>0){
									msgnotification = row['OSMsgc'];
								}else {
									msgnotification = '<i class="fa-regular fa-envelope"></i>';
								}
							}
					        
							if(ptype == 1){ 
					            adminsupport =`<td class="bg-white " colspan="2" rowspan="2" style="display:none">
							                            <a id="AdminSupport" data-id="${row['oid']}" class="btn btn-app-tools btn-light badge-ya text-5 bg-gradient mt-2" style="margin-left:-5px;margin-right:-5px;width:50px;">
							                                <span class="badge bg-danger">${msgnotification}</span>
							                                <i class="fas fa-headset"></i>الدعم
							                            </a>
							                    	</td>`;
					    	}
							if( row['BUTTONS'][0][2] == "" && row['BUTTONS'][0][3] == "" && (row['BUTTONS'][0][1] != "" || row['BUTTONS'][0][0] == "" ) ||
					        	row['BUTTONS'][0][0] == "" && row['BUTTONS'][0][1] == "" && (row['BUTTONS'][0][3] != "" || row['BUTTONS'][0][2] == "" ) 
					        ){
					        	clasRowSpan = 'rowspan="2"';
					        }
					        return_BTNs = `
					        	<table class="table OLCBtn table-borderless" >
					        		<tbody class="badge card-body mt-2 ml-2 mt-r tableAllBtn" style="font-size:1.5rem;">
					                    <tr class="p-1">
						                    ${adminsupport}
						                    <td class="p-1 badge-light btnTR" ${clasRowSpan}>
							                    <button id="${row['BUTTONS'][0][0]['elid']}" data-id="${row['BUTTONS'][0][0]['oid']}" class="btn btn-app-tools btn-xs ${row['BUTTONS'][0][0]['elid']} ovbtn w-100 h-100 ${row['BUTTONS'][0][0]['oclass']}">
											            <i class="${row['BUTTONS'][0][0]['icon']}"></i>
											            <a style="font-size:14px; font-weight: bold;">${row['BUTTONS'][0][0]['name']}</a>
											    </button>
							                </td>`;
					        if(row['BUTTONS'][0][1] != ""){
						        return_BTNs += `<td class="p-1 badge-light btnTL " ${clasRowSpan}>
						        					<button id="${row['BUTTONS'][0][1]['elid']}" data-id="${row['BUTTONS'][0][1]['oid']}" class="btn btn-app-tools btn-xs ${row['BUTTONS'][0][1]['elid']} ovbtn w-100 h-100 ${row['BUTTONS'][0][1]['oclass']}">
											            <i class="${row['BUTTONS'][0][1]['icon']}"></i>
											            <a style="font-size:14px; font-weight: bold;">${row['BUTTONS'][0][1]['name']}</a>
											        </button>
						        				</td>`;
					        }
							return_BTNs += `</tr><tr class="p-1">`;
					        if(row['BUTTONS'][0][2] != ""){
						    	return_BTNs += `<td class="p-1 badge-light btnBR " ${clasRowSpan}>
						    						<button id="${row['BUTTONS'][0][2]['elid']}" data-id="${row['BUTTONS'][0][2]['oid']}" class="btn btn-app-tools btn-xs ${row['BUTTONS'][0][2]['elid']} ovbtn w-100 h-100 ${row['BUTTONS'][0][2]['oclass']}">
											         	<span class="badge bg-danger spantimer">${adminsupport != "" ? "" : msgnotification}</span>
											            <i class="${row['BUTTONS'][0][2]['icon']}"></i>
											            <a style="font-size:14px; font-weight: bold;">${row['BUTTONS'][0][2]['name']}</a>
											         </button>
						    					</td>`;
					        }
					        if(row['BUTTONS'][0][3] != ""){
								 return_BTNs += `<td class="p-1 badge-light btnBL" ${clasRowSpan}>
								 					<button id="${row['BUTTONS'][0][3]['elid']}" data-id="${row['BUTTONS'][0][3]['oid']}" class="btn btn-app-tools btn-xs ${row['BUTTONS'][0][3]['elid']} ovbtn w-100 h-100 ${row['BUTTONS'][0][3]['oclass']}">
											            <span class="badge bg-danger spantimer"></span>
											            <i class="${row['BUTTONS'][0][3]['icon']}"></i>
											            <a style="font-size:14px; font-weight: bold;">${row['BUTTONS'][0][3]['name']}</a>
											         </button>
								 				</td>`;
							}
						         return_BTNs += `</tr>
						                     </tbody>
						                     </table>`;
		                     
		                	 return return_BTNs;
		                }
		            },
	        ],
		    columnDefs: [{
	            targets: '_all',
	            className: 'mdc-data-table__cell'
	        }],
	        headerCallback: function(thead, data, start, end, display) {
	            $(thead).addClass('bg-secondary');
	        },
	        buttons: [
		        {
		            text: 'تحديث البيانات',
		            action: function ( e, dt, node, config ) {
		                dt.ajax.reload();
		            }
		        }
		    ],
	    /*fixedColumns: {
	        leftColumns: 0
	    },*/
	   // scroller:true,
	    pageLength: 25,
		order  : [[1,'desc']]
	}).on('draw', function() {
		
		tableSalesReturn.columns.adjust(); // إعادة ضبط الأعمدة بعد الته
	});
	$(document).on("click", "#btnOview", function() {
	    showSpinner();
	    setTimeout(()=>{
		    let btnapp = "";
		    $(this).parents('.tableAllBtn').find('.ovbtn').each(function() {
		    	if($(this).is(':visible')){
		    		btnapp += $(this).parents('td').html();
		    	}
		    });
		    // إنشاء عنصر div جديد
		    let btnheadel = '<div ></div>';
		    if(ptype == 1){
				displayOrderViewData([$(this).attr('data-id')],btnapp);
			} else {
				Toast_fire(['w','ليس لديك صلاحية عرض بيانات امر البيع']);
			}
	    },1);
	});
	//	alert('هذا الاجراء قيد الانشاء')
	$(document).on('click', '.returnProduct', function () {
		if ($(this).hasClass('text-secondary')) {
		    return;
		}
		// tr الخاص بالجدول الداخلي
		let innerTr = $(this).closest('tr');
		// tr الخاص بالداتا تيبلز الأساسي
		let mainTr = innerTr.closest('table').closest('tr');
		let data = tableSalesReturn.row(mainTr).data();
		let obj = {
			[data['oid']] : {
				'oid':data['oid'],
				'EXCHANGE' : data['EXCHANGE'],
				'EXCHANGE_SUPID' : data['custstat'],
				'custstat' : data['EXCHANGE'],
				'olup' : data['olup'],
				'shipUid' : -1
			}
		};
		ShipmentDelivery(obj);
	});
	
});

//=================== تحسين شاشة الاستلام (شكل وسلوك مساعد فقط؛ الحفظ يقرأ RECEIVE_QTY كما كان) ===================
function jmRecvSummary() {
	var rows = tableROPU.rows().data().toArray(), all = rows.length, done = 0;
	rows.forEach(function (r) { if ((parseInt(r['RECEIVE_QTY']) || 0) >= parseInt(r['QTY'] - r['QTY_SUPPLIED'])) done++; });
	$('#jmRecvDone').text(done); $('#jmRecvAll').text(all);
	$('#jmRecvFill').css('width', (all ? Math.round(done * 100 / all) : 0) + '%');
}
$(document).on('click', '#tableROPU .jm-sm, #tableROPU .jm-sp', function (e) {
	e.preventDefault();
	var $tr = $(this).closest('tr'), row = tableROPU.row($tr), d = row.data(); if (!d) return;
	var w = parseInt(d['QTY'] - d['QTY_SUPPLIED']), q = parseInt(d['RECEIVE_QTY']) || 0;
	q = $(this).hasClass('jm-sp') ? Math.min(w, q + 1) : Math.max(0, q - 1);
	d['RECEIVE_QTY'] = q; row.data(d).draw(false);
});
$(document).on('click', '#jmRecvAllBtn', function () {
	tableROPU.rows().every(function () { var d = this.data(); d['RECEIVE_QTY'] = parseInt(d['QTY'] - d['QTY_SUPPLIED']); this.data(d); });
	tableROPU.draw(false);
});
// شريط الخطوات: يتابع القسم الظاهر حاليًا
setInterval(function () {
	var s = 1;
	if ($('#ReceiveOrderPurchase').is(':visible')) s = 4;
	else if ($('#PurchaseList').is(':visible') || $('#ordersReturn').is(':visible') || $('#addnewstock').is(':visible') || $('#tableList').is(':visible')) s = 3;
	else if ($('#SelectInventory').is(':visible')) s = 2;
	var $w = $('#jmWiz'); if (!$w.length || $w.attr('data-s') == s) return;
	$w.attr('data-s', s);
	$w.find('.jm-ws').each(function () { var n = parseInt($(this).attr('data-s'), 10); $(this).toggleClass('on', n === s).toggleClass('done', n < s); });
	$w.find('.jm-wiz-fill').css('width', (s * 25) + '%');
}, 250);


//=================== إضافة الأصناف بالباركودات (اختيار الصنف ← قائمة باركودات وصفات ← تحديد ← تُضاف للجدول والكمية في الجدول) ===================
function jmEsc(v) { return $('<div>').text(v == null ? '' : String(v)).html(); }
function jmVariantsOf(sel) {
	var out = [], seen = {}, codes = (sel.product && sel.product['CODES']) || [];
	Object.keys(codes).forEach(function (k) {
		var c = codes[k];
		if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { return; } }
		if (Array.isArray(c)) c = c[0];
		if (c && c.PRO_CODE && !seen[c.PRO_CODE]) {
			seen[c.PRO_CODE] = 1;
			if (c.OPTIONS === undefined && c.OPTION_TEXT) { c.OPTIONS = $.map(c.OPTION_TEXT, function (t) { return t; }).join(' | '); }
			if (c.PURCHASE_PRICE === undefined) { c.PURCHASE_PRICE = c.CODE_COST_PRICE || 0; }
			out.push(c);
		}
	});
	return out;
}
function jmAddRows(name, list) {
	var t = $('#dtbl').DataTable(), have = {}, added = 0, dup = 0;
	t.rows().every(function () { have[String(this.data()['0'])] = 1; });
	list.forEach(function (v) {
		if (have[String(v.PRO_CODE)]) { dup++; return; }
		var price = parseFloat(v.__p != null ? v.__p : v.PURCHASE_PRICE) || 0, qty = parseInt(v.__q, 10) || 0;
		t.row.add({
			'0': v.PRO_CODE,
			'1': "<div class='text-nowrap text-left'><div class=''>" + jmEsc(name) + "</div>" + (v.OPTIONS ? '<a class="badge text-info">' + jmEsc(v.OPTIONS) + '</a>' : '') + "</div>",
			'2': price, '3': qty, '4': Math.round(price * qty * 100) / 100,
			'5': '<button onclick="removeItem(this)" class="btn btn-app-row btn-xs bg-danger w-100 h-100 f-5"><i class="fas fa-trash"></i></button>'
		}); added++;
	});
	t.draw(false);
	try { if (dup) Toast_fire(['w', 'تم تجاهل ' + dup + ' باركود موجود بالفعل في الجدول']); } catch (e) {}
	return added;
}
async function jmPickVariants(sel) {
	var vs = jmVariantsOf(sel);
	if (!vs.length) { try { Toast_fire(['w', 'لا توجد باركودات لهذا الصنف']); } catch (e) {} return; }
	var picked = vs;
	if (vs.length > 1 || vs[0].OPTIONS) {
		var html = '<div class="jm-vp"><label class="jm-vp-all"><input type="checkbox" id="jmVpAll"> تحديد الكل (' + vs.length + ')</label>' +
			vs.map(function (v, i) {
				return '<label class="jm-vp-row"><input type="checkbox" class="jm-vp-cb" data-i="' + i + '"><span class="jm-vp-t"><b>' + jmEsc(v.OPTIONS || 'بدون صفات') + '</b><small>' + jmEsc(v.PRO_CODE) + '</small></span><span class="jm-vp-p">' + jmEsc(v.PURCHASE_PRICE || 0) + '</span></label>';
			}).join('') + '</div>';
		var r = await Swal.fire({
			title: sel.text, html: html, showCancelButton: true, confirmButtonText: 'إضافة المحدد', cancelButtonText: 'إلغاء',
			didOpen: function () { $('#jmVpAll').on('change', function () { $('.jm-vp-cb').prop('checked', this.checked); }); },
			preConfirm: function () {
				var ids = $('.jm-vp-cb:checked').map(function () { return parseInt($(this).attr('data-i'), 10); }).get();
				if (!ids.length) { Swal.showValidationMessage('اختر باركودًا واحدًا على الأقل'); return false; }
				return ids;
			}
		});
		if (!r.isConfirmed) { $('#itemName').val(null).trigger('change'); return; }
		picked = r.value.map(function (i) { return vs[i]; });
	}
	jmAddRows(sel.text, picked);
	$('#itemName').val(null).trigger('change');
	setTimeout(function () { try { $('#itemName').select2('open'); } catch (e) {} }, 150);
}
function jmAddSummary() {
	var t = $('#dtbl').DataTable(), n = 0, q = 0, v = 0;
	t.rows().every(function () { var d = this.data(); n++; q += parseInt(d['3'], 10) || 0; v += (parseFloat(d['2']) || 0) * (parseInt(d['3'], 10) || 0); });
	$('#jmAddN').text(n); $('#jmAddQ').text(q); $('#jmAddV').text((Math.round(v * 100) / 100).toLocaleString('en-US'));
}
$(document).on('input change', '#dtbl .jm-q, #dtbl .jm-pr', function () {
	var t = $('#dtbl').DataTable(), $tr = $(this).closest('tr'), row = t.row($tr), d = row.data(); if (!d) return;
	if ($(this).hasClass('jm-q')) d['3'] = parseInt(this.value, 10) || 0; else d['2'] = parseFloat(this.value) || 0;
	d['4'] = Math.round((parseFloat(d['2']) || 0) * (parseInt(d['3'], 10) || 0) * 100) / 100;
	$tr.children('td').eq(4).text(d['4']);
	$tr.toggleClass('jm-r-short', !(d['3'] > 0));
	jmAddSummary();
});


//=================== نافذة اختيار المنتج (نفس نافذة أمر البيع: فئات + بحث + قايمة منتجات بصورها، ثم اختيار أكثر من باركود) ===================
var JM_NOIMG = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 400 300%22%3E%3Cdefs%3E%3ClinearGradient id=%22g%22 x1=%220%22 y1=%220%22 x2=%221%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%23e7f1ff%22/%3E%3Cstop offset=%221%22 stop-color=%22%23b8d4fb%22/%3E%3C/linearGradient%3E%3ClinearGradient id=%22b%22 x1=%220%22 y1=%220%22 x2=%220%22 y2=%221%22%3E%3Cstop offset=%220%22 stop-color=%22%233d9bff%22/%3E%3Cstop offset=%221%22 stop-color=%22%230056b3%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%22400%22 height=%22300%22 fill=%22url%28%23g%29%22/%3E%3Ccircle cx=%22330%22 cy=%2250%22 r=%2270%22 fill=%22%23fff%22 opacity=%22.35%22/%3E%3Ccircle cx=%2260%22 cy=%22270%22 r=%2290%22 fill=%22%23fff%22 opacity=%22.3%22/%3E%3Cellipse cx=%22200%22 cy=%22232%22 rx=%2295%22 ry=%2212%22 fill=%22%230056b3%22 opacity=%22.15%22/%3E%3Cpath d=%22M110 120 200 78 290 120 290 205 200 245 110 205Z%22 fill=%22url%28%23b%29%22/%3E%3Cpath d=%22M110 120 200 162 290 120 200 78Z%22 fill=%22%238ec5ff%22/%3E%3Cpath d=%22M200 162 200 245 110 205 110 120Z%22 fill=%22%231f78e0%22 opacity=%22.55%22/%3E%3Cpath d=%22M200 162 200 245 290 205 290 120Z%22 fill=%22%230056b3%22 opacity=%22.35%22/%3E%3Cpath d=%22M155 99 245 141%22 stroke=%22%23fff%22 stroke-width=%227%22 stroke-linecap=%22round%22 opacity=%22.8%22/%3E%3C/svg%3E";
var jmProdCache = null, jmProdCacheReq = null;
function jmLoadProducts(cb) {
	if (jmProdCache) return cb(jmProdCache);
	if (jmProdCacheReq) { jmProdCacheReq.push(cb); return; }
	jmProdCacheReq = [cb];
	function done(list) { jmProdCache = list; var q = jmProdCacheReq; jmProdCacheReq = null; q.forEach(function (f) { f(jmProdCache); }); }
	function pick(r) { return (r && r.PRODUCT) ? $.map(r.PRODUCT, function (p) { return p; }) : null; }
	// نسخة خفيفة أسرع؛ وإن فشلت نرجع للأصلية
	full();
	function full() {
		$.getJSON(urlApi, { CONTROL: 'ProductsData', start: 0 }).done(function (r) { done(pick(r) || []); }).fail(function () { jmProdCacheReq = null; cb([]); });
	}
}
function jmGridInfo(vs) {
	if (vs.length < 2) return { ok: false, why: 'باركود واحد فقط — الجدول مش مفيد' };
	var parts = [], seen = {}, i, names = ['', ''];
	for (i = 0; i < vs.length; i++) {
		var v = vs[i], a = [];
		if (v.OPTION_TEXT && typeof v.OPTION_TEXT === 'object') { a = $.map(v.OPTION_TEXT, function (t) { return String(t).trim(); }); }
		else if (v.OPTIONS) { a = String(v.OPTIONS).split('|').map(function (t) { return t.trim(); }); }
		if (a.length !== 2 || !a[0] || !a[1]) return { ok: false, why: 'غير متاح: الباركود لازم يكون من صفتين بالظبط (مثلًا مقاس ولون)' };
		// كل صفة قد تأتي بالشكل «المقاس : 28» — نفصل اسم الصفة عن قيمتها
		var nm = ['', ''];
		for (var k = 0; k < 2; k++) { var ix = a[k].indexOf(':'); if (ix > 0) { nm[k] = a[k].slice(0, ix).trim(); a[k] = a[k].slice(ix + 1).trim(); } }
		if (!a[0] || !a[1]) return { ok: false, why: 'غير متاح: الباركود لازم يكون من صفتين بالظبط (مثلًا مقاس ولون)' };
		if (i === 0) names = nm; else if (nm[0] !== names[0] || nm[1] !== names[1]) return { ok: false, why: 'غير متاح: ترتيب الصفات مش واحد في كل الباركودات' };
		var key = a[0] + '\u0001' + a[1]; if (seen[key]) return { ok: false, why: 'غير متاح: في باركودات مكررة الصفات' };
		seen[key] = 1; parts.push(a);
	}
	var p0 = parseFloat(vs[0].PURCHASE_PRICE) || 0;
	for (i = 1; i < vs.length; i++) { if ((parseFloat(vs[i].PURCHASE_PRICE) || 0) !== p0) return { ok: false, why: 'غير متاح: أسعار الباركودات مختلفة — استخدم القايمة' }; }
	function uniq(k) { var o = [], m = {}; parts.forEach(function (a) { if (!m[a[k]]) { m[a[k]] = 1; o.push(a[k]); } }); if (o.every(function (x) { return /^\d+(\.\d+)?$/.test(x); })) o.sort(function (x, y) { return x - y; }); return o; }
	var u0 = uniq(0), u1 = uniq(1), ci = u1.length > u0.length ? 1 : 0;
	var cols = ci ? u1 : u0, rows = ci ? u0 : u1, map = {};
	parts.forEach(function (a, n) { map[a[1 - ci] + '\u0001' + a[ci]] = n; });
	return { ok: true, price: p0, cols: cols, rows: rows, map: map, colName: names[ci], rowName: names[1 - ci] };
}
function jmOpenProductSheet(demoList) {
	var all = [], cur = null, picks = {}, prices = {}, cat = '', added = 0, $ov = null, mode = 'list', gp = '';
	var $w = $('<div class="jm-ps"></div>');
	var $bar = $('<div class="jm-ps-bar"></div>');
	var $cat = $('<select class="jm-ps-cat"><option value="">كل الفئات</option></select>');
	var $q = $('<input type="search" class="jm-ps-q" placeholder="بحث باسم المنتج">');
	$bar.append($cat, $q);
	var $list = $('<ul class="jm-ps-list" dir="rtl"></ul>');
	var $vars = $('<div class="jm-ps-vars"></div>');
	$w.append($bar, $list, $vars);
	function renderVars() {
		$vars.empty(); if (!cur) return;
		var vs = jmVariantsOf({ product: { CODES: cur.CODES } });
		if (!vs.length) { $vars.append($('<div class="jm-ps-empty"></div>').text('لا توجد باركودات لهذا المنتج')); return; }
		var gi = jmGridInfo(vs); if (!gi.ok) mode = 'list';
		var $vm = $('<div class="jm-vm"><span>طريقة العرض:</span><button type="button" data-m="list">قائمة</button><button type="button" data-m="grid">جدول</button></div>');
		$vm.find('[data-m="' + mode + '"]').addClass('on');
		if (!gi.ok) { $vm.find('[data-m="grid"]').prop('disabled', true).addClass('jm-off'); }
		$vm.on('click', 'button:not(:disabled)', function () {
			var m = $(this).attr('data-m'); if (m === mode) return;
			if (m === 'grid') {
				var first = null; vs.forEach(function (v, i) { if (first === null && picks[i] > 0) first = prices[i]; });
				gp = (first !== null ? first : (gi.price > 0 ? String(gi.price) : '')) || '';
				var differ = false; vs.forEach(function (v, i) { if (picks[i] > 0 && String(prices[i]) !== String(gp)) differ = true; });
				vs.forEach(function (v, i) { prices[i] = gp; });
				if (differ) { try { Toast_fire(['w', 'تم توحيد السعر على كل الباركودات في وضع الجدول']); } catch (e) {} }
			}
			mode = m; renderVars();
		});
		$vars.append($vm);
		if (!gi.ok) $vars.append($('<div class="jm-vm-why"></div>').text(gi.why));
		if (mode === 'grid') { renderGrid(vs, gi); return; }
		$vars.append($('<div class="jm-vq-hint">اكتب الكمية والسعر لكل باركود ثم اضغط «إضافة للفاتورة» — الباركود اللي كميته فاضية مش هيتضاف</div>'));
		var $hd = $('<div class="jm-vq-h"><span>الباركود</span><span>الكمية</span><span>السعر</span></div>');
		$vars.append($hd);
		vs.forEach(function (v, i) {
			if (prices[i] == null) prices[i] = parseFloat(v.PURCHASE_PRICE) > 0 ? String(parseFloat(v.PURCHASE_PRICE)) : '';
			var $r = $('<div class="jm-vp-row jm-vq-r"><span class="jm-vp-t"><b>' + jmEsc(v.OPTIONS || 'بدون صفات') + '</b><small>' + jmEsc(v.PRO_CODE) + '</small></span><input type="text" inputmode="numeric" pattern="[0-9]*" class="jm-vq" placeholder="0" autocomplete="off" aria-label="الكمية"><input type="text" inputmode="decimal" class="jm-vpr" placeholder="0" autocomplete="off" aria-label="السعر"></div>');
			var $q = $r.find('.jm-vq'), $pr = $r.find('.jm-vpr');
			$q.val(picks[i] > 0 ? picks[i] : ''); $pr.val(prices[i]);
			function refresh() { $r.toggleClass('jm-vq-on', picks[i] > 0); $pr.toggleClass('jm-bad', picks[i] > 0 && !(parseFloat(prices[i]) > 0)); sum(); }
			$q.on('input', function () { var q = parseInt(String(this.value).replace(/[^0-9]/g, ''), 10) || 0; this.value = q > 0 ? q : ''; picks[i] = q; if (!(q > 0)) $r.find('.jm-vq-msg').remove(); refresh(); });
			$pr.on('input', function () { var t = String(this.value).replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'); this.value = t; prices[i] = t; if (parseFloat(t) > 0) $r.find('.jm-vq-msg').remove(); refresh(); });
			$r.toggleClass('jm-vq-on', picks[i] > 0);
			$pr.toggleClass('jm-bad', picks[i] > 0 && !(parseFloat(prices[i]) > 0));
			$vars.append($r);
		});
		$vars.append($('<div class="jm-vq-sum" aria-live="polite"></div>')); sum();
	}
	function renderGrid(vs, gi) {
		$vars.append($('<div class="jm-vq-hint">اكتب الكمية في الخانة المطلوبة، والسعر واحد لكل المنتج — الخانة الفاضية مش هتتضاف</div>'));
		var $pb = $('<div class="jm-gp"><label>سعر الشراء</label><input type="text" inputmode="decimal" class="jm-gpr" placeholder="0" autocomplete="off" aria-label="سعر الشراء"></div>');
		var $pi = $pb.find('input'); $pi.val(gp).toggleClass('jm-bad', false);
		$pi.on('input', function () {
			var t = String(this.value).replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'); this.value = t; gp = t;
			vs.forEach(function (v, i) { prices[i] = t; });
			if (parseFloat(t) > 0) { $pi.removeClass('jm-bad'); $vars.find('.jm-vq-msg').remove(); }
			sum();
		});
		$vars.append($pb);
		var $wrap = $('<div class="jm-mxw"></div>'), $g = $('<div class="jm-mx"></div>').css('grid-template-columns', 'minmax(70px,max-content) repeat(' + gi.cols.length + ',minmax(58px,1fr))');
		$g.append($('<span class="jm-mc"></span>').html((gi.rowName ? '<b>' + jmEsc(gi.rowName) + '</b>' : '') + (gi.rowName && gi.colName ? ' ↓ &nbsp;' : '') + (gi.colName ? '<b>' + jmEsc(gi.colName) + '</b> →' : ''))); gi.cols.forEach(function (c) { $g.append($('<span class="jm-mh"></span>').text(c)); });
		gi.rows.forEach(function (r) {
			$g.append($('<span class="jm-mr"></span>').text(r));
			gi.cols.forEach(function (c) {
				var n = gi.map[r + '\u0001' + c];
				if (n === undefined) { $g.append('<div class="jm-mz">غير موجود</div>'); return; }
				var $c = $('<input type="text" inputmode="numeric" pattern="[0-9]*" class="jm-mq" placeholder="0" autocomplete="off">').attr('aria-label', r + ' ' + c).val(picks[n] > 0 ? picks[n] : '').toggleClass('on', picks[n] > 0);
				$c.on('input', function () { var q = parseInt(String(this.value).replace(/[^0-9]/g, ''), 10) || 0; this.value = q > 0 ? q : ''; picks[n] = q; $(this).toggleClass('on', q > 0); sum(); });
				$g.append($c);
			});
		});
		$wrap.append($g); $vars.append($wrap);
		$vars.append($('<div class="jm-vq-sum" aria-live="polite"></div>')); sum();
	}
	function sum() {
		var n = 0, c = 0, v = 0, miss = 0;
		Object.keys(picks).forEach(function (i) { var q = picks[i] || 0; if (q > 0) { n += q; c++; var pr = parseFloat(prices[i]) || 0; v += q * pr; if (!(pr > 0)) miss++; } });
		$vars.find('.jm-vq-sum').html(n ? ('الإجمالي: <b>' + n + '</b> قطعة في <b>' + c + '</b> باركود — <b>' + (Math.round(v * 100) / 100).toLocaleString('en-US') + '</b> ج.م' + (miss ? ' <span class="jm-vq-warn">(' + miss + ' بدون سعر)</span>' : '')) : 'لسه ما كتبتش كميات');
	}
	function renderList() {
		$list.empty();
		try { $ov.find('.jm-pv-bk').toggle(!!cur); $ov.find('.jm-ps-bar').toggle(!cur); } catch (e) {}
		if (cur) {
			var $li = $('<li class="jm-ps-it on"></li>');
			$li.append(jmItemHtml(cur, true)).on('click', function () { cur = null; picks = {}; prices = {}; renderList(); renderVars(); });
			$list.append($li); return;
		}
		var t = $.trim($q.val()).toLowerCase(), n = 0;
		all.forEach(function (p) {
			if (cat && String(p.CAT_NAME) !== cat) return;
			if (t && String(p.PRO_NAME).toLowerCase().indexOf(t) < 0) return;
			if (n++ >= 60) return;
			$('<li class="jm-ps-it"></li>').append(jmItemHtml(p, false)).on('click', function () { cur = p; picks = {}; prices = {}; mode = 'list'; gp = ''; renderList(); renderVars(); }).appendTo($list);
		});
		if (!n) $list.append($('<li class="jm-ps-empty"></li>').text('لا يوجد منتج مطابق'));
	}
	function jmItemHtml(p, change) {
		var pr = (p.MINPRICE == null || p.MINPRICE === '') ? '' : (p.MINPRICE === p.MAXPRICE ? jmEsc(p.MINPRICE) : jmEsc(p.MINPRICE) + ' - ' + jmEsc(p.MAXPRICE)) + ' ج.م';
		var nc = p.CODES ? Object.keys(p.CODES).length : 0;
		return '<div class="jm-sh-img"><img src="' + jmEsc(p.PRO_IMG_LINK || JM_NOIMG) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=JM_NOIMG">' + (nc > 1 ? '<span class="jm-sh-n">' + nc + ' باركود</span>' : '') + '</div>' +
			'<div class="jm-sh-b"><b>' + jmEsc(p.PRO_NAME) + '</b><small>' + jmEsc(p.CAT_NAME || '') + '</small>' + (pr ? '<span class="jm-sh-pr">' + pr + '</span>' : '') + (change ? '<span class="jm-ps-chg">✎ تغيير</span>' : '') + '</div>';
	}
	$q.on('input', function () { cur = null; picks = {}; prices = {}; renderVars(); renderList(); });
	$cat.on('change', function () { cat = this.value; cur = null; picks = {}; prices = {}; renderVars(); renderList(); });
	// نافذة مستقلة (بدون SweetAlert): شاشة كاملة على الموبايل وصندوق كبير على الكمبيوتر
	$ov = $('<div class="jm-pv" dir="rtl"><div class="jm-pv-box"><div class="jm-pv-hd"><b>اختيار المنتج</b><button type="button" class="jm-pv-bk" style="display:none">→ رجوع للمنتجات</button><button type="button" class="jm-pv-x" aria-label="إغلاق">&times;</button></div><div class="jm-pv-bd"></div><div class="jm-pv-ft"><button type="button" class="jm-pv-add">إضافة للفاتورة</button><button type="button" class="jm-pv-cl">إغلاق</button></div></div></div>');
	$ov.find('.jm-pv-bd').append($w);
	function close() { $('body').removeClass('jm-pv-open'); $ov.remove(); $(document).off('keydown.jmpv'); }
	$ov.on('click', function (e) { if (e.target === this) close(); });
	$ov.find('.jm-pv-x, .jm-pv-cl').on('click', close);
	$ov.find('.jm-pv-bk').on('click', function () { cur = null; picks = {}; prices = {}; renderVars(); renderList(); });
	$(document).on('keydown.jmpv', function (e) { if (e.key === 'Escape') close(); });
	$ov.find('.jm-pv-add').on('click', function () {
		if (!cur) { try { Toast_fire(['w', 'اختر منتجًا أولًا']); } catch (e) {} return; }
		var vs = jmVariantsOf({ product: { CODES: cur.CODES } }), sel = [];
		var bad = [];
		vs.forEach(function (v, i) {
			if (!(picks[i] > 0)) return;
			if (!(parseFloat(prices[i]) > 0)) { bad.push(v.PRO_CODE); return; }
			v.__q = picks[i]; v.__p = parseFloat(prices[i]); sel.push(v);
		});
		if (bad.length && mode === 'grid') {
			var $pi = $vars.find('.jm-gpr').addClass('jm-bad'); $vars.find('.jm-vq-msg').remove();
			$('<div class="jm-vq-msg" role="alert">ادخل السعر</div>').insertAfter($pi.parent());
			try { $pi.parent()[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
			setTimeout(function () { try { $pi.trigger('focus'); } catch (e) {} }, 350);
			return;
		}
		if (bad.length) {
			var $first = null;
			$vars.find('.jm-vq-r').each(function (k) {
				var $x = $(this); $x.find('.jm-vq-msg').remove();
				if (picks[k] > 0 && !(parseFloat(prices[k]) > 0)) {
					$x.find('.jm-vpr').addClass('jm-bad');
					$('<div class="jm-vq-msg" role="alert">ادخل السعر</div>').appendTo($x);
					if (!$first) $first = $x;
				}
			});
			if ($first) {
				try { $first[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { $first[0].scrollIntoView(); }
				setTimeout(function () { try { $first.find('.jm-vpr').trigger('focus'); } catch (e) {} }, 350);
			}
			return;
		}
		if (!sel.length) { try { Toast_fire(['w', 'اكتب كمية لباركود واحد على الأقل']); } catch (e) {} return; }
		var n = jmAddRows(cur.PRO_NAME, sel); added += n;
		// الرجوع لاختيار منتج تاني (النافذة تفضل مفتوحة)
		cur = null; picks = {}; prices = {}; renderVars(); renderList();
		$ov.find('.jm-pv-bd').scrollTop(0);
		$ov.find('.jm-pv-cl').text('تم (' + added + ' مضاف)').addClass('jm-pv-done');
		try { Toast_fire(['s', 'تمت إضافة ' + n + ' صنف — اختر منتجًا آخر أو اضغط تم']); } catch (e) {}
	});
	$('body').addClass('jm-pv-open').append($ov);
	$list.append($('<li class="jm-ps-empty"></li>').text('جاري تحميل المنتجات...'));
	(demoList ? function (cb) { cb(demoList); } : jmLoadProducts)(function (arr) {
		all = arr; var seen = {};
		arr.forEach(function (p) { if (p.CAT_NAME && !seen[p.CAT_NAME]) { seen[p.CAT_NAME] = 1; $cat.append($('<option></option>').val(p.CAT_NAME).text(p.CAT_NAME)); } });
		renderList();
	});
}
$(document).on('click', '#jmPickBtn', function (e) { e.preventDefault(); jmOpenProductSheet(); });

