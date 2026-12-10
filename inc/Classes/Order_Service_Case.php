<?php
/**
 * مساحة عمل تذاكر الدعم (للإدارة): بناء "لقطات" بيانات الأمر لإرسالها للمسوّق داخل الشات.
 * - الكل للقراءة فقط: لا يغيّر الأمر ولا المخزون ولا الحسابات.
 * - اللقطة تُبنى من الخادم من قاعدة البيانات ولا تُصدَّق بيانات المتصفح.
 * - ما يخرج للمسوّق: بدون أسعار تكلفة وبدون أرقام مخزون دقيقة (حالة توفر فقط).
 */
class Order_Service_Case {
    private $conn;
    private static $extCache = null;
    private static $metaCache = null;
    const TYPES = array('order', 'log', 'ship', 'stock');
    const DECISIONS = array(
        'expedite_done' => 'تم استعجال الشحن',
        'retry_delivery' => 'إعادة محاولة التسليم',
        'rejected'      => 'تعذّر تنفيذ الطلب',
        'info'          => 'تم الرد على استفسارك',
    );
    private static $MOVE = array(0=>'بدء الشحن',1=>'قيد الاسترداد',2=>'تم الاسترداد',3=>'تم التسليم',4=>'تسليم جزئى',5=>'مرفوض',
        6=>'تسويه مخزنيه',7=>'تسويه ماليه',8=>'مرتجع بعد البيع',9=>'مرتجع جزئى بعد البيع',10=>'رفض العميل ارجع المنتجات',11=>'تم تسوية المرتجع ماليا');

    /** اسم حركة الشحن (للاستخدام في شاشات العرض الأخرى) */
    public static function moveName($m) { return isset(self::$MOVE[(int)$m]) ? self::$MOVE[(int)$m] : 'حركة شحن'; }

    public function __construct($db) { $this->conn = $db; }

    /** هل أعمدة مساحة العمل موجودة؟ (الكود يعمل بدونها) */
    public static function extReady($db) {
        if (self::$extCache !== null) return self::$extCache;
        try {
            $st = $db->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'order_service_text' AND COLUMN_NAME IN ('OSTX_KIND','OSTX_INTERNAL','OSTX_PAYLOAD')");
            $st->execute();
            self::$extCache = ((int)$st->fetchColumn() === 3);
        } catch (Exception $e) { self::$extCache = false; }
        return self::$extCache;
    }
    public static function metaReady($db) {
        if (self::$metaCache !== null) return self::$metaCache;
        try {
            $st = $db->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'order_service' AND COLUMN_NAME IN ('OS_ASSIGNED_TO','OS_PRIORITY','OS_FIRST_REPLY_AT')");
            $st->execute();
            self::$metaCache = ((int)$st->fetchColumn() === 3);
            return self::$metaCache;
        } catch (Exception $e) { return false; }
    }

    private static function clean($v, $max = 160) {
        $v = trim(strip_tags((string)$v));
        return mb_strlen($v, 'UTF-8') > $max ? mb_substr($v, 0, $max, 'UTF-8') . '…' : $v;
    }

    private function orderIdOf($osid) {
        $st = $this->conn->prepare('SELECT ORDER_ID FROM order_service WHERE OS_ID = ? LIMIT 1');
        $st->bindValue(1, (int)$osid, PDO::PARAM_INT);
        $st->execute();
        $r = $st->fetchColumn();
        return $r ? (int)$r : 0;
    }

    /** يبني لقطة من نوع معيّن للتذكرة. يعيد array (payload) أو null */
    public function snapshot($osid, $type) {
        if (!in_array($type, self::TYPES, true)) return null;
        $oid = $this->orderIdOf($osid);
        if (!$oid) return null;
        switch ($type) {
            case 'order': return $this->snapOrder($oid);
            case 'log':   return $this->snapLog($oid);
            case 'ship':  return $this->snapShip($oid);
            case 'stock': return $this->snapStock($oid);
        }
        return null;
    }

