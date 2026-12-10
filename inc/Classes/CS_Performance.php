<?php
/**
 * لوحة أداء خدمة العملاء (قراءة فقط) من بيانات موجودة أصلًا، بدون تعديل قاعدة البيانات:
 *  - موظفو خدمة العملاء: من سجل الأوامر (orders_log) حركات "تحويل امر البع الى : <الحالة الإدارية>" (المستخدم + الوقت + الحالة الهدف).
 *  - المناديب: من crm_order_logs (مكالمات/رسائل تأكيد الشحن) حيث employee_type = 'delivery'.
 * نقاط ينبغي أن يعرفها قارئ الأرقام:
 *  - مدة المكالمة تأتي من عدّاد المتصفح (مؤشر لا دليل)، وتُستبعد القيم الشاذة.
 *  - زمن أول إجراء يُحسب فقط للأوامر التي أُنشئت داخل الفترة (لأن وقت الإنشاء معروف).
 *  - جودة التأكيد = من الأوامر التي حسمت نتيجتها (تسليم/ارتجاع/رفض/إلغاء) كم نسبة التي انتهت بتسليم.
 */
class CS_Performance {
    const MAX_DAYS     = 92;
    const MAX_ROWS     = 30000;
    const MIN_SAMPLE   = 20;      // أقل عدد قرارات لاعتبار النسبة ذات دلالة
    const MAX_DAY_CALL = 21600;   // أقصى مدة تُحتسب لمكالمة واحدة في الوقت الضائع (6 ساعات)
    const MAX_CALL_SEC = 3600;    // مكالمة أطول من ساعة تُعتبر عدّادًا منسيًا
    const TRANSFER_TXT = 'تحويل امر البع الى';

    private $conn;
    private $storeId;
    private $exName = array();    // EXISTS_ID => اسم
    private $nameEx = array();    // اسم => EXISTS_ID
    private $warn   = array();
    private $lim    = array('min' => 15, 'max' => 600);
    public function setLimits(array $l) { $this->lim = $l; }

    public function __construct($db, $storeId) { $this->conn = $db; $this->storeId = $storeId === null ? null : (int)$storeId; }

    /** null لو لا صلاحية CSPerformance.view أو لا مخزن لفرع المستخدم */
    public static function fromSession($db) {
        $us  = (isset($_SESSION['USER_SCRIPT']) && is_string($_SESSION['USER_SCRIPT'])) ? @unserialize($_SESSION['USER_SCRIPT'], array('allowed_classes' => false)) : null;
        $v   = (is_array($us) && isset($us['Admin']['CSPerformance']['view'])) ? $us['Admin']['CSPerformance']['view'] : false;
        if (!($v === true || $v === 'true' || $v === 1 || $v === '1')) return null;
        $sid = null;
        try {
            $st = $db->prepare("SELECT STO_ID FROM stores WHERE STTY_ID = 2 AND BRANCH_ID = ? LIMIT 1");
            $st->execute(array((int)($_SESSION['BRANCH_ID'] ?? 0)));
            $x = $st->fetchColumn(); $sid = $x === false ? null : (int)$x;
        } catch (Throwable $e) { $sid = null; }
        return new self($db, $sid);
    }

    public static function range($from, $to) {
        $f = strtotime((string)$from); $t = strtotime((string)$to);
        if (!$t) $t = time();
        if (!$f) $f = $t - 6 * 86400;
        if ($f > $t) { $x = $f; $f = $t; $t = $x; }
        if (($t - $f) / 86400 > self::MAX_DAYS - 1) $f = $t - (self::MAX_DAYS - 1) * 86400;
        return array(date('Y-m-d', $f), date('Y-m-d', $t));
    }

