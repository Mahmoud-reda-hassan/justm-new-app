<?php
/* مناطق الشحن + إنشاء العميل + تسجيل الأمر عبر Order_tbl::addOrders (نفس مخزون ومحاسبة البرنامج). */
class StoreCheckout {
    private $db; private $cfg; private $sto;
    public function __construct($db, array $cfg) { $this->db = $db; $this->cfg = $cfg; $this->sto = (int)$cfg['store_id']; }

    /** المحافظات والمدن المتاحة (المدن اللي منطقتها تابعة لمخزن المتجر) مع سعر الشحن والمدة */
    public function areas(): array {
        $st = $this->db->prepare("SELECT G.GOV_ID, G.GOV_NAME, C.CI_ID, C.CI_NAME, Z.SHIPPING_RATE, Z.SHIPPING_TIME_MAX
            FROM CITY C JOIN ZONES Z ON Z.ZONE_ID = C.ZONE_ID JOIN GOV G ON G.GOV_ID = C.GOV_ID
            WHERE Z.STORE_ID = ? ORDER BY G.GOV_NAME, C.CI_NAME");
        $st->execute([$this->sto]);
        $out = [];
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $g = $r['GOV_ID'];
            if (!isset($out[$g])) $out[$g] = ['id' => (int)$g, 'name' => $r['GOV_NAME'], 'cities' => []];
            $out[$g]['cities'][] = ['id' => (int)$r['CI_ID'], 'name' => $r['CI_NAME'], 'rate' => (float)$r['SHIPPING_RATE'], 'days' => (int)$r['SHIPPING_TIME_MAX']];
        }
        return array_values($out);
    }

    public static function phone($p) {
        $p = preg_replace('/\D+/', '', strtr((string)$p, ['٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']));
        if (strpos($p, '0020') === 0) $p = substr($p, 4); elseif (strpos($p, '20') === 0 && strlen($p) === 12) $p = substr($p, 2);
        if (strlen($p) === 10 && $p[0] === '1') $p = '0' . $p;
        return preg_match('/^01[0125]\d{8}$/', $p) ? $p : null;
    }

    /** يجهّز البنود من الداتابيز (السعر والاسم والمخزون من السيرفر مش من المتصفح). */
    private function lines(array $items): array {
        $want = [];
        foreach ($items as $i) { $c = trim((string)($i['code'] ?? '')); $q = (int)($i['qty'] ?? 0); if ($c !== '' && $q > 0) $want[$c] = ($want[$c] ?? 0) + $q; }
        if (!$want) throw new Exception('السلة فاضية.');
        if (count($want) > 40) throw new Exception('عدد الأصناف كبير جدًا.');
        $cat = new StoreCatalog($this->db, $this->sto); $lines = [];
        $in = implode(',', array_fill(0, count($want), '?'));
        $st = $this->db->prepare("SELECT PC.PRO_CODE, PC.PRODUCT_ID FROM PRODUCT_CODES PC WHERE PC.PRO_CODE IN ($in)");
        $st->execute(array_keys($want)); $pid = $st->fetchAll(PDO::FETCH_KEY_PAIR);
        $prods = [];
        foreach ($want as $code => $q) { $code = (string)$code;
            if (!isset($pid[$code])) throw new Exception('منتج في السلة لم يعد متاحًا. حدّث السلة وحاول تاني.');
            $p = $prods[$pid[$code]] ?? ($prods[$pid[$code]] = $cat->product($pid[$code]));
            if (!$p) throw new Exception('منتج في السلة لم يعد متاحًا. حدّث السلة وحاول تاني.');
            $row = null; foreach ($p['codes'] as $c) if ($c['code'] === $code) $row = $c;
            if (!$row) throw new Exception('منتج في السلة لم يعد متاحًا.');
            if (!$p['PER_BOOKING'] && $q > $row['avail']) {
                throw new Exception('«' . $p['PRO_NAME'] . '» المتاح منه ' . $row['avail'] . ' فقط. عدّل الكمية.');
            }
            $lines[] = ['code' => $code, 'qty' => $q, 'price' => $row['price'], 'name' => $p['PRO_NAME'], 'avail' => (int)min($row['avail'], 99999)];
        }
        return $lines;
    }

