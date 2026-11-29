<?php
/**
 * نطاقات عرض مخزون البيع:
 *  - مخازن "بيع مباشر" فقط (STTY_ID = 2) مجمّعة حسب الفرع، والفرع الرئيسي أولًا
 *  - خطوط السير (zones) وكل خط مربوط بمخزنه
 *  - المخزن الافتراضي = أول مخزن بيع في الفرع الرئيسي
 * للقراءة فقط.
 */
class InventoryScopes {
    const SALE_STORE_TYPE = 2;

    private $db;
    public function __construct(PDO $db) { $this->db = $db; }

    /** @return array [branches => [...], zones => [...], default_store => int] */
    public function scopes(): array {
        $st = $this->db->prepare(
            "SELECT s.STO_ID, s.STO_NAME, b.BR_ID, b.BR_NAME, b.BR_MAIN
               FROM stores s JOIN branches b ON b.BR_ID = s.BRANCH_ID
              WHERE s.STTY_ID = ?
              ORDER BY b.BR_MAIN DESC, b.BR_ID ASC, s.STO_ID ASC"
        );
        $st->execute([self::SALE_STORE_TYPE]);
        $branches = []; $storeIds = []; $default = 0;
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $bid = (int)$r['BR_ID'];
            if (!isset($branches[$bid])) { $branches[$bid] = ['id' => $bid, 'name' => $r['BR_NAME'], 'main' => (int)$r['BR_MAIN'] === 1, 'stores' => []]; }
            $branches[$bid]['stores'][] = ['id' => (int)$r['STO_ID'], 'name' => $r['STO_NAME']];
            $storeIds[] = (int)$r['STO_ID'];
            if (!$default) { $default = (int)$r['STO_ID']; }
        }
        $zones = [];
        if ($storeIds) {
            $ph = implode(',', array_fill(0, count($storeIds), '?'));
            $z = $this->db->prepare("SELECT ZONE_ID, ZONE_NAME, STORE_ID FROM zones WHERE STORE_ID IN ($ph) ORDER BY ZONE_NAME");
            $z->execute($storeIds);
            foreach ($z->fetchAll(PDO::FETCH_ASSOC) as $r) {
                $zones[] = ['id' => (int)$r['ZONE_ID'], 'name' => $r['ZONE_NAME'], 'store_id' => (int)$r['STORE_ID']];
            }
        }
        return ['branches' => array_values($branches), 'zones' => $zones, 'default_store' => $default];
    }

    /** يرجّع المخزن المطلوب لو كان مخزن بيع صالحًا، وإلا المخزن الافتراضي (الفرع الرئيسي) */
    public function resolveStore($requested): int {
        $s = $this->scopes();
        $req = (int)$requested;
        foreach ($s['branches'] as $b) { foreach ($b['stores'] as $st) { if ($st['id'] === $req) { return $req; } } }
        return (int)$s['default_store'];
    }
}
