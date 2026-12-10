<?php
/**
 * البحث الموحد في القائمة الرئيسية (للإدارة): أوامر + عملاء + منتجات + اختصارات شاشات.
 * قراءة فقط. كل قسم يتقيّد بصلاحيات المستخدم ونطاق فرعه:
 *  - الأوامر: نفس نطاق Admin_Alerts (مخزن الفرع + حالات قوائم الأوامر المسموحة + View_order).
 *  - العملاء: Clients.View        - المنتجات: Products.View (بدون أي سعر تكلفة)
 */
class Admin_Search {
    const PER_SECTION = 5;
    const PRODUCT_ROWS = 6;

    private $conn;
    private $al;

    public function __construct($db, Admin_Alerts $al) { $this->conn = $db; $this->al = $al; }

    public static function fromSession($db) { return new self($db, Admin_Alerts::fromSession($db)); }

    /** تنظيف النص: أرقام عربية→لاتينية، حذف المحارف الخاصة، حد 40 حرفًا. يرجع '' لو قصير جدًا */
    public static function clean($q) {
        $q = (string)$q;
        $q = strtr($q, array('٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9'));
        $q = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $q);
        $q = trim(preg_replace('/\s+/u', ' ', strip_tags($q)));
        $q = function_exists('mb_substr') ? mb_substr($q, 0, 40, 'UTF-8') : substr($q, 0, 40);
        $len = function_exists('mb_strlen') ? mb_strlen($q, 'UTF-8') : strlen($q);
        $digits = ($q !== '' && ctype_digit(str_replace(' ', '', $q)));
        if ($len < ($digits ? 3 : 2)) return '';
        return $q;
    }
    /** نمط LIKE آمن (ESCAPE '!'): يهرب ! % _ ثم يحيط بـ % */
    public static function like($q) { return '%' . str_replace(array('!', '%', '_'), array('!!', '!%', '!_'), $q) . '%'; }

    public function run($raw) {
        $q = self::clean($raw);
        $out = array('q' => $q, 'orders' => array(), 'clients' => array(), 'products' => array(), 'links' => array());
        if ($q === '') return $out;
        $like = self::like($q);
        $try = function ($f, $default) { try { return $f(); } catch (Throwable $e) { error_log('Admin_Search: ' . $e->getMessage()); return $default; } };

        $out['orders'] = $try(function () use ($like) { return $this->al->searchOrders($like, self::PER_SECTION); }, array());
        if ($this->al->can('Clients', 'View')) $out['clients'] = $try(function () use ($like) { return $this->clients($like); }, array());
        if ($this->al->can('Products', 'View')) $out['products'] = $try(function () use ($like) { return $this->products($like); }, array());
        $out['links'] = $this->links($q);
        return $out;
    }

    public function clientOrders($cid) {
        // لا نعرض أوامر عميل إلا لمن يرى العملاء أو لديه صلاحية قوائم الأوامر (النطاق نفسه يحميها)
        return $this->al->clientOrders($cid, 20);
    }

    private function clients($like) {
        $st = $this->conn->prepare("SELECT c.CLIENT_ID, c.CLIENT_NAME, MIN(t.TEL_NUMBER) AS TEL
            FROM client c LEFT JOIN telephones t ON t.CLIENT_ID = c.CLIENT_ID
            WHERE c.CLIENT_NAME LIKE ? ESCAPE '!' OR t.TEL_NUMBER LIKE ? ESCAPE '!'
            GROUP BY c.CLIENT_ID, c.CLIENT_NAME ORDER BY c.CLIENT_ID DESC LIMIT " . (int)self::PER_SECTION);
        $st->execute(array($like, $like));
        $rows = $st->fetchAll(PDO::FETCH_ASSOC);
        $counts = $this->al->clientOrderCounts(array_map(function ($r) { return $r['CLIENT_ID']; }, $rows));
        $out = array();
        foreach ($rows as $r) {
            $out[] = array('id' => (int)$r['CLIENT_ID'], 'n' => $this->t($r['CLIENT_NAME'], 70), 'tel' => $this->t($r['TEL'], 20), 'oc' => isset($counts[(int)$r['CLIENT_ID']]) ? $counts[(int)$r['CLIENT_ID']] : 0);
        }
        return $out;
    }

    private function products($like) {
        $sid = $this->al->storeIdValue();
        $sql = "SELECT pc.PRO_CODE, pc.CODE_PRICE, p.PRO_NAME, %s AS OPT, COALESCE(sp.STO_QTY, 0) AS QTY
            FROM product_codes pc JOIN products p ON p.PRO_ID = pc.PRODUCT_ID
            LEFT JOIN stores_product sp ON sp.PRO_CODE = pc.PRO_CODE AND sp.STO_ID = ? %s
            WHERE p.PRO_NAME LIKE ? ESCAPE '!' OR pc.PRO_CODE LIKE ? ESCAPE '!' ORDER BY p.PRO_NAME, pc.PRO_CODE LIMIT " . (int)self::PRODUCT_ROWS;
        try { // عرض الخيارات اختياري
            $st = $this->conn->prepare(sprintf($sql, 'pov.OPT_JSON', 'LEFT JOIN product_options_view pov ON pov.PRO_CODE = pc.PRO_CODE'));
            $st->execute(array($sid === null ? 0 : $sid, $like, $like));
        } catch (Throwable $e) {
            $st = $this->conn->prepare(sprintf($sql, 'NULL', ''));
            $st->execute(array($sid === null ? 0 : $sid, $like, $like));
        }
        $out = array();
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $out[] = array('code' => $this->t($r['PRO_CODE'], 30), 'n' => $this->t($r['PRO_NAME'], 80), 'o' => $this->opt($r['OPT']), 'p' => (float)$r['CODE_PRICE'],
                'q' => (float)$r['QTY'], 'store' => $sid !== null);
        }
        return $out;
    }

    /** اختصارات شاشات مسموحة للمستخدم وتطابق النص */
    private function links($q) {
        $defs = array(
            array('العملاء',        'ti-users',   '?Go=Clients',               $this->al->can('Clients', 'View'),                 array('عميل', 'عملاء', 'clients')),
            array('المنتجات',       'ti-package', '?Go=Products',              $this->al->can('Products', 'View'),                array('منتج', 'منتجات', 'products')),
            array('قائمة كل الأوامر', 'ti-list',  '?Go=Orderlist&ty=1&ex=0',    $this->al->can('orderlist_ex0', 'View_order_list'), array('اوامر', 'أوامر', 'امر', 'أمر', 'orders')),
        );
        $out = array();
        foreach ($defs as $d) {
            if (!$d[3]) continue;
            $hit = (mb_stripos($d[0], $q, 0, 'UTF-8') !== false);
            foreach ($d[4] as $k) { if (!$hit && mb_stripos($k, $q, 0, 'UTF-8') !== false) $hit = true; }
            if ($hit) $out[] = array('t' => $d[0], 'i' => $d[1], 'u' => $d[2]);
        }
        return $out;
    }

    private function t($v, $max) {
        $v = trim(strip_tags((string)$v));
        return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
    }
    private function opt($json) {
        $a = json_decode((string)$json, true);
        if (!is_array($a)) return '';
        $parts = array();
        array_walk_recursive($a, function ($v) use (&$parts) { if (is_scalar($v) && trim((string)$v) !== '') $parts[] = (string)$v; });
        return $this->t(implode(' / ', array_slice($parts, 0, 4)), 60);
    }
}
