<?php
include_once(__dir__.'/../../configDateTimeFN.php');
include_once(ABSPATH.'/inc/controller/BackEnd/finance_BE.php');
include_once(ABSPATH.'/inc/controller/BackEnd/purchases_BE.php');
include_once(ABSPATH.'/inc/Databases/DBSchema.php');
include_once(ABSPATH.'/inc/Databases/DataProcessor.php');
include_once(ABSPATH.'/inc/Databases/TableInserterDAO.php');
include_once(ABSPATH.'/inc/Databases/TableUpdaterDAO.php');
include_once(ABSPATH.'/inc/Databases/TableDeleterDAO.php');
include_once(ABSPATH.'/inc/Classes/InventoryManager.php');


class inventory_BE {
	private $dtz;
	private $conn;
	private $DBTables;
	private $DBInsert;
	private $DBupdate;
	private $DBdelete;
	private $finance;
	private $purchase;
	
	private $InventoryManager;
	private static $ordersTbl 		= 'orders';
	private static $cusOrderTbl 	= 'custody_orders';
	private static $cusProductTbl 	= 'custody_product';
	private static $oStatuseTbl 	= 'order_statuse';
	private static $orderProduct 	= 'order_product';
	private static $productCodes 	= 'product_codes';
	private static $products 		= 'products';
	private static $proCodeJoinOpt 	= 'product_code_join_option';
	private static $productOption 	= 'product_option';
	private static $productOptiGrou = 'product_option_group';
	private static $oTypeTbl 		= 'ORDER_TYPE';
	private static $usersTbl 		= 'USERS';
	
	public $rq_parm;
	public $delivery_id;
	public $comment;
	public function __construct ($db) {
		$this->conn 	= $db;
		$this->DPro 	= new DataProcessor();
		$this->DBTables = DBSchema::getInstance();
		$this->DBInsert = new TableInserter($db);
		$this->DBupdate = new TableUpdater($db);
		$this->DBdelete = new TableDeleter($db);
		$this->dtz 		= new configDateTime();
		$this->InventoryManager = new InventoryManager($db);
		
		$this->finance  = new finance_BE($db);
		$this->purchase = new purchases_BE($db);
		    
	}
	private function get_inventory_id($branch_id) {
		$query = 'SELECT STO_ID FROM STORES WHERE STTY_ID=2 AND BRANCH_ID = :branchid ';
		$stStoreid = $this->conn->prepare($query);
		$stStoreid->execute([':branchid' => $branch_id]);
		$result = $stStoreid->fetch(PDO::FETCH_ASSOC);
		return $result['STO_ID'];

	}
	
	function refreshStoreCountingLock(int $storeId): void {
		$this->InventoryManager->refreshStoreCountingLock( $storeId, $_SESSION['counting_token'] );
	}
	
	function unlockStoreAfterCounting(int $storeId): void {
		$this->InventoryManager->unlockStoreAfterCounting($storeId,$_SESSION['counting_token']);
	}
	
