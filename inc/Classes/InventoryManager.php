<?php
/**
 * Class InventoryManager
 * ---------------------
 * مدير المخزون المركزي لجميع الحركات: صرف واستلام، مرتجعات، تسوية وتحويلات.
 * يدعم ربط كل حركة بالجدول الأصلي (Reference) ويسمح بتقارير دقيقة للمخزون.
 */
class InventoryManager {
    private $conn;
    private array $movType;
	public  $imdetails;
	public  $lastImId = 0;   // رقم آخر حركة مخزنية أنشأها صرف الهالك
    /**
     * InventoryManager constructor.
     * --------------------------------
     * تهيئة الكلاس وتحديد أنواع الحركات المدعومة.
     * @param PDO $conn اتصال قاعدة البيانات
     */
    public function __construct($conn) {
        $this->conn = $conn;

        // تعريف كل أنواع الحركات المخزنية مع نوعها IN/OUT ووصفها
        $this->movType = [
            'sales'             => ['type' => 'OUT', 'desc' => 'صرف منتجات امر البيع المباشر'],
            'shipping'          => ['type' => 'OUT', 'desc' => 'صرف منتجات امر البيع للمندوب'],
            'refund'            => ['type' => 'IN',  'desc' => 'استرداد منتجات امر البيع من المندوب'],
            'return_shipp'      => ['type' => 'IN',  'desc' => 'استلام المنتجات المرفوضة من المندوب'],
            'return_sales'      => ['type' => 'IN',  'desc' => 'استلام مرتجعات بعد البيع'],
            'receiving'         => ['type' => 'IN',  'desc' => 'استلام منتجات اوامر الشراء من المورد'],
            'refundpurchises'   => ['type' => 'OUT', 'desc' => 'صرف مرتجعات اوامر الشراء للمورد'],
            'partialreceipt'    => ['type' => 'IN',  'desc' => 'استلام جزئي من المورد', 'typemov' => 'receiving'],
            'transfer'          => ['type' => 'OUT', 'desc' => 'تحويل داخلي بين المخازن'],
            'settlement'        => ['type' => 'OUT', 'desc' => 'تسوية مخزنية'],
            'scrap' 			=> ['type' => 'OUT', 'desc' => 'صرف هالك مخزون']
        ];
    }

    /**
     * واجهة رئيسية موحدة لجميع حركات المخزون
     * -------------------------------------------------
     * كل الحركات تمر من هذه الدالة، وتقوم بتوجيهها للدوال المختصة:
     * - Sales / Shipping / Refund / Return → processSalesOrder
     * - Receiving / REFUNDPURCHISES → processPurchaseOrder
     * - PartialReceipt → processPurchasePartialReceipt
     * - Transfer → processTransfer
     * - Settlement → processInventoryCheck
     * ------------------------------------------
     * # أنواع الحركات المدعومة:
     * 
	 *   SALES           → صرف منتجات أمر البيع المباشر
	 *   SHIPPING        → صرف منتجات أمر البيع للمندوب  
	 *   REFUND          → استرداد منتجات أمر البيع من المندوب
	 *   RETURN_SHIPP    → استلام المنتجات المرفوضة من العميل
	 *   RETURN_SALES    → استلام مرتجعات بعد البيع من العميل
	 * 
	 *   TRANSFER        → تحويل مخزنى داخلى
	 *   SETTLEMENT      → تسوية مخزنيه
	 * 
	 *   RECEIVING       → استلام منتجات أمر الشراء من المورد
	 *   PARTIALRECEIPT  → استلام جزئى من طلب شراء من المورد
 	 *   REFUNDPURCHISES → صرف مرتجعات أمر الشراء إلى المورد
 	 * ------------------------------------------
     * @param string $type نوع الحركة (sales, shipping, receiving, ...)
     * @param array $ordersIds مصفوفة IDs للأوامر المرتبطة بالحركة
     * @param int $userActionId معرف المستخدم المنفذ
     * @param int $branchId معرف الفرع
     * @param string|null $uniqueId معرف فريد للحركة (auto generate إذا فارغ)
     * @param int|null $fromStoreId مخزن الصرف/الإستلام
     * @param int|null $toStoreId مخزن التحويل (للحركة Transfer)
     * @param array $productArray مصفوفة المنتجات (لـ partialreceipt أو settlement)
     * @return bool|int
     * @throws Exception
     */
    public function processInventory(string $type, array $ordersIds, int $userActionId, int $branchId, string $uniqueId = null, int $fromStoreId = null, int $toStoreId = null, array $productArray = []) {
        try {
            // التأكد من أن كل العمليات داخل Transaction
            if (!$this->conn->inTransaction()) {
                throw new Exception("⛔ يجب تنفيذ عمليات المخزون داخل Transaction.");
            }

            $type = strtolower($type);
            if(!isset($this->movType[$type])) {
                throw new Exception("نوع الحركة غير مدعوم: {$type}");
            }

            // تعيين المخزن الافتراضي إذا لم يتم تحديده
            $fromStoreId = $fromStoreId ?: $this->get_inventory_id($branchId);
            if(!$fromStoreId) throw new Exception("لم يتم التعرف على مخزن الحركة.");
            if(!$userActionId) throw new Exception("معرف منشئ الحركة مفقود.");
            if(!$branchId) throw new Exception("معرف الفرع مفقود.");
            if(!is_array($ordersIds) || count($ordersIds) === 0) throw new Exception("معرفات الأوامر غير صالحة.");

            $uniqueId = $uniqueId ?: uniqid('IM_', true);

            // الحصول على قفل عالمي لمنع التعارض مع حركات أخرى
            $this->acquireGlobalInventoryLock();

            // توجيه الحركة للدالة المختصة
            switch ($type) {
                case 'sales':
                case 'shipping':
                case 'refund':
                case 'return_shipp':
                case 'return_sales':
                    return $this->processSalesOrder($type, $ordersIds, $userActionId, $branchId, $fromStoreId, $uniqueId);
                
                case 'receiving':
                case 'refundpurchises':
                    return $this->processPurchaseOrder($type, $ordersIds, $userActionId, $branchId, $fromStoreId, $uniqueId);

                case 'partialreceipt':
                    return $this->processPurchasePartialReceipt($type, $productArray, $ordersIds, $userActionId, $branchId, $fromStoreId, $uniqueId);

                case 'transfer':
                    if(!$toStoreId) throw new Exception("مخزن الاستلام مطلوب لعملية التحويل");
                    return $this->processTransfer($productArray, $fromStoreId, $toStoreId, $userActionId, $branchId, $uniqueId);

                case 'settlement':
                    return $this->processInventoryCheck($type, $productArray, $userActionId, $branchId, $fromStoreId, $uniqueId);
				
				case 'scrap':
                    return $this->processScrap($productArray, $fromStoreId, $userActionId, $branchId, $uniqueId);
                    
                default:
                    throw new Exception("نوع العملية غير مدعوم: " . $type);
            }

        } catch (PDOException $e) {
            // تسجيل الخطأ في اللوج
            error_log("InventoryManager PDO Error: " . $e->getMessage());
            throw new Exception("خطأ في قاعدة البيانات أثناء معالجة المخزون".$e->getMessage());
        } catch (Exception $e) {
            error_log("InventoryManager Error: " . $e->getMessage());
            throw new Exception($e->getMessage());
        } finally {
            // فك القفل بعد الانتهاء
            $this->releaseGlobalInventoryLock();
        }
    }
	