    private static function median(array $a) {
        if (!$a) return null; sort($a); $n = count($a); $m = (int)($n / 2);
        return $n % 2 ? $a[$m] : ($a[$m - 1] + $a[$m]) / 2;
    }
    private static function avg(array $a) { return $a ? array_sum($a) / count($a) : null; }
    private static function pct($n, $d) { return $d > 0 ? round($n * 100 / $d, 1) : null; }
    private function clsEx($id) { // تصنيف الحالة الإدارية الهدف
        $id = (int)$id;
        if ($id === 7) return 'prep';
        if ($id === 6) return 'courier';
        if ($id === 2 || $id === 3 || $id === 4) return 'hold';
        if ($id === 5 || $id === 13) return 'cancel';
        return 'other';
    }
    /** نتيجة الأمر الحالية: good / bad / open */
    private static function outcome($status, $exists) {
        $s = (int)$status; $e = (int)$exists;
        if ($s === 3 || $s === 4) return 'good';
        if ($s === 5 || $s === 6 || $s === 7 || $e === 5 || $e === 13) return 'bad';
        return 'open';
    }

    private function loadExists() {
        foreach ($this->conn->query("SELECT EXISTS_ID, EXISTS_NAME FROM order_exists")->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $n = trim((string)$r['EXISTS_NAME']);
            $this->exName[(int)$r['EXISTS_ID']] = $n; $this->nameEx[$n] = (int)$r['EXISTS_ID'];
        }
    }
    private function userNames(array $ids) {
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
        if (!$ids) return array();
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $st = $this->conn->prepare("SELECT USER_ID, FORENAME, LASTNAME FROM users WHERE USER_ID IN ($ph)");
        $st->execute($ids);
        $o = array();
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $o[(int)$r['USER_ID']] = trim(strip_tags($r['FORENAME'] . ' ' . $r['LASTNAME']));
        return $o;
    }
    private function parseTarget($txt) {
        $p = mb_strpos($txt, self::TRANSFER_TXT, 0, 'UTF-8');
        if ($p === false) return null;
        $rest = mb_substr($txt, $p + mb_strlen(self::TRANSFER_TXT, 'UTF-8'), null, 'UTF-8');
        $rest = trim(ltrim(trim($rest), ':'));
        $rest = trim(html_entity_decode($rest, ENT_QUOTES, 'UTF-8'));
        return $rest === '' ? null : $rest;
    }

    public function run($from, $to) {
        list($f, $t) = self::range($from, $to);
        $end = date('Y-m-d', strtotime($t) + 86400);
        $out = array('range' => array('from' => $f, 'to' => $t), 'cs' => array('kpi' => array(), 'rows' => array()), 'couriers' => array('kpi' => array(), 'rows' => array()), 'warn' => array());
        if ($this->storeId === null) { $out['warn'][] = 'فرع المستخدم بلا مخزن بيع، لا بيانات.'; return $out; }
        $this->loadExists();
        $out['limits'] = $this->lim;
        try { $out['cs'] = $this->csStaff($f, $end); } catch (Throwable $e) { error_log('CS_Performance cs: ' . $e->getMessage()); $out['warn'][] = 'تعذّر حساب أداء خدمة العملاء.'; }
        try { $out['couriers'] = $this->couriers($f, $end); } catch (Throwable $e) { error_log('CS_Performance dl: ' . $e->getMessage()); $out['warn'][] = 'تعذّر حساب أداء المناديب.'; }
        $out['warn'] = array_merge($out['warn'], $this->warn);
        return $out;
    }

