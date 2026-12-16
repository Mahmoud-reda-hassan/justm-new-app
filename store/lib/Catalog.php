<?php
/* قراءة المنتجات والأقسام من جداول البرنامج (قراءة فقط). */
class StoreCatalog {
    private $db; private $sto;
    public function __construct($db, $storeId) { $this->db = $db; $this->sto = (int)$storeId; }

    /** المتاح لكل كود = مخزون المخزن − المحجوز في أوامر لسه شايلة بضاعة (نفس حساب USER_STORE في addOrders) */
    private function availSql() {
        return "(SELECT SP.PRO_CODE, (SP.STO_QTY - COALESCE(R.Q,0)) AS AV
                 FROM STORES_PRODUCT SP
                 LEFT JOIN (SELECT OP.PRO_CODE, SUM(OP.QTY) AS Q
                            FROM ORDER_PRODUCT OP
                            JOIN ORDERS O ON O.ORDER_ID = OP.ORDER_ID AND O.STO_ID = :sto1
                            JOIN ORDER_EXISTS OE ON OE.EXISTS_ID = O.EXISTS_ID AND OE.USER_STORE = 1
                            GROUP BY OP.PRO_CODE) R ON R.PRO_CODE = SP.PRO_CODE
                 WHERE SP.STO_ID = :sto2)";
    }

    public function categories() {
        $st = $this->db->prepare("SELECT C.CAT_ID, C.CAT_NAME, COUNT(P.PRO_ID) AS N
            FROM PRODUCT_CATEGORY C JOIN PRODUCTS P ON P.CAT_ID = C.CAT_ID AND P.PRO_VISBLE = 1
            GROUP BY C.CAT_ID, C.CAT_NAME ORDER BY C.CAT_NAME");
        $st->execute();
        return $st->fetchAll(PDO::FETCH_ASSOC);
    }

    /** قائمة المنتجات الظاهرة. $o: cat, q, sort(new|low|high), avail(0/1), min, max, page, size */
    public function products(array $o) {
        $w = ['P.PRO_VISBLE = 1']; $args = [':sto1' => $this->sto, ':sto2' => $this->sto];
        if (!empty($o['cat'])) { $w[] = 'P.CAT_ID = :cat'; $args[':cat'] = (int)$o['cat']; }
        if (isset($o['q']) && trim($o['q']) !== '') { $w[] = 'P.PRO_NAME LIKE :q'; $args[':q'] = '%' . str_replace(['%', '_'], ['\\%', '\\_'], trim($o['q'])) . '%'; }
        $having = [];
        if (!empty($o['avail'])) $having[] = '(P.PER_BOOKING = 1 OR COALESCE(SUM(CASE WHEN A.AV > 0 THEN A.AV ELSE 0 END),0) > 0)';
        if (isset($o['min']) && $o['min'] !== '') { $having[] = 'MIN(PC.CODE_PRICE) >= :pmin'; $args[':pmin'] = (float)$o['min']; }
        if (isset($o['max']) && $o['max'] !== '') { $having[] = 'MIN(PC.CODE_PRICE) <= :pmax'; $args[':pmax'] = (float)$o['max']; }
        $order = ['low' => 'MIN(PC.CODE_PRICE) ASC', 'high' => 'MIN(PC.CODE_PRICE) DESC'][$o['sort'] ?? ''] ?? 'P.PRO_ID DESC';
        $size = max(1, min(60, (int)($o['size'] ?? 20))); $page = max(1, (int)($o['page'] ?? 1));
        $sql = "SELECT P.PRO_ID, P.PRO_NAME, P.PRO_IMG_LINK, P.PER_BOOKING, P.CAT_ID,
                       MIN(PC.CODE_PRICE) AS PRICE, MAX(PC.CODE_PRICE) AS PRICE_MAX,
                       COALESCE(SUM(CASE WHEN A.AV > 0 THEN A.AV ELSE 0 END),0) AS AVAIL
                FROM PRODUCTS P
                JOIN PRODUCT_CODES PC ON PC.PRODUCT_ID = P.PRO_ID
                LEFT JOIN " . $this->availSql() . " A ON A.PRO_CODE = PC.PRO_CODE
                WHERE " . implode(' AND ', $w) . "
                GROUP BY P.PRO_ID, P.PRO_NAME, P.PRO_IMG_LINK, P.PER_BOOKING, P.CAT_ID" .
                ($having ? ' HAVING ' . implode(' AND ', $having) : '') .
                " ORDER BY $order LIMIT " . ($size + 1) . ' OFFSET ' . (($page - 1) * $size);
        $st = $this->db->prepare($sql); $st->execute($args);
        $rows = $st->fetchAll(PDO::FETCH_ASSOC);
        $more = count($rows) > $size; if ($more) array_pop($rows);
        return ['rows' => $rows, 'more' => $more, 'page' => $page];
    }

    /** منتج واحد بكل أكواده وخياراته (مقاس/لون…) والمتاح لكل كود */
    public function product($id) {
        $st = $this->db->prepare("SELECT P.PRO_ID, P.PRO_NAME, P.PRO_DESCRIPTION, P.PRO_IMG_LINK, P.PER_BOOKING, C.CAT_ID, C.CAT_NAME
            FROM PRODUCTS P LEFT JOIN PRODUCT_CATEGORY C ON C.CAT_ID = P.CAT_ID WHERE P.PRO_ID = ? AND P.PRO_VISBLE = 1");
        $st->execute([(int)$id]); $p = $st->fetch(PDO::FETCH_ASSOC);
        if (!$p) return null;
        $st = $this->db->prepare("SELECT PC.PRO_CODE, PC.CODE_PRICE, COALESCE(A.AV,0) AS AV
            FROM PRODUCT_CODES PC LEFT JOIN " . $this->availSql() . " A ON A.PRO_CODE = PC.PRO_CODE
            WHERE PC.PRODUCT_ID = :pid ORDER BY PC.PRODUCT_CODE_ID");
        $st->execute([':sto1' => $this->sto, ':sto2' => $this->sto, ':pid' => (int)$id]);
        $codes = [];
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $c) {
            $codes[$c['PRO_CODE']] = ['code' => $c['PRO_CODE'], 'price' => (float)$c['CODE_PRICE'],
                'avail' => $p['PER_BOOKING'] ? 9999 : max(0, (int)$c['AV']), 'opts' => []];
        }
        if ($codes) {
            $in = implode(',', array_fill(0, count($codes), '?'));
            $st = $this->db->prepare("SELECT J.PRODUCT_CODE, G.OPTION_ID, G.OPTION_NAME, O.ID AS VAL_ID, O.VALUE
                FROM PRODUCT_CODE_JOIN_OPTION J JOIN PRODUCT_OPTION O ON O.ID = J.OPTION_VALUE_ID
                JOIN PRODUCT_OPTION_GROUP G ON G.OPTION_ID = O.OPTION_ID WHERE J.PRODUCT_CODE IN ($in) ORDER BY G.OPTION_ID, O.ID");
            $st->execute(array_keys($codes));
            foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
                if (isset($codes[$r['PRODUCT_CODE']])) $codes[$r['PRODUCT_CODE']]['opts'][$r['OPTION_NAME']] = $r['VALUE'];
            }
        }
        $p['codes'] = array_values($codes);
        return $p;
    }
}
