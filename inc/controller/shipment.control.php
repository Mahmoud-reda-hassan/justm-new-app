<?php
//ob_start("ob_gzhandler");
 session_start();
/*
 * DataTables example server-side processing script.
 *
 * Please note that this script is intentionally extremely simple to show how
 * server-side processing can be implemented, and probably shouldn't be used as
 * the basis for a large complex system. It is suitable for simple use cases as
 * for learning.
 *
 * See https://datatables.net/usage/server-side for full details on the server-
 * side processing requirements of DataTables.
 *
 * @license MIT - https://datatables.net/license_mit
 */
 
/* * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *
 * Easy set variables
 */
include_once(__dir__.'/../../config.php');
include_once(ABSPATH.'/inc/Databases/dbconn.php');
include_once(ABSPATH.'/inc/controller/BackEnd/shipment_BE.php');
include_once(ABSPATH.'/inc/Classes/ShippingCompanyReceipt.php');
include_once(ABSPATH.'/inc/Classes/secure/TrafficGuard.php');


$DBconn        	= new dbconn();
$db            	= $DBconn->getConnection(DB_HOST,DB_PORT,DB_USER,DB_PASSWORD,DB_NAME,DB_CHARSET);

$trafficGuard = new TrafficGuard($db);
$trafficContext = $trafficGuard->check(
    $_SESSION['USER_ID'] ?? null
);
if (!$trafficContext['allowed']) {

    http_response_code(429);

    header(
        'Content-Type: application/json; charset=utf-8'
    );

    header(
        'Retry-After: ' .
        $trafficContext['retry_after']
    );


    echo json_encode(
        [
            'success' => false,

            'error' =>
                $trafficContext['reason'],

            'message' =>
                'Too Many Requests',

            'retry_after' =>
                $trafficContext['retry_after']
        ],
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

$shipment_tbl 	= new shipment_BE($db);
$DirectSale 	= new DirectSale_BE ($db);
$RetrnSale 		= new RetrnSale_BE ($db);
$http_RQM = $_SERVER['REQUEST_METHOD'];

function ResponseData($data){
	global $trafficGuard, $trafficContext;
	$acceptEncoding = $_SERVER['HTTP_ACCEPT_ENCODING'] ?? '';
	$encoding 		=false; 
	//http_response_code(200);
	header('Content-Type: application/json');
	
	if (strpos($acceptEncoding, 'br') !== false && function_exists('brotli_compress')) {
		header('Content-Encoding: br');
		echo brotli_compress(json_encode($data, JSON_UNESCAPED_UNICODE), 9, BROTLI_GENERIC);
	}else if($encoding){
		header('Content-Encoding: gzip');
		echo gzencode(json_encode($data, JSON_UNESCAPED_UNICODE), 9);
	}else{
		echo json_encode($data, JSON_UNESCAPED_UNICODE);
	}
	$statusCode = http_response_code();
	$trafficGuard->finish(
	    $trafficContext,
	    $statusCode
	);
	
	$db = null;
	unset($order_tbl,$db,$http_RQM,$DBconn);
	
	exit();
				
};
/*===================================================
** $Database Shipment_tbl table 
**====================================================*/
    if($http_RQM == 'POST'){
    	if(isset($_POST['CONTROL'])){
	    	header("Content-type:text");
	    	switch ($_POST['CONTROL']) {
	    		case 'shipmentOut':
	    			
	    			$shipment_tbl->orderobj      = $_POST['order_id'];
					$shipment_tbl->shiping_date  = $_POST['shipDate']; 
					$shipment_tbl->delivery_id   = $_POST['shipUser'];
					$shipment_tbl->delivery_name = $_POST['shipUName'];
					$shipment_tbl->last_update   = $_POST['lastUpdate'];
					$shipment_tbl->branch_id     = $_SESSION["BRANCH_ID"];
			        $shipment_tbl->user_action   = $_SESSION["USER_ID"];
			        $shipment_tbl->user_group    = $_SESSION["USER_GRUOP_NAME"];
					//session_write_close();
					ResponseData($shipment_tbl->regEmployeeCustody());
					//$db = null;
					//unset($shipment_tbl,$db,$http_RQM,$_POST,$DBconn);
					break;
	//&&&&&&&&&&&&&&&&&&&&
				case 'shipmentRef':
					$shipment_tbl->orderobj    = $_POST['order_id'];
					$shipment_tbl->order_id    = $_POST['order_id'];
					$shipment_tbl->branch_id   = $_SESSION["BRANCH_ID"];
					$shipment_tbl->user_action = $_SESSION["USER_ID"];
					$shipment_tbl->last_update   = $_POST['lastUpdate'];
					$shipment_tbl->user_group  = $_SESSION["USER_GRUOP_NAME"];
					//session_write_close();
					ResponseData($shipment_tbl->refEmployeeCustody($_POST['type']));
					break;
	//&&&&&&&&&&&&&&&&&&&&
				case 'approvedShip':
					$shipment_tbl->orderobj    = array( $_POST['odata']['oid'] => $_POST['odata']);
					$shipment_tbl->delivery_id = $_POST["delivery_id"];
					$shipment_tbl->last_update = $_POST['lastUpdate'];
					$shipment_tbl->branch_id   = $_SESSION["BRANCH_ID"];
					$shipment_tbl->user_action = $_SESSION["USER_ID"];
					$shipment_tbl->user_group  = $_SESSION["USER_GRUOP_NAME"];
					//session_write_close();
					// مندوب مربوط بشركة شحن: منع الاستلام المزدوج وتطبيق سياسة الشركة (إذن واحد / دفعات)
					try {
						$scRcpt = new ShippingCompanyReceipt($db);
						$scCo = $scRcpt->companyOfCourier((int)$shipment_tbl->delivery_id);
						if ($scCo && $scCo['receiving_policy'] === 'SINGLE') {
							ResponseData(array('warning', 'تنبيه', 'شركة «' . $scCo['name'] . '» تسلّم مرتجعاتها بإذن واحد: استخدم زر "استلام كل مرتجعات الشركة" في أعلى الشاشة.'));
						}
						$scRcpt->validate((int)$shipment_tbl->delivery_id, array_map('intval', array_keys($shipment_tbl->orderobj)));
					} catch (Exception $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					ResponseData($shipment_tbl->ShipmentRefund());
					break;

				case 'courierReceiveAll':
				case 'companyReceiveAll':
					// استلام كل مرتجعات شركة الشحن المعلّقة بإذن واحد (حسب سياسة الشركة)
					$scUs = isset($_SESSION['USER_SCRIPT']) ? @unserialize($_SESSION['USER_SCRIPT']) : null;
					if (!is_array($scUs) || (($scUs['Admin']['OrdersCustody']['ShipmentApproved'] ?? '') !== 'true')) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية لتنفيذ هذا الاجراء', []));
					}
					try {
						$scRcpt = new ShippingCompanyReceipt($db);
						$scCo = $scRcpt->companyOfCourier((int)($_POST['delivery_id'] ?? 0));
						if (!$scCo && $_POST['CONTROL'] === 'companyReceiveAll') { throw new Exception('المندوب المختار ليس مربوطًا بشركة شحن.'); }
						$pend = $scRcpt->pendingReturns((int)$_POST['delivery_id']);
						if (!$pend) { throw new Exception('لا توجد مرتجعات معلّقة على هذا المندوب.'); }
						$ids = array_map(fn($p) => (int)$p['order_id'], $pend);
						$scRcpt->validate((int)$_POST['delivery_id'], $ids, true); // لا قيود للمندوب العادي
					} catch (Exception $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					$shipment_tbl->orderobj    = array_fill_keys($ids, []);
					$shipment_tbl->delivery_id = (int)$_POST['delivery_id'];
					$shipment_tbl->last_update = $db->query("SELECT NOW(6)")->fetchColumn();
					$shipment_tbl->branch_id   = $_SESSION["BRANCH_ID"];
					$shipment_tbl->user_action = $_SESSION["USER_ID"];
					$shipment_tbl->user_group  = $_SESSION["USER_GRUOP_NAME"];
					ResponseData($shipment_tbl->ShipmentRefund());
					break;

				case 'shipDelivery':
					
					$shipment_tbl->orderobj       = $_POST['order_id'];
					$shipment_tbl->branch_id      = $_SESSION["BRANCH_ID"];
					$shipment_tbl->user_action    = $_SESSION["USER_ID"];
					$shipment_tbl->user_group     = $_SESSION["USER_GRUOP_NAME"];
					session_write_close();
					ResponseData($shipment_tbl->ShipmentDelivery());
					break;

				case 'shipDelivered':
					/*
		    			return {
	                        CONTROL: "shipDelivered",
	                        odata: result.value.odata,
	                        oshipp: {
	                            oapp: result.value.oapp,
	                            orej: result.value.orej,
	                            reapp: result.value.reapp,
	                            ptype: result.value.utype
	                        },
	                        exchange: result.value.exchange,
	                        ShipApproved: false,
	                        urlControl: Go
	                    };
                    */

					if($_POST['oshipp']['ptype'] != 1 && $_POST['oshipp']['ptype'] != 3) ResponseData(array('error', 'خطاء', 'ليس لديك صلاحية لتنفيذ هذا الاجراء', []));
					if($_POST['oshipp']['ptype'] != 1 && ($_POST['ShipApproved'] == 'true')) ResponseData(array('error', 'خطاء', 'ليس لديك صلاحية لتنفيذ هذا الاجراء', []));
					$shipment_tbl->RefundShipping = $_POST['RefundShipping'];
					$shipment_tbl->orderobj       = $_POST['odata'];
					$shipment_tbl->urlControl     = $_POST['urlControl'];
					$shipment_tbl->ShipApproved   = $_POST['ShipApproved'];
					$shipment_tbl->shipmentobj    = $_POST['oshipp'];
					$shipment_tbl->ShipExchange   = $_POST['exchange'];
					$shipment_tbl->delivery_id    = isset($_POST['deliveryid']) && $_POST['deliveryid'] > 0 ? $_POST['deliveryid'] : $_SESSION["USER_ID"];
					$shipment_tbl->branch_id      = $_SESSION["BRANCH_ID"];
					$shipment_tbl->user_action    = $_SESSION["USER_ID"];
					$shipment_tbl->user_group     = $_POST['oshipp']['ptype'] == 1 ? $_SESSION["USER_GRUOP_NAME"] : 'موظف الشحن';
					//session_write_close();
					ResponseData($shipment_tbl->ShipmentDelivery('confirm'));
					break;
				case 'returnedOrderSales':
					/*
		    			return {
	                        CONTROL: "shipDelivered",
	                        odata: result.value.odata,
	                        oshipp: {
	                            oapp: result.value.oapp,
	                            orej: result.value.orej,
	                            reapp: result.value.reapp,
	                            ptype: result.value.utype
	                        },
	                        exchange: result.value.exchange,
	                        ShipApproved: false,
	                        urlControl: Go
	                    };
                    */
                    
                    if($_POST['oshipp']['ptype'] != 1 && $_POST['oshipp']['ptype'] != 3) ResponseData(array('error', 'خطاء', 'ليس لديك صلاحية لتنفيذ هذا الاجراء', []));
					//if($_POST['oshipp']['ptype'] == 1 && (!isset($_POST['deliveryid']) || !$_POST['deliveryid']<=0)) ResponseData(array('error', 'خطاء', 'بيانات المندوب غير متوفرة', []));
					if($_POST['oshipp']['ptype'] != 1 && ($_POST['ShipApproved'] == 'true')) ResponseData(array('error', 'خطاء', 'ليس لديك صلاحية لتنفيذ هذا الاجراء', []));
				
					
					$RetrnSale->urlControl    = $_POST['urlControl'];
					$RetrnSale->ShipApproved  = $_POST['ShipApproved'];
					$RetrnSale->shipmentobj   = $_POST['oshipp'];
					$RetrnSale->ShipExchange  = $_POST['exchange'];
					$RetrnSale->delivery_id   = isset($_POST['deliveryid']) && $_POST['deliveryid'] > 0 ? $_POST['deliveryid'] : $_SESSION["USER_ID"];
					$RetrnSale->branch_id     = $_SESSION["BRANCH_ID"];
					$RetrnSale->user_action   = $_SESSION["USER_ID"];
					$RetrnSale->user_group    = $_POST['oshipp']['ptype'] == 1 ? $_SESSION["USER_GRUOP_NAME"] : 'موظف الشحن';
					//session_write_close();
					ResponseData($RetrnSale->CustomerReturnOfProducts($_POST['odata'],'confirm'));
					break;
					
	    		case 'countProducts':
	    			$shipment_tbl->orderobj    = $_POST['order_id'];
	   				session_write_close();
	   				ResponseData($shipment_tbl->countProducts());
	    			break;
	    		case 'confirmDirectOrderSales':
			        $DirectSale->branch_id   = $_SESSION["BRANCH_ID"];
			        $DirectSale->user_action = $_SESSION["USER_ID"];
			        $DirectSale->user_group  = $_SESSION["USER_GRUOP_NAME"];
					$DirectSale->last_update = $_POST['olup'];
					//session_write_close();
					ResponseData($DirectSale->confirmOrderSales($_POST['oid']));
	    			break;	
				case 'reopenCourierOrder':
					// رد أمر شحن مندوب للمخزن للتعديل (مجموعات معتمدة أو صلاحية CourierReopen/reopen)
					try {
						include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
						$reopen = new CourierReopen($db);
						$reopen->reopen(
							(int)($_POST['order_id'] ?? 0),
							(int)$_SESSION["USER_ID"],
							(int)$_SESSION["BRANCH_ID"],
							(string)($_SESSION["USER_GRUOP_NAME"] ?? ''),
							(string)($_POST['reason'] ?? '')
						);
						ResponseData(array('success', 'ناجح', 'تم رد الأمر للمخزن للتعديل', []));
					} catch (Exception $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage()));
					}
					break;
				case 'listCourierReopen':
					// قائمة شاشة "رد أوامر المندوب للمخزن" (للمصرّح لهم فقط)
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::canView((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					$reopen = new CourierReopen($db);
					ResponseData(array('success', 'ناجح', '', $reopen->listReopenable()));
					break;
				case 'listBackfillOrders':
					// أوامر مندوب أُقفلت ماليًا قبل تشغيل الأستاذ (للمصرّح لهم فقط)
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					// نفس مصدر الملخص تمامًا، حتى تتطابق القائمة مع الأعداد
					include_once(ABSPATH.'/inc/Classes/Accounting/LegacyMigration.php');
					ResponseData(array('success', 'ناجح', '', (new LegacyMigration($db))->closedOrdersDetailed()));
					break;
				case 'backfillCourierOrder':
					// ترحيل أمر مُقفل قديم إلى الأستاذ بأرقام النظام القديم
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
						$db->beginTransaction();
						$bfAcc = new AccountingEvents($db);
						$blockMissingCost = defined('COURIER_BLOCK_ON_MISSING_COST') ? (bool)COURIER_BLOCK_ON_MISSING_COST : true;
						$bfRes = $bfAcc->backfillClosedCourierOrder((int)($_POST['order_id'] ?? 0), $blockMissingCost);
						$db->commit();
						ResponseData(array('success', 'ناجح', 'تم ترحيل الأمر للأستاذ', $bfRes));
					} catch (Exception $e) {
						if ($db->inTransaction()) { $db->rollBack(); }
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'listOpeningBalances':
					// فروق أرصدة النظام القديم عن الأستاذ (للمصرّح لهم فقط)
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/Accounting/OpeningBalanceManager.php');
						$obm = new OpeningBalanceManager($db);
						ResponseData(array('success', 'ناجح', '', $obm->preview()));
					} catch (Exception $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'postOpeningBalance':
					// ترحيل قيد تسوية رصيد افتتاحي لطرف/مخزن
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/Accounting/OpeningBalanceManager.php');
						$db->beginTransaction();
						$obm = new OpeningBalanceManager($db);
						$entryId = $obm->post((string)($_POST['kind'] ?? ''), (int)($_POST['id'] ?? 0), (int)$_SESSION["BRANCH_ID"], (int)$_SESSION["USER_ID"]);
						$db->commit();
						ResponseData(array('success', 'ناجح', 'تم ترحيل التسوية', ['entry_id' => $entryId]));
					} catch (Exception $e) {
						if ($db->inTransaction()) { $db->rollBack(); }
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'listUnpostedReturns':
					// مرتجعات أوامر مُرحَّلة ولم يُرحَّل مرتجعها (أو رُحِّل جزء منه)
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					include_once(ABSPATH.'/inc/Classes/Accounting/LegacyMigration.php');
					ResponseData(array('success', 'ناجح', '', (new LegacyMigration($db))->unpostedReturnsDetailed()));
					break;
				case 'postReturnEntry':
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
						$db->beginTransaction();
						$urAcc = new AccountingEvents($db);
						$urId = $urAcc->courierSalesReturn((int)($_POST['order_id'] ?? 0));
						$db->commit();
						ResponseData(array('success', 'ناجح', $urId ? 'تم ترحيل قيد المرتجع' : 'لا يوجد فرق للترحيل', ['entry_id' => $urId]));
					} catch (Exception $e) {
						if ($db->inTransaction()) { $db->rollBack(); }
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'dbUpdateStatus':
				case 'dbUpdateRun':
					// تحديث قاعدة البيانات من الإعدادات: للمدير العام/المالك فقط
					if (!in_array(trim((string)($_SESSION["USER_GRUOP_NAME"] ?? '')), array('Administrator','Owner'), true)) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/DatabaseUpdater.php');
						$dbu = new DatabaseUpdater($db);
						if ($_POST['CONTROL'] === 'dbUpdateStatus') {
							ResponseData(array('success', 'ناجح', '', array('files' => $dbu->status(), 'checks' => array_merge($dbu->verify(), $dbu->verifySupport()))));
						}
						$dbuUser = (int)$_SESSION["USER_ID"];
						session_write_close();
						ResponseData(array('success', 'ناجح', 'تم تحديث قاعدة البيانات', $dbu->run((string)($_POST['file'] ?? ''), $dbuUser)));
					} catch (Throwable $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'storeSetupStatus':
				case 'storeSetupCreateUser':
				case 'storeSetupActivate':
				case 'storeSetupDeactivate':
					// شاشة تفعيل المتجر الإلكتروني: للمدير العام/المالك فقط
					if (!in_array(trim((string)($_SESSION["USER_GRUOP_NAME"] ?? '')), array('Administrator','Owner'), true)) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/StoreSetup.php');
						$ss = new StoreSetup($db);
						if (!StoreSetup::installed()) { ResponseData(array('error', 'خطأ', 'المتجر غير مثبّت على هذا السيرفر (مجلد store غير موجود).', [])); }
						switch ($_POST['CONTROL']) {
							case 'storeSetupStatus':
								$stt = $ss->status(); $stt['can_deactivate'] = (trim((string)($_SESSION["USER_GRUOP_NAME"] ?? '')) === 'Administrator');
								ResponseData(array('success', 'ناجح', '', $stt));
							case 'storeSetupCreateUser':
								$r = $ss->createUser((string)($_POST['first'] ?? ''), (string)($_POST['last'] ?? ''));
								ResponseData(array('success', 'ناجح', $r['reused'] ? 'مستخدم المتجر موجود بالفعل، وتم اختياره.' : 'تم إنشاء مستخدم المتجر.', $r));
							case 'storeSetupActivate':
								$r = $ss->activate((int)($_POST['user_id'] ?? 0), (string)($_POST['name'] ?? ''), (int)$_SESSION["USER_ID"]);
								ResponseData(array('success', 'ناجح', 'تم تفعيل المتجر.', $r));
							default:
								// إيقاف المتجر: للمجموعة Administrator فقط (مش Owner)
								if (trim((string)($_SESSION["USER_GRUOP_NAME"] ?? '')) !== 'Administrator') {
									ResponseData(array('error', 'خطأ', 'إيقاف المتجر متاح للمدير العام (Administrator) فقط.', []));
								}
								$ss->deactivate();
								ResponseData(array('success', 'ناجح', 'تم إيقاف المتجر.', []));
						}
					} catch (Throwable $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'legacySummary':
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/Accounting/LegacyMigration.php');
						ResponseData(array('success', 'ناجح', '', (new LegacyMigration($db))->summary()));
					} catch (Exception $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'legacyRunAll':
					// ترحيل النظام القديم كله دفعة واحدة (أوامر، مرتجعات، تسويات أرصدة)
					include_once(ABSPATH.'/inc/Classes/CourierReopen.php');
					if (!CourierReopen::isAllowedGroup((string)($_SESSION["USER_GRUOP_NAME"] ?? ''))) {
						ResponseData(array('error', 'خطأ', 'ليس لديك صلاحية.', []));
					}
					try {
						include_once(ABSPATH.'/inc/Classes/Accounting/LegacyMigration.php');
						$blockMissingCost = defined('COURIER_BLOCK_ON_MISSING_COST') ? (bool)COURIER_BLOCK_ON_MISSING_COST : true;
						$lmBranch = (int)$_SESSION["BRANCH_ID"]; $lmUser = (int)$_SESSION["USER_ID"];
						session_write_close(); // لا نحجز قفل الجلسة أثناء الترحيل حتى لا تتعطل الطلبات الأخرى
						$lmSkip = isset($_POST['skip']) && is_array($_POST['skip']) ? array_map('strval', $_POST['skip']) : [];
						$lmReport = (new LegacyMigration($db))->runAll($lmBranch, $lmUser, $blockMissingCost, 0, $lmSkip, 20,
							in_array(($_POST['phase'] ?? 'all'), array('orders','opening','all'), true) ? $_POST['phase'] : 'all',
							max(1, min(8, (int)($_POST['shards'] ?? 1))), max(0, (int)($_POST['shard'] ?? 0)));
						ResponseData(array('success', 'ناجح', 'اكتمل الترحيل', $lmReport));
					} catch (Throwable $e) {
						ResponseData(array('error', 'خطأ', $e->getMessage(), []));
					}
					break;
				case 'custodySettlement':
					$shipment_tbl->orderobj    = $_POST["orderobj"];
	    			$shipment_tbl->delivery_id = $_POST["delivery_id"];
	   				//session_write_close();
	   				ResponseData($shipment_tbl->custodySettlement());
	    			break;
	    		case 'addRejectionReason':
				    $reason = $_POST['reason'] ?? '';
				    ResponseData($shipment_tbl->addRejectionReason($reason));
				    break;
	    		default:
	    			session_write_close();
	    			ResponseData(array('error', 'Error', 'Your request is not available', []));
	    			break;
	    	}
	    	exit();
    	}else{
    		
    		ResponseData(array('error', 'Error', 'The parameters sent in your request are wrong.', []));
    		exit();
    	}
    
    	
    
    }else if($http_RQM == 'GET'){
    	if(isset($_GET['CONTROL'])){
	    	header("Content-type:text");
	    	switch ($_GET['CONTROL']) {
	    		case 'shipDelivery':
	    			$shipment_tbl->orderobj    = $_GET['order_id'];
			        $shipment_tbl->branch_id   = $_SESSION["BRANCH_ID"];
			        $shipment_tbl->user_action = $_SESSION["USER_ID"];
			        $shipment_tbl->user_group  = $_SESSION["USER_GRUOP_NAME"];
					session_write_close();
					ResponseData($shipment_tbl->ShipmentDelivery());
	    			//$db = null;
	    			//unset($shipment_tbl,$db,$http_RQM,$_POST,$DBconn);
	    			break;
				case 'DirectSaleDelivery':
					$order_id = $_GET['order_id'];
			        $DirectSale->branch_id   = $_SESSION["BRANCH_ID"];
			        $DirectSale->user_action = $_SESSION["USER_ID"];
			        $DirectSale->user_group  = $_SESSION["USER_GRUOP_NAME"];
					session_write_close();
					ResponseData($DirectSale->CustomerDeliveryOfProducts($order_id));
	    			break;
				case 'ReturnOfProducts':
					$order_id = $_GET['order_id'];
			        $RetrnSale->branch_id   = $_SESSION["BRANCH_ID"];
			        $RetrnSale->user_action = $_SESSION["USER_ID"];
			        $RetrnSale->user_group  = $_SESSION["USER_GRUOP_NAME"];
					session_write_close();
					ResponseData($RetrnSale->CustomerReturnOfProducts($order_id));
	    			break;
	    		case 'getRejectionReasons':
	    			ResponseData($shipment_tbl->getRejectionReasons());
	    			break;
	    		default:
	    			session_write_close();
	    			ResponseData(array(type=>'error', title=>'Error', message=>'Your request is not available'));
	    			//$db = null;
	    			//unset($shipment_tbl,$db,$http_RQM,$_POST,$DBconn);
	    			break;
	    	}
    	}else{
    		session_write_close();
    		ResponseData(array('error', 'Error', 'The parameters sent in your request are wrong.', []));
    		exit();
    	}
    	
    }else{
    	session_write_close();
    	ResponseData(array('error', 'Error', 'The request type is wrong', []));
    	exit();
    }
$DBconn->enableAutoLock();
$DBconn->disableAutoLock();
$DBconn->addProtectedTable('new_table');
?>