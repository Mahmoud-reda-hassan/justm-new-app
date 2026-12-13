<?php
/**
 * مركز تنبيهات الإدارة (زر الجرس): ملخص "ما يحتاج تصرفًا الآن" من البيانات الموجودة.
 * - قراءة فقط (SELECT): لا يغيّر الأوامر ولا المخزون ولا الحسابات.
 * - الأوقات تُحسب من ساعة قاعدة البيانات نفسها ثم تُمرَّر كمعاملات، فالاستعلامات متوافقة مع أي محرك.
 * - فشل بند واحد لا يوقف باقي البنود.
 */
class Admin_Alerts {
    private $conn;
    private $now;
    private $exists = null;      // null = كل الحالات (صلاحية ex0)، وإلا قائمة EXISTS_ID المسموحة
    private $storeId = null;     // مخزن بيع الفرع (نفس تقييد قوائم الأوامر)؛ null = لا بنود أوامر
    private $canStock = false;   // صلاحية تقرير الأصناف الحرجة
    private $canSupport = true;  // كصندوق التذاكر (للإدارة)
    private $adm = null;         // مصفوفة صلاحيات الإدارة ($us['Admin']) لفحص View_order / Delete_order

    // حدود زمنية (قابلة للتعديل من هنا فقط)
    const CONFIRM_HOURS  = 24;  // أمر قيد التأكيد أقدم من
    const PRINT_HOURS    = 12;  // أمر قيد التجهيز لم يُطبع منذ
    const SHIP_DAYS      = 3;   // أمر جارٍ شحنه أقدم من
    const EVENT_HOURS    = 24;  // نافذة "رفض/مرتجع جديد"
    const SUPPORT_LATE_M = 30;  // انتظار تذكرة الدعم بالدقائق
    const SAMPLE         = 5;
    const DELREQ_ROWS    = 100; // طلبات الحذف تُعرض كاملة (حتى هذا الحد) لإتاحة "حذف الكل"   // عدد الأسطر المعروضة لكل بند

    public function __construct($db, array $scope = array()) {
        $this->conn = $db;
        if (array_key_exists('exists', $scope))  $this->exists = $scope['exists'] === null ? null : array_values(array_map('intval', $scope['exists']));
        if (array_key_exists('storeId', $scope)) $this->storeId = $scope['storeId'] === null ? null : (int)$scope['storeId'];
        if (isset($scope['stock']))   $this->canStock = (bool)$scope['stock'];
        if (isset($scope['support'])) $this->canSupport = (bool)$scope['support'];
        if (isset($scope['adm']) && is_array($scope['adm'])) $this->adm = $scope['adm'];
    }

    /** يبني النطاق من جلسة المستخدم: صلاحيات القوائم + فرعه + صلاحية الأصناف الحرجة (نفس قواعد قوائم الأوامر) */
    public static function fromSession($db) {
        $us = (isset($_SESSION['USER_SCRIPT']) && is_string($_SESSION['USER_SCRIPT'])) ? @unserialize($_SESSION['USER_SCRIPT'], array('allowed_classes' => false)) : null;
        $adm = (is_array($us) && isset($us['Admin']) && is_array($us['Admin'])) ? $us['Admin'] : array();
        $yes = function ($key, $act) use ($adm) { return isset($adm[$key][$act]) && ($adm[$key][$act] === true || $adm[$key][$act] === 'true' || $adm[$key][$act] === 1 || $adm[$key][$act] === '1'); };
        // ex0 = قائمة كل الأوامر (بدون تقييد حالة)
        $exists = null;
        if (!$yes('orderlist_ex0', 'View_order_list')) {
            $exists = array();
            foreach ($adm as $k => $v) {
                if (preg_match('/^orderlist_ex(\d+)$/', $k, $m) && (int)$m[1] > 0 && $yes($k, 'View_order_list')) {
                    $exists[] = (int)$m[1];
                    if ((int)$m[1] === 6) $exists[] = 13; // قائمة 6 تعرض الحالتين 6 و13
                } elseif (preg_match('/^orderlist_os(\d+)$/', $k, $m) && $yes($k, 'View_order_list')) {
                    $exists[] = -(int)$m[1];
                }
            }
        }
        $storeId = null;
        try {
            $st = $db->prepare("SELECT STO_ID FROM stores WHERE STTY_ID = 2 AND BRANCH_ID = ? LIMIT 1");
            $st->execute(array((int)($_SESSION['BRANCH_ID'] ?? 0)));
            $v = $st->fetchColumn();
            $storeId = $v === false ? null : (int)$v;
        } catch (Throwable $e) { $storeId = null; }
        return new self($db, array('exists' => $exists, 'storeId' => $storeId, 'stock' => $yes('CriticalItemsReport', 'view'), 'support' => true, 'adm' => $adm));
    }