	/*public function inventoryMovement ($productArray, $reference, $Partner, $Movement_type, $store_id_dest = null) {
		        
		
		$branch_id 	 	= $_SESSION["BRANCH_ID"];
		$store_id 	 	= self::get_inventory_id($branch_id);
		$user_action 	= $_SESSION["USER_ID"];
		$Partner 	 	= htmlspecialchars(strip_tags(trim($Partner)));
		$reference   	= htmlspecialchars(strip_tags(trim($reference)));
		$response 		= false;
		$IPMT 			= array();
		$resetinvent 	= null ;
		$movStr 		= '';
		$Movement_type 	= strtolower($Movement_type);
		
		if ($Movement_type && count($productArray)>0) {
			/*
			'RECEIVING',
			'SHIPPING',
			'SALES',
			'TRANSFER',
			'SETTLEMENT',
			'REFUND',
			'RETURN_SHIPP',
			'RETURN_SALES',
			'REFUNDPURCHISES'
			*
			
			switch (true) {
				case ($Movement_type === 'receiving') :
					
					$IPMT = array(
						array(
							'type'=>'IN',
							'fromsto'=>$store_id,
							'tosto'=>null
							)
						);
					$movStr = 'استلام المنتجات اوامر الشراء من المورد';
					break;
				case ($Movement_type === 'refund_purchises') :
					
					$IPMT = array(
						
						array(
							'type'=>'out',
							'fromsto'=>$store_id_dest,
							'tosto'=>null
							)
						);
					$movStr = 'صرف مرتجعات اوامر الشراء للمورد';
					break;
				case ($Movement_type === 'refund') :
					$IPMT = array(
						array(
							'type'=>'IN',
							'fromsto'=>$store_id,
							'tosto'=>null
							)
						);
					$movStr = ' استرداد منتجات امر البيع من المندوب';
					break;
				case ($Movement_type === 'return_shipp') :
					
					$IPMT = array(
						array(
							'type'=>'IN',
							'fromsto'=>$store_id,
							'tosto'=>null
							)
						);
					$movStr = ' إستلام المنتجات المرفوضه بأمر البيع من المندوب';
					break;
				case ($Movement_type === 'return_sales') :
					$IPMT = array(
						array(
							'type'=>'IN',
							'fromsto'=>$store_id,
							'tosto'=>null
							)
						);
					$movStr = 'استلام مرتجعات بعد البيع ';
					break;
				case ($Movement_type === 'shipping') :
					$IPMT = array(
						array(
							'type'=>'OUT',
							'fromsto'=>$store_id,
							'tosto'=>null
							)
						);
					$movStr = ' صرف منتجات امر البيع للمندوب';
					break;
				case ($Movement_type === 'sales') :
					$IPMT = array(
						array(
							'type'=>'IN',
							'fromsto'=>$store_id,
							'tosto'=>null
							)
						);
					$movStr = 'صرف منتجات امر البيع المباشر';
					break;
				case ($Movement_type === 'transfer' && $store_id_dest) :
					$IPMT = array(
						array(
							'type'=>'OUT',
							'fromsto'=>$store_id,
							'tosto'=>$store_id_dest
							),
						array(
							'type'=>'in',
							'fromsto'=>$store_id_dest,
							'tosto'=>$store_id
							)
					);
					$movStr = 'تحويل داخلى';
					break;
				case ($Movement_type === 'settlement') :
					$IPMT = array(
						array(
							'type'=>'IN',
							'fromsto'=>$store_id_dest,
							'tosto'=>null
					));
					$resetinvent = 'reset';
					$movStr = 'تسويه مخزنية';
					break;
			}
			
			if (!$resetinvent && count($IPMT)) {
				
				foreach ($IPMT as $value) {
					
					$query2 = "INSERT INTO inventory_movement(
							IM_MOVE_TYPE, 
							IM_USER, 
							IM_BRANCH, 
							STO_ID, 
							STO_DEST, 
							REFERENCE, 
							IM_DETAILS, 
							IM_APPROVAL_DISBURSED, 
							IM_APPROVAL_RECEIVED
							) VALUES (
												:typemove,
												:userid,
												:branchid,
												:stoid,
												:stdest,
												:reference,
												:details,
												1,
												1
											)";
					$details = [$movStr,$Partner,$reference];
					$stInvMov = $this->conn->prepare($query2);
					$stInvMov->bindValue(':typemove', strtoupper($Movement_type), PDO::PARAM_STR);
					$stInvMov->bindValue(':userid', 	$user_action, 		PDO::PARAM_INT);
					$stInvMov->bindValue(':branchid',   $branch_id, 		PDO::PARAM_INT);
					$stInvMov->bindValue(':stoid',  	$value['fromsto'], 	PDO::PARAM_INT);
					$stInvMov->bindValue(':stdest', 	$value['tosto'],    PDO::PARAM_INT);
					$stInvMov->bindValue(':reference', 	$reference,    		PDO::PARAM_INT);
					$stInvMov->bindValue(':details', json_encode($details), PDO::PARAM_INT);
					if ($stInvMov->execute()) {
						$imid = (int) $this->conn->lastInsertId();
						//==========insert inventory_product_movement==========

						// تهيئة المتغيرات
						$errinsert = 0;
						$batchSize = 50;
						
						// استعلام مسبق لجلب كميات المخزون لكل منتج من المخزن المحدد
						$storeQuantities = [];
						foreach ($productArray as $product) {
						    $code = $product['PRO_CODE'];
						
						    // جلب الكمية من جدول المخزن
						    $qtyStmt = $this->conn->prepare('SELECT STO_QTY FROM stores_product WHERE STO_ID = :sto_id AND PRO_CODE = :code');
						    $qtyStmt->bindValue(':sto_id', $value['fromsto'], PDO::PARAM_INT);
						    $qtyStmt->bindValue(':code', $code);
						    $qtyStmt->execute();
						    
						    $result = $qtyStmt->fetch(PDO::FETCH_ASSOC);
						    $storeQuantities[$code] = $result ? $result['STO_QTY'] : 0; // في حالة عدم وجود المنتج نعتبر الكمية صفر
						}
						
						// تجهيز استعلام الإدخال
						$query3 = 'INSERT INTO `inventory_product_movement` (`IM_ID`, `IPM_TYPE_MOV`, `IPM_CODE`, `IPM_STO_QTY`, `IPM_QTY`) VALUES ';
						
						// تقسيم البيانات إلى دفعات كل 50 منتج
						for ($i = 0; $i < count($productArray); $i += $batchSize) {
						    $placeholders = [];
						    $bindValues = [];
						
						    for ($j = $i; $j < $i + $batchSize && $j < count($productArray); $j++) {
						        $product = $productArray[$j];
						        $code = $product['PRO_CODE'];
						        $quantity = $product['QTY'];
						        $sto_qty = $storeQuantities[$code];
						
						        // لكل صف يتم تكوين مجموعة placeholders (?, ?, ?, ?, ?)
						        $placeholders[] = '(?, ?, ?, ?, ?)';
						
						        // جمع القيم بالترتيب
						        array_push($bindValues, $imid, $value['type'], $code, $sto_qty, $quantity);
						    }
						
						    // دمج الـ placeholders وتنفيذ الاستعلام
						    $fullQuery = $query3 . implode(', ', $placeholders);
						    $stmt = $this->conn->prepare($fullQuery);
						    $stmt->execute($bindValues);
						
						    // التحقق من نجاح الإدخال
						    if (!$stmt->rowCount()) {
						        $errinsert++;
						    }
						}
						
						$query3 = 'INSERT INTO `inventory_product_movement` (`IM_ID`, `ORDER_ID`, `IPM_CODE`, `IPM_TYPE_MOV`, `IPM_QTY`, `IPM_STO_QTY`) ';
						$errinsert = 0;
						// تحويل البيانات إلى جمل استعلام MySQL لكل 50 عنصر
						for ($i = 0; $i < count($productArray); $i += 50) {
							$valueArr = array();
							// حلقة لإضافة العناصر ضمن حدود 50 عنصر
							for ($j = $i; $j < $i + 50 && $j < count($productArray); $j++) {
								$code = $productArray[$j]['PRO_CODE'];
								$quantity = $productArray[$j]['QTY'];
								$subquery = 'SELECT STO_QTY FROM stores_product WHERE STO_ID = '.$value['fromsto'].'  AND PRO_CODE = '.$code;
								$valueArr[] = "(".implode(',',array($imid, $reference,"'".$code."'","'".$value['type']."'","'".$quantity."'","(".$subquery.")")) .")";
							}
							
							$valuequery = ' VALUES '.implode(',', $valueArr).';';
							
							$stInvPMov = $this->conn->prepare($query3 . $valuequery);
							
							$stInvPMov->execute();
							if (!$stInvPMov->rowCount()) {
								$errinsert++;
							}
						}
						if ($errinsert == 0) {
						
							$query1 = "UPDATE 
							               stores_product STP 
							            LEFT JOIN (
											SELECT IM.STO_ID,
											 IPM.IPM_CODE,
											 Sum(CASE
											    WHEN IPM.IPM_TYPE_MOV = 'IN'  THEN IPM.IPM_QTY
											    WHEN IPM.IPM_TYPE_MOV = 'OUT' THEN-IPM.IPM_QTY
											    ELSE 0
											   END) AS TQTY
											FROM  inventory_product_movement AS IPM
											 LEFT JOIN inventory_movement AS IM ON IPM.IM_ID = IM.IM_ID
											 LEFT JOIN stores_product AS SP ON IM.STO_ID = SP.STO_ID AND SP.PRO_CODE = IPM.IPM_CODE
											WHERE IPM.CREATE_AT > SP.LAST_UPDATE
											GROUP BY IM.STO_ID,
											 IPM.IPM_CODE) AS VSP ON STP.STO_ID = VSP.STO_ID AND STP.PRO_CODE = VSP.IPM_CODE
										
										SET STP.STO_QTY = STP.STO_QTY + VSP.TQTY,
										 STP.LAST_UPDATE = NOW(6)
										WHERE  VSP.STO_ID IS NOT NULL AND VSP.IPM_CODE IS NOT NULL";
							$stmt1 = $this->conn->prepare($query1);
							
							if ($stmt1->execute() && $stmt1->rowCount() && $errinsert === 0) {
								$queryUpMovPro = "UPDATE inventory_product_movement 
											    SET IS_PROCESSED = TRUE 
											    WHERE IS_PROCESSED = FALSE";
								$stmtx2 = $this->conn->prepare($queryUpMovPro);
								if ($stmt1->execute() && $stmt1->rowCount() && $errinsert === 0) {
									$response = true;
								}
							}
						}
					}
				}
			} else {
				foreach ($IPMT as $value) {
				
				//'RECEIVING','SHIPPING','SALES','TRANSFER','SETTLEMENT','REFUND','RETURN_SHIPP','RETURN_SALES'
				
					$query2 = "INSERT INTO `inventory_movement`(`IM_MOVE_TYPE`, `IM_USER`, `IM_BRANCH`, `STO_ID`, `STO_DEST`, `IM_DETAILS`, `IM_APPROVAL_DISBURSED`, `IM_APPROVAL_RECEIVED`) VALUES
											(
												:typemove,
												:userid,
												:branchid,
												:stoid,
												:stdest,
												:details,
												1,
												1
											)";
					$Movement_type = 'SETTLEMENT' ;
					$details = [$movStr.$Partner,	$reference];
					$stInvMov = $this->conn->prepare($query2);
					$stInvMov->bindValue(':typemove', strtoupper($Movement_type), PDO::PARAM_STR);
					$stInvMov->bindValue(':userid', 	$user_action, 		PDO::PARAM_INT);
					$stInvMov->bindValue(':branchid',   $branch_id, 		PDO::PARAM_INT);
					$stInvMov->bindValue(':stoid',  	$value['fromsto'], 	PDO::PARAM_INT);
					$stInvMov->bindValue(':stdest', 	$value['tosto'],    PDO::PARAM_INT);
					$stInvMov->bindValue(':details', json_encode($details), PDO::PARAM_INT);
					if ($stInvMov->execute()) {
						$imid = (int) $this->conn->lastInsertId();
						//==========insert inventory_product_movement==========
						$query3 = 'INSERT INTO `inventory_product_movement` (`IM_ID`, IPM_TYPE_MOV,`IPM_CODE`,`IPM_STO_QTY`,`IPM_QTY`) ';
						$errinsert = 0;
						// تحويل البيانات إلى جمل استعلام MySQL لكل 50 عنصر
						for ($i = 0; $i < count($productArray); $i += 50) {
							$valueArr = array();
							// حلقة لإضافة العناصر ضمن حدود 50 عنصر
							for ($j = $i; $j < $i + 50 && $j < count($productArray); $j++) {
								$typemoverest = 'IN';
								$code = $productArray[$j]['PRO_CODE'];
								$quantity = $productArray[$j]['QTY'];
								if($quantity < 0 ){
									$typemoverest = 'OUT';
									$quantity = abs($quantity);
								}
								$subquery = 'SELECT STO_QTY FROM stores_product WHERE STO_ID = '.$value['fromsto'].'  AND PRO_CODE = '.$code;
								$valueArr[] = "(".implode(',',array($imid,"'".$typemoverest."'","'".$code."'","(".$subquery.")","'".$quantity."'")) .")";
							}
							
							$valuequery = ' VALUES '.implode(',', $valueArr).';';
							$stInvPMov = $this->conn->prepare($query3 . $valuequery);
							$stInvPMov->execute();
							if (!$stInvPMov->rowCount()) {
								$errinsert++;
							}
						}
						if ($errinsert == 0) {
							
							$query1 = "UPDATE stores_product STP LEFT JOIN (
											SELECT IM.STO_ID,
											 IPM.IPM_CODE,
											 Sum(CASE
											    WHEN IPM.IPM_TYPE_MOV = 'IN'  THEN IPM.IPM_QTY
											    WHEN IPM.IPM_TYPE_MOV = 'OUT' THEN-IPM.IPM_QTY
											    ELSE 0
											   END) AS TQTY
											FROM  inventory_product_movement AS IPM
											 LEFT JOIN inventory_movement AS IM ON IPM.IM_ID = IM.IM_ID
											 LEFT JOIN stores_product AS SP ON IM.STO_ID = SP.STO_ID AND SP.PRO_CODE = IPM.IPM_CODE
											WHERE IPM.CREATE_AT > SP.LAST_UPDATE
											GROUP BY IM.STO_ID,
											 IPM.IPM_CODE) AS VSP ON STP.STO_ID = VSP.STO_ID AND STP.PRO_CODE = VSP.IPM_CODE
										SET STP.STO_QTY = STP.STO_QTY + VSP.TQTY,
										 STP.LAST_UPDATE = NOW(6)
										WHERE  VSP.STO_ID IS NOT NULL AND VSP.IPM_CODE IS NOT NULL";
							$stmt1 = $this->conn->prepare($query1);
							if ($stmt1->execute() && $stmt1->rowCount() && $errinsert ===0) {
								$response = true;
							}
						}
					}
				}
			}
		}
	
		return $response;
	}*/