	/**
	 * عكس استلام مرفوضات المندوب (RETURN_SHIPP) لأمر بيع عند رده للمخزن للتعديل.
	 * حركة مضادة (OUT) بنفس كميات الحركة الأصلية؛ لا يُحذف شيء من السجل.
	 * يعكس الصافي فقط (المستلم - ما سبق عكسه) فلا يتكرر العكس.
	 * @return int عدد أصناف المخزون المعدّلة (0 لو لا يوجد ما يُعكس)
	 * @throws Exception لو المخزون الحالي لا يكفي لعكس الاستلام
	 */
	public function reverseReturnShipp(int $orderId, int $userActionId, int $branchId, string $uniqueId = null): int {
	    if (!$this->conn->inTransaction()) {
	        throw new Exception("⛔ يجب تنفيذ عمليات المخزون داخل Transaction.");
	    }
	    if (!$userActionId || !$branchId) throw new Exception("بيانات منشئ الحركة أو الفرع مفقودة.");
	    $uniqueId = $uniqueId ?: uniqid('IM_', true);

	    try {
	        $this->acquireGlobalInventoryLock();

	        $stmt = $this->conn->prepare("
	            SELECT im.STO_ID, ipm.IPM_CODE,
	                   SUM(CASE WHEN im.IM_MOVE_TYPE = 'RETURN_SHIPP' THEN ipm.IPM_QTY ELSE -ipm.IPM_QTY END) AS NET_QTY
	            FROM inventory_product_movement ipm
	            INNER JOIN inventory_movement im ON im.IM_ID = ipm.IM_ID
	            WHERE im.REFERENCE = CAST(? AS CHAR) AND im.IM_MOVE_TYPE IN ('RETURN_SHIPP','REOPEN_RETURN_SHIPP')
	            GROUP BY im.STO_ID, ipm.IPM_CODE
	            HAVING NET_QTY > 0
	        ");
	        $stmt->execute([$orderId]);
	        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
	        if (!$rows) {
	            return 0;
	        }

	        $byStore = [];
	        foreach ($rows as $r) { $byStore[(int)$r['STO_ID']][] = $r; }

	        foreach ($byStore as $storeId => $items) {
	            $this->conn->prepare("
	                INSERT INTO inventory_movement
	                    (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, REFERENCE, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	                VALUES ('REOPEN_RETURN_SHIPP', ?, ?, ?, ?, ?, ?, 1, 1)
	            ")->execute([$userActionId, $branchId, $storeId, $orderId, $uniqueId, 'عكس استلام مرفوضات المندوب لرد الأمر للمخزن']);
	            $imId = (int)$this->conn->lastInsertId();

	            foreach ($items as $it) {
	                $cur = $this->getProductStock($storeId, $it['IPM_CODE']);
	                $qty = (float)$it['NET_QTY'];
	                if ($cur < $qty) {
	                    throw new Exception("لا يمكن عكس الاستلام: المخزون الحالي للصنف {$it['IPM_CODE']} أقل من الكمية المطلوب عكسها.");
	                }
	                $this->conn->prepare("
	                    INSERT INTO inventory_product_movement (IM_ID, ORDER_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY, CREATE_AT)
	                    VALUES (?, ?, 'OUT', ?, ?, ?, NOW(6))
	                ")->execute([$imId, $orderId, $it['IPM_CODE'], $cur - $qty, $qty]);
	            }
	        }

	        return $this->update_stores();
	    } finally {
	        $this->releaseGlobalInventoryLock();
	    }
	}

	/*
	 * قفل المخزن للجرد
	 * @throws Exception
	 */
	public function lockStoreForCounting(int $storeId): string {
	    $token = bin2hex(random_bytes(32));
	
	    $stmt = $this->conn->prepare("
	        UPDATE stores
	        SET
	            IS_COUNTING = 1,
	            COUNTING_TOKEN = ?,
	            COUNTING_EXPIRES = DATE_ADD(NOW(), INTERVAL 2 MINUTE)
	        WHERE STO_ID = ?
	          AND (
	                IS_COUNTING = 0
	                OR COUNTING_EXPIRES IS NULL
	                OR COUNTING_EXPIRES < NOW()
	          )
	    ");
	
	    $stmt->execute([$token, $storeId]);
	
	    if ($stmt->rowCount() == 0) {
	        throw new Exception("المخزن مستخدم حالياً بواسطة مستخدم آخر.");
	    }
	
	    return $token;
	}
	
	/*
	 * اعدة تعين قفل المخزن
	 * @throws Exception
	 */
	public function refreshStoreCountingLock(int $storeId, string $token): void {
	    $stmt = $this->conn->prepare("
	        UPDATE stores
	        SET COUNTING_EXPIRES = DATE_ADD(NOW(), INTERVAL 2 MINUTE)
	        WHERE STO_ID = ?
	          AND IS_COUNTING = 1
	          AND COUNTING_TOKEN = ?
	    ");
	
	    $stmt->execute([$storeId, $token]);
	
	    if ($stmt->rowCount() == 0) {
	        throw new Exception("تم فقدان قفل الجرد.");
	    }
	}
	
	/*
	 * فتح المخزن بعد انتهاء الجرد
	 * @throws Exception
	 */
	public function unlockStoreAfterCounting(int $storeId, string $token): void {
	    $stmt = $this->conn->prepare("
	        UPDATE stores
	        SET
	            IS_COUNTING = 0,
	            COUNTING_TOKEN = NULL,
	            COUNTING_EXPIRES = NULL
	        WHERE STO_ID = ?
	          AND COUNTING_TOKEN = ?
	    ");
	
	    $stmt->execute([$storeId, $token]);
	
	    if ($stmt->rowCount() == 0) {
	        throw new Exception("تعذر فك قفل المخزن.");
	    }
	}	
	/*****************************************************
	 * التحقق أن المخزن غير مقفل للجرد
	 *****************************************************/
	public function validateStoreNotCounting(int $storeId): void {
	    $stmt = $this->conn->prepare("
	        SELECT
	            IS_COUNTING,
	            COUNTING_EXPIRES
	        FROM stores
	        WHERE STO_ID = ?
	        LIMIT 1
	    ");
	
	    $stmt->execute([$storeId]);
	
	    $store = $stmt->fetch(PDO::FETCH_ASSOC);
	
	    if (!$store) {
	        throw new Exception("المخزن غير موجود.");
	    }
	
	    if (
	        (int)$store['IS_COUNTING'] == 1 &&
	        !empty($store['COUNTING_EXPIRES']) &&
	        strtotime($store['COUNTING_EXPIRES']) > time()
	    ) {
	        throw new Exception("لا يمكن تنفيذ الحركة،، الخزن تحت الجرد.");
	    }
	}
	
    /**
     * الحصول على قفل عالمي لمنع تعارض تحديث المخزون
     * @return bool
     * @throws Exception
     */
    private function acquireGlobalInventoryLock(): bool {
        $stmt = $this->conn->prepare("SELECT GET_LOCK('global_inventory_lock', 2) AS locked");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        if($result['locked'] == 1) return true;

        throw new Exception("⏳ المخزون قيد الاستخدام حاليًا. يرجى المحاولة بعد بضع ثوانٍ.");
    }

    /**
     * فك القفل العالمي للمخزون
     * @return void
     * @throws Exception
     */
    private function releaseGlobalInventoryLock(): void {
        $stmt = $this->conn->prepare("SELECT RELEASE_LOCK('global_inventory_lock') AS released");
        $stmt->execute();
    }

    /**
     * الحصول على المخزن الافتراضي للفرع
     * @param int $branch_id معرف الفرع
     * @return int|null معرف المخزن
     */
    private function get_inventory_id(int $branch_id): ?int {
        $stmt = $this->conn->prepare("SELECT STO_ID FROM STORES WHERE STTY_ID=2 AND BRANCH_ID=:branchid");
        $stmt->execute([':branchid' => $branch_id]);
        return $stmt->fetchColumn() ?: null;
    }
    
    /**
     * تحديث ارصدة المخزون بناء على حركة الشحن
     */
   	private function update_stores(){
		// 1️⃣ استدعاء الإجراء
		$stmt2 = $this->conn->prepare("CALL update_stores(@p_return)");
		$stmt2->execute();
		$stmt2->closeCursor(); // مهم جدًا
						
		// 2️⃣ قراءة قيمة OUT
		$result = $this->conn->query("SELECT @p_return AS p_return")->fetch(PDO::FETCH_ASSOC);
			
		$p_return = (int)$result['p_return'];
		if($p_return === 0){
			throw new Exception("خطاء فى معالجة المنتجات من المخزن."); 
		}
		return $p_return;
	}
	
    /**
	 * =======================
	 * جلب رصيد المنتج في المخزن
	 * =======================
	 */
	private function getProductStock(int $storeId, string $proCode): int {
	    $stmt = $this->conn->prepare("SELECT STO_QTY FROM stores_product WHERE STO_ID=? AND PRO_CODE=?");
	    $stmt->execute([$storeId, $proCode]);
	    return (int)($stmt->fetchColumn() ?? 0);
	}
	
    /**
	 * =======================
	 * معالجة أوامر البيع ومرتجعات العملاء
	 * =======================
	 * تقوم بإدراج حركة المخزون لكل أمر، ثم تفاصيل المنتجات،
	 * وتحديث رصيد المخزون في المخازن.
	 *
	 * @param string $type نوع الحركة (sales, shipping, refund, return_shipp, return_sales)
	 * @param array $ordersIds مصفوفة IDs للأوامر
	 * @param int $userActionId معرف المستخدم المنفذ
	 * @param int $branchId معرف الفرع
	 * @param int $storeId معرف المخزن
	 * @param string $uniqueId معرف فريد للحركة
	 * @return int عدد الحركات المسجلة
	 * @throws Exception
	 */
	private function processSalesOrder(string $type, array $ordersIds, int $userActionId, int $branchId, int $storeId, string $uniqueId): int {
	    $imMoveType = $type;
	    $ipmTypeMov = $this->movType[$type]['type'];
	    $imDetails  = $this->movType[$type]['desc'];
	    $math = $ipmTypeMov == 'IN' ? '+' : '-';
	
	    $placeholders = implode(',', array_fill(0, count($ordersIds), '?'));
	
	    // ================= Insert inventory_movement =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement 
	            (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, REFERENCE, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        SELECT ? AS IM_MOVE_TYPE, ? AS IM_USER, ? AS IM_BRANCH, ? AS STO_ID, ORDER_ID, ? AS UNIQUE_ID, ? AS IM_DETAILS, 1, 1
	        FROM orders WHERE ORDER_ID IN ($placeholders)
	    ");
	    $params = array_merge([$imMoveType, $userActionId, $branchId, $storeId, $uniqueId, $imDetails], $ordersIds);
	    $stmt->execute($params);
	    if($stmt->rowCount() != count($ordersIds)) throw new Exception("فشل تسجيل أوامر حركة المخزون.");
	
	    // ================= Insert inventory_product_movement =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_product_movement (IM_ID, ORDER_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY, CREATE_AT)
	        SELECT im.IM_ID, op.ORDER_ID, ?, op.PRO_CODE,
	            COALESCE(sp.STO_QTY,0) $math COALESCE(
	                SUM(
	                    CASE 
	                        WHEN im.IM_MOVE_TYPE IN ('SALES','SHIPPING','REFUND') THEN op.QTY
	                        WHEN im.IM_MOVE_TYPE='RETURN_SHIPP' THEN op.QTY - op.DELIVERED_QTY
	                        WHEN im.IM_MOVE_TYPE='RETURN_SALES' THEN op.RETURNED_QTY
	                        ELSE 0
	                    END
	                ) OVER(PARTITION BY op.PRO_CODE ORDER BY im.IM_ID ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0
	            ),
	            CASE 
	                WHEN im.IM_MOVE_TYPE IN ('SALES','SHIPPING','REFUND') THEN op.QTY
	                WHEN im.IM_MOVE_TYPE='RETURN_SHIPP' THEN op.QTY - op.DELIVERED_QTY
	                WHEN im.IM_MOVE_TYPE='RETURN_SALES' THEN op.RETURNED_QTY
	                ELSE 0
	            END,
	            NOW(6)
	        FROM order_product op
	        INNER JOIN orders o ON o.ORDER_ID = op.ORDER_ID
	        INNER JOIN inventory_movement im ON im.REFERENCE = CAST(o.ORDER_ID AS CHAR) AND im.UNIQUE_ID = ?
	        LEFT JOIN stores_product sp ON sp.PRO_CODE = op.PRO_CODE AND sp.STO_ID = ?
	        WHERE op.ORDER_ID IN ($placeholders) 
	        AND (im.IM_MOVE_TYPE IN ('SALES','SHIPPING','REFUND') OR (im.IM_MOVE_TYPE = 'RETURN_SHIPP' AND op.PRO_STATUSE IN ('rejected','partial')) OR (im.IM_MOVE_TYPE = 'RETURN_SALES' AND op.PRO_STATUSE IN ('partial_refund','refund')));
	    ");
	    $params = array_merge([$ipmTypeMov, $uniqueId, $storeId], $ordersIds);
	    $stmt->execute($params);
	    if($stmt->rowCount() === 0) throw new Exception("فشل تسجيل منتجات حركة المخزون.");
	
	    // ================= تحديث المخزون =================
	    return $this->update_stores();
	}
	
	/**
	 * =======================
	 * معالجة أوامر الشراء ومرتجعات المورد
	 * =======================
	 *
	 * @param string $type receiving أو refundpurchises
	 * @param array $ordersIds IDs لأوامر الشراء
	 * @param int $userActionId معرف المستخدم
	 * @param int $branchId معرف الفرع
	 * @param int $storeId معرف المخزن
	 * @param string $uniqueId معرف فريد للحركة
	 * @return int
	 * @throws Exception
	 */
	private function processPurchaseOrder(string $type, array $ordersIds, int $userActionId, int $branchId, int $storeId, string $uniqueId): int {
	    $imMoveType = $type;
	    $ipmTypeMov = $this->movType[$type]['type'];
	    $imDetails  = $this->movType[$type]['desc'];
	    $math       = $ipmTypeMov == 'IN' ? '+' : '-';
	
	    $tableProduct = $type === 'refundpurchises' ? 'purchases_return_products' : 'purchases_products';
	    $tableOrder   = $type === 'refundpurchises' ? 'purchases_return_orders' : 'purchases_orders';
	    $colQty       = $type === 'refundpurchises' ? 'op.QTY_RETURN' : 'op.QTY_SUPPLIED';
	
	    $placeholders = implode(',', array_fill(0, count($ordersIds), '?'));
	
	    // ================= Insert inventory_movement =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement
	            (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, REFERENCE, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        SELECT ?, ?, ?, ?, ORDER_ID, ?, ?, 1, 1
	        FROM $tableOrder WHERE ORDER_ID IN ($placeholders)
	    ");
	    $params = array_merge([$imMoveType, $userActionId, $branchId, $storeId, $uniqueId, $imDetails], $ordersIds);
	    $stmt->execute($params);
	    if($stmt->rowCount() != count($ordersIds)) throw new Exception("فشل تسجيل أوامر حركة المخزون.");
	
	    // ================= Insert inventory_product_movement =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_product_movement (IM_ID, ORDER_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY, CREATE_AT)
	        SELECT im.IM_ID, op.ORDER_ID, ?, op.PRO_CODE,
	            COALESCE(sp.STO_QTY,0) $math COALESCE(
	                SUM($colQty) OVER(PARTITION BY op.PRO_CODE ORDER BY im.IM_ID ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0
	            ),
	            $colQty,
	            NOW(6)
	        FROM $tableProduct op
	        INNER JOIN $tableOrder o ON o.ORDER_ID = op.ORDER_ID
	        INNER JOIN inventory_movement im ON im.REFERENCE = CAST(o.ORDER_ID AS CHAR) AND im.UNIQUE_ID = ?
	        LEFT JOIN stores_product sp ON sp.PRO_CODE = op.PRO_CODE AND sp.STO_ID = ?
	        WHERE op.ORDER_ID IN ($placeholders)
	    ");
	    $params = array_merge([$ipmTypeMov, $uniqueId, $storeId], $ordersIds);
	    $stmt->execute($params);
	    if($stmt->rowCount() === 0) throw new Exception("فشل تسجيل منتجات حركة المخزون.");
	
	    // ================= تحديث المخزون =================
	    return $this->update_stores();
	}
	
	/**
	 * =======================
	 * معالجة الاستلام الجزئي للمنتجات
	 * =======================
	 *
	 * @param string $type partialreceipt
	 * @param array $productArray مصفوفة المنتجات مع الكميات
	 * @param array $ordersId مصفوفة تحتوي معرف امر واحد فقط
	 * @param int $userActionId معرف المستخدم
	 * @param int $branchId معرف الفرع
	 * @param int $storeId معرف المخزن
	 * @param string $uniqueId معرف فريد للحركة
	 * @return int
	 * @throws Exception
	 */
	private function processPurchasePartialReceipt(string $type, array $productArray, array $ordersId, int $userActionId, int $branchId, int $storeId, string $uniqueId): int {
	    if(count($productArray) === 0) throw new Exception("مصفوفة المنتجات فارغة");
	    if(count($ordersId) !== 1) throw new Exception("مسموح فقط بتنفيذ الإجراء لأمر واحد");
	
	    $reference   = $ordersId[0];
	    $imTypeMov   = $this->movType[$type]['typemov'];
	    $ipmTypeMov  = $this->movType[$type]['type'];
	    $imDetails   = $this->movType[$type]['desc'];
	
	    // ================= Insert inventory_movement =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, REFERENCE, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)
	    ");
	    $stmt->execute([$imTypeMov, $userActionId, $branchId, $storeId, $reference, $uniqueId, $imDetails]);
	    if($stmt->rowCount() !== 1) throw new Exception("فشل تسجيل حركة المخزون");
	
	    $imId = (int)$this->conn->lastInsertId();
	
	    // ================= Insert inventory_product_movement =================
	    $storeQty = [];
	    $qtyStmt = $this->conn->prepare("SELECT STO_QTY FROM stores_product WHERE STO_ID=? AND PRO_CODE=?");
	    foreach($productArray as $prod) {
	        $qtyStmt->execute([$storeId, $prod['PRO_CODE']]);
	        $storeQty[$prod['PRO_CODE']] = (int)($qtyStmt->fetchColumn() ?? 0);
	    }
	
	    $batchSize = 100;
	    for($i=0;$i<count($productArray);$i+=$batchSize){
	        $placeholders = [];
	        $bindValues = [];
	        for($j=$i;$j<$i+$batchSize && $j<count($productArray);$j++){
	            $placeholders[] = "(?, ?, ?, ?, ?, ?)";
	            $bindValues[] = $imId;
	            $bindValues[] = $ordersId[0];
	            $bindValues[] = $ipmTypeMov;
	            $bindValues[] = $productArray[$j]['PRO_CODE'];
	            $bindValues[] = $storeQty[$productArray[$j]['PRO_CODE']];
	            $bindValues[] = $productArray[$j]['QTY_SUPPLIED'];
	        }
	        $sql = "INSERT INTO inventory_product_movement (IM_ID, ORDER_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY) VALUES ".implode(',', $placeholders);
	        $stmt = $this->conn->prepare($sql);
	        $stmt->execute($bindValues);
	        if($stmt->rowCount() === 0) throw new Exception("فشل تسجيل تفاصيل حركة المخزون");
	    }
	
	    // ================= تحديث المخزون =================
	    return $this->update_stores();
	}

	/**
	 * =======================
	 * معالجة التسوية المخزنية (Inventory Settlement)
	 * =======================
	 * تقوم هذه الدالة بمقارنة الرصيد الفعلي للمنتجات مع الرصيد المسجل في المخزون.
	 * في حال وجود فروق، تقوم بتسجيل حركة IN أو OUT لتعديل المخزون.
	 *
	 * @param string $type يجب أن يكون 'settlement'
	 * @param array $productArray مصفوفة المنتجات مع الرصيد الفعلي المطلوب
	 *      مثال: [['PRO_CODE'=>'9900000001', 'QTY'=>10], ...]
	 * @param int $userActionId معرف المستخدم
	 * @param int $branchId معرف الفرع
	 * @param int $storeId معرف المخزن
	 * @param string $uniqueId معرف فريد للحركة
	 * @return int عدد المنتجات التي تم تعديلها
	 * @throws Exception
	 */
	private function processInventoryCheck(string $type, array $productArray, int $userActionId, int $branchId, int $storeId, string $uniqueId): int {
	    if($type !== 'settlement') throw new Exception("نوع حركة التسوية غير صحيح");
	    if(count($productArray) === 0) throw new Exception("مصفوفة المنتجات فارغة");
	    
	    //$this->validateStoreNotCounting($storeId);
	    
	    //if ((int)$stmt->fetchColumn() === 0) throw new Exception("لا يمكن تنفيذ الحركة، المخزن لم يتم اغلاق المخزن لتنفيذ الجرد.");
	    
	    $imDetails = $this->movType[$type]['desc'];
		
	    // ================= Insert inventory_movement =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement 
	            (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        VALUES (?, ?, ?, ?, ?, ?, 1, 1)
	    ");
	    $stmt->execute([strtoupper($type), $userActionId, $branchId, $storeId, $uniqueId, $imDetails]);
	    if($stmt->rowCount() !== 1) throw new Exception("فشل تسجيل حركة التسوية المخزنية");
	
	    $imId = (int)$this->conn->lastInsertId();
	
	    // ================= تعديل المنتجات =================
	    
	    $qtyStmt = $this->conn->prepare("
	        SELECT PRO_CODE, STO_QTY
			FROM stores_product
			WHERE STO_ID = ?
			FOR UPDATE;
		");
		$qtyStmt->execute([$storeId]);
		
		$stock = [];
		while ($row = $qtyStmt->fetch(PDO::FETCH_ASSOC)) {
		    $stock[$row['PRO_CODE']] = (int)$row['STO_QTY'];
		}
	    $adjustProducts = [];
	
	    foreach($productArray as $prod){
	        if(!isset($prod['QTY'])) throw new Exception("الكمية الفعلية غير موجودة");
	        $actualQty = (int)$prod['QTY'];
		    $currentQty = $stock[$prod['PRO_CODE']] ?? 0;
		
		    $diff = $actualQty - $currentQty;
		
		    if ($diff === 0) {
		        continue;
		    }
	
	        $adjustProducts[] = [
	            'PRO_CODE' => $prod['PRO_CODE'],
	            'IPM_TYPE' => ($diff>0 ? 'IN':'OUT'),
	            'IPM_QTY'  => abs($diff),
	            'STO_QTY'  => $currentQty
	        ];
	    }
	
	   	if (empty($adjustProducts)) {
			throw new Exception("لا يوجد فروق تستدعي تسوية مخزنية");
		}
		
		// ================= Insert inventory_product_movement =================
		$batchSize = 50;
		$total = count($adjustProducts);
		
		for ($i = 0; $i < $total; $i += $batchSize) {
		
		    $batch = array_slice($adjustProducts, $i, $batchSize);
		
		    $placeholders = [];
		    $bindValues = [];
		
		    foreach ($batch as $product) {
		        $placeholders[] = "(?, ?, ?, ?, ?)";
		
		        $bindValues[] = $imId;
		        $bindValues[] = $product['IPM_TYPE'];
		        $bindValues[] = $product['PRO_CODE'];
		        $bindValues[] = $product['STO_QTY'];
		        $bindValues[] = $product['IPM_QTY'];
		    }
		
		    $sql = "
		        INSERT INTO inventory_product_movement
		        (IM_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY)
		        VALUES " . implode(',', $placeholders);
		
		    $stmt = $this->conn->prepare($sql);
		    $stmt->execute($bindValues);
		
		    if ($stmt->rowCount() !== count($batch)) {
		        throw new Exception("فشل تسجيل تفاصيل التسوية المخزنية");
		    }
		}
		
		$InventoryCount = $this->createInventoryCount($branchId, $storeId, $imId, $userActionId);
		if(!$InventoryCount){
			throw new Exception("فشل تسجيل تفاصيل التسوية المخزنية");
		}
		
		$sql = "UPDATE inventory_movement SET REFERENCE = ? WHERE IM_ID = ?";
	    $stmt = $this->conn->prepare($sql);
		$stmt->execute([$InventoryCount,$imId]);
	    // ================= تحديث المخزون =================
	    $res = $this->update_stores();
	    return $res;
	    
	    //
	}
	
	/**
	 * =======================
	 * التحويل الداخلي بين المخازن (Inventory Transfer)
	 * =======================
	 * تقوم هذه الدالة بتحريك المنتجات من مخزن إلى آخر داخل نفس الفرع أو بين الفروع.
	 * يتم تسجيل حركة OUT في المخزن المصدر وحركة IN في المخزن الهدف.
	 *
	 * @param array $transferArray مصفوفة المنتجات للتحويل
	 *      مثال: [['PRO_CODE'=>'9900000001','QTY'=>5], ...]
	 * @param int $fromStoreId معرف المخزن المصدر
	 * @param int $toStoreId معرف المخزن الهدف
	 * @param int $userActionId معرف المستخدم
	 * @param int $branchId معرف الفرع
	 * @param string $uniqueId معرف فريد للحركة
	 * @return int عدد المنتجات التي تم تحويلها
	 * @throws Exception
	 */
	private function processTransfer(array $transferArray, int $fromStoreId, int $toStoreId, int $userActionId, int $branchId, string $uniqueId): int {
	    if(count($transferArray) === 0) throw new Exception("مصفوفة المنتجات فارغة للتحويل");
		if($fromStoreId === $toStoreId) throw new Exception("لايمكن التحويل من إلى نفس المخزن");
		$imDetails = empty($this->imDetails) ? "تحويل داخلى" : $this->imdetails;
		
		// ================= حركة المخزن المصدر (OUT) =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, STO_DEST, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        SELECT 
				'TRANSFER' AS IM_MOVE_TYPE, 
				? AS IM_USER, 
				BRANCH_ID AS IM_BRANCH, 
				STO_ID, 
				? AS STO_DEST, 
				? AS UNIQUE_ID, 
				? IM_DETAILS, 
				1 AS IM_APPROVAL_DISBURSED, 
				1 AS IM_APPROVAL_RECEIVED
			FROM stores 
			WHERE STO_ID = ?
	    ");
	    $stmt->execute([$userActionId, $toStoreId, $uniqueId, $imDetails, $fromStoreId]);
	    $imId = (int)$this->conn->lastInsertId();
		if(empty($imId)) throw new Exception("1فشل حفظ اذن التحويل");
	    
	    // ================= Insert inventory_product_movement (OUT) =================
	    $batchSize = 50;
	    for($i=0;$i<count($transferArray);$i+=$batchSize){
	        $placeholders = [];
	        $bindValues = [];
	        for($j=$i;$j<$i+$batchSize && $j<count($transferArray);$j++){
	            
	            $placeholders[] = "(?, ?, ?, ?, ?)";
	            $bindValues[] = $imId;
	            $bindValues[] = 'OUT';
	            $bindValues[] = $transferArray[$j]['PRO_CODE'];
	            $bindValues[] = $this->getProductStock($fromStoreId, $transferArray[$j]['PRO_CODE']);
	            $bindValues[] = $transferArray[$j]['QTY'];
	        }
	       
	        $sql = "INSERT INTO inventory_product_movement (IM_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY) VALUES ".implode(',', $placeholders);
	        $stmt = $this->conn->prepare($sql);
	        $stmt->execute($bindValues);
	        if($stmt->rowCount() === 0) throw new Exception("فشل تسجيل تفاصيل تحويل المخزون من المخزن المصدر");
	    }
	    
	    
		// ================= حركة المخزن المستلم (IN) =================
	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, STO_DEST, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        SELECT 
				'TRANSFER' AS IM_MOVE_TYPE, 
				? AS IM_USER, 
				BRANCH_ID AS IM_BRANCH, 
				STO_ID, 
				? AS STO_DEST, 
				? AS UNIQUE_ID, 
				? IM_DETAILS, 
				1 AS IM_APPROVAL_DISBURSED, 
				1 AS IM_APPROVAL_RECEIVED
			FROM stores 
			WHERE STO_ID = ?
	    ");
	    $stmt->execute([$userActionId, $fromStoreId, $uniqueId, $imDetails, $toStoreId]);
	    $imIdTO = (int)$this->conn->lastInsertId();
		if(empty($imIdTO)) throw new Exception("فشل حفظ اذن التحويل");
	    
		// ================= Insert inventory_product_movement (IN) =================
	    for($i=0;$i<count($transferArray);$i+=$batchSize){
	        $placeholders = [];
	        $bindValues = [];
	        for($j=$i;$j<$i+$batchSize && $j<count($transferArray);$j++){
	            $placeholders[] = "(?, ?, ?, ?, ?)";
	            $bindValues[] = $imIdTO;
	            $bindValues[] = 'IN';
	            $bindValues[] = $transferArray[$j]['PRO_CODE'];
	            $bindValues[] = $this->getProductStock($toStoreId, $transferArray[$j]['PRO_CODE']);
	            $bindValues[] = $transferArray[$j]['QTY'];
	        }
	        $sql = "INSERT INTO inventory_product_movement (IM_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY) VALUES ".implode(',', $placeholders);
	        $stmt = $this->conn->prepare($sql);
	        $stmt->execute($bindValues);
	        if($stmt->rowCount() === 0) throw new Exception("فشل تسجيل تفاصيل تحويل المخزون للمخزن الهدف");
	    }
	
	    // ================= تحديث المخزون =================
	    
	    return $this->update_stores();
	}

	/**
	 * صرف هالك: خروج من المخزن (حركة OUT) دون مقابل. تُسجَّل كحركة من نوع SCRAP مرجعها SCRAP:<id>
	 * (وتبقى SETTLEMENT لو لم يُشغَّل ملف التحديث بعد). أثناء الجرد يمنعها update_stores لأنها ليست SETTLEMENT.
	 * سبب الهالك يؤخذ من $this->imdetails. يرجع نتيجة update_stores، ورقم الحركة في $this->lastImId.
	 */
	/**
	 * نوع حركة الهالك: SCRAP بعد تشغيل ملف التحديث PHASE1I_SCRAP_MOVEMENT_TYPE.sql.
	 * قبل تشغيله (قيمة SCRAP غير موجودة في ENUM) يبقى الهالك SETTLEMENT كما كان، فلا يتعطل.
	 * المرجع 'SCRAP:<id>' يُسجَّل في الحالتين، وبه تقرأ التقارير الهالك القديم والجديد.
	 */
	private function scrapMoveType(): string {
	    static $type = null;
	    if ($type !== null) return $type;
	    $ct = $this->conn->query("SELECT COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME='inventory_movement' AND COLUMN_NAME='IM_MOVE_TYPE'")->fetchColumn();
	    $type = (is_string($ct) && strpos($ct, "'SCRAP'") !== false) ? 'SCRAP' : 'SETTLEMENT';
	    return $type;
	}

	private function processScrap(array $productArray, int $fromStoreId, int $userActionId, int $branchId, string $uniqueId): int {
	    if(count($productArray) === 0) throw new Exception("لم يتم اختيار أي منتج للهالك.");
	    // دمج الأكواد المكررة والتحقق من الكميات
	    $qtyByCode = [];
	    foreach ($productArray as $row) {
	        $code = trim((string)($row['PRO_CODE'] ?? ''));
	        $qty  = (int)($row['QTY'] ?? 0);
	        if ($code === '' || $qty <= 0) throw new Exception("بيانات المنتج أو الكمية غير صالحة.");
	        $qtyByCode[$code] = ($qtyByCode[$code] ?? 0) + $qty;
	    }
	    // الرصيد لا يسمح بالهالك أكثر من المتاح
	    $cur = $this->conn->prepare("SELECT STO_QTY FROM stores_product WHERE STO_ID = ? AND PRO_CODE = ? FOR UPDATE");
	    foreach ($qtyByCode as $code => $qty) {
	        $cur->execute([$fromStoreId, $code]);
	        $have = $cur->fetchColumn();
	        if ($have === false) throw new Exception("المنتج $code غير موجود في رصيد المخزن.");
	        if ((int)$have < $qty) throw new Exception("كمية الهالك ($qty) أكبر من رصيد المنتج $code في المخزن (".(int)$have.").");
	    }
	    $imDetails = trim((string)$this->imdetails) !== '' ? (string)$this->imdetails : $this->movType['scrap']['desc'];

	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_movement (IM_MOVE_TYPE, IM_USER, IM_BRANCH, STO_ID, REFERENCE, UNIQUE_ID, IM_DETAILS, IM_APPROVAL_DISBURSED, IM_APPROVAL_RECEIVED)
	        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)
	    ");
	    $stmt->execute([$this->scrapMoveType(), $userActionId, $branchId, $fromStoreId, 'SCRAP:' . $uniqueId, $uniqueId, $imDetails]);
	    $imId = (int)$this->conn->lastInsertId();
	    if (empty($imId)) throw new Exception("فشل حفظ إذن صرف الهالك.");
	    $this->lastImId = $imId;

	    $ipm = $this->conn->prepare("INSERT INTO inventory_product_movement (IM_ID, IPM_TYPE_MOV, IPM_CODE, IPM_STO_QTY, IPM_QTY) VALUES (?, 'OUT', ?, ?, ?)");
	    foreach ($qtyByCode as $code => $qty) {
	        $ipm->execute([$imId, $code, $this->getProductStock($fromStoreId, $code), $qty]);
	    }
	    return $this->update_stores();
	}
	
	/*****************************************************
	 * إنشاء إذن جرد
	 *****************************************************/
	public function createInventoryCount(int $branchId, int $storeId, int $im_id, int $userActionId, string $note = ''): int {

	    $stmt = $this->conn->prepare("
	        INSERT INTO inventory_counts
			(
			    COUNT_CODE,
			    BRANCH_ID,
			    STORE_ID,
			    COUNT_DATE,
			    STATUS,
			    NOTE,
			    INVENTORY_MOVEMENT_ID,
			    CREATED_BY
			)
			SELECT
			    CONCAT('CNT-',YEAR(CURDATE()),'-',LPAD(COUNT(*) + 1, 6, '0')),
			    ?, 
			    ?, 
			    NOW(), 
			    2, 
			    ?,
			    ?, 
			    ?
			FROM inventory_counts
			WHERE YEAR(COUNT_DATE) = YEAR(CURDATE()); 
		");
	
	    $stmt->execute([
	        $branchId,
	        $storeId,
	        $note,
	        $im_id,
	        $_SESSION['USER_ID']
	    ]);
	
	    $countId = (int)$this->conn->lastInsertId();
	
	    return $countId;
	}
	
}