    /** هل يُسمح بأي بند أوامر؟ (فرع المستخدم له مخزن بيع، وعنده صلاحية قائمة واحدة على الأقل) */
    private function ordersAllowed() { return $this->storeId !== null && ($this->exists === null || count($this->exists) > 0); }

    /** تقييد الأوامر بالفرع وبالحالات المسموحة: [SQL, معاملات] */
    private function scope() {
        $sql = ' AND o.STO_ID = ?'; $p = array($this->storeId);
        if ($this->exists !== null) $sql .= ' AND o.EXISTS_ID IN (' . implode(',', $this->exists) . ')';
        return array($sql, $p);
    }

    private function dbNow() {
        foreach (array("SELECT NOW()", "SELECT datetime('now')") as $q) {
            try { $r = $this->conn->query($q); if ($r) { $v = $r->fetchColumn(); if ($v) return (string)$v; } } catch (Throwable $e) { /* جرّب الصيغة التالية */ }
        }
        return date('Y-m-d H:i:s');
    }
    private function ago($secs) { return date('Y-m-d H:i:s', strtotime($this->now) - $secs); }
    private function minsSince($t) {
        $x = strtotime((string)$t);
        return $x ? max(0, (int)round((strtotime($this->now) - $x) / 60)) : null;
    }
    private function txt($v, $max = 60) {
        $v = trim(strip_tags((string)$v));
        return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
    }