    /** عميل بالموبايل: لو موجود نستخدمه، لو لأ نعمله (عميل + عنوان + تليفون). يرجع [client, address, tel] */
    private function client(string $name, string $phone, int $city, string $address): array {
        $st = $this->db->prepare("SELECT TEL_ID, CLIENT_ID FROM TELEPHONES WHERE TEL_NUMBER = ? AND CLIENT_ID IS NOT NULL ORDER BY DEFAULTTELL DESC LIMIT 1");
        $st->execute([$phone]); $t = $st->fetch(PDO::FETCH_ASSOC);
        $this->db->beginTransaction();
        try {
            if ($t) {
                $cid = (int)$t['CLIENT_ID']; $tid = (int)$t['TEL_ID'];
                $a = $this->db->prepare("SELECT ADDRESS_ID FROM ADDRESSES WHERE CLIENT_ID = ? ORDER BY DEFAULTADD DESC, ADDRESS_ID LIMIT 1");
                $a->execute([$cid]); $aid = (int)$a->fetchColumn();
                if (!$aid) {
                    $i = $this->db->prepare("INSERT INTO ADDRESSES (CLIENT_ID, CITY_ID, ADDRESS_TITLE, DEFAULTADD, ADDRESS) VALUES (?,?,?,1,?)");
                    $i->execute([$cid, $city, 'المتجر الإلكتروني', $address]); $aid = (int)$this->db->lastInsertId();
                }
            } else {
                $i = $this->db->prepare("INSERT INTO CLIENT (CLIENT_NAME, CLIENT_EMAIL) VALUES (?, NULL)"); $i->execute([$name]); $cid = (int)$this->db->lastInsertId();
                $i = $this->db->prepare("INSERT INTO ADDRESSES (CLIENT_ID, CITY_ID, ADDRESS_TITLE, DEFAULTADD, ADDRESS) VALUES (?,?,?,1,?)");
                $i->execute([$cid, $city, 'المتجر الإلكتروني', $address]); $aid = (int)$this->db->lastInsertId();
                $i = $this->db->prepare("INSERT INTO TELEPHONES (CLIENT_ID, DEFAULTTELL, WHATSAPP, TELEGRAM, TEL_LTYPE, TEL_NUMBER) VALUES (?,1,0,0,?,?)");
                $i->execute([$cid, 'هاتف جوال', $phone]); $tid = (int)$this->db->lastInsertId();
            }
            $this->db->commit();
        } catch (Throwable $e) { if ($this->db->inTransaction()) $this->db->rollBack(); throw $e; }
        return [$cid, $aid, $tid];
    }

    /**
     * ينشئ الأمر. addOrders بتطبع JSON وتعمل exit، فبنمسك الخرج بـ ob_start وبنرجّع الرد من الـ callback.
     * @return never (بيخلّص السكريبت)
     */
    public function placeOrder(array $in) {
        $name = trim(preg_replace('/\s+/u', ' ', strip_tags((string)($in['name'] ?? ''))));
        $phone = self::phone($in['phone'] ?? '');
        $city = (int)($in['city_id'] ?? 0);
        $addr = trim(preg_replace('/\s+/u', ' ', strip_tags((string)($in['address'] ?? ''))));
        $note = mb_substr(trim(strip_tags((string)($in['note'] ?? ''))), 0, 200);
        if (mb_strlen($name) < 3) throw new Exception('اكتب اسمك بالكامل.');
        if (!$phone) throw new Exception('رقم الموبايل غير صحيح (مثال: 01012345678).');
        if (mb_strlen($addr) < 8) throw new Exception('اكتب العنوان بالتفصيل (الشارع، رقم المبنى، الدور…).');
        $st = $this->db->prepare("SELECT C.CI_NAME, G.GOV_NAME, Z.SHIPPING_RATE, Z.SHIPPING_TIME_MAX FROM CITY C JOIN ZONES Z ON Z.ZONE_ID = C.ZONE_ID JOIN GOV G ON G.GOV_ID = C.GOV_ID WHERE C.CI_ID = ? AND Z.STORE_ID = ?");
        $st->execute([$city, $this->sto]); $c = $st->fetch(PDO::FETCH_ASSOC);
        if (!$c) throw new Exception('اختار المحافظة والمدينة.');
        $lines = $this->lines((array)($in['items'] ?? []));
        $sub = 0; foreach ($lines as $l) $sub += $l['price'] * $l['qty'];
        if ((float)$this->cfg['min_order'] > 0 && $sub < (float)$this->cfg['min_order']) throw new Exception('أقل قيمة للطلب ' . (float)$this->cfg['min_order'] . ' ج.');
        $ship = (float)$c['SHIPPING_RATE'];
        list($cid, $aid, $tid) = $this->client($name, $phone, $city, $addr);
        // اسم مختلف عن المسجّل بالرقم => يتحفظ كاسم مستلم على الأمر فقط (سجل العميل ما بيتغيّرش)
        $cn = $this->db->prepare("SELECT CLIENT_NAME FROM CLIENT WHERE CLIENT_ID = ?"); $cn->execute([$cid]);
        $regName = trim((string)$cn->fetchColumn());
        $receiver = (mb_strtolower($regName) === mb_strtolower($name)) ? '' : $name;

        $o = new Order_tbl($this->db);
        $o->orderObj = ['oty' => (int)$this->cfg['order_type'], 'orderby' => (int)$this->cfg['user_id'], 'coupon_code' => null,
            'cityid' => $city, 'addid' => $aid, 'addstr' => $addr . ' - ' . $c['CI_NAME'] . ' - ' . $c['GOV_NAME'], 'cliComment' => $note, 'receiver' => $receiver,
            'telid' => $tid, 'telstr' => $phone, 'shipDate' => date('Y-m-d H:i:s', strtotime('+' . max(1, (int)$c['SHIPPING_TIME_MAX']) . ' day')),
            'shipWaiting' => 1, 'shipval' => $ship, 'stoid' => $this->sto];
        $o->itemObj = [];
        foreach ($lines as $l) $o->itemObj[] = ['PRO_CODE' => $l['code'], 'qty' => $l['qty'], 'STQTY' => $l['avail'], 'CODE_PRICE' => $l['price'], 'dis' => 0, 'PRO_NAME' => $l['name']];
        $o->logObj = ['', ' (طلب من المتجر الإلكتروني - العميل: ' . $name . ')'];
        $_POST['sttye'] = 2;                              // المتاح للمستخدمين (نفس عرض المتجر)
        $_SESSION['USER_ID'] = (int)$this->cfg['user_id']; // addOrders بيستخدمه في توليد رقم الأمر

        $db = $this->db; $total = $sub + $ship;
        ob_start(function ($buf) use ($db, $total, $ship, $sub) {
            $r = json_decode($buf, true); $res = ['ok' => false, 'message' => 'تعذّر حفظ الطلب، حاول تاني.'];
            if (is_array($r) && ($r[0] ?? '') === 's' && preg_match('/برقم\s*-\s*(\d{8,19})/u', strip_tags((string)$r[1]), $m)) {
                $res = ['ok' => true, 'order_no' => $m[1], 'subtotal' => $sub, 'shipping' => $ship, 'total' => $total];
            } elseif (is_array($r) && isset($r[1]) && in_array($r[0], ['e', 'w'], true)) {
                $res['message'] = trim(strip_tags(str_replace(['</li>', '<br>'], ' | ', (string)$r[1]))) ?: $res['message'];
            }
            return json_encode($res, JSON_UNESCAPED_UNICODE);
        });
        $o->addOrders();   // بتطبع وتخرج، والـ callback فوق بيحوّل الخرج لرد المتجر
        exit;
    }

