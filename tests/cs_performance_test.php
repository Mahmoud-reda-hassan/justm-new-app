<?php
// php tests/cs_performance_test.php — فحص CS_Performance على SQLite
require __DIR__ . '/../inc/Classes/CS_Performance.php';
$db = new PDO('sqlite::memory:'); $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec("CREATE TABLE order_exists(EXISTS_ID INTEGER, EXISTS_NAME TEXT);
INSERT INTO order_exists VALUES (1,'قيد المراجعه'),(6,'تأكيد الشحن والتوصيل'),(7,'طلبات قيد التجهيز'),(13,'الغاء لعدم الرد');
CREATE TABLE users(USER_ID INTEGER, FORENAME TEXT, LASTNAME TEXT);
INSERT INTO users VALUES (10,'سارة','أ'),(11,'علي','ب'),(50,'مندوب','س');
CREATE TABLE orders(ORDER_ID INTEGER, STO_ID INTEGER, DATE_CREATED TEXT, ORDER_STATUS INTEGER, EXISTS_ID INTEGER);
CREATE TABLE orders_log(ORDER_ID INTEGER, USER_ACTION INTEGER, DATE_ACTION TEXT, LOG_TEXT TEXT);
CREATE TABLE crm_order_logs(ORDER_ID INTEGER, EMPLOYEE_ID INTEGER, employee_type TEXT, ACTION_TYPE TEXT, RESULT TEXT, call_duration_sec INTEGER, CREATED_AT TEXT, NOTES TEXT, NEXT_FOLLOW_UP TEXT);");
$t = date('Y-m-d');
$T = function($s) use ($t) { return "$t $s"; };
// أمر 1: سارة حولته لقيد التجهيز بعد 10 دقائق من إنشائه، وانتهى تسليم
// أمر 2: سارة حولته لقيد التجهيز، وانتهى مرتجع. أمر 3: علي حوله لتأكيد المندوب، مفتوح. أمر 4: فرع/مخزن آخر
$db->exec("INSERT INTO orders VALUES (1,5,'{$T('08:00:00')}',3,8),(2,5,'{$T('08:00:00')}',6,1),(3,5,'{$T('08:00:00')}',0,6),(4,9,'{$T('08:00:00')}',3,8)");
$tx = function($n) { return "تم تحديث بيانات امر البيع من X* تحويل امر البع الى : $n"; };
$ins = $db->prepare("INSERT INTO orders_log VALUES (?,?,?,?)");
$ins->execute([1,10,$T('08:10:00'),$tx('طلبات قيد التجهيز')]);
$ins->execute([2,10,$T('08:30:00'),$tx('طلبات قيد التجهيز')]);
$ins->execute([3,11,$T('09:00:00'),$tx('تأكيد الشحن والتوصيل')]);
$ins->execute([4,10,$T('09:00:00'),$tx('طلبات قيد التجهيز')]);
$ins->execute([3,10,$T('08:05:00'),'نص آخر لا علاقة له']);
$c = $db->prepare("INSERT INTO crm_order_logs (ORDER_ID,EMPLOYEE_ID,employee_type,ACTION_TYPE,RESULT,call_duration_sec,CREATED_AT) VALUES (?,?,?,?,?,?,?)");
$c->execute([3,50,'delivery','call','confirmed',60,$T('09:30:00')]);
$c->execute([3,50,'delivery','call','no_answer',9999,$T('09:40:00')]);
$c->execute([3,50,'delivery','whatsapp','',0,$T('09:50:00')]);
$c->execute([1,50,'admin','call','confirmed',30,$T('09:00:00')]);
$ok = true; function check($c, $m) { global $ok; echo ($c ? 'PASS ' : 'FAIL ') . $m . "\n"; if (!$c) $ok = false; }
$p = new CS_Performance($db, 5); $r = $p->run($t, $t);
$byU = []; foreach ($r['cs']['rows'] as $u) $byU[$u['uid']] = $u;
check(count($byU) === 3 && !isset($byU[99]), 'موظفان بتحويلات + موظف بمكالمة فقط (الأمر الآخر مخزن مختلف والنص غير التحويلي مستبعدان)');
check($byU[50]['calls'] === 1 && $byU[50]['total'] === 0 && $byU[10]['calls'] === 0, 'مكالمات موظف خدمة العملاء تظهر وتُنسب له');
check($byU[10]['total'] === 2 && $byU[10]['prep'] === 2, 'سارة: تحويلان للتجهيز');
check($byU[11]['courier'] === 1, 'علي: تحويل لتأكيد المندوب');
check($byU[10]['qGood'] === 1 && $byU[10]['qBad'] === 1 && $byU[10]['qPct'] === 50.0 && $byU[10]['qSmall'] === true, 'الجودة 1 من 2 وعينة صغيرة');
check($byU[10]['firstMed'] === 20 * 60 || $byU[10]['firstMed'] === (10 * 60 + 30 * 60) / 2, 'وسيط زمن أول إجراء (10د و30د => 20د)');
check($byU[10]['name'] === 'سارة أ', 'اسم الموظف');
$d = $r['couriers']['rows']; 
check(count($d) === 1 && $d[0]['uid'] === 50, 'مندوب واحد فقط (employee_type admin مستبعد)');
check($d[0]['calls'] === 2 && $d[0]['msgs'] === 1 && $d[0]['orders'] === 1, 'مكالمتان + رسالة على أمر واحد');
check($d[0]['durAvg'] === 60 && $d[0]['durN'] === 1, 'المدة الشاذة 9999 مستبعدة');
check($d[0]['confPct'] === 50.0, 'نسبة التأكيد 1 من 2 نتيجة (الفارغة خارج الحساب)');
check($d[0]['firstMed'] === 30 * 60, 'زمن أول اتصال من دخول ex6 (09:00) إلى 09:30');
check(implode('|', $r['warn']) !== '' && strpos(implode('|', $r['warn']), 'phone_off') !== false, 'تحذير النتيجة الفارغة');
$p2 = new CS_Performance($db, 5); $p2->setLimits(array('min' => 20, 'max' => 100)); $r2 = $p2->run($t, $t);
$d2 = $r2['couriers']['rows'][0];
check($d2['cEarly'] === 0 && $d2['cOk'] === 1 && $d2['cLate'] === 1, 'تصنيف مكالمات المندوب: 60ث طبيعية و9999ث متأخرة');
check($r2['limits']['min'] === 20, 'الحدود تُرجَع للشاشة');
$none = (new CS_Performance($db, null))->run($t, $t);
check(!empty($none['warn']) && empty($none['cs']['rows']), 'بدون مخزن: لا بيانات + تحذير');
list($f, $to) = CS_Performance::range('2020-01-01', '2020-12-31');
check((strtotime($to) - strtotime($f)) / 86400 <= 91, 'الفترة تُقصّ إلى 92 يومًا');
$inj = (new CS_Performance($db, 5))->run("2020-01-01' OR '1'='1", $t);
check(is_array($inj['cs']['rows']), 'مدخل تاريخ غريب لا يكسر');
echo $ok ? "ALL PASS\n" : "SOME FAILED\n"; exit($ok ? 0 : 1);
