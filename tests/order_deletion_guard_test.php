<?php
// php tests/order_deletion_guard_test.php  — فحص OrderDeletionGuard على SQLite
require __DIR__ . '/../inc/Classes/OrderDeletionGuard.php';
$db = new PDO('sqlite::memory:'); $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec("CREATE TABLE orders(ORDER_ID INTEGER, SUB_ORDER_ID TEXT, ORDER_SUCCESS INTEGER);
INSERT INTO orders VALUES(1,'A1',0),(2,'A2',-1),(3,'A3',1),(4,'A4',-1);");
$ok = true;
function check($c, $m) { global $ok; echo ($c ? 'PASS ' : 'FAIL ') . $m . "\n"; if (!$c) $ok = false; }
check(OrderDeletionGuard::pending($db, [1,2,3,4]) === [2 => 'A2', 4 => 'A4'], 'يلتقط أوامر طلب الحذف فقط');
check(OrderDeletionGuard::pending($db, []) === [], 'قائمة فارغة');
check(OrderDeletionGuard::pending($db, ['2 OR 1=1', 'x']) === [2 => 'A2'], 'الحقن يتحول رقمًا ولا يوسّع النتيجة');
check(OrderDeletionGuard::isPending($db, 2) && !OrderDeletionGuard::isPending($db, 1) && !OrderDeletionGuard::isPending($db, 99), 'isPending');
echo $ok ? "ALL PASS\n" : "SOME FAILED\n"; exit($ok ? 0 : 1);