    private function snapOrder($oid) {
        $st = $this->conn->prepare("SELECT A.SUB_ORDER_ID, A.DATE_CREATED, A.SHIPPING_DATE, A.DELIVERED_DATE, C.STA_NAME,
                H.CLIENT_NAME, K.CI_NAME, CONCAT(F.FORENAME,' ',F.LASTNAME) AS COURIER,
                (SELECT COUNT(*) FROM order_product P WHERE P.ORDER_ID = A.ORDER_ID) AS ITEMS
            FROM orders A
            LEFT JOIN order_statuse C ON A.ORDER_STATUS = C.STA_ID
            LEFT JOIN addresses G ON A.ADDRESS_ID = G.ADDRESS_ID
            LEFT JOIN client H ON G.CLIENT_ID = H.CLIENT_ID
            LEFT JOIN city K ON A.CITY_ID = K.CI_ID
            LEFT JOIN users F ON A.DELIVERY_ID = F.USER_ID
            WHERE A.ORDER_ID = ? LIMIT 1");
        $st->bindValue(1, $oid, PDO::PARAM_INT);
        $st->execute();
        $r = $st->fetch(PDO::FETCH_ASSOC);
        if (!$r) return null;
        return array('t' => 'order', 'no' => self::clean($r['SUB_ORDER_ID'], 30), 'status' => self::clean($r['STA_NAME'], 40),
            'client' => self::clean($r['CLIENT_NAME'], 60), 'city' => self::clean($r['CI_NAME'], 40),
            'courier' => trim((string)$r['COURIER']) !== '' ? self::clean($r['COURIER'], 60) : '',
            'created' => (string)$r['DATE_CREATED'], 'shipped' => (string)$r['SHIPPING_DATE'], 'delivered' => (string)$r['DELIVERED_DATE'],
            'items' => (int)$r['ITEMS']);
    }

    private function snapLog($oid) {
        $st = $this->conn->prepare('SELECT DATE_ACTION, LOG_TEXT FROM orders_log WHERE ORDER_ID = ? ORDER BY LOG_ID DESC LIMIT 8');
        $st->bindValue(1, $oid, PDO::PARAM_INT);
        $st->execute();
        $rows = array();
        while ($r = $st->fetch(PDO::FETCH_ASSOC)) {
            $rows[] = array('d' => (string)$r['DATE_ACTION'], 'x' => self::clean(str_replace('*', ' — ', $r['LOG_TEXT']), 140));
        }
        return array('t' => 'log', 'rows' => array_reverse($rows));
    }

    private function snapShip($oid) {
        $st = $this->conn->prepare("SELECT S.movement_type, S.MOVING_DATE, CONCAT(U.FORENAME,' ',U.LASTNAME) AS COURIER
            FROM shipping_movement S LEFT JOIN users U ON S.delivery_id = U.USER_ID
            WHERE S.shipment_orders = ? ORDER BY S.MOVING_DATE, S.shipmov_id LIMIT 12");
        $st->bindValue(1, $oid, PDO::PARAM_INT);
        $st->execute();
        $rows = array();
        while ($r = $st->fetch(PDO::FETCH_ASSOC)) {
            $m = (int)$r['movement_type'];
            $rows[] = array('d' => (string)$r['MOVING_DATE'], 'x' => isset(self::$MOVE[$m]) ? self::$MOVE[$m] : 'حركة شحن',
                'by' => trim((string)$r['COURIER']) !== '' ? self::clean($r['COURIER'], 50) : '');
        }
        return array('t' => 'ship', 'rows' => $rows);
    }

    /** حالة توفر منتجات الأمر باستعلام المخزون نفسه المستخدم في النظام (USER_QTY). للمسوّق: حالة فقط */
    private function snapStock($oid) {
        $st = $this->conn->prepare("SELECT P.PRO_CODE, P.QTY, A.STO_ID, PR.PRO_NAME, PO.OPT_JSON
            FROM order_product P JOIN orders A ON A.ORDER_ID = P.ORDER_ID
            LEFT JOIN product_codes PC ON PC.PRO_CODE = P.PRO_CODE
            LEFT JOIN products PR ON PR.PRO_ID = PC.PRODUCT_ID
            LEFT JOIN product_options_view PO ON PO.PRO_CODE = P.PRO_CODE
            WHERE P.ORDER_ID = ?");
        $st->bindValue(1, $oid, PDO::PARAM_INT);
        $st->execute();
        $items = $st->fetchAll(PDO::FETCH_ASSOC);
        if (!$items) return array('t' => 'stock', 'rows' => array());
        $stoId = (int)$items[0]['STO_ID'];
        $codes = array_values(array_unique(array_map(function ($i) { return (string)$i['PRO_CODE']; }, $items)));
        require_once __DIR__ . '/Order_tbl.php';
        $ot = new Order_tbl($this->conn);
        $avail = array();
        $sql = $ot->proStore($codes, $stoId);
        foreach ($this->conn->query($sql)->fetchAll(PDO::FETCH_ASSOC) as $r) { $avail[(string)$r['PRO_CODE']] = (float)$r['USER_QTY']; }
        $rows = array();
        foreach ($items as $i) {
            $have = isset($avail[(string)$i['PRO_CODE']]) ? $avail[(string)$i['PRO_CODE']] : 0;
            $need = (float)$i['QTY'];
            $state = $have >= $need ? ($have - $need < 2 ? 'low' : 'ok') : ($have > 0 ? 'low' : 'none');
            $rows[] = array('n' => self::clean($i['PRO_NAME'], 70), 'o' => self::optText($i['OPT_JSON']), 'q' => $need, 's' => $state);
        }
        return array('t' => 'stock', 'rows' => $rows);
    }

    private static function optText($json) {
        $a = json_decode((string)$json, true);
        if (!is_array($a)) return '';
        $parts = array();
        array_walk_recursive($a, function ($v) use (&$parts) { if (is_scalar($v) && trim((string)$v) !== '') $parts[] = (string)$v; });
        return self::clean(implode(' / ', array_slice($parts, 0, 4)), 60);
    }

    /** أرقام المخزون الدقيقة للإدارة فقط (لا تُخزَّن في رسالة) */
    public function stockNumbers($osid) {
        $oid = $this->orderIdOf($osid);
        if (!$oid) return array();
        $st = $this->conn->prepare('SELECT P.PRO_CODE, P.QTY, A.STO_ID FROM order_product P JOIN orders A ON A.ORDER_ID = P.ORDER_ID WHERE P.ORDER_ID = ?');
        $st->bindValue(1, $oid, PDO::PARAM_INT);
        $st->execute();
        $items = $st->fetchAll(PDO::FETCH_ASSOC);
        if (!$items) return array();
        require_once __DIR__ . '/Order_tbl.php';
        $ot = new Order_tbl($this->conn);
        $codes = array_values(array_unique(array_map(function ($i) { return (string)$i['PRO_CODE']; }, $items)));
        $out = array();
        foreach ($this->conn->query($ot->proStore($codes, (int)$items[0]['STO_ID']))->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $out[] = array('code' => $r['PRO_CODE'], 'name' => $r['PRO_NAME'], 'store' => (float)$r['STORE_QTY'], 'user' => (float)$r['USER_QTY'], 'admin' => (float)$r['ADMIN_QTY']);
        }
        return $out;
    }

    public static function decisionPayload($code, $note = '') {
        if (!isset(self::DECISIONS[$code])) return null;
        return array('t' => 'decision', 'code' => $code, 'text' => self::DECISIONS[$code], 'note' => self::clean($note, 200));
    }

    /** مسؤول/أولوية التذكرة (للإدارة). assign: 'me' | 'none' | null (بلا تغيير). priority: 0..2 | null */
    public function setMeta($osid, $assign, $priority, $userId) {
        if (!self::metaReady($this->conn)) return array('e', 'يلزم تشغيل سكريبت التحديث أولاً (SUPPORT_CASE_WORKSPACE.sql)');
        $sets = array(); $vals = array();
        if ($assign === 'me')   { $sets[] = 'OS_ASSIGNED_TO = ?';  $vals[] = (int)$userId; }
        if ($assign === 'none') { $sets[] = 'OS_ASSIGNED_TO = NULL'; }
        if ($priority !== null && in_array((int)$priority, array(0, 1, 2), true)) { $sets[] = 'OS_PRIORITY = ?'; $vals[] = (int)$priority; }
        if (!$sets) return array('e', 'لا يوجد تغيير');
        $vals[] = (int)$osid;
        $st = $this->conn->prepare('UPDATE order_service SET ' . implode(', ', $sets) . ' WHERE OS_ID = ? AND OS_STATUSE = 0');
        $st->execute($vals);
        return $st->rowCount() > 0 ? array('s', 'تم التحديث') : array('e', 'لم يتم التحديث (التذكرة مغلقة أو لا تغيير)');
    }

    /** صندوق وارد التذاكر المفتوحة للإدارة. waiting = دقائق انتظار رد الإدارة (إن كانت آخر رسالة من غيرها) */
    public function inbox() {
        $ext  = self::extReady($this->conn);
        $meta = self::metaReady($this->conn);
        $vis  = $ext ? ' AND x.OSTX_INTERNAL = 0 ' : '';
        $sql = "SELECT os.OS_ID, os.ORDER_ID, o.SUB_ORDER_ID, os.OS_DATE_OPEN, t.OST_TYPE,
                   CONCAT(u.FORENAME,' ',u.LASTNAME) AS UNAME,
                   lm.OSTX_MSG AS LAST_MSG, lm.OSTX_DATE AS LAST_DATE, lm.USER_TYPE AS LAST_TYPE,
                   TIMESTAMPDIFF(MINUTE, lm.OSTX_DATE, NOW()) AS AGE_MIN,
                   (SELECT COUNT(*) FROM order_service_text x WHERE x.OS_ID = os.OS_ID AND x.USER_TYPE <> 1 AND x.OSTX_READ = 0) AS UNREAD"
                . ($meta ? ", os.OS_ASSIGNED_TO, os.OS_PRIORITY, CONCAT(au.FORENAME,' ',au.LASTNAME) AS ASSIGNED_NAME" : "")
                . " FROM order_service os
                   JOIN orders o ON o.ORDER_ID = os.ORDER_ID
                   LEFT JOIN order_service_type t ON t.OST_ID = os.OST_ID
                   LEFT JOIN users u ON u.USER_ID = os.USER_ID"
                . ($meta ? " LEFT JOIN users au ON au.USER_ID = os.OS_ASSIGNED_TO" : "")
                . " LEFT JOIN order_service_text lm ON lm.OSTX_ID = (
                        SELECT x.OSTX_ID FROM order_service_text x WHERE x.OS_ID = os.OS_ID $vis
                        ORDER BY x.OSTX_DATE DESC, x.OSTX_ID DESC LIMIT 1)
                   WHERE os.OS_STATUSE = 0
                   ORDER BY os.OS_ID DESC LIMIT 300";
        $rows = array();
        foreach ($this->conn->query($sql)->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $fromOther = ($r['LAST_TYPE'] !== null && (int)$r['LAST_TYPE'] !== 1);
            $rows[] = array(
                'osid' => (int)$r['OS_ID'], 'oid' => (int)$r['ORDER_ID'], 'no' => self::clean($r['SUB_ORDER_ID'], 30),
                'type' => self::clean($r['OST_TYPE'], 40), 'who' => self::clean($r['UNAME'], 60),
                'last' => self::clean(html_entity_decode((string)$r['LAST_MSG'], ENT_QUOTES, 'UTF-8'), 90), 'lastAt' => (string)$r['LAST_DATE'],
                'waiting' => $fromOther ? (int)$r['AGE_MIN'] : null,
                'unread' => (int)$r['UNREAD'], 'opened' => (string)$r['OS_DATE_OPEN'],
                'assignedTo' => $meta ? ($r['OS_ASSIGNED_TO'] !== null ? (int)$r['OS_ASSIGNED_TO'] : null) : null,
                'assignedName' => $meta ? trim((string)$r['ASSIGNED_NAME']) : '',
                'priority' => $meta ? (int)$r['OS_PRIORITY'] : 1,
            );
        }
        return array('rows' => $rows, 'meta' => $meta, 'me' => (int)($_SESSION['USER_ID'] ?? 0));
    }
}