    private function csStaff($f, $end) {
        $st = $this->conn->prepare("SELECT L.ORDER_ID, L.USER_ACTION, L.DATE_ACTION, L.LOG_TEXT, o.DATE_CREATED, o.ORDER_STATUS, o.EXISTS_ID
            FROM orders_log L JOIN orders o ON o.ORDER_ID = L.ORDER_ID
            WHERE L.DATE_ACTION >= ? AND L.DATE_ACTION < ? AND L.LOG_TEXT LIKE ? AND o.STO_ID = ?
            ORDER BY L.ORDER_ID, L.DATE_ACTION LIMIT " . (int)(self::MAX_ROWS + 1));
        $st->execute(array($f . ' 00:00:00', $end . ' 00:00:00', '%' . self::TRANSFER_TXT . '%', $this->storeId));
        $rows = $st->fetchAll(PDO::FETCH_ASSOC);
        if (count($rows) > self::MAX_ROWS) { array_pop($rows); $this->warn[] = 'الفترة كبيرة: عُرضت أول ' . self::MAX_ROWS . ' حركة فقط، قصّر الفترة لنتائج كاملة.'; }

        $U = array(); $unknown = 0; $seenOrder = array(); $lastPrep = array(); $total = 0;
        $get = function ($uid) use (&$U) {
            if (!isset($U[$uid])) $U[$uid] = array('uid' => $uid, 'total' => 0, 'orders' => array(), 'prep' => 0, 'courier' => 0, 'hold' => 0, 'cancel' => 0, 'other' => 0, 'first' => array(), 'qg' => 0, 'qb' => 0);
            return $U[$uid];
        };
        foreach ($rows as $r) {
            $uid = (int)$r['USER_ACTION']; if ($uid <= 0) continue;
            $tn  = $this->parseTarget($r['LOG_TEXT']);
            $ex  = ($tn !== null && isset($this->nameEx[$tn])) ? $this->nameEx[$tn] : null;
            if ($ex === null) $unknown++;
            $cls = $ex === null ? 'other' : $this->clsEx($ex);
            $u = $get($uid);
            $u['total']++; $u[$cls]++; $u['orders'][(int)$r['ORDER_ID']] = true;
            $oid = (int)$r['ORDER_ID'];
            if (!isset($seenOrder[$oid])) { // أول حركة تحويل للأمر داخل الفترة
                $seenOrder[$oid] = true;
                $c = strtotime((string)$r['DATE_CREATED']); $a = strtotime((string)$r['DATE_ACTION']);
                if ($c && $a && $c >= strtotime($f . ' 00:00:00') && $a >= $c) $u['first'][] = $a - $c;
            }
            if ($ex === 7) $lastPrep[$oid] = array($uid, self::outcome($r['ORDER_STATUS'], $r['EXISTS_ID']));
            $U[$uid] = $u; $total++;
        }
        foreach ($lastPrep as $oid => $v) { $o = $v[1]; if ($o === 'good') $U[$v[0]]['qg']++; elseif ($o === 'bad') $U[$v[0]]['qb']++; }
        if ($total && $unknown / $total > 0.2) $this->warn[] = 'جزء من حركات التحويل لم يُطابق اسم حالة معروفة (' . $unknown . ' من ' . $total . ') وصُنّف "أخرى".';

        $X = $this->extras($f, $end);
        foreach ($X as $uid => $x) { if (!isset($U[$uid])) $get($uid); }
        $names = $this->userNames(array_keys($U));
        $list = array(); $allFirst = array(); $sum = array('total' => 0, 'prep' => 0, 'courier' => 0, 'cancel' => 0, 'qg' => 0, 'qb' => 0);
        foreach ($U as $uid => $u) {
            $dec = $u['qg'] + $u['qb'];
            $list[] = array('uid' => $uid, 'name' => isset($names[$uid]) ? $names[$uid] : ('مستخدم #' . $uid), 'total' => $u['total'], 'orders' => count($u['orders']),
                'prep' => $u['prep'], 'courier' => $u['courier'], 'hold' => $u['hold'], 'cancel' => $u['cancel'], 'other' => $u['other'],
                'firstN' => count($u['first']), 'firstMed' => ($m = self::median($u['first'])) === null ? null : (int)round($m), 'firstAvg' => ($a = self::avg($u['first'])) === null ? null : (int)round($a),
                'qDecided' => $dec, 'qGood' => $u['qg'], 'qBad' => $u['qb'], 'qPct' => self::pct($u['qg'], $dec), 'qSmall' => $dec < self::MIN_SAMPLE,
                'calls' => isset($X[$uid]) ? $X[$uid]['calls'] : 0, 'retries' => isset($X[$uid]) ? $X[$uid]['retries'] : 0, 'skipped' => isset($X[$uid]) ? $X[$uid]['skipped'] : 0,
                'absN' => isset($X[$uid]) ? $X[$uid]['absN'] : 0, 'absSec' => isset($X[$uid]) ? $X[$uid]['absSec'] : 0,
                'cEarly' => isset($X[$uid]) ? $X[$uid]['early'] : 0, 'cOk' => isset($X[$uid]) ? $X[$uid]['ok'] : 0, 'cLate' => isset($X[$uid]) ? $X[$uid]['late'] : 0,
                'cDurAvg' => isset($X[$uid]) && ($a2 = self::avg($X[$uid]['dur'])) !== null ? (int)round($a2) : null);
            $allFirst = array_merge($allFirst, $u['first']);
            foreach (array('total', 'prep', 'courier', 'cancel', 'qg', 'qb') as $k) $sum[$k] += $u[$k];
        }
        usort($list, function ($a, $b) { return $b['total'] - $a['total']; });
        $dec = $sum['qg'] + $sum['qb'];
        return array('kpi' => array('actions' => $sum['total'], 'staff' => count($list), 'prep' => $sum['prep'], 'courier' => $sum['courier'], 'cancel' => $sum['cancel'],
            'firstMed' => ($m = self::median($allFirst)) === null ? null : (int)round($m), 'qPct' => self::pct($sum['qg'], $dec), 'qDecided' => $dec), 'rows' => $list);
    }

    /**
     * يوم عمل واحد لكل موظف: أول/آخر مكالمة وحركة، ساعات التواجد، الوقت الضائع (ما زاد عن الحد الأقصى للمكالمة)، وصافي الساعات،
     * وجدول الحالات: كم أمرًا دخل كل حالة بتحويله وكم خرج منها (المصدر = آخر تحويل مسجّل على الأمر قبله، وإلا "قيد المراجعه").
     */
    public function day($date) {
        $t = strtotime((string)$date); if (!$t) $t = time();
        $d = date('Y-m-d', $t); $a = $d . ' 00:00:00'; $b = date('Y-m-d', $t + 86400) . ' 00:00:00';
        $out = array('day' => $d, 'rows' => array(), 'limits' => $this->lim, 'warn' => array());
        if ($this->storeId === null) { $out['warn'][] = 'فرع المستخدم بلا مخزن بيع، لا بيانات.'; return $out; }
        $this->loadExists();
        $U = array();
        $get = function ($uid) use (&$U) { if (!isset($U[$uid])) $U[$uid] = array('calls' => array(), 'acts' => array(), 'wasted' => 0, 'long' => 0, 'in' => array(), 'out' => array(), 'moves' => 0, 'nr' => array()); };
        // المكالمات
        try {
            $st = $this->conn->prepare("SELECT c.EMPLOYEE_ID, c.CREATED_AT, c.call_duration_sec FROM crm_order_logs c JOIN orders o ON o.ORDER_ID = c.ORDER_ID
                WHERE c.employee_type = 'admin' AND c.ACTION_TYPE = 'call' AND c.CREATED_AT >= ? AND c.CREATED_AT < ? AND o.STO_ID = ?");
            $st->execute(array($a, $b, $this->storeId));
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                $u = (int)$r['EMPLOYEE_ID']; $get($u); $ts = strtotime($r['CREATED_AT']); if (!$ts) continue;
                $U[$u]['calls'][] = $ts; $U[$u]['acts'][] = $ts;
                $s = min((int)$r['call_duration_sec'], self::MAX_DAY_CALL);
                if ($s > $this->lim['max']) { $U[$u]['wasted'] += $s - $this->lim['max']; $U[$u]['long']++; }
            }
        } catch (Throwable $e) { error_log('CS_Performance day calls: ' . $e->getMessage()); $out['warn'][] = 'تعذّر قراءة المكالمات.'; }
        // التحويلات
        try {
            $st = $this->conn->prepare("SELECT L.ORDER_ID, L.USER_ACTION, L.DATE_ACTION, L.LOG_TEXT FROM orders_log L JOIN orders o ON o.ORDER_ID = L.ORDER_ID
                WHERE L.DATE_ACTION >= ? AND L.DATE_ACTION < ? AND L.LOG_TEXT LIKE ? AND o.STO_ID = ? ORDER BY L.ORDER_ID, L.DATE_ACTION LIMIT " . (int)(self::MAX_ROWS + 1));
            $st->execute(array($a, $b, '%' . self::TRANSFER_TXT . '%', $this->storeId));
            $rows = $st->fetchAll(PDO::FETCH_ASSOC);
            if (count($rows) > self::MAX_ROWS) { array_pop($rows); $out['warn'][] = 'عدد التحويلات كبير، عُرضت أول ' . self::MAX_ROWS . ' فقط.'; }
            $oids = array(); foreach ($rows as $r) $oids[(int)$r['ORDER_ID']] = true;
            // آخر تحويل سابق لكل أمر قبل بداية اليوم: يُستخدم كمصدر لأول تحويل في اليوم
            $prev = array();
            foreach (array_chunk(array_keys($oids), 500) as $chunk) {
                $ph = implode(',', array_fill(0, count($chunk), '?'));
                $q = $this->conn->prepare("SELECT ORDER_ID, DATE_ACTION, LOG_TEXT FROM orders_log WHERE ORDER_ID IN ($ph) AND DATE_ACTION < ? AND LOG_TEXT LIKE ? ORDER BY ORDER_ID, DATE_ACTION");
                $q->execute(array_merge($chunk, array($a, '%' . self::TRANSFER_TXT . '%')));
                foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) { $n = $this->parseTarget($r['LOG_TEXT']); if ($n !== null) $prev[(int)$r['ORDER_ID']] = $n; }
            }
            $last = $prev;
            foreach ($rows as $r) {
                $oid = (int)$r['ORDER_ID']; $uid = (int)$r['USER_ACTION']; $tn = $this->parseTarget($r['LOG_TEXT']);
                $src = isset($last[$oid]) ? $last[$oid] : (isset($this->exName[1]) ? $this->exName[1] : 'قيد المراجعه');
                if ($tn !== null) $last[$oid] = $tn;
                if ($uid <= 0) continue; $get($uid);
                $ts = strtotime($r['DATE_ACTION']); if ($ts) $U[$uid]['acts'][] = $ts;
                $U[$uid]['moves']++;
                $tid = ($tn !== null && isset($this->nameEx[$tn])) ? $this->nameEx[$tn] : 0;
                if (in_array($tid, array(4, 5, 13), true) && $ts) $U[$uid]['nr'][] = array($tid, $oid, $ts);
                if ($tn !== null) $U[$uid]['in'][$tn] = (isset($U[$uid]['in'][$tn]) ? $U[$uid]['in'][$tn] : 0) + 1;
                $U[$uid]['out'][$src] = (isset($U[$uid]['out'][$src]) ? $U[$uid]['out'][$src] : 0) + 1;
            }
        } catch (Throwable $e) { error_log('CS_Performance day moves: ' . $e->getMessage()); $out['warn'][] = 'تعذّر قراءة التحويلات.'; }
        // محاولات الاتصال المسجّلة على كل أمر قبل تحويله إلى "لا يستجيب" / "إلغاء" / "إلغاء لعدم الرد"
        $nrOids = array(); foreach ($U as $u) foreach ($u['nr'] as $x) $nrOids[$x[1]] = true;
        $calls = array();
        try {
            foreach (array_chunk(array_keys($nrOids), 500) as $chunk) {
                $ph = implode(',', array_fill(0, count($chunk), '?'));
                $q = $this->conn->prepare("SELECT ORDER_ID, CREATED_AT FROM crm_order_logs WHERE employee_type = 'admin' AND ACTION_TYPE = 'call' AND ORDER_ID IN ($ph) AND CREATED_AT < ?");
                $q->execute(array_merge($chunk, array($b)));
                foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) { $ts = strtotime($r['CREATED_AT']); if ($ts) $calls[(int)$r['ORDER_ID']][] = $ts; }
            }
        } catch (Throwable $e) { error_log('CS_Performance day attempts: ' . $e->getMessage()); }
        $names = $this->userNames(array_keys($U));
        $hm = function ($ts) { return $ts ? date('H:i', $ts) : null; };
        foreach ($U as $uid => $u) {
            $acts = $u['acts']; if (!$acts) continue;
            $first = min($acts); $lastT = max($acts); $span = $lastT - $first; $w = (int)$u['wasted'];
            $st = array(); foreach (array_unique(array_merge(array_keys($u['in']), array_keys($u['out']))) as $n) $st[] = array('name' => $n, 'in' => isset($u['in'][$n]) ? $u['in'][$n] : 0, 'out' => isset($u['out'][$n]) ? $u['out'][$n] : 0);
            usort($st, function ($x, $y) { return ($y['in'] + $y['out']) - ($x['in'] + $x['out']); });
            $out['rows'][] = array('uid' => $uid, 'name' => isset($names[$uid]) ? $names[$uid] : ('مستخدم #' . $uid),
                'firstCall' => $u['calls'] ? $hm(min($u['calls'])) : null, 'lastCall' => $u['calls'] ? $hm(max($u['calls'])) : null,
                'firstAct' => $hm($first), 'lastAct' => $hm($lastT), 'spanSec' => $span, 'wastedSec' => $w, 'netSec' => max(0, $span - $w),
                'calls' => count($u['calls']), 'longCalls' => $u['long'], 'moves' => $u['moves'], 'statuses' => $st, 'noresp' => $this->noResp($u['nr'], $calls));
        }
        usort($out['rows'], function ($x, $y) { return $y['spanSec'] - $x['spanSec']; });
        return $out;
    }

