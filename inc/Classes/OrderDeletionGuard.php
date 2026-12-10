<?php
/**
 * قاعدة: أمر البيع المطلوب حذفه (ORDER_SUCCESS = -1) لا يُطبع ولا يُحوَّل لأي حالة أو حالة إدارية (exists)
 * ولا يُفتح له إجراء خدمة عملاء، إلى أن تحذفه الإدارة أو تلغي طلب الحذف.
 * هذه الفئة مصدر واحد للفحص والرسالة، تستعملها كل نقاط الإجراءات على الخادم.
 */
class OrderDeletionGuard {
    const MSG = 'الأمر مطلوب حذفه: على الإدارة حذفه أو إلغاء طلب الحذف أولًا، ولا يُسمح بأي إجراء عليه قبل ذلك';

    /** @return array ORDER_ID => SUB_ORDER_ID لأوامر عليها طلب حذف من بين $ids */
    public static function pending(PDO $db, array $ids) {
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
        if (!$ids) return array();
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $st = $db->prepare("SELECT ORDER_ID, SUB_ORDER_ID FROM orders WHERE ORDER_SUCCESS = -1 AND ORDER_ID IN ($ph)");
        $st->execute($ids);
        $out = array();
        foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $out[(int)$r['ORDER_ID']] = (string)$r['SUB_ORDER_ID'];
        return $out;
    }

    public static function isPending(PDO $db, $id) {
        return count(self::pending($db, array((int)$id))) > 0;
    }
}