    /** بند مبني على جدول الأوامر */
    private function ordersItem($key, $group, $sev, $title, $where, $params, $orderBy, $ageExpr, $hint = '', $limit = self::SAMPLE) {
        if (!$this->ordersAllowed()) return null;
        list($sc, $sp) = $this->scope();
        $where .= $sc; $params = array_merge($params, $sp);
        $st = $this->conn->prepare("SELECT COUNT(*) FROM orders o WHERE $where");
        $st->execute($params);
        $count = (int)$st->fetchColumn();
        $rows = array();
        if ($count > 0) {
            $st = $this->conn->prepare("SELECT o.ORDER_ID, o.SUB_ORDER_ID, o.EXISTS_ID, o.ORDER_STATUS, o.PRINT, $ageExpr AS T FROM orders o WHERE $where ORDER BY $orderBy LIMIT " . (int)$limit);
            $st->execute($params);
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                $rows[] = array('a' => 'أمر #' . $this->txt($r['SUB_ORDER_ID'], 30), 'oid' => (int)$r['ORDER_ID'], 'so' => preg_replace('/[^0-9A-Za-z\-]/', '', (string)$r['SUB_ORDER_ID']), 'm' => $this->minsSince($r['T']), 'ex' => (int)$r['EXISTS_ID'], 'xo' => ((int)$r['ORDER_STATUS'] < 2 && (int)$r['PRINT'] === 0));
            }
        }
        return array('key' => $key, 'group' => $group, 'sev' => $sev, 'title' => $title, 'count' => $count, 'hint' => $hint, 'rows' => $rows);
    }

    private function run(array &$items, callable $f) {
        try {
            $it = $f();
            if (!$it) return;
            if (isset($it['key'])) { $items[] = $it; } else { foreach ($it as $x) $items[] = $x; } // بند واحد أو قائمة بنود
        } catch (Throwable $e) { /* بند واحد فاشل لا يوقف الباقي */ }
    }

    private function perm($key, $act) {
        if ($this->adm === null) return false;
        $v = isset($this->adm[$key][$act]) ? $this->adm[$key][$act] : false;
        return $v === true || $v === 'true' || $v === 1 || $v === '1';
    }
    /** عرض الأمر: صلاحية View_order على حالته (أو على قائمة كل الأوامر ex0) */
    private function canViewOrder($ex) { return $this->perm('orderlist_ex' . (int)$ex, 'View_order') || $this->perm('orderlist_ex0', 'View_order'); }
    /** حذف/رفض حذف: صلاحية Delete_order على حالة الأمر نفسها (كزر "حذف" في قائمة الحالة) */
    private function canDeleteOrder($ex) { return $this->perm('orderlist_ex' . (int)$ex, 'Delete_order'); }

    private static function optText($json) {
        $a = json_decode((string)$json, true);
        if (!is_array($a)) return '';
        $parts = array();
        array_walk_recursive($a, function ($v) use (&$parts) { if (is_scalar($v) && trim((string)$v) !== '') $parts[] = (string)$v; });
        return implode(' / ', array_slice($parts, 0, 4));
    }
    private function fullName($f, $l) { return $this->txt(trim((string)$f . ' ' . (string)$l), 60); }

    /** تفاصيل الأمر (قراءة فقط) لنافذة "عرض" في لوحة التنبيهات. null لو خارج النطاق أو بلا صلاحية عرض الأمر */
    public function orderDetail($oid) {
        $oid = (int)$oid;
        if ($oid <= 0 || !$this->ordersAllowed()) return null;
        list($sc, $sp) = $this->scope();
        // TELEPHONE2 عمود من ترقية (PHASE1K) قد لا تكون مطبّقة بعد على كل قواعد البيانات: نجرّب به ثم بدونه
        $o = false; $ok2 = false;
        foreach (array('o.TELEPHONE2', 'NULL') as $t2) {
          try {
            $st = $this->conn->prepare("SELECT o.ORDER_ID, o.SUB_ORDER_ID, o.ORDER_STATUS, o.EXISTS_ID, o.ORDER_SUCCESS, o.PRINT, o.DATE_CREATED, o.DELIVERY_DATE,
                o.SHIPPING_DATE, o.DELIVERED_DATE, o.SHIPPING_VAL, o.ADDRESS, o.TELEPHONE, $t2 AS TELEPHONE2, o.COMMENT, o.LAST_UPDATE,
                s.STA_NAME, e.EXISTS_NAME, c.CLIENT_NAME, ci.CI_NAME, cu.FORENAME AS CF, cu.LASTNAME AS CL, bu.FORENAME AS BF, bu.LASTNAME AS BL
            FROM orders o
            LEFT JOIN order_statuse s ON s.STA_ID = o.ORDER_STATUS
            LEFT JOIN order_exists e ON e.EXISTS_ID = o.EXISTS_ID
            LEFT JOIN addresses a ON a.ADDRESS_ID = o.ADDRESS_ID
            LEFT JOIN client c ON c.CLIENT_ID = a.CLIENT_ID
            LEFT JOIN city ci ON ci.CI_ID = o.CITY_ID
            LEFT JOIN users cu ON cu.USER_ID = o.DELIVERY_ID
            LEFT JOIN users bu ON bu.USER_ID = o.ORDER_BY
            WHERE o.ORDER_ID = ?$sc LIMIT 1");
        $st->execute(array_merge(array($oid), $sp));
            $o = $st->fetch(PDO::FETCH_ASSOC); $ok2 = true; break;
          } catch (Throwable $e) { if ($t2 === 'NULL') throw $e; }
        }

        if (!$o || !$this->canViewOrder($o['EXISTS_ID'])) return null;

        // المنتجات (بدون أي أسعار تكلفة)
        $items = array(); $sub = 0.0;
        try {
            $ps = $this->conn->prepare("SELECT op.PRO_CODE, op.QTY, op.PRICE, op.DISCOUNT, op.DELIVERED_QTY, op.RETURNED_QTY, op.PRO_STATUSE, p.PRO_NAME, pov.OPT_JSON
                FROM order_product op LEFT JOIN product_codes pc ON pc.PRO_CODE = op.PRO_CODE LEFT JOIN products p ON p.PRO_ID = pc.PRODUCT_ID
                LEFT JOIN product_options_view pov ON pov.PRO_CODE = op.PRO_CODE WHERE op.ORDER_ID = ? ORDER BY op.PRO_CODE");
            $ps->execute(array($oid));
            $pr = $ps->fetchAll(PDO::FETCH_ASSOC);
        } catch (Throwable $e) { // لو عرض الخيارات غير متاح نكمل بدونه
            $ps = $this->conn->prepare("SELECT op.PRO_CODE, op.QTY, op.PRICE, op.DISCOUNT, op.DELIVERED_QTY, op.RETURNED_QTY, op.PRO_STATUSE, p.PRO_NAME, NULL AS OPT_JSON
                FROM order_product op LEFT JOIN product_codes pc ON pc.PRO_CODE = op.PRO_CODE LEFT JOIN products p ON p.PRO_ID = pc.PRODUCT_ID WHERE op.ORDER_ID = ? ORDER BY op.PRO_CODE");
            $ps->execute(array($oid));
            $pr = $ps->fetchAll(PDO::FETCH_ASSOC);
        }
        foreach ($pr as $r) {
            $line = ((float)$r['PRICE'] - (float)$r['DISCOUNT']) * (float)$r['QTY']; $sub += $line;
            $items[] = array('n' => $this->txt($r['PRO_NAME'] ?: $r['PRO_CODE'], 70), 'code' => $this->txt($r['PRO_CODE'], 30), 'o' => $this->txt(self::optText($r['OPT_JSON']), 60),
                'q' => (float)$r['QTY'], 'p' => (float)$r['PRICE'], 'd' => (float)$r['DISCOUNT'], 'dq' => (float)$r['DELIVERED_QTY'], 'rq' => (float)$r['RETURNED_QTY'],
                'st' => (string)$r['PRO_STATUSE'], 'l' => $line);
        }
        // حركة الشحن
        $ship = array();
        try {
            $ss = $this->conn->prepare("SELECT S.movement_type, S.MOVING_DATE, U.FORENAME, U.LASTNAME FROM shipping_movement S LEFT JOIN users U ON S.delivery_id = U.USER_ID
                WHERE S.shipment_orders = ? ORDER BY S.MOVING_DATE, S.shipmov_id LIMIT 30");
            $ss->execute(array($oid));
            foreach ($ss->fetchAll(PDO::FETCH_ASSOC) as $r) $ship[] = array('d' => (string)$r['MOVING_DATE'], 'x' => Order_Service_Case::moveName($r['movement_type']), 'by' => $this->fullName($r['FORENAME'], $r['LASTNAME']));
        } catch (Throwable $e) { /* بدون حركة */ }
        // السجل
        $log = array();
        try {
            $ls = $this->conn->prepare("SELECT L.DATE_ACTION, L.LOG_TEXT, U.FORENAME, U.LASTNAME FROM orders_log L LEFT JOIN users U ON U.USER_ID = L.USER_ACTION
                WHERE L.ORDER_ID = ? ORDER BY L.LOG_ID DESC LIMIT 30");
            $ls->execute(array($oid));
            foreach ($ls->fetchAll(PDO::FETCH_ASSOC) as $r) $log[] = array('d' => (string)$r['DATE_ACTION'], 'u' => $this->fullName($r['FORENAME'], $r['LASTNAME']), 'x' => $this->txt(str_replace('*', ' — ', (string)$r['LOG_TEXT']), 200));
        } catch (Throwable $e) { /* بدون سجل */ }

        $delReq = ((int)$o['ORDER_SUCCESS'] === -1);
        return array(
            'order' => array('oid' => (int)$o['ORDER_ID'], 'no' => $this->txt($o['SUB_ORDER_ID'], 30), 'ex' => (int)$o['EXISTS_ID'],
                'status' => $this->txt($o['STA_NAME'], 40), 'exists' => $this->txt($o['EXISTS_NAME'], 50), 'client' => $this->txt($o['CLIENT_NAME'], 70),
                'tel' => $this->txt($o['TELEPHONE'], 25), 'tel2' => $this->txt($o['TELEPHONE2'], 25), 'address' => $this->txt($o['ADDRESS'], 250), 'city' => $this->txt($o['CI_NAME'], 40),
                'courier' => $this->fullName($o['CF'], $o['CL']), 'by' => $this->fullName($o['BF'], $o['BL']), 'comment' => $this->txt($o['COMMENT'], 200),
                'created' => (string)$o['DATE_CREATED'], 'planned' => (string)$o['DELIVERY_DATE'], 'shipped' => (string)$o['SHIPPING_DATE'], 'delivered' => (string)$o['DELIVERED_DATE'],
                'shipVal' => (float)$o['SHIPPING_VAL'], 'sub' => $sub, 'total' => $sub + (float)$o['SHIPPING_VAL'], 'printed' => (int)$o['PRINT'] > 0,
                'delReq' => $delReq, 'canExec' => ((int)$o['ORDER_STATUS'] < 2 && (int)$o['PRINT'] === 0), 'lup' => (string)$o['LAST_UPDATE'], 'canDelete' => $delReq && $this->canDeleteOrder($o['EXISTS_ID'])),
            'items' => $items, 'ship' => $ship, 'log' => $log);
    }

    /** صلاحية عامة للاستخدام من البحث (مثل Clients.View / Products.View) */
    public function can($key, $act) { return $this->perm($key, $act); }
    public function storeIdValue() { return $this->storeId; }

    private function orderRows($st) {
        $rows = array();
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
            if (!$this->canViewOrder($r['EXISTS_ID'])) continue; // قائمة بلا صلاحية عرض الأمر لا تظهر
            $rows[] = array('oid' => (int)$r['ORDER_ID'], 'so' => preg_replace('/[^0-9A-Za-z\-]/', '', (string)$r['SUB_ORDER_ID']), 'ex' => (int)$r['EXISTS_ID'],
                'status' => $this->txt($r['STA_NAME'], 40), 'exn' => $this->txt($r['EXISTS_NAME'], 50), 'client' => $this->txt($r['CLIENT_NAME'], 60),
                'tel' => $this->txt($r['TELEPHONE'], 20), 'm' => $this->minsSince($r['DATE_CREATED']), 'del' => ((int)$r['ORDER_SUCCESS'] === -1));
        }
        return $rows;
    }
    private function orderSelect() {
        return "SELECT o.ORDER_ID, o.SUB_ORDER_ID, o.EXISTS_ID, o.ORDER_SUCCESS, o.TELEPHONE, o.DATE_CREATED, s.STA_NAME, e.EXISTS_NAME, c.CLIENT_NAME
            FROM orders o LEFT JOIN order_statuse s ON s.STA_ID = o.ORDER_STATUS LEFT JOIN order_exists e ON e.EXISTS_ID = o.EXISTS_ID
            LEFT JOIN addresses a ON a.ADDRESS_ID = o.ADDRESS_ID LEFT JOIN client c ON c.CLIENT_ID = a.CLIENT_ID";
    }
    /** بحث أوامر (رقم الأمر / الهاتف / اسم العميل) بنفس نطاق الفرع والحالات المسموحة. $like جاهز ومهروب (ESCAPE '!') */
    public function searchOrders($like, $limit = 5) {
        if (!$this->ordersAllowed()) return array();
        $this->now = $this->dbNow();
        list($sc, $sp) = $this->scope();
        $st = $this->conn->prepare($this->orderSelect() . " WHERE (o.SUB_ORDER_ID LIKE ? ESCAPE '!' OR o.TELEPHONE LIKE ? ESCAPE '!' OR c.CLIENT_NAME LIKE ? ESCAPE '!' OR a.CLIENT_ID IN (SELECT t.CLIENT_ID FROM telephones t WHERE t.TEL_NUMBER LIKE ? ESCAPE '!'))$sc ORDER BY o.ORDER_ID DESC LIMIT " . (int)$limit);
        $st->execute(array_merge(array($like, $like, $like, $like), $sp));
        return $this->orderRows($st);
    }
    /** أوامر عميل بعينه (بنفس النطاق) */
    public function clientOrders($cid, $limit = 20) {
        $cid = (int)$cid;
        if ($cid <= 0 || !$this->ordersAllowed()) return array();
        $this->now = $this->dbNow();
        list($sc, $sp) = $this->scope();
        $st = $this->conn->prepare($this->orderSelect() . " WHERE a.CLIENT_ID = ?$sc ORDER BY o.ORDER_ID DESC LIMIT " . (int)$limit);
        $st->execute(array_merge(array($cid), $sp));
        return $this->orderRows($st);
    }
    /** عدد أوامر كل عميل داخل النطاق: [CLIENT_ID => count] */
    public function clientOrderCounts(array $ids) {
        $ids = array_values(array_filter(array_map('intval', $ids)));
        if (!$ids || !$this->ordersAllowed()) return array();
        list($sc, $sp) = $this->scope();
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $st = $this->conn->prepare("SELECT a.CLIENT_ID, COUNT(*) AS N FROM orders o JOIN addresses a ON a.ADDRESS_ID = o.ADDRESS_ID WHERE a.CLIENT_ID IN ($ph)$sc GROUP BY a.CLIENT_ID");
        $st->execute(array_merge($ids, $sp));
        $out = array();
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $out[(int)$r['CLIENT_ID']] = (int)$r['N'];
        return $out;
    }

    /**
     * حارس إجراء الحذف من اللوحة: الأمر داخل نطاق المستخدم، وهو فعلًا "طلب حذف" (ORDER_SUCCESS = -1)،
     * وللمستخدم Delete_order على حالته. التنفيذ نفسه يتم بدوال Order_tbl الحالية (deleteOrder / unDeleteOrder) بكل أقفالها.
     */
    public function deleteGuard($oid, $lup = null, $mode = null) {
        $oid = (int)$oid;
        if ($oid <= 0 || !$this->ordersAllowed()) return array('ok' => false, 'msg' => 'الأمر غير متاح لك');
        list($sc, $sp) = $this->scope();
        $st = $this->conn->prepare("SELECT o.EXISTS_ID, o.ORDER_SUCCESS, o.ORDER_STATUS, o.PRINT, o.LAST_UPDATE FROM orders o WHERE o.ORDER_ID = ?$sc LIMIT 1");
        $st->execute(array_merge(array($oid), $sp));
        $o = $st->fetch(PDO::FETCH_ASSOC);
        if (!$o) return array('ok' => false, 'msg' => 'الأمر غير موجود أو خارج نطاقك');
        if ((int)$o['ORDER_SUCCESS'] !== -1) return array('ok' => false, 'msg' => 'لم يعد هذا الأمر طلب حذف معلّقًا');
        if (!$this->canViewOrder($o['EXISTS_ID']) || !$this->canDeleteOrder($o['EXISTS_ID'])) return array('ok' => false, 'msg' => 'ليس لديك صلاحية الحذف على هذه الحالة');
        // أمر تغيّر بعد فتح الصندوق: نرفض بدل أن ننفّذ على بيانات قديمة (unDeleteOrder القديمة لا تفحص عدد الصفوف المتأثرة)
        if ($lup !== null && (string)$lup !== (string)$o['LAST_UPDATE']) return array('ok' => false, 'msg' => 'تم تحديث الأمر في الخلفية، أعد فتحه وراجعه');
        if ($mode === 'execute' && ((int)$o['ORDER_STATUS'] >= 2 || (int)$o['PRINT'] > 0)) return array('ok' => false, 'msg' => 'لا يمكن حذفه نهائيًا: الأمر مطبوع أو تجاوز مرحلة التجهيز (يمكنك رفض الطلب)');
        return array('ok' => true, 'msg' => '');
    }

    public function summary() {
        $this->now = $this->dbNow();
        $items = array();
        $open = "o.ORDER_SUCCESS = 0 AND o.EXISTS_ID NOT IN (5,13)"; // غير مغلق وغير ملغي

        // ---- تذاكر الدعم ----
        $this->run($items, function () {
            if (!$this->canSupport) return null;
            $cs = new Order_Service_Case($this->conn);
            $rows = $cs->inbox()['rows'];
            $late = 0; $unread = 0; $sample = array();
            foreach ($rows as $x) {
                $isLate = ($x['waiting'] !== null && $x['waiting'] >= self::SUPPORT_LATE_M);
                if ($x['unread'] > 0) $unread++;
                if ($isLate) $late++;
                if ($isLate || $x['unread'] > 0) $sample[] = $x;
            }
            usort($sample, function ($a, $b) { return ($b['waiting'] ?? 0) <=> ($a['waiting'] ?? 0); });
            $out = array();
            foreach (array_slice($sample, 0, self::SAMPLE) as $x) {
                $out[] = array('a' => $this->txt($x['who'], 30) . ' — أمر #' . $this->txt($x['no'], 30), 'm' => $x['waiting'], 'act' => 'inbox');
            }
            return array('key' => 'support', 'group' => 'urgent', 'sev' => $late ? 'high' : 'mid', 'title' => 'تذاكر الدعم تنتظر الرد',
                'count' => count($sample), 'hint' => "$unread غير مقروءة · $late متأخرة", 'rows' => $out, 'act' => 'inbox');
        });

        // ---- طلبات حذف بانتظار الإدارة ----
        $this->run($items, function () {
            return $this->ordersItem('delreq', 'urgent', 'high', 'طلبات حذف أوامر بانتظار الإدارة',
                "o.ORDER_SUCCESS = -1", array(), 'o.LAST_UPDATE ASC', 'o.LAST_UPDATE', '', self::DELREQ_ROWS);
        });

        // ---- أوامر قيد الشحن بلا مندوب ----
        $this->run($items, function () use ($open) {
            return $this->ordersItem('nocourier', 'urgent', 'high', 'أوامر جارٍ شحنها بدون مندوب',
                "o.ORDER_STATUS = 2 AND $open AND (o.DELIVERY_ID IS NULL OR o.DELIVERY_ID = 0)", array(), 'o.LAST_UPDATE ASC', 'o.LAST_UPDATE');
        });

        // ---- شحن متأخر ----
        $this->run($items, function () use ($open) {
            $cut = $this->ago(self::SHIP_DAYS * 86400);
            $age = 'COALESCE(o.ATTEMPT_STARTED_AT, o.SHIPPING_DATE, o.LAST_UPDATE)';
            $it = $this->ordersItem('slowship', 'urgent', 'mid', 'شحن متأخر (أكثر من ' . self::SHIP_DAYS . ' أيام)',
                "o.ORDER_STATUS = 2 AND $open AND o.DELIVERY_ID > 0 AND $age < ?", array($cut), "$age ASC", $age);
            if ($it && $it['count'] > 0) { // أكثر المناديب تأخرًا
                list($sc, $sp) = $this->scope();
                $st = $this->conn->prepare("SELECT u.FORENAME, u.LASTNAME, COUNT(*) AS C FROM orders o LEFT JOIN users u ON u.USER_ID = o.DELIVERY_ID
                    WHERE o.ORDER_STATUS = 2 AND $open AND o.DELIVERY_ID > 0 AND $age < ?$sc GROUP BY o.DELIVERY_ID, u.FORENAME, u.LASTNAME ORDER BY C DESC LIMIT 3");
                $st->execute(array_merge(array($cut), $sp));
                $p = array();
                foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $p[] = $this->txt(trim($r['FORENAME'] . ' ' . $r['LASTNAME']), 30) . ' (' . (int)$r['C'] . ')';
                $it['hint'] = $p ? 'أكثرهم: ' . implode(' · ', $p) : '';
            }
            return $it;
        });

        // ---- نفاد المخزون / أقل من الحد الأدنى (للمخازن التي تُصرف منها أوامر البيع) ----
        $this->run($items, function () {
            if (!$this->canStock || $this->storeId === null) return null;
            $base = "FROM stores_product sp JOIN product_codes pc ON pc.PRO_CODE = sp.PRO_CODE JOIN products p ON p.PRO_ID = pc.PRODUCT_ID
                     JOIN stores s ON s.STO_ID = sp.STO_ID WHERE sp.STO_ID = " . (int)$this->storeId;
            $res = array();
            foreach (array('out' => "AND sp.STO_QTY <= 0", 'low' => "AND sp.STO_QTY > 0 AND pc.CODE_MIN_STOCK > 0 AND sp.STO_QTY <= pc.CODE_MIN_STOCK") as $k => $cond) {
                $st = $this->conn->prepare("SELECT COUNT(*) $base $cond"); $st->execute(); $c = (int)$st->fetchColumn();
                $rows = array();
                if ($c > 0) {
                    $st = $this->conn->prepare("SELECT p.PRO_NAME, pc.PRO_CODE, s.STO_NAME, sp.STO_QTY, pc.CODE_MIN_STOCK $base $cond ORDER BY sp.STO_QTY ASC LIMIT " . self::SAMPLE);
                    $st->execute();
                    foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                        $rows[] = array('a' => $this->txt($r['PRO_NAME'], 40) . ' (' . $this->txt($r['PRO_CODE'], 20) . ')',
                            'b' => $this->txt($r['STO_NAME'], 30) . ' · المتاح ' . (float)$r['STO_QTY'] . ($k === 'low' ? ' / الحد ' . (float)$r['CODE_MIN_STOCK'] : ''));
                    }
                }
                $res[$k] = array($c, $rows);
            }
            return array(
                array('key' => 'outstock', 'group' => 'stock', 'sev' => 'high', 'title' => 'أصناف نفد رصيدها', 'count' => $res['out'][0], 'hint' => 'الرصيد صفر أو أقل في مخزن تُصرف منه الأوامر', 'rows' => $res['out'][1]),
                array('key' => 'lowstock', 'group' => 'stock', 'sev' => 'mid', 'title' => 'أصناف تحت الحد الأدنى', 'count' => $res['low'][0], 'hint' => 'الرصيد أقل من أو يساوي حد إعادة الطلب للصنف', 'rows' => $res['low'][1]),
            );
        });

        // ---- نقص يعطّل أوامر قيد التأكيد ----
        $this->run($items, function () use ($open) {
            if (!$this->canStock || !$this->ordersAllowed()) return null;
            list($sc, $sp) = $this->scope();
            $st = $this->conn->prepare("SELECT x.PRO_CODE, x.D, COALESCE(sp.STO_QTY, 0) AS Q, p.PRO_NAME, s.STO_NAME, x.N
                FROM (SELECT o.STO_ID, op.PRO_CODE, SUM(op.QTY) AS D, COUNT(DISTINCT o.ORDER_ID) AS N
                      FROM orders o JOIN order_product op ON op.ORDER_ID = o.ORDER_ID
                      WHERE o.ORDER_STATUS = 0 AND $open$sc GROUP BY o.STO_ID, op.PRO_CODE) x
                LEFT JOIN stores_product sp ON sp.STO_ID = x.STO_ID AND sp.PRO_CODE = x.PRO_CODE
                LEFT JOIN product_codes pc ON pc.PRO_CODE = x.PRO_CODE
                LEFT JOIN products p ON p.PRO_ID = pc.PRODUCT_ID
                LEFT JOIN stores s ON s.STO_ID = x.STO_ID
                WHERE x.D > COALESCE(sp.STO_QTY, 0) ORDER BY (x.D - COALESCE(sp.STO_QTY, 0)) DESC LIMIT 200");
            $st->execute($sp);
            $all = $st->fetchAll(PDO::FETCH_ASSOC);
            $rows = array();
            foreach (array_slice($all, 0, self::SAMPLE) as $r) {
                $rows[] = array('a' => $this->txt($r['PRO_NAME'] ?: $r['PRO_CODE'], 40), 'b' => 'مطلوب ' . (float)$r['D'] . ' · متاح ' . (float)$r['Q'] . ' · ' . (int)$r['N'] . ' أمر');
            }
            return array('key' => 'shortage', 'group' => 'stock', 'sev' => 'high', 'title' => 'نقص يعطّل أوامر قيد التأكيد', 'count' => count($all),
                'hint' => 'المطلوب في الأوامر المفتوحة أكبر من المتاح بالمخزن', 'rows' => $rows);
        });

        // ---- أوامر قيد التأكيد قديمة ----
        $this->run($items, function () use ($open) {
            return $this->ordersItem('unconfirmed', 'work', 'mid', 'أوامر قيد التأكيد منذ أكثر من ' . self::CONFIRM_HOURS . ' ساعة',
                "o.ORDER_STATUS = 0 AND $open AND o.DATE_CREATED < ?", array($this->ago(self::CONFIRM_HOURS * 3600)), 'o.DATE_CREATED ASC', 'o.DATE_CREATED');
        });

        // ---- موعد الشحن المحدد فات ولم يُشحن ----
        $this->run($items, function () use ($open) {
            return $this->ordersItem('planover', 'work', 'mid', 'فات موعد شحنها ولم تُشحن',
                "o.ORDER_STATUS IN (0,1) AND $open AND o.DELIVERY_DATE < ?", array($this->now), 'o.DELIVERY_DATE ASC', 'o.DELIVERY_DATE');
        });

        // ---- قيد التجهيز ولم تُطبع ----
        $this->run($items, function () use ($open) {
            return $this->ordersItem('notprinted', 'work', 'mid', 'قيد التجهيز ولم تُطبع (+' . self::PRINT_HOURS . ' ساعة)',
                "o.ORDER_STATUS = 1 AND o.PRINT = 0 AND $open AND o.LAST_UPDATE < ?", array($this->ago(self::PRINT_HOURS * 3600)), 'o.LAST_UPDATE ASC', 'o.LAST_UPDATE');
        });

        // ---- مرفوض / مرتجع جديد ----
        $this->run($items, function () {
            $w = "o.ORDER_STATUS IN (5,6,7) AND o.LAST_UPDATE >= ?";
            $p = array($this->ago(self::EVENT_HOURS * 3600));
            $it = $this->ordersItem('events', 'events', 'info', 'مرفوض أو مرتجع خلال آخر ' . self::EVENT_HOURS . ' ساعة', $w, $p, 'o.LAST_UPDATE DESC', 'o.LAST_UPDATE');
            if ($it && $it['count'] > 0) {
                list($sc, $sp) = $this->scope();
                $st = $this->conn->prepare("SELECT o.ORDER_STATUS, COUNT(*) AS C FROM orders o WHERE $w$sc GROUP BY o.ORDER_STATUS");
                $st->execute(array_merge($p, $sp));
                $nm = array(5 => 'مرفوض', 6 => 'مرتجع', 7 => 'مرتجع جزئي'); $h = array();
                foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $h[] = $nm[(int)$r['ORDER_STATUS']] . ' ' . (int)$r['C'];
                $it['hint'] = implode(' · ', $h);
            }
            return $it;
        });

        // ---- غياب موظفي خدمة العملاء (لمن يملك صلاحية CSAbsence) ----
        $cfg = null;
        $this->run($items, function () use (&$cfg) {
            if ($this->adm === null) return null;
            $cp = new CS_Presence($this->conn, (int)($_SESSION['USER_ID'] ?? 0), $this->adm, $this->storeId);
            $cfg = $cp->canView() ? array('minutes' => $cp->minutes(), 'canManage' => $cp->canManage()) : null;
            return $cp->alertItem(self::SAMPLE);
        });

        $active = 0; $high = false;
        foreach ($items as $it) { if ($it['count'] > 0) { $active++; if ($it['sev'] === 'high') $high = true; } }
        return array('items' => $items, 'active' => $active, 'high' => $high, 'now' => $this->now, 'cs' => $cfg);
    }
}
