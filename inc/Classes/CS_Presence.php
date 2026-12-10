<?php
/**
 * مكالمات موظفي خدمة العملاء + غيابهم عن الشاشة.
 *  - المكالمة: صف في crm_order_logs (employee_type='admin', ACTION_TYPE='call'). "أعد المحاولة بعد 15 دقيقة" = RESULT 'call_later' + NEXT_FOLLOW_UP.
 *  - الغياب: صف في cs_absence_log (PHASE1L). بدونه كل وظائف الغياب تتعطل بصمت ولا تتأثر المكالمات.
 *  - تحويل حالة الأمر لا يتم هنا: يتم من مسار التحويل المعتاد بصلاحيات المستخدم، وهذا الكلاس يسجّل المكالمة فقط.
 */
class CS_Presence {
    const SNOOZE_MIN = 15;
    const SNOOZE_MAX = 720; // أقصى مدة إخفاء بالدقائق (12 ساعة)
    const MAX_AWAY   = 604800; // أسبوع
    const MAX_CALL   = 3600;
    const FLAG       = 'CS_ABSENCE_MINUTES';
    const RESULTS    = array('confirmed', 'postponement', 'no_answer', 'phone_closed', 'call_later', 'wrong_number', 'cancelled', 'recall', 'editaddress');
    const TRACK_EX   = array(1, 2, 3, 4, 13);

    private $conn; private $uid; private $adm; private $storeId;

    public function __construct($db, $uid, array $adm, $storeId) { $this->conn = $db; $this->uid = (int)$uid; $this->adm = $adm; $this->storeId = $storeId === null ? null : (int)$storeId; }

    public static function fromSession($db) {
        $us  = (isset($_SESSION['USER_SCRIPT']) && is_string($_SESSION['USER_SCRIPT'])) ? @unserialize($_SESSION['USER_SCRIPT'], array('allowed_classes' => false)) : null;
        $adm = (is_array($us) && isset($us['Admin']) && is_array($us['Admin'])) ? $us['Admin'] : array();
        $sid = null;
        try {
            $st = $db->prepare("SELECT STO_ID FROM stores WHERE STTY_ID = 2 AND BRANCH_ID = ? LIMIT 1");
            $st->execute(array((int)($_SESSION['BRANCH_ID'] ?? 0)));
            $x = $st->fetchColumn(); $sid = $x === false ? null : (int)$x;
        } catch (Throwable $e) { $sid = null; }
        return new self($db, (int)($_SESSION['USER_ID'] ?? 0), $adm, $sid);
    }

    private function yes($key, $act) { $v = isset($this->adm[$key][$act]) ? $this->adm[$key][$act] : false; return $v === true || $v === 'true' || $v === 1 || $v === '1'; }
    public function canView()   { return $this->yes('CSAbsence', 'view') || $this->yes('CSAbsence', 'manage'); }
    public function canManage() { return $this->yes('CSAbsence', 'manage'); }
    /** يُراقَب غيابه: موظف عنده قائمة تأكيد/متابعة (ex1-4,13) */
    public function tracked() { foreach (self::TRACK_EX as $e) if ($this->yes('orderlist_ex' . $e, 'View_order_list')) return true; return false; }

    private function tableReady() { try { $this->conn->query("SELECT 1 FROM cs_absence_log WHERE 1 = 0"); return true; } catch (Throwable $e) { return false; } }

    public function minutes() {
        try {
            $st = $this->conn->prepare("SELECT flag_value FROM system_flags WHERE flag_key = ?"); $st->execute(array(self::FLAG));
            $v = $st->fetchColumn(); if ($v === false) return 0;
            return max(0, min(1440, (int)$v));
        } catch (Throwable $e) { return 0; }
    }

    public function config() {
        $on = $this->tracked() && $this->minutes() > 0 && $this->tableReady();
        return array('cs' => $this->tracked(), 'minutes' => $this->minutes(), 'track' => $on, 'canView' => $this->canView(), 'canManage' => $this->canManage(), 'snooze' => self::SNOOZE_MIN, 'snoozeMax' => self::SNOOZE_MAX);
    }

    /** يسجّل غيابًا انتهى الآن. يرجع id أو null (لا تسجيل: غير مراقَب/أقل من المدة/الجدول غير موجود) */
    public function report($awaySec) {
        $awaySec = (int)$awaySec;
        if (!$this->uid || !$this->tracked() || !$this->tableReady()) return null;
        $min = $this->minutes();
        if ($min <= 0 || $awaySec < $min * 60) return null;
        $awaySec = min($awaySec, self::MAX_AWAY);
        $end = date('Y-m-d H:i:s'); $start = date('Y-m-d H:i:s', time() - $awaySec);
        $dup = $this->conn->prepare("SELECT COUNT(*) FROM cs_absence_log WHERE USER_ID = ? AND ENDED_AT >= ?");
        $dup->execute(array($this->uid, date('Y-m-d H:i:s', time() - 60)));
        if ((int)$dup->fetchColumn() > 0) return null;
        $st = $this->conn->prepare("INSERT INTO cs_absence_log (USER_ID, STARTED_AT, ENDED_AT, DURATION_SEC) VALUES (?,?,?,?)");
        $st->execute(array($this->uid, $start, $end, $awaySec));
        return (int)$this->conn->lastInsertId();
    }