    /** تتبّع: رقم الأمر + موبايل العميل */
    public function track(string $orderNo, string $phone): ?array {
        $phone = self::phone($phone); if (!$phone || !preg_match('/^\d{8,19}$/', $orderNo)) return null;
        $st = $this->db->prepare("SELECT O.ORDER_ID, O.SUB_ORDER_ID, O.EXISTS_ID, O.ORDER_STATUS, O.DATE_CREATED, O.SHIPPING_VAL, O.ADDRESS
            FROM ORDERS O WHERE O.SUB_ORDER_ID = ? AND O.TELEPHONE = ? AND O.ORDER_TYPE_ID = ?");
        $st->execute([$orderNo, $phone, (int)$this->cfg['order_type']]); $o = $st->fetch(PDO::FETCH_ASSOC);
        if (!$o) return null;
        $it = $this->db->prepare("SELECT OP.PRO_CODE, OP.QTY, OP.PRICE, OP.DISCOUNT, P.PRO_NAME FROM ORDER_PRODUCT OP JOIN PRODUCT_CODES PC ON PC.PRO_CODE = OP.PRO_CODE JOIN PRODUCTS P ON P.PRO_ID = PC.PRODUCT_ID WHERE OP.ORDER_ID = ?");
        $it->execute([$o['ORDER_ID']]);
        $items = $it->fetchAll(PDO::FETCH_ASSOC); $sub = 0;
        foreach ($items as $i) $sub += ($i['PRICE'] - $i['DISCOUNT']) * $i['QTY'];
        $ex = (int)$o['EXISTS_ID']; $os = (int)$o['ORDER_STATUS'];
        // حالات النظام الداخلية -> خطوات مبسّطة للعميل (0 استلام، 1 تأكيد، 2 تجهيز، 3 توصيل، 4 تسليم)
        $step = 0; $label = 'تم استلام طلبك'; $bad = null;
        if (in_array($os, [3, 4], true)) { $step = 4; $label = 'تم التسليم'; }
        elseif (in_array($os, [5, 6, 7], true)) { $step = 4; $label = $os === 5 ? 'لم يتم استلام الطلب' : 'تم إرجاع الطلب'; $bad = true; }
        elseif (in_array($ex, [5, 13], true)) { $step = 0; $label = 'تم إلغاء الطلب'; $bad = true; }
        elseif (in_array($ex, [9, 10], true) || $os === 2) { $step = 3; $label = 'خرج مع المندوب للتوصيل'; }
        elseif (in_array($ex, [7, 8], true) || $os === 1) { $step = 2; $label = $ex === 8 ? 'تم تجهيز الطلب' : 'جاري تجهيز الطلب'; }
        elseif (in_array($ex, [6, 12], true)) { $step = 1; $label = 'تم تأكيد الطلب'; }
        elseif (in_array($ex, [2, 3, 4], true)) { $step = 0; $label = 'قيد المراجعة (هنتواصل معاك)'; }
        else { $step = 0; $label = 'تم استلام طلبك وجاري مراجعته'; }
        return ['no' => $o['SUB_ORDER_ID'], 'date' => $o['DATE_CREATED'], 'step' => $step, 'label' => $label, 'bad' => $bad, 'items' => $items,
                'subtotal' => $sub, 'shipping' => (float)$o['SHIPPING_VAL'], 'total' => $sub + (float)$o['SHIPPING_VAL'], 'address' => $o['ADDRESS']];
    }
}
