<?php
/**
 * أوامر البيع الكبيرة: order / item / olog تُرسل كنص JSON داخل حقل واحد لكل منها.
 *
 * السبب: إرسالها كحقول نموذج عادية يحوّل كل خانة في كل سطر إلى متغير POST مستقل (حوالي 19 متغير للسطر)،
 * وPHP يقطع كل ما بعد max_input_vars (الافتراضي 1000 ≈ 50 سطر) بصمت، فيُحفظ الأمر ناقصًا بدون أي خطأ.
 *
 * هذه الدالة تفكّ الحقول بحيث يصل $_POST بنفس الشكل الذي كانت ستنتجه بيانات النموذج (قيم نصية،
 * null→'' ، true→'true' ، false→'false' ، وتُحذف المصفوفات الفارغة كما يفعل jQuery.param)،
 * فلا يتغير أي كود بعدها.
 */
class PostJson {
    const KEYS = array('order', 'item', 'olog');
    const MAX_LINES = 100; // نفس ORDER_LIMITS في sreach_client.js
    const MAX_LOG   = 300;

    /** @return string|null رسالة خطأ إن تعذّر فك الحقول، وإلا null */
    public static function apply(array &$post) {
        if (empty($post['jsonKeys']) || !is_string($post['jsonKeys'])) { return null; }
        foreach (explode(',', $post['jsonKeys']) as $k) {
            $k = trim($k);
            if (!in_array($k, self::KEYS, true) || !isset($post[$k])) { continue; }
            if (!is_string($post[$k])) { continue; }
            $v = json_decode($post[$k], true);
            if (json_last_error() !== JSON_ERROR_NONE) { return 'تعذر قراءة بيانات الأمر (' . $k . '). لم يتم الحفظ.'; }
            if ($k === 'item' && is_array($v) && count($v) > self::MAX_LINES) { return 'عدد سطور الأمر أكبر من الحد المسموح (' . self::MAX_LINES . ' سطر). لم يتم الحفظ.'; }
            if ($k === 'olog' && is_array($v) && count($v) > self::MAX_LOG) { return 'سجل التعديلات على الأمر أكبر من الحد المسموح. لم يتم الحفظ.'; }
            $v = self::formLike($v);
            if ($v === null) { unset($post[$k]); } else { $post[$k] = $v; }
        }
        unset($post['jsonKeys']);
        return null;
    }

    private static function formLike($v) {
        if (is_array($v)) {
            $out = array();
            foreach ($v as $k => $x) {
                $y = self::formLike($x);
                if ($y !== null) { $out[$k] = $y; }
            }
            return $out ? $out : null;
        }
        if ($v === null) { return ''; }
        if ($v === true)  { return 'true'; }
        if ($v === false) { return 'false'; }
        return (string)$v;
    }
}