    /** بند التنبيه (لمن يملك view/manage). null لو لا صلاحية أو الجدول غير موجود */
    public function alertItem($rowsLimit = 5) {
        if (!$this->canView() || !$this->tableReady()) return null;
        $c = $this->conn->query("SELECT COUNT(*) FROM cs_absence_log WHERE ACK_AT IS NULL")->fetchColumn();
        $rows = array();
        $st = $this->conn->query("SELECT L.id, L.STARTED_AT, L.ENDED_AT, L.DURATION_SEC, U.FORENAME, U.LASTNAME FROM cs_absence_log L LEFT JOIN users U ON U.USER_ID = L.USER_ID
            WHERE L.ACK_AT IS NULL ORDER BY L.ENDED_AT DESC LIMIT " . (int)$rowsLimit);
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $m = (int)round($r['DURATION_SEC'] / 60);
            $nm = trim(strip_tags($r['FORENAME'] . ' ' . $r['LASTNAME']));
            $rows[] = array('a' => ($nm !== '' ? $nm : 'موظف') . ' — غاب ' . ($m >= 60 ? floor($m / 60) . ' س ' . ($m % 60) . ' د' : $m . ' د'),
                'b' => substr($r['STARTED_AT'], 5, 11) . ' ← ' . substr($r['ENDED_AT'], 11, 5), 'abs' => (int)$r['id']);
        }
        return array('key' => 'absence', 'group' => 'work', 'sev' => 'mid', 'title' => 'غياب موظفي خدمة العملاء عن الشاشة', 'count' => (int)$c,
            'hint' => 'أكثر من ' . $this->minutes() . ' دقيقة', 'rows' => $rows, 'canAck' => $this->canManage());
    }

