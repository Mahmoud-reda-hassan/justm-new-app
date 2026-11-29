<?php
/**
 * رفع صورة المنتج: تحقق حقيقي من الملف، تصغير وضغط (GD)، حفظ في media/products باسم عشوائي.
 * يرجع مسارًا نسبيًا للموقع (يُخزَّن في PRODUCTS.PRO_IMG_LINK).
 */
class ProductImage {
    const MAX_BYTES = 5242880;   // 5 MB
    const CANVAS_W  = 960;       // مقاس الصورة النهائية (4:3)
    const CANVAS_H  = 720;

    /** @param array $file عنصر من $_FILES  @param string $baseUrl مسار جذر الموقع مثل "" أو "/app" */
    public static function save(array $file, string $baseUrl = ''): string {
        if (!isset($file['error']) || is_array($file['error']) || $file['error'] !== UPLOAD_ERR_OK) {
            $e = $file['error'] ?? -1;
            if ($e === UPLOAD_ERR_INI_SIZE || $e === UPLOAD_ERR_FORM_SIZE) { throw new Exception('حجم الصورة أكبر من المسموح.'); }
            throw new Exception('لم يتم رفع الملف.');
        }
        if ($file['size'] > self::MAX_BYTES) { throw new Exception('حجم الصورة أكبر من 5 ميجا.'); }
        if (!is_uploaded_file($file['tmp_name']) && !defined('PRODUCT_IMAGE_TEST')) { throw new Exception('ملف غير صالح.'); }
        $info = @getimagesize($file['tmp_name']);
        $types = [IMAGETYPE_JPEG => 'jpeg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
        if (!$info || !isset($types[$info[2]])) { throw new Exception('الملف ليس صورة مسموحة (JPG / PNG / WEBP).'); }
        if (!function_exists('imagecreatetruecolor')) { throw new Exception('مكتبة معالجة الصور (GD) غير مفعّلة على السيرفر.'); }
        $fn = 'imagecreatefrom' . $types[$info[2]];
        $src = @$fn($file['tmp_name']);
        if (!$src) { throw new Exception('تعذر قراءة الصورة.'); }
        [$w, $h] = [$info[0], $info[1]];
        // مقاس العرض الموحّد (نفس نسبة كارت المنتج 4:3): أي صورة تتظبط عليه تلقائيًا
        $cw = self::CANVAS_W; $ch = self::CANVAS_H;
        $dst = imagecreatetruecolor($cw, $ch);
        // خلفية: نسخة مكبّرة ومموّهة من الصورة نفسها (بدون قص للمنتج ولا تشويه)
        $sw = 160; $sh = 120;
        $small = imagecreatetruecolor($sw, $sh);
        $k = max($sw / $w, $sh / $h);
        $cwid = (int)round($sw / $k); $chei = (int)round($sh / $k);
        imagecopyresampled($small, $src, 0, 0, (int)(($w - $cwid) / 2), (int)(($h - $chei) / 2), $sw, $sh, $cwid, $chei);
        for ($i = 0; $i < 12; $i++) { imagefilter($small, IMG_FILTER_GAUSSIAN_BLUR); }
        imagefilter($small, IMG_FILTER_BRIGHTNESS, 25);
        imagecopyresampled($dst, $small, 0, 0, 0, 0, $cw, $ch, $sw, $sh);
        imagedestroy($small);
        // الصورة الأصلية كاملة في المنتصف
        $r = min($cw / $w, $ch / $h);
        $nw = max(1, (int)round($w * $r)); $nh = max(1, (int)round($h * $r));
        imagealphablending($dst, true);
        imagecopyresampled($dst, $src, (int)(($cw - $nw) / 2), (int)(($ch - $nh) / 2), 0, 0, $nw, $nh, $w, $h);
        imagedestroy($src);

        $dir = dirname(__DIR__, 2) . '/media/products';
        if (!is_dir($dir) && !@mkdir($dir, 0755, true)) { throw new Exception('تعذر إنشاء مجلد الصور.'); }
        if (!is_writable($dir)) { throw new Exception('مجلد media/products غير قابل للكتابة على السيرفر.'); }
        $name = date('Ymd') . '_' . bin2hex(random_bytes(8)) . (function_exists('imagewebp') ? '.webp' : '.jpg');
        $ok = function_exists('imagewebp') ? imagewebp($dst, "$dir/$name", 82) : imagejpeg($dst, "$dir/$name", 82);
        imagedestroy($dst);
        if (!$ok) { throw new Exception('تعذر حفظ الصورة.'); }
        return rtrim($baseUrl, '/') . '/media/products/' . $name;
    }
}
