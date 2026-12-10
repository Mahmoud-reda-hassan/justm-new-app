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

    // حدود زمنية (قابلة للتعديل من هنا فقط)
    const CONFIRM_HOURS  = 24;  // أمر قيد التأكيد أقدم من
    const PRINT_HOURS    = 12;  // أمر قيد التجهيز لم يُطبع منذ
    const SHIP_DAYS      = 3;   // أمر جارٍ شحنه أقدم من
    const EVENT_HOURS    = 24;  // نافذة "رفض/مرتجع جديد"
    const SUPPORT_LATE_M = 30;  // انتظار تذكرة الدعم بالدقائق
    const SAMPLE         = 5;   // عدد الأسطر المعروضة لكل بند

    public function __construct($db) { $this->conn = $db; }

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
    private function ordersItem($key, $group, $sev, $title, $where, $params, $orderBy, $ageExpr, $hint = '') {
        $st = $this->conn->prepare("SELECT COUNT(*) FROM orders o WHERE $where");
        $st->execute($params);
        $count = (int)$st->fetchColumn();
        $rows = array();
        if ($count > 0) {
            $st = $this->conn->prepare("SELECT o.SUB_ORDER_ID, o.EXISTS_ID, $ageExpr AS T FROM orders o WHERE $where ORDER BY $orderBy LIMIT " . self::SAMPLE);
            $st->execute($params);
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                $rows[] = array('a' => 'أمر #' . $this->txt($r['SUB_ORDER_ID'], 30), 'm' => $this->minsSince($r['T']), 'ex' => (int)$r['EXISTS_ID']);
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

    public function summary() {
        $this->now = $this->dbNow();
        $items = array();
        $open = "o.ORDER_SUCCESS = 0 AND o.EXISTS_ID NOT IN (5,13)"; // غير مغلق وغير ملغي

        // ---- تذاكر الدعم ----
        $this->run($items, function () {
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
                "o.ORDER_SUCCESS = -1", array(), 'o.LAST_UPDATE ASC', 'o.LAST_UPDATE');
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
            if ($it['count'] > 0) { // أكثر المناديب تأخرًا
                $st = $this->conn->prepare("SELECT u.FORENAME, u.LASTNAME, COUNT(*) AS C FROM orders o LEFT JOIN users u ON u.USER_ID = o.DELIVERY_ID
                    WHERE o.ORDER_STATUS = 2 AND $open AND o.DELIVERY_ID > 0 AND $age < ? GROUP BY o.DELIVERY_ID, u.FORENAME, u.LASTNAME ORDER BY C DESC LIMIT 3");
                $st->execute(array($cut));
                $p = array();
                foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $p[] = $this->txt(trim($r['FORENAME'] . ' ' . $r['LASTNAME']), 30) . ' (' . (int)$r['C'] . ')';
                $it['hint'] = $p ? 'أكثرهم: ' . implode(' · ', $p) : '';
            }
            return $it;
        });

        // ---- نفاد المخزون / أقل من الحد الأدنى (للمخازن التي تُصرف منها أوامر البيع) ----
        $this->run($items, function () {
            $base = "FROM stores_product sp JOIN product_codes pc ON pc.PRO_CODE = sp.PRO_CODE JOIN products p ON p.PRO_ID = pc.PRODUCT_ID
                     JOIN stores s ON s.STO_ID = sp.STO_ID WHERE sp.STO_ID IN (SELECT DISTINCT STO_ID FROM orders)";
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
            $st = $this->conn->prepare("SELECT x.PRO_CODE, x.D, COALESCE(sp.STO_QTY, 0) AS Q, p.PRO_NAME, s.STO_NAME, x.N
                FROM (SELECT o.STO_ID, op.PRO_CODE, SUM(op.QTY) AS D, COUNT(DISTINCT o.ORDER_ID) AS N
                      FROM orders o JOIN order_product op ON op.ORDER_ID = o.ORDER_ID
                      WHERE o.ORDER_STATUS = 0 AND $open GROUP BY o.STO_ID, op.PRO_CODE) x
                LEFT JOIN stores_product sp ON sp.STO_ID = x.STO_ID AND sp.PRO_CODE = x.PRO_CODE
                LEFT JOIN product_codes pc ON pc.PRO_CODE = x.PRO_CODE
                LEFT JOIN products p ON p.PRO_ID = pc.PRODUCT_ID
                LEFT JOIN stores s ON s.STO_ID = x.STO_ID
                WHERE x.D > COALESCE(sp.STO_QTY, 0) ORDER BY (x.D - COALESCE(sp.STO_QTY, 0)) DESC LIMIT 200");
            $st->execute();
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
            if ($it['count'] > 0) {
                $st = $this->conn->prepare("SELECT o.ORDER_STATUS, COUNT(*) AS C FROM orders o WHERE $w GROUP BY o.ORDER_STATUS");
                $st->execute($p);
                $nm = array(5 => 'مرفوض', 6 => 'مرتجع', 7 => 'مرتجع جزئي'); $h = array();
                foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $h[] = $nm[(int)$r['ORDER_STATUS']] . ' ' . (int)$r['C'];
                $it['hint'] = implode(' · ', $h);
            }
            return $it;
        });

        $active = 0; $high = false;
        foreach ($items as $it) { if ($it['count'] > 0) { $active++; if ($it['sev'] === 'high') $high = true; } }
        return array('items' => $items, 'active' => $active, 'high' => $high, 'now' => $this->now);
    }
}