    public function ack(array $ids) {
        if (!$this->canManage()) throw new Exception('لا تملك صلاحية إدارة الغياب');
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
        if (!$ids) return 0;
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $st = $this->conn->prepare("UPDATE cs_absence_log SET ACK_BY = ?, ACK_AT = ? WHERE ACK_AT IS NULL AND id IN ($ph)");
        $st->execute(array_merge(array($this->uid, date('Y-m-d H:i:s')), $ids));
        return $st->rowCount();
    }
    public function ackAll() {
        if (!$this->canManage()) throw new Exception('لا تملك صلاحية إدارة الغياب');
        $st = $this->conn->prepare("UPDATE cs_absence_log SET ACK_BY = ?, ACK_AT = ? WHERE ACK_AT IS NULL"); $st->execute(array($this->uid, date('Y-m-d H:i:s')));
        return $st->rowCount();
    }
    private function setFlag($key, $val) {
        $st = $this->conn->prepare("UPDATE system_flags SET flag_value = ?, updated_by = ? WHERE flag_key = ?");
        $st->execute(array((string)$val, $this->uid, $key));
        if ($st->rowCount() === 0) {
            $chk = $this->conn->prepare("SELECT COUNT(*) FROM system_flags WHERE flag_key = ?"); $chk->execute(array($key));
            if ((int)$chk->fetchColumn() === 0) { $i = $this->conn->prepare("INSERT INTO system_flags (flag_key, flag_value, updated_by) VALUES (?,?,?)"); $i->execute(array($key, (string)$val, $this->uid)); }
        }
    }
    public function setMinutes($m) {
        if (!$this->canManage()) throw new Exception('لا تملك صلاحية إدارة الغياب');
        $m = max(0, min(1440, (int)$m));
        $this->setFlag(self::FLAG, $m);
        return $m;
    }
    /** حدّا مدة المكالمة (ثواني) المستخدمان في تقرير الأداء فقط: أقل من الأدنى = مبكرة، أكبر من الأقصى = متأخرة */
    public static function callLimits($db) {
        $o = array('min' => 15, 'max' => 600);
        try {
            $st = $db->prepare("SELECT flag_key, flag_value FROM system_flags WHERE flag_key IN ('CS_CALL_MIN_SEC','CS_CALL_MAX_SEC')"); $st->execute();
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) { $v = (int)$r['flag_value']; if ($v > 0) $o[$r['flag_key'] === 'CS_CALL_MIN_SEC' ? 'min' : 'max'] = min($v, 86400); }
        } catch (Throwable $e) { /* الافتراضي */ }
        if ($o['min'] >= $o['max']) $o = array('min' => 15, 'max' => 600);
        return $o;
    }
    public function setCallLimits($min, $max) {
        if (!$this->canManage()) throw new Exception('لا تملك صلاحية إدارة الغياب');
        $min = (int)$min; $max = (int)$max;
        if ($min < 1 || $max < 1 || $min >= $max || $max > 86400) throw new Exception('الحد الأدنى يجب أن يكون أقل من الأقصى (بالثواني)');
        $this->setFlag('CS_CALL_MIN_SEC', $min); $this->setFlag('CS_CALL_MAX_SEC', $max);
        return array('min' => $min, 'max' => $max);
    }

    /** يسجّل مكالمة خدمة العملاء. $snooze = أعد المحاولة بعد 15 دقيقة. $result null = بلا نتيجة (تحويل لحالة بلا مقابل/تخطّي) */
    public function logCall($oid, $result, $sec, $note, $snooze, $mins = 0) {
        $oid = (int)$oid;
        if (!$this->uid || $oid <= 0) throw new Exception('بيانات غير صالحة');
        if ($this->storeId === null) throw new Exception('لا يوجد مخزن لفرعك');
        $st = $this->conn->prepare("SELECT ORDER_ID FROM orders WHERE ORDER_ID = ? AND STO_ID = ?"); $st->execute(array($oid, $this->storeId));
        if ($st->fetchColumn() === false) throw new Exception('الأمر غير موجود في فرعك');
        if ($snooze) $result = 'call_later';
        elseif ($result !== null && $result !== '' && !in_array($result, self::RESULTS, true)) throw new Exception('نتيجة غير معروفة');
        if ($result === '') $result = null;
        $sec = max(0, min(self::MAX_CALL, (int)$sec));
        $mins = (int)$mins; if ($mins < 1) $mins = self::SNOOZE_MIN; $mins = min($mins, self::SNOOZE_MAX);
        $next = $snooze ? date('Y-m-d H:i:s', time() + $mins * 60) : null;
        $note = mb_substr(trim(strip_tags((string)$note)), 0, 250, 'UTF-8');
        $ins = $this->conn->prepare("INSERT INTO crm_order_logs (ORDER_ID, EMPLOYEE_ID, employee_type, ACTION_TYPE, RESULT, call_duration_sec, NEXT_FOLLOW_UP, NOTES) VALUES (?,?,?,?,?,?,?,?)");
        $ins->execute(array($oid, $this->uid, 'admin', 'call', $result, $sec, $next, $note === '' ? null : $note));
        // المحاولة المؤجلة تُسجَّل أيضًا في سجل الأمر (يظهر في "آخر الإجراءات"). النص لا يحتوي عبارة التحويل حتى لا يُحسب تحويلًا في تقارير الأداء
        if ($snooze) {
            try {
                $this->conn->prepare("INSERT INTO orders_log (ORDER_ID, USER_ACTION, LOG_TEXT) VALUES (?, ?, ?)")
                     ->execute(array($oid, $this->uid, 'تأجيل محاولة اتصال بالعميل ' . $mins . ' دقيقة، تعود للقائمة الساعة ' . date('H:i', strtotime($next))));
            } catch (Throwable $e) { /* السجل الإضافي لا يمنع تسجيل المكالمة */ }
        }
        return array('next' => $next);
    }

    /** شرط SQL لإخفاء أوامر "أعد المحاولة" حتى موعدها (يُستخدم في قوائم التأكيد) */
    public static function snoozeWhere($alias = '') {
        $p = $alias === '' ? '' : $alias . '.';
        return $p . "ORDER_ID NOT IN (SELECT ORDER_ID FROM crm_order_logs WHERE employee_type = 'admin' AND RESULT = 'call_later' AND NEXT_FOLLOW_UP > '" . date('Y-m-d H:i:s') . "')";
    }

    /** عمود SQL: 1 لو آخر سجل للأمر هو "أعد المحاولة" (لم يُتخذ فيه قرار بعدها). المتصفح هو من يقرر الإخفاء/اللون حسب الموعد المحلي */
    public static function backCol($alias = 'A') {
        return "(SELECT 1 FROM crm_order_logs SB WHERE SB.ORDER_ID = $alias.ORDER_ID AND SB.employee_type = 'admin' AND SB.RESULT = 'call_later' AND SB.id = (SELECT MAX(SB2.id) FROM crm_order_logs SB2 WHERE SB2.ORDER_ID = $alias.ORDER_ID) LIMIT 1)";
    }

    /** عمود SQL: عدد محاولات الاتصال المسجّلة من خدمة العملاء على الأمر (كل النتائج، ومنها التأجيل) */
    public static function attemptsCol($alias = 'A') {
        return "(SELECT COUNT(*) FROM crm_order_logs AT1 WHERE AT1.ORDER_ID = $alias.ORDER_ID AND AT1.employee_type = 'admin' AND AT1.ACTION_TYPE = 'call')";
    }
}