	public function AddStock($supplierId, $reference, $comment, $products , $receivedProduct = true,$storeId = null) {
		
		$branch_id 	 = $_SESSION["BRANCH_ID"];
		$userActionId =  $_SESSION["USER_ID"];
		$store_id 	 = !$storeId ? $this->get_inventory_id($branch_id) : $storeId;
	    $startpoint = 'spSTAR1001';
	    $totalPrice = 0;
	    foreach ($products as $pro) {
	    	$totalPrice += ($pro['PURCHASE_UNIT_PRICE'] * $pro['QTY']);
	    }
		try {
		    $this->conn->beginTransaction();
		    		
		    $this->conn->exec("SET innodb_lock_wait_timeout = 0");
		    		
		    if ($totalPrice === 0) {
		        throw new Exception("لا يمكن حفظ أمر الشراء بدون سعر الشراء.");
		    }
		
		    $resA = $this->purchase->addPurchaseOrder($supplierId, $reference, $totalPrice, 0, 'DEFERRED', $comment, $products, true);
		    if (!$resA) {
		        throw new Exception("لم يتم تأكيد حفظ أمر الشراء.");
		    }
		    $this->InventoryManager->processInventory('receiving', [$resA], $userActionId, $branch_id, null, $store_id);
		    // قيد الأستاذ: مدين المخزون / دائن المورد
		    include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
		    (new AccountingEvents($this->conn))->supplierReceipt((int)$resA, (int)$supplierId, (int)$store_id, (float)$totalPrice);
			//processPurchaseOrder('receiving', $resA, $userActionId, $branch_id, );     
		    		
		    $this->conn->commit();
		    return array('success', 'نجح', 'تم الحفظ بنجاح', []);
		        
		} catch (PDOException $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ أثناء تنفيذ عملية الحفظ: ' . $e->getMessage(), []);
		} catch (Exception $e) {
		    if ($this->conn->inTransaction()){
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []);
		}
	}
	
