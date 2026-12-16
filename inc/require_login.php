<?php
/** حارس تسجيل الدخول للـ controllers: لو مفيش مستخدم مسجّل يرجع 401 ويوقف التنفيذ قبل أي استعلام. */
if (empty($_SESSION['USER_ID'])) {
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error', 'خطأ', 'يجب تسجيل الدخول.', []], JSON_UNESCAPED_UNICODE);
    exit();
}