    /** لكل حالة (4 لا يستجيب، 5 إلغاء، 13 إلغاء لعدم الرد): عدد الأوامر، ومجموع محاولات الاتصال المسجّلة قبل التحويل، وعدد الأوامر التي حُوّلت بلا أي محاولة مسجّلة */
    private function noResp(array $nr, array $calls) {
        $lab = array(4 => 'العميل لا يستجيب', 5 => 'إلغاء أمر البيع', 13 => 'إلغاء لعدم الرد'); $o = array();
        foreach ($lab as $id => $name) {
            $n = 0; $att = 0; $zero = 0; $seen = array();
            foreach ($nr as $x) {
                if ($x[0] !== $id) continue;
                $n++; $c = 0;
                if (isset($calls[$x[1]])) foreach ($calls[$x[1]] as $ct) if ($ct <= $x[2]) $c++;
                $att += $c; if ($c === 0) $zero++;
            }
            if ($n > 0) $o[] = array('id' => $id, 'name' => $name, 'orders' => $n, 'attempts' => $att, 'zero' => $zero, 'avg' => round($att / $n, 1));
        }
        return $o;
    }

    /** مكالمات موظفي خدمة العملاء (crm_order_logs/admin) وغيابهم (cs_absence_log إن وُجد): [uid => [...]] */
    private function extras($f, $end) {
        $X = array(); $z = function () { return array('calls' => 0, 'retries' => 0, 'skipped' => 0, 'absN' => 0, 'absSec' => 0, 'early' => 0, 'ok' => 0, 'late' => 0, 'dur' => array()); };
        try {
            $st = $this->conn->prepare("SELECT c.EMPLOYEE_ID, c.RESULT, c.NOTES, c.call_duration_sec FROM crm_order_logs c JOIN orders o ON o.ORDER_ID = c.ORDER_ID
                WHERE c.employee_type = 'admin' AND c.ACTION_TYPE = 'call' AND c.CREATED_AT >= ? AND c.CREATED_AT < ? AND o.STO_ID = ?");
            $st->execute(array($f . ' 00:00:00', $end . ' 00:00:00', $this->storeId));
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                $u = (int)$r['EMPLOYEE_ID']; if (!isset($X[$u])) $X[$u] = $z();
                $X[$u]['calls']++;
                if ($r['RESULT'] === 'call_later') $X[$u]['retries']++;
                $d = (int)$r['call_duration_sec'];
                if ($d > 0) { $X[$u][$d < $this->lim['min'] ? 'early' : ($d > $this->lim['max'] ? 'late' : 'ok')]++; if ($d <= self::MAX_CALL_SEC) $X[$u]['dur'][] = $d; }
                if (($r['RESULT'] === null || $r['RESULT'] === '') && strpos((string)$r['NOTES'], 'لم يتم الاتصال') !== false) $X[$u]['skipped']++;
            }
        } catch (Throwable $e) { error_log('CS_Performance extras calls: ' . $e->getMessage()); }
        try {
            $st = $this->conn->prepare("SELECT USER_ID, COUNT(*) AS N, SUM(DURATION_SEC) AS S FROM cs_absence_log WHERE ENDED_AT >= ? AND ENDED_AT < ? GROUP BY USER_ID");
            $st->execute(array($f . ' 00:00:00', $end . ' 00:00:00'));
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) { $u = (int)$r['USER_ID']; if (!isset($X[$u])) $X[$u] = $z(); $X[$u]['absN'] = (int)$r['N']; $X[$u]['absSec'] = (int)$r['S']; }
        } catch (Throwable $e) { /* الجدول غير موجود بعد: لا غياب */ }
        return $X;
    }

    private function couriers($f, $end) {
        $st = $this->conn->prepare("SELECT c.ORDER_ID, c.EMPLOYEE_ID, c.ACTION_TYPE, c.RESULT, c.call_duration_sec, c.CREATED_AT, o.ORDER_STATUS, o.EXISTS_ID
            FROM crm_order_logs c JOIN orders o ON o.ORDER_ID = c.ORDER_ID
            WHERE c.employee_type = 'delivery' AND c.CREATED_AT >= ? AND c.CREATED_AT < ? AND o.STO_ID = ?
            ORDER BY c.ORDER_ID, c.CREATED_AT LIMIT " . (int)(self::MAX_ROWS + 1));
        $st->execute(array($f . ' 00:00:00', $end . ' 00:00:00', $this->storeId));
        $rows = $st->fetchAll(PDO::FETCH_ASSOC);
        if (count($rows) > self::MAX_ROWS) { array_pop($rows); $this->warn[] = 'الفترة كبيرة: عُرضت أول ' . self::MAX_ROWS . ' سجل مناديب فقط.'; }

        // وقت دخول الأمر لمرحلة تأكيد المندوب (ex=6) من سجل الأمر: لحساب زمن أول مكالمة
        $firstRow = array(); $orderIds = array();
        foreach ($rows as $r) { $o = (int)$r['ORDER_ID']; if (!isset($firstRow[$o])) { $firstRow[$o] = $r; $orderIds[] = $o; } }
        $entry = $this->entryTimes($orderIds, 6, $f);

        $C = array(); $blank = 0; $lastConf = array();
        foreach ($rows as $r) {
            $uid = (int)$r['EMPLOYEE_ID'];
            if (!isset($C[$uid])) $C[$uid] = array('actions' => 0, 'calls' => 0, 'msgs' => 0, 'orders' => array(), 'res' => array(), 'dur' => array(), 'first' => array(), 'qg' => 0, 'qb' => 0, 'early' => 0, 'ok' => 0, 'late' => 0);
            $c = &$C[$uid];
            $c['actions']++; $c['orders'][(int)$r['ORDER_ID']] = true;
            if ($r['ACTION_TYPE'] === 'call') { $c['calls']++; $d = (int)$r['call_duration_sec']; if ($d > 0) { $c[$d < $this->lim['min'] ? 'early' : ($d > $this->lim['max'] ? 'late' : 'ok')]++; } if ($d >= 1 && $d <= self::MAX_CALL_SEC) $c['dur'][] = $d; }
            else $c['msgs']++;
            $res = (string)$r['RESULT']; if ($res === '') { $res = '_blank'; $blank++; }
            $c['res'][$res] = (isset($c['res'][$res]) ? $c['res'][$res] : 0) + 1;
            if (($res === 'confirmed' || $res === 'editaddress')) $lastConf[(int)$r['ORDER_ID']] = array($uid, self::outcome($r['ORDER_STATUS'], $r['EXISTS_ID']));
            unset($c);
        }
        foreach ($firstRow as $oid => $r) {
            if (!isset($entry[$oid])) continue;
            $a = strtotime((string)$r['CREATED_AT']); if ($a && $a >= $entry[$oid]) $C[(int)$r['EMPLOYEE_ID']]['first'][] = $a - $entry[$oid];
        }
        foreach ($lastConf as $oid => $v) { if ($v[1] === 'good') $C[$v[0]]['qg']++; elseif ($v[1] === 'bad') $C[$v[0]]['qb']++; }
        if ($blank) $this->warn[] = $blank . ' سجل مندوب بنتيجة فارغة. غالبًا عمود RESULT في crm_order_logs لا يحتوي قيمة "phone_off" (الهاتف مغلق). راجع تعريف العمود.';

        $names = $this->userNames(array_keys($C));
        $list = array(); $allFirst = array(); $S = array('actions' => 0, 'conf' => 0, 'resTotal' => 0, 'qg' => 0, 'qb' => 0);
        foreach ($C as $uid => $c) {
            $r = $c['res']; $g = function ($k) use ($r) { return isset($r[$k]) ? $r[$k] : 0; };
            $conf = $g('confirmed') + $g('editaddress'); $nores = $g('no_answer') + $g('phone_off') + $g('wrong_number'); $post = $g('postponement'); $canc = $g('cancelled'); $recall = $g('recall');
            $resTotal = array_sum($r) - $g('_blank'); $dec = $c['qg'] + $c['qb'];
            $list[] = array('uid' => $uid, 'name' => isset($names[$uid]) ? $names[$uid] : ('مستخدم #' . $uid), 'actions' => $c['actions'], 'calls' => $c['calls'], 'msgs' => $c['msgs'], 'orders' => count($c['orders']),
                'attemptsPerOrder' => count($c['orders']) ? round($c['actions'] / count($c['orders']), 1) : null,
                'conf' => $conf, 'nores' => $nores, 'post' => $post, 'cancel' => $canc, 'recall' => $recall,
                'confPct' => self::pct($conf, $resTotal), 'noresPct' => self::pct($nores, $resTotal), 'resTotal' => $resTotal,
                'durAvg' => ($a = self::avg($c['dur'])) === null ? null : (int)round($a), 'durN' => count($c['dur']),
                'firstN' => count($c['first']), 'firstMed' => ($m = self::median($c['first'])) === null ? null : (int)round($m),
                'qDecided' => $dec, 'qGood' => $c['qg'], 'qBad' => $c['qb'], 'qPct' => self::pct($c['qg'], $dec), 'qSmall' => $dec < self::MIN_SAMPLE,
                'cEarly' => $c['early'], 'cOk' => $c['ok'], 'cLate' => $c['late']);
            $allFirst = array_merge($allFirst, $c['first']);
            $S['actions'] += $c['actions']; $S['conf'] += $conf; $S['resTotal'] += $resTotal; $S['qg'] += $c['qg']; $S['qb'] += $c['qb'];
        }
        usort($list, function ($a, $b) { return $b['actions'] - $a['actions']; });
        $dec = $S['qg'] + $S['qb'];
        return array('kpi' => array('actions' => $S['actions'], 'couriers' => count($list), 'confPct' => self::pct($S['conf'], $S['resTotal']),
            'firstMed' => ($m = self::median($allFirst)) === null ? null : (int)round($m), 'qPct' => self::pct($S['qg'], $dec), 'qDecided' => $dec), 'rows' => $list);
    }

    /** آخر وقت دخول لكل أمر لحالة إدارية معينة قبل/أثناء الفترة: [ORDER_ID => timestamp] (من نص سجل الأمر) */
    private function entryTimes(array $orderIds, $exId, $f) {
        $name = isset($this->exName[$exId]) ? $this->exName[$exId] : null;
        if ($name === null || !$orderIds) return array();
        $out = array();
        foreach (array_chunk($orderIds, 500) as $chunk) {
            $ph = implode(',', array_fill(0, count($chunk), '?'));
            $st = $this->conn->prepare("SELECT ORDER_ID, DATE_ACTION, LOG_TEXT FROM orders_log WHERE ORDER_ID IN ($ph) AND LOG_TEXT LIKE ? ORDER BY ORDER_ID, DATE_ACTION");
            $st->execute(array_merge($chunk, array('%' . self::TRANSFER_TXT . '%')));
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                if ($this->parseTarget($r['LOG_TEXT']) === $name) $out[(int)$r['ORDER_ID']] = strtotime((string)$r['DATE_ACTION']);
            }
        }
        return $out;
    }
}