	public function returnPurchisesFormStock($stoid ,$supplierId, $reference, $comment, $products , $deliveryProduct = true) {
		
		$store_id 	 = $stoid;
		$branchId    = $_SESSION['BRANCH_ID'];
		$userActionId=$_SESSION['USER_ID'];
	    $startpoint = 'spSTAR1001';
	    $totalPrice = 0;
	    foreach ($products as $pro) {
	    	
	    	$totalPrice += ($pro['PURCHASE_UNIT_PRICE'] * $pro['QTY']);
	    }
		try {
		    $this->conn->beginTransaction();
		    //$finance  = new finance_BE($this->conn);
		    //$purchase = new purchases_BE($this->conn);
		
		    $this->conn->exec("SET innodb_lock_wait_timeout = 0");
		    $this->conn->exec("SAVEPOINT $startpoint");
		
		    if ($totalPrice === 0) {
		        throw new Exception("لا يمكن حفظ أمر الشراء بدون سعر الشراء.");
		    }
		
		    $placeholders = implode(',', array_fill(0, count($products), '?'));
		    $stmtStopUpdate = $this->conn->prepare("SELECT * FROM stores_product WHERE STO_QTY = ? AND PRO_CODE IN ($placeholders) FOR UPDATE;");
		    $params = array_merge([$store_id], array_column($products, 'PRO_CODE'));
		    $stmtStopUpdate->execute($params);
		
		    $resA = $this->purchase->returnPurchaseOrder($supplierId, $reference, $totalPrice, 0, 'DEFERRED', '', $products, $returnOrderID = true);
		    
		    if (!$resA) throw new Exception("لم يتم تأكيد حفظ  مرتجع أمر الشراء.");
			//$resB1 = $this->finance->addSupplierCredit($this->conn,$supplierId, $resA, $totalPrice);
		    //if (!$resB1)  throw new Exception("حدث خطاء اثناء تحديث ارصدة المورد.");
		    $resB2 = $this->finance->Add_invoice($resA, 'PURCHASES', $totalPrice, 0, 0, 0);
		    if (!$resB2)  throw new Exception("لم يتم تأكيد حفظ فاتورة الشراء.");
		    
		
		    //$resC = $finance->Add_transaction($resB, 'SUPPLIER', $supplierId, $totalPrice, 1, 10, 'deferred', $comment);
		     
		    //if($deliveryProduct)  $this->inventoryMovement($products, $resA, $supplierId, 'refundpurchises',$store_id):true;
		   	if($deliveryProduct)  $this->InventoryManager->processInventory('refundpurchises', [$resA], $userActionId, $branchId, null, $store_id);
		   	if($deliveryProduct) {
		   		// قيد الأستاذ: مدين المورد / دائن المخزون
		   		include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
		   		(new AccountingEvents($this->conn))->supplierReturn((int)$resA, (int)$supplierId, (int)$store_id, (float)$totalPrice);
		   	}
		   	
		    if ($resB2) {
		        $this->conn->commit();
		        return array('success', 'نجح', 'تم الحفظ بنجاح', []);
		    } else {
		        if ($this->conn->inTransaction()) {
		            $this->conn->exec("ROLLBACK TO SAVEPOINT $startpoint");
		        }
		        throw new Exception("لم ننجح في حفظ الحركة المخزنية.");
		    }
		} catch (PDOException $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ أثناء تنفيذ عملية الحفظ: ' . $e->getMessage(), []);
		} catch (Exception $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []);
		}
	}
		
	/**
	 * المنتجات المتاحة للمرتجع لمورد معيّن: من واقع المستلم منه (أوامر الشراء) ناقص ما سبق إرجاعه،
	 * بحيث لا تتخطى الكمية رصيد المنتج الفعلي في المخزن المختار.
	 * @return array [PRO_CODE => ['received','returned','remaining','stock','max']]
	 */
	public function supplierReturnable($supplierId, $stoId) {
		$supplierId = (int)$supplierId; $stoId = (int)$stoId;
		if ($supplierId <= 0 || $stoId <= 0) { return []; }
		$st = $this->conn->prepare("
			SELECT pp.PRO_CODE,
				SUM(pp.QTY_SUPPLIED) AS RECEIVED,
				SUM(COALESCE(r.RET,0)) AS RETURNED,
				SUM(GREATEST(pp.QTY_SUPPLIED - COALESCE(r.RET,0), 0)) AS REMAINING
			FROM purchases_orders po
			JOIN purchases_products pp ON pp.ORDER_ID = po.ORDER_ID
			LEFT JOIN (
				SELECT pro.REFERANC AS ORDER_ID, prp.PRO_CODE, SUM(prp.QTY_RETURN) AS RET
				FROM purchases_return_orders pro
				JOIN purchases_return_products prp ON prp.ORDER_ID = pro.ORDER_ID
				GROUP BY pro.REFERANC, prp.PRO_CODE
			) r ON r.ORDER_ID = pp.ORDER_ID AND r.PRO_CODE = pp.PRO_CODE
			WHERE po.SUPPLIER_ID = ? AND pp.QTY_SUPPLIED > 0
			GROUP BY pp.PRO_CODE
			HAVING REMAINING > 0
		");
		$st->execute([$supplierId]);
		$rows = $st->fetchAll(PDO::FETCH_ASSOC);
		if (!$rows) { return []; }
		$codes = array_column($rows, 'PRO_CODE');
		$ph = implode(',', array_fill(0, count($codes), '?'));
		$sq = $this->conn->prepare("SELECT PRO_CODE, STO_QTY FROM stores_product WHERE STO_ID = ? AND PRO_CODE IN ($ph)");
		$sq->execute(array_merge([$stoId], $codes));
		$stock = [];
		foreach ($sq->fetchAll(PDO::FETCH_ASSOC) as $x) { $stock[$x['PRO_CODE']] = (float)$x['STO_QTY']; }
		// آخر سعر شراء (من أحدث أمر شراء لسه فيه كمية قابلة للإرجاع) كسعر مقترح
		$pq = $this->conn->prepare("
			SELECT pp.PRO_CODE, pp.PURCHASE_UNIT_PRICE
			FROM purchases_orders po
			JOIN purchases_products pp ON pp.ORDER_ID = po.ORDER_ID
			LEFT JOIN (
				SELECT pro.REFERANC AS ORDER_ID, prp.PRO_CODE, SUM(prp.QTY_RETURN) AS RET
				FROM purchases_return_orders pro
				JOIN purchases_return_products prp ON prp.ORDER_ID = pro.ORDER_ID
				GROUP BY pro.REFERANC, prp.PRO_CODE
			) r ON r.ORDER_ID = pp.ORDER_ID AND r.PRO_CODE = pp.PRO_CODE
			WHERE po.SUPPLIER_ID = ? AND pp.PRO_CODE IN ($ph) AND pp.QTY_SUPPLIED - COALESCE(r.RET,0) > 0
			ORDER BY po.CREATE_AT DESC, po.ORDER_ID DESC
		");
		$pq->execute(array_merge([$supplierId], $codes));
		$price = [];
		foreach ($pq->fetchAll(PDO::FETCH_ASSOC) as $x) { if (!isset($price[$x['PRO_CODE']])) { $price[$x['PRO_CODE']] = (float)$x['PURCHASE_UNIT_PRICE']; } }
		$out = [];
		foreach ($rows as $r) {
			$c = $r['PRO_CODE'];
			$have = $stock[$c] ?? 0;
			$rem = (float)$r['REMAINING'];
			$max = floor(min($rem, $have));
			if ($max <= 0) { continue; }
			$out[$c] = ['received' => (float)$r['RECEIVED'], 'returned' => (float)$r['RETURNED'], 'remaining' => $rem, 'stock' => $have, 'max' => $max, 'price' => $price[$c] ?? 0];
		}
		return $out;
	}

	/**
	 * صرف مرتجع لمورد (إذن واحد على مستوى المورد).
	 * الكمية تُخصم من أوامر شراء المورد الأحدث أولاً، وكل أمر مصدر ينشأ له مرتجعه بنفس سعر شرائه،
	 * فتبقى التسويات والقيود كما هي في صرف مرتجع أمر الشراء.
	 */
	public function supplierReturnSave($stoId, $supplierId, $comment, $products) {
		$stoId = (int)$stoId; $supplierId = (int)$supplierId;
		$branchId = $_SESSION['BRANCH_ID']; $userActionId = $_SESSION['USER_ID'];
		try {
			if ($stoId <= 0) { throw new Exception("المخزن غير محدد."); }
			if ($supplierId <= 0) { throw new Exception("اختر المورد أولاً."); }
			if (!is_array($products) || !$products) { throw new Exception("لا توجد منتجات في الإذن."); }
			$want = []; $manualPrice = [];
			foreach ($products as $p) {
				$code = trim((string)($p['PRO_CODE'] ?? '')); $q = (float)($p['QTY'] ?? 0);
				if ($code === '' || $q <= 0 || floor($q) != $q) { throw new Exception("كمية غير صحيحة للمنتج $code."); }
				$want[$code] = ($want[$code] ?? 0) + $q;
				// سعر يحدده المستخدم (اختياري): لو غير موجود يُحاسب كل جزء بسعر أمر الشراء المصدر
				if (isset($p['PRICE']) && $p['PRICE'] !== '') {
					$pr = (float)$p['PRICE'];
					if ($pr <= 0) { throw new Exception("سعر المرتجع للمنتج $code غير صحيح."); }
					$manualPrice[$code] = round($pr, 2);
				}
			}
			$this->conn->beginTransaction();
			$this->conn->exec("SET innodb_lock_wait_timeout = 5");
			// قفل أوامر المورد لمنع مرتجعين متزامنين على نفس الكميات
			$lk = $this->conn->prepare("SELECT ORDER_ID FROM purchases_orders WHERE SUPPLIER_ID = ? FOR UPDATE");
			$lk->execute([$supplierId]);
			$codes = array_keys($want);
			$ph = implode(',', array_fill(0, count($codes), '?'));
			$sk = $this->conn->prepare("SELECT PRO_CODE, STO_QTY FROM stores_product WHERE STO_ID = ? AND PRO_CODE IN ($ph) FOR UPDATE");
			$sk->execute(array_merge([$stoId], $codes));
			$stock = [];
			foreach ($sk->fetchAll(PDO::FETCH_ASSOC) as $x) { $stock[$x['PRO_CODE']] = (float)$x['STO_QTY']; }

			$st = $this->conn->prepare("
				SELECT pp.ORDER_ID, pp.PRO_CODE, pp.PURCHASE_UNIT_PRICE, pp.QTY_SUPPLIED, COALESCE(r.RET,0) AS RET
				FROM purchases_orders po
				JOIN purchases_products pp ON pp.ORDER_ID = po.ORDER_ID
				LEFT JOIN (
					SELECT pro.REFERANC AS ORDER_ID, prp.PRO_CODE, SUM(prp.QTY_RETURN) AS RET
					FROM purchases_return_orders pro
					JOIN purchases_return_products prp ON prp.ORDER_ID = pro.ORDER_ID
					GROUP BY pro.REFERANC, prp.PRO_CODE
				) r ON r.ORDER_ID = pp.ORDER_ID AND r.PRO_CODE = pp.PRO_CODE
				WHERE po.SUPPLIER_ID = ? AND pp.PRO_CODE IN ($ph) AND pp.QTY_SUPPLIED > 0
				ORDER BY po.CREATE_AT DESC, po.ORDER_ID DESC
			");
			$st->execute(array_merge([$supplierId], $codes));
			$lines = $st->fetchAll(PDO::FETCH_ASSOC);

			$byOrder = []; // ORDER_ID => [products]
			foreach ($want as $code => $need) {
				if ($need > ($stock[$code] ?? 0)) { throw new Exception("الكمية المطلوبة للمنتج $code ($need) أكبر من المتاح في المخزن (" . ($stock[$code] ?? 0) . ")."); }
				$left = $need;
				foreach ($lines as $ln) {
					if ($ln['PRO_CODE'] !== $code || $left <= 0) { continue; }
					$rem = (float)$ln['QTY_SUPPLIED'] - (float)$ln['RET'];
					if ($rem <= 0) { continue; }
					$take = min($rem, $left);
					$byOrder[(int)$ln['ORDER_ID']][] = [
						'PRO_CODE' => $code, 'PURCHASE_UNIT_PRICE' => isset($manualPrice[$code]) ? $manualPrice[$code] : (float)$ln['PURCHASE_UNIT_PRICE'],
						'QTY_SUPPLIED' => (float)$ln['QTY_SUPPLIED'], 'QTY_RETURN' => $take, 'QTY' => $take
					];
					$left -= $take;
				}
				if ($left > 0) { throw new Exception("الكمية المطلوبة للمنتج $code أكبر من المستلم من هذا المورد ناقص ما سبق إرجاعه."); }
			}

			include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
			$acc = new AccountingEvents($this->conn);
			$note = trim((string)$comment) !== '' ? trim((string)$comment) : 'مرتجع للمورد';
			$grand = 0.0; $docs = 0; $srcOrders = [];
			foreach ($byOrder as $orderId => $prods) {
				$total = 0.0;
				foreach ($prods as $pr) { $total += $pr['PURCHASE_UNIT_PRICE'] * $pr['QTY']; }
				$total = round($total, 2);
				if ($total <= 0) { throw new Exception("لا يمكن حفظ المرتجع: سعر الشراء صفر في أمر الشراء رقم $orderId."); }
				$retId = $this->purchase->returnPurchaseOrder($supplierId, $orderId, $total, 0, 'DEFERRED', $note, $prods, true);
				if (!$retId) { throw new Exception("لم يتم تأكيد حفظ مرتجع أمر الشراء رقم $orderId."); }
				if (!$this->finance->Add_invoice($retId, 'PURCHASES', $total, 0, 0, 0)) { throw new Exception("لم يتم تأكيد حفظ فاتورة المرتجع."); }
				$this->InventoryManager->processInventory('refundpurchises', [$retId], $userActionId, $branchId, null, $stoId);
				$acc->supplierReturn((int)$retId, $supplierId, $stoId, (float)$total);
				$grand += $total; $docs++; $srcOrders[] = $orderId;
			}
			$this->conn->commit();
			return ['success', 'تم الحفظ', 'تم صرف المرتجع للمورد بقيمة ' . number_format($grand, 2) . ' (على أمر/أوامر الشراء رقم: ' . implode('، ', $srcOrders) . ')', []];
		} catch (PDOException $e) {
			if ($this->conn->inTransaction()) { $this->conn->rollBack(); }
			return ['error', 'خطأ', 'حدث خطأ أثناء تنفيذ عملية الحفظ: ' . $e->getMessage(), []];
		} catch (Exception $e) {
			if ($this->conn->inTransaction()) { $this->conn->rollBack(); }
			return ['error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []];
		}
	}

	public function SuppliedStock($orderid, $note, $supplierId, $products) {
		
		$branch_id 	 = $_SESSION["BRANCH_ID"];
	    $userActionId = $_SESSION["USER_ID"];
	    $startpoint = 'spSTAR1001';
	    $totalPrice = 0;
	  
		try {
		    $this->conn->beginTransaction();
		    $this->conn->exec("SET innodb_lock_wait_timeout = 0");
		    
			$store_id 	 = self::get_inventory_id($branch_id);

		    $resC = $this->purchase->updatePurchaseOrder($orderid,$note,$products, $self=false);
		    if (!$resC['result']) {
		        throw new Exception("لم يتم تأكيد حفظ أمر الشراء.");
		    }

			$this->InventoryManager->processInventory('partialreceipt', [$orderid], $userActionId, $branch_id, null, $store_id , null, $products);
			// قيد الأستاذ: مدين المخزون / دائن المورد بقيمة الكميات المستلمة
			include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
			(new AccountingEvents($this->conn))->purchasePartialReceipt((int)$orderid, $products, (int)$store_id);
			
		    if ($resC) {
		        $this->conn->commit();

		        return array('success', 'نجح', 'تم الحفظ بنجاح', []);
		    } else {
		        //if ($this->conn->inTransaction()) {
		            $this->conn->exec("ROLLBACK TO SAVEPOINT $startpoint");
		        //}
		        throw new Exception("لم يتم تنفيذ الاجراء .. حدث خطاء غير معروف.");
		    }
	 
		} catch (PDOException $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ أثناء تنفيذ عملية الحفظ: ' . $e->getMessage(), []);
		} catch (Exception $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []);
		}
	}
	
	public function addScrap($stoId, $note, $products) {
		try {
			$note = trim((string)$note);
			if ($note === '') { throw new Exception("سبب الهالك مطلوب."); }
			if (!is_array($products) || !$products) { throw new Exception("لا توجد منتجات في الإذن."); }
			$stoId = (int)$stoId;
			if ($stoId <= 0) { throw new Exception("المخزن غير محدد."); }

			$this->conn->beginTransaction();
			$this->InventoryManager->imdetails = 'صرف هالك: ' . $note;
			$response = $this->InventoryManager->processInventory(
				'scrap', 			    // نوع الحركة
				[0], 					// لا توجد أوامر مرتبطة
				$_SESSION['USER_ID'], 	// المستخدم المنفذ
				$_SESSION['BRANCH_ID'], // الفرع
				null, 					// معرف فريد (تلقائي)
				$stoId, 				// مخزن الصرف
				null, 					// لا مخزن مستلم
				$products 				// المنتجات [PRO_CODE, QTY]
			);
			if(!$response){
				throw new Exception("لم يتم تنفيذ الاجراء .. حدث خطاء غير معروف.");
			}
			$imId = (int)$this->InventoryManager->lastImId;

			// قيد الهالك: مدين خسائر الهالك / دائن المخزون بتكلفة الأصناف
			$cost = 0.0;
			$cq = $this->conn->prepare("SELECT CODE_COST_PRICE FROM product_codes WHERE PRO_CODE = ?");
			$qtyByCode = [];
			foreach ($products as $p) { $qtyByCode[$p['PRO_CODE']] = ($qtyByCode[$p['PRO_CODE']] ?? 0) + (int)$p['QTY']; }
			foreach ($qtyByCode as $code => $qty) {
				$cq->execute([$code]);
				$unit = (float)$cq->fetchColumn();
				if ($unit <= 0) { throw new Exception("لا يمكن تسجيل الهالك: المنتج $code بلا سعر تكلفة. حدّد تكلفته أولاً."); }
				$cost += round($unit * $qty, 2);
			}
			include_once(ABSPATH.'/inc/Classes/Accounting/AccountingEvents.php');
			(new AccountingEvents($this->conn))->inventoryScrap($imId, $stoId, (int)$_SESSION['BRANCH_ID'], $cost, $note);

			$this->conn->commit();
			return ['success','تم الحفظ','تم حفظ إذن صرف الهالك بنجاح (القيمة بالتكلفة: ' . number_format($cost, 2) . ')'];
			
		} catch (PDOException $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ أثناء تنفيذ عملية الحفظ: ' . $e->getMessage(), []);
		} catch (Exception $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []);
		}
	}
	
	/*public function inventoryReconciliationList_old (){
		// تعريف الجدول والحقول
		$tableName = $this->DBTables->getTableName('purchases_orders_view');
		$fieldsName = $this->DBTables->getTableFieldsName('purchases_orders_view');
		$fieldsType = $this->DBTables->getFieldsType('purchases_orders_view');
		$selectedFields = implode(", ", $fieldsName);

		// استعلامات SQL الأساسية
		$query = "SELECT * FROM $tableName";
		$queryCount = "SELECT COUNT(*) AS TROW FROM $tableName ";

		// معالجة WHERE و ORDER BY و LIMIT
		$whereClause = $this->PurchaseData_Where($request, $fieldsName, $where, true);
		$totalWhereClause = $this->PurchaseData_Where($request, $fieldsName, $where, false);
		$orderBy = $this->PurchaseData_orderby($request);
		$limit = $this->PurchaseData_limit($request);

		// تنفيذ استعلام البيانات
		$this->pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);
		$stmt = $this->pdo->prepare($query . $whereClause['where'] . $orderBy . $limit);
		$stmt->execute($whereClause['params']);
		$records = $this->DPro->fetchDataTypeDetection($stmt, $fieldsName, $fieldsType);
		$stmt->closeCursor();

		// تنفيذ استعلام العدد الإجمالي
		$stmtTotal = $this->pdo->prepare($queryCount . $totalWhereClause['where']);
		$stmtTotal->execute($totalWhereClause['params']);
		$totalRows = $stmtTotal->fetch(PDO::FETCH_ASSOC);
		$stmtTotal->closeCursor();

		// تجهيز البيانات للعرض
		return [
			"draw" => intval(isset($_POST["draw"]) ? $_POST["draw"]  : 0),
			"iTotalRecords" => count($records),
			"iTotalDisplayRecords" => 1,
			//intval($totalRows["TROW"] ?? 0),
			"data" => $records ?: []
		];
	}*/
	
	public function inventoryReconciliationList ($stoId,$catId,$proId){
		$isTransaction = false;
		try {
			if (!$this->conn->inTransaction()) {
			    $this->conn->beginTransaction();
			    $isTransaction = true;
			}
		//	$this->conn->exec("SET innodb_lock_wait_timeout = 5");
		    if (!isset($stoId) || empty($stoId) || $stoId <= 0) {
		        throw new Exception("معرّف المخزون غير صالح.");
		    }
		    
		    $token = $this->InventoryManager->lockStoreForCounting($stoId);
			$_SESSION['counting_token'] = $token;
			
			// تعريف الجدول والحقول
			$tblproducts = $this->DBTables->getTableName('products');
			$tblproduct_category = $this->DBTables->getTableName('product_category');
			$tblproduct_codes = $this->DBTables->getTableName('product_codes');
			$tblproduct_options_view = $this->DBTables->getTableName('product_options_view');
			$tblstores_product = $this->DBTables->getTableName('stores_product');
			$tblstores = $this->DBTables->getTableName('stores');
			
			$fieldsNamePR = $this->DBTables->getTableFieldsName('products');
			$fieldsTypePR = $this->DBTables->getFieldsType('products');
			$fieldsNamePCAT = $this->DBTables->getTableFieldsName('product_category');
			$fieldsTypePCAT = $this->DBTables->getFieldsType('product_category');
			$fieldsNamePC = $this->DBTables->getTableFieldsName('product_codes');
			$fieldsTypePC = $this->DBTables->getFieldsType('product_codes');
			$fieldsNamePOV = $this->DBTables->getTableFieldsName('product_options_view');
			$fieldsTypePOV = $this->DBTables->getFieldsType('product_options_view');
			$fieldsNameSP = $this->DBTables->getTableFieldsName('stores_product');
			$fieldsTypeSP = $this->DBTables->getFieldsType('stores_product');
			$fieldsNameST = $this->DBTables->getTableFieldsName('stores');
			$fieldsTypeST = $this->DBTables->getFieldsType('stores');

			// استعلامات SQL الأساسية
			$query="SELECT SP.".$fieldsNameSP['STO_ID'].",
					 ST.".$fieldsNameST['STO_NAME'].",
					 PCAT.".$fieldsNamePCAT['CAT_ID'].",
					 PCAT.".$fieldsNamePCAT['CAT_NAME'].",
					 PC.".$fieldsNamePC['PRO_CODE'].",
					 PR.".$fieldsNamePR['PRO_NAME'].",
					 POV.".$fieldsNamePOV['OPT_JSON'].",
					 SP.".$fieldsNameSP['STO_QTY'].",
					 '' AS SETQTY
					FROM  ".$tblproducts." AS PR
					 LEFT JOIN ".$tblproduct_category." AS PCAT
					 ON PR.".$fieldsNamePR['CAT_ID']." = PCAT.".$fieldsNamePCAT['CAT_ID']."
					 LEFT JOIN ".$tblproduct_codes." AS PC
					 ON PR.".$fieldsNamePR['PRO_ID']." = PC.".$fieldsNamePC['PRODUCT_ID']."
					 LEFT JOIN ".$tblproduct_options_view." AS POV
					 ON PC.".$fieldsNamePC['PRO_CODE']." = POV.".$fieldsNamePOV['PRO_CODE']."
					 LEFT JOIN ".$tblstores_product." AS SP
					 ON PC.".$fieldsNamePC['PRO_CODE']." = SP.".$fieldsNameSP['PRO_CODE']."
					 LEFT JOIN ".$tblstores." AS ST
					 ON SP.".$fieldsNameSP['STO_ID']." = ST.".$fieldsNameST['STO_ID'];
			
			$queryCount = "SELECT COUNT(".$fieldsNameSP['STO_ID'].") AS TROW FROM ($query) AS TBL ";
			
			$where = [];
			//====================== Global Search ==========================
			        
			// معالجة WHERE و ORDER BY و LIMIT
			if (is_array($catId) && count($catId) > 0) {
		        $where[] = 'PCAT.'.$fieldsNamePCAT['CAT_ID']. ' IN ('.implode(',',$catId).')';
		    }
		    if (is_array($proId) && count($proId) > 0) {
		        $where[] = 'PR.'.$fieldsNamePR['PRO_ID']. ' IN ('.implode(',',$proId).')';
		    }
		    
		    if (isset($stoId) && !empty($stoId) &&  $stoId > 0) {
		        
		        $where[] = 'SP.'.$fieldsNameSP['STO_ID']. ' = '.$stoId;
		    }
		    if(count($where) > 0){
		    	$query = $query.' WHERE '.implode(' AND ', $where);
		    }else{
		    	throw new Exception("يجب اختيار منتج او فئة واحده على الاقل.");
		    }

			// تنفيذ استعلام البيانات
			$this->conn->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);
			$stmt = $this->conn->prepare($query. ' ORDER BY PR.'.$fieldsNamePR['PRO_ID']);
			$stmt->execute();
			$rows = [];
			while ($record = $stmt->fetch(PDO::FETCH_ASSOC)) { 
				$row = $record;
				$rows[] = $row;
			}
			
			$stmt->closeCursor();
			$this->conn->commit();
			return $rows;
		} catch (PDOException $e) { // التقاط أخطاء PDO
		    if ($this->conn->inTransaction() && $isTransaction) {
			    $this->conn->rollBack();
			}
		    return "خطأ في قاعدة البيانات: " . $e->getMessage();
		} catch (Exception $e) {
		    if ($this->conn->inTransaction() && $isTransaction) {
			    $this->conn->rollBack();
			}
		    return "خطأ: " . $e->getMessage();
		}
	}
	
	public function setStockAudit($ProData,$stoid){
		try{
			$this->conn->beginTransaction();
			$this->conn->exec("SET innodb_lock_wait_timeout = 0");
			$response = $this->InventoryManager->processInventory(
				'SETTLEMENT', 			// @param string $type نوع الحركة (sales, shipping, receiving, ...)
				[0], 					// @param array $ordersIds مصفوفة IDs للأوامر المرتبطة بالحركة
				$_SESSION['USER_ID'], 	// @param int $userActionId معرف المستخدم المنفذ
				$_SESSION['BRANCH_ID'], // @param int $branchId معرف الفرع
				null, 					// @param string|null $uniqueId معرف فريد للحركة (auto generate إذا فارغ)
				$stoid, 				// @param int|null $fromStoreId مخزن الصرف/الإستلام
				null, 					// @param int|null $toStoreId مخزن التحويل (للحركة Transfer)
				$ProData 				// @param array $productArray مصفوفة المنتجات (لـ partialreceipt أو settlement)
			);
			
			if($response){
				$this->conn->commit();
				return ['success','تم الحفظ','تم حفظ محضر الجرد بنجاح'];
			}else{
				$this->conn->rollBack();
				return ['error','خطاء','حدث خطاء غير معروف'];
			}
			//$this->InventoryManager->unlockStoreAfterCounting($stoid);
		} catch (Exception $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []);
		}
		
	}
	
	public function setInTransfer ($ProData,$stoid,$tostoId){
		try{
			$this->conn->beginTransaction();
			$this->conn->exec("SET innodb_lock_wait_timeout = 0");
			$this->InventoryManager->imdetails = $this->comment;
			$response = $this->InventoryManager->processInventory('transfer', [0], $_SESSION['USER_ID'], $_SESSION['BRANCH_ID'], null, $stoid, $tostoId, $ProData);
			if($response){
				$this->conn->commit();
				return ['success','تم الحفظ','تم حفظ اذن التحويل بنجاح'];
			}else{
				return ['error','خطاء','حدث خطاء غير معروف'];
			}
		} catch (Exception $e) {
		    if ($this->conn->inTransaction()) {
		        $this->conn->rollBack();
		    }
		    return array('error', 'خطأ', 'حدث خطأ: ' . $e->getMessage(), []);
		}
		
	}
	
	private function acquireGlobalInventoryLock(): bool {
	    $startTime = microtime(true);
	    $attempts = 0;
	    
	    while (true) {
	        $attempts++;
	        
	        try {
	            $stmt = $this->conn->prepare("SELECT GET_LOCK('global_inventory_lock', 0) as locked");
	            $stmt->execute();
	            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
	            
	            if (!empty($rows) && $rows[0]['locked'] == 1) {
	                $waitTime = round(microtime(true) - $startTime, 2);
	                $this->logManager->info("🔒 تم تأقف المخزون العام بعد {$attempts} محاولة في {$waitTime} ثانية");
	                return true;
	            }
	        } catch (Exception $e) {
	            $this->logManager->error("❌ خطأ في تأقف المخزون العام: " . $e->getMessage());
	        }
	        
	        if ((microtime(true) - $startTime) >= 5) { // 5 ثواني timeout
	            $this->logManager->warning("⏰ انتهى وقت انتظار تأقف المخزون العام بعد {$attempts} محاولة");
	            return false;
	        }
	        
	        usleep(100000); // انتظر 100ms
	    }
	}
	
	private function releaseGlobalInventoryLock(): void {
	    try {
	        $stmt = $this->conn->prepare("SELECT RELEASE_LOCK('global_inventory_lock') as released");
	        $stmt->execute();
	        $this->logManager->info("🔓 تم تحرير تأقف المخزون العام");
	    } catch (Exception $e) {
	        $this->logManager->error("❌ فشل تحرير تأقف المخزون العام: " . $e->getMessage());
	    }
	}
}

?>