<?php
// اختبار بيانات تجريبية (SQLite في الذاكرة) لاستعلامات مركز التنبيهات — لا يلمس أي قاعدة بيانات حقيقية
require dirname(__DIR__) . '/inc/Classes/Admin_Alerts.php';
require dirname(__DIR__) . '/inc/Classes/Admin_Search.php';
class Order_Service_Case { static function moveName($m){ return 'من المخزن'; } function __construct($d){} function inbox(){ return ['rows'=>[
 ['who'=>'مروان','no'=>'111','waiting'=>95,'unread'=>3],['who'=>'غادة','no'=>'222','waiting'=>5,'unread'=>0],['who'=>'علي','no'=>'333','waiting'=>null,'unread'=>1]]]; } }
$db=new PDO('sqlite::memory:'); $db->setAttribute(PDO::ATTR_ERRMODE,PDO::ERRMODE_EXCEPTION);
$db->exec("CREATE TABLE orders(ORDER_ID INTEGER PRIMARY KEY,SUB_ORDER_ID TEXT,DELIVERY_ID INTEGER,DATE_CREATED TEXT,DELIVERY_DATE TEXT,SHIPPING_DATE TEXT,ATTEMPT_STARTED_AT TEXT,ORDER_STATUS INTEGER,EXISTS_ID INTEGER,PRINT INTEGER,ORDER_SUCCESS INTEGER,STO_ID INTEGER,LAST_UPDATE TEXT);
CREATE TABLE order_product(ORDER_ID INTEGER,PRO_CODE TEXT,QTY REAL);
CREATE TABLE stores_product(STO_ID INTEGER,PRO_CODE TEXT,STO_QTY REAL);
CREATE TABLE product_codes(PRO_CODE TEXT,PRODUCT_ID INTEGER,CODE_MIN_STOCK REAL);
CREATE TABLE products(PRO_ID,PRO_NAME);
CREATE TABLE stores(STO_ID INTEGER,STO_NAME TEXT,STTY_ID INTEGER,BRANCH_ID INTEGER);
CREATE TABLE users(USER_ID,FORENAME,LASTNAME);");
$n=date('Y-m-d H:i:s'); $d=function($h)use($n){return date('Y-m-d H:i:s',strtotime($n)-$h*3600);};
$ins=$db->prepare("INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)");
$rows=[
 [1,'A1',null,$d(30),$d(-5),null,null,0,1,0,0,1,$d(30)],   // unconfirmed 30h
 [2,'A2',null,$d(2),$d(1),null,null,0,2,0,0,1,$d(2)],       // plan overdue (delivery date 1h ago)
 [3,'A3',null,$d(20),$d(-3),null,null,1,7,0,0,1,$d(14)],    // not printed 14h
 [4,'A4',0,$d(50),$d(30),$d(49),null,2,9,1,0,1,$d(49)],     // shipping no courier
 [5,'A5',9,$d(120),$d(100),$d(100),null,2,9,1,0,1,$d(100)], // slow ship
 [6,'A6',9,$d(120),$d(100),$d(100),null,2,9,1,0,1,$d(100)], // slow ship
 [7,'A7',null,$d(5),$d(-2),null,null,0,1,0,-1,1,$d(1)],     // delete request
 [8,'A8',9,$d(5),$d(-2),null,null,5,1,1,1,1,$d(3)],         // rejected recently
 [9,'A9',9,$d(5),$d(-2),null,null,6,1,1,1,1,$d(100)],       // returned old (not event)
 [10,'A10',null,$d(5),$d(-2),null,null,0,5,0,0,1,$d(5)],    // canceled status0 -> excluded
];
foreach($rows as $r) $ins->execute($r);
$db->exec("INSERT INTO users VALUES(9,'محمود','علي');
INSERT INTO products VALUES(1,'حذاء'),(2,'شنطة');
INSERT INTO product_codes VALUES('P1',1,20),('P2',2,20);
INSERT INTO stores VALUES(1,'المخزن الرئيسي',2,10),(2,'مخزن فرع آخر',2,20);
INSERT INTO stores_product VALUES(1,'P1',0),(1,'P2',8);
INSERT INTO order_product VALUES(1,'P1',2),(2,'P2',10),(10,'P2',100),(7,'P2',50)");
function run($a,$label){ $r=$a->summary(); $k=[]; foreach($r['items'] as $i){ if($i['count']>0) $k[]=$i['key'].':'.$i['count']; } echo str_pad($label,34).implode(' ',$k)."\n"; return $r; }
$ok=true; function check($c,$m){ global $ok; echo ($c?'PASS ':'FAIL ').$m."\n"; if(!$c) $ok=false; }
$full=run(new Admin_Alerts($db,['exists'=>null,'storeId'=>1,'stock'=>true]),'كل الصلاحيات (فرع 1)');
check($full['active']===11,'كل الصلاحيات: 11 بند');
$lim=run(new Admin_Alerts($db,['exists'=>[1,2],'storeId'=>1,'stock'=>false]),'قوائم 1,2 فقط، بدون مخزون');
$keys=array_column(array_filter($lim['items'],function($i){return $i['count']>0;}),'key');
check(!in_array('outstock',$keys)&&!in_array('lowstock',$keys)&&!in_array('shortage',$keys),'بدون صلاحية الأصناف الحرجة: لا بنود مخزون');
check(!in_array('nocourier',$keys)&&!in_array('slowship',$keys)&&!in_array('notprinted',$keys),'قوائم 7/9 غير مسموحة: لا بنود شحن/تجهيز');
check(in_array('unconfirmed',$keys)&&in_array('delreq',$keys),'قوائم 1/2 مسموحة: تظهر بنودها');
$other=run(new Admin_Alerts($db,['exists'=>null,'storeId'=>2,'stock'=>true]),'فرع آخر (مخزن 2)');
$k2=array_column(array_filter($other['items'],function($i){return $i['count']>0;}),'key');
check(!array_diff($k2,['support']),'فرع آخر: لا يرى أوامر ولا مخزون الفرع الأول');
$none=run(new Admin_Alerts($db,['exists'=>[],'storeId'=>1,'stock'=>false]),'بدون أي صلاحية قائمة');
$k3=array_column(array_filter($none['items'],function($i){return $i['count']>0;}),'key');
check(!array_diff($k3,['support']),'بدون صلاحيات: لا بنود أوامر');
$nostore=run(new Admin_Alerts($db,['exists'=>null,'storeId'=>null,'stock'=>true]),'فرع بلا مخزن بيع');
check(count(array_filter($nostore['items'],function($i){return $i['count']>0;}))<=1,'فرع بلا مخزن: لا شيء سوى الدعم');
// fromSession
$_SESSION=['BRANCH_ID'=>10,'USER_SCRIPT'=>serialize(['Admin'=>['orderlist_ex0'=>['View_order_list'=>'false'],'orderlist_ex1'=>['View_order_list'=>'true'],'orderlist_ex7'=>['View_order_list'=>'true'],'CriticalItemsReport'=>['view'=>'true']]])];
$fs=run(Admin_Alerts::fromSession($db),'fromSession (ex1,ex7 + حرجة)');
$k4=array_column(array_filter($fs['items'],function($i){return $i['count']>0;}),'key');
check(in_array('unconfirmed',$k4)&&in_array('notprinted',$k4)&&in_array('outstock',$k4)&&!in_array('nocourier',$k4),'fromSession يطبّق الصلاحيات والفرع');
$_SESSION=['BRANCH_ID'=>20,'USER_SCRIPT'=>serialize(['Admin'=>['orderlist_ex0'=>['View_order_list'=>'true']]])];
$fs2=run(Admin_Alerts::fromSession($db),'fromSession فرع 20 بدون أصناف حرجة');
$k5=array_column(array_filter($fs2['items'],function($i){return $i['count']>0;}),'key');
check(!array_diff($k5,['support']),'فرع 20: لا بيانات الفرع الأول');

// ---- نافذة "عرض" وحارس الحذف ----
$db->exec("ALTER TABLE orders ADD COLUMN ORDER_BY INTEGER; ALTER TABLE orders ADD COLUMN CITY_ID INTEGER; ALTER TABLE orders ADD COLUMN ADDRESS_ID INTEGER; ALTER TABLE orders ADD COLUMN ADDRESS TEXT; ALTER TABLE orders ADD COLUMN COMMENT TEXT; ALTER TABLE orders ADD COLUMN TELEPHONE TEXT; ALTER TABLE orders ADD COLUMN TELEPHONE2 TEXT; ALTER TABLE orders ADD COLUMN DELIVERED_DATE TEXT; ALTER TABLE orders ADD COLUMN SHIPPING_VAL REAL;
ALTER TABLE order_product ADD COLUMN PRICE REAL; ALTER TABLE order_product ADD COLUMN DISCOUNT REAL; ALTER TABLE order_product ADD COLUMN DELIVERED_QTY REAL; ALTER TABLE order_product ADD COLUMN RETURNED_QTY REAL; ALTER TABLE order_product ADD COLUMN PRO_STATUSE TEXT;
CREATE TABLE order_statuse(STA_ID INTEGER,STA_NAME TEXT); CREATE TABLE order_exists(EXISTS_ID INTEGER,EXISTS_NAME TEXT); CREATE TABLE addresses(ADDRESS_ID INTEGER,CLIENT_ID INTEGER); CREATE TABLE client(CLIENT_ID INTEGER,CLIENT_NAME TEXT); CREATE TABLE city(CI_ID INTEGER,CI_NAME TEXT);
CREATE TABLE product_options_view(PRO_CODE TEXT,OPT_JSON TEXT); CREATE TABLE shipping_movement(shipmov_id INTEGER,movement_type INTEGER,delivery_id INTEGER,shipment_orders INTEGER,MOVING_DATE TEXT); CREATE TABLE orders_log(LOG_ID INTEGER,ORDER_ID INTEGER,USER_ACTION INTEGER,DATE_ACTION TEXT,LOG_TEXT TEXT);
UPDATE orders SET ORDER_BY=9,CITY_ID=1,ADDRESS_ID=1,ADDRESS='شارع 1',TELEPHONE='0100',SHIPPING_VAL=30 WHERE ORDER_ID=7;
INSERT INTO order_statuse VALUES(0,'جديد'); INSERT INTO order_exists VALUES(1,'بانتظار التأكيد'); INSERT INTO addresses VALUES(1,5); INSERT INTO client VALUES(5,'عميل تجريبي'); INSERT INTO city VALUES(1,'القاهرة');
INSERT INTO order_product(ORDER_ID,PRO_CODE,QTY,PRICE,DISCOUNT,DELIVERED_QTY,RETURNED_QTY,PRO_STATUSE) VALUES(70,'P1',3,100,10,0,0,'waiting');
INSERT INTO product_options_view VALUES('P1','{\"لون\":\"أحمر\"}'); INSERT INTO shipping_movement VALUES(1,0,9,7,'$n'); INSERT INTO orders_log VALUES(1,7,9,'$n','طلب حذف*من المستخدم');");
$db->exec("UPDATE order_product SET ORDER_ID=7 WHERE ORDER_ID=70");
$adm=function($p){return new Admin_Alerts($GLOBALS['db'],['exists'=>null,'storeId'=>1,'stock'=>false,'support'=>false,'adm'=>$p]);};
$d=$adm(['orderlist_ex1'=>['View_order'=>'true','Delete_order'=>'true']])->orderDetail(7);
check($d && $d['order']['client']==='عميل تجريبي' && $d['order']['delReq'] && $d['order']['canDelete'],'عرض: بيانات العميل وطلب الحذف وزر الحذف مسموح');
check($d && count($d['items'])===2 && abs($d['order']['sub']-270)<0.01 && abs($d['order']['total']-300)<0.01 && !isset($d['items'][0]['cost']),'عرض: المنتجات والإجماليات بلا تكلفة');
check($d && count($d['ship'])===1 && count($d['log'])===1,'عرض: حركة الشحن والسجل');
$d2=$adm(['orderlist_ex1'=>['View_order'=>'true']])->orderDetail(7);
check($d2 && !$d2['order']['canDelete'],'بدون Delete_order: لا زر حذف');
check($adm(['orderlist_ex1'=>['View_order_list'=>'true']])->orderDetail(7)===null,'بدون View_order: لا عرض');
check($adm(['orderlist_ex0'=>['View_order'=>'true']])->orderDetail(7)!==null,'View_order على ex0 يكفي للعرض');
check((new Admin_Alerts($db,['exists'=>null,'storeId'=>2,'adm'=>['orderlist_ex1'=>['View_order'=>'true']]]))->orderDetail(7)===null,'مخزن/فرع آخر: لا عرض');
check($adm(['orderlist_ex1'=>['View_order'=>'true','Delete_order'=>'true']])->deleteGuard(7)['ok'],'حارس الحذف: مسموح');
check(!$adm(['orderlist_ex1'=>['View_order'=>'true']])->deleteGuard(7)['ok'],'حارس الحذف: بلا Delete_order مرفوض');
check(!$adm(['orderlist_ex1'=>['View_order'=>'true','Delete_order'=>'true']])->deleteGuard(1)['ok'],'حارس الحذف: أمر ليس طلب حذف مرفوض');
check(!$adm(['orderlist_ex1'=>['View_order'=>'true','Delete_order'=>'true']])->deleteGuard(999)['ok'],'حارس الحذف: أمر غير موجود مرفوض');
check(!$adm(['orderlist_ex1'=>['View_order'=>'true','Delete_order'=>'true']])->deleteGuard('1 OR 1=1')['ok'],'حارس الحذف: حقن SQL يُحوَّل رقمًا ولا يمر');

// ---- منطق طلبات الحذف: lup قديم، وأمر مطبوع/متجاوز للتجهيز ----
$P=['orderlist_ex1'=>['View_order'=>'true','Delete_order'=>'true']];
$cur=$db->query("SELECT LAST_UPDATE FROM orders WHERE ORDER_ID=7")->fetchColumn();
check($adm($P)->deleteGuard(7,$cur,'execute')['ok'],'حارس: lup صحيح ينجح');
check(!$adm($P)->deleteGuard(7,'1999-01-01 00:00:00','reject')['ok'],'حارس: lup قديم مرفوض (رفض/تنفيذ)');
$db->exec("UPDATE orders SET PRINT=1 WHERE ORDER_ID=7");
check(!$adm($P)->deleteGuard(7,$cur,'execute')['ok'],'حارس: أمر مطبوع لا يُحذف نهائيًا');
check($adm($P)->deleteGuard(7,$cur,'reject')['ok'],'حارس: أمر مطبوع يمكن رفض طلبه');
check($adm($P)->orderDetail(7)['order']['canExec']===false,'تفاصيل: canExec=false للمطبوع');
$db->exec("UPDATE orders SET PRINT=0, ORDER_STATUS=2 WHERE ORDER_ID=7");
check(!$adm($P)->deleteGuard(7,$cur,'execute')['ok'],'حارس: حالة >=2 لا تُحذف نهائيًا');
$db->exec("UPDATE orders SET ORDER_STATUS=0 WHERE ORDER_ID=7");

// ---- البحث الموحد ----
$db->exec("ALTER TABLE product_codes ADD COLUMN CODE_PRICE REAL; ALTER TABLE product_codes ADD COLUMN CODE_COST_PRICE REAL;
CREATE TABLE telephones(TEL_ID INTEGER,CLIENT_ID INTEGER,TEL_NUMBER TEXT);
INSERT INTO telephones VALUES(1,5,'01001234567'),(2,6,'01155550000'); INSERT INTO client VALUES(6,'سارة 50% خصم');
INSERT INTO products VALUES(900,'حذاء رياضي'); INSERT INTO product_codes(PRO_CODE,PRODUCT_ID,CODE_MIN_STOCK,CODE_PRICE,CODE_COST_PRICE) VALUES('SHOE-42',900,5,500,300);
INSERT INTO stores_product VALUES(1,'SHOE-42',12),(2,'SHOE-42',99);");
$S=function($perm,$store=1){ $al=new Admin_Alerts($GLOBALS['db'],['exists'=>null,'storeId'=>$store,'adm'=>$perm]); return new Admin_Search($GLOBALS['db'],$al); };
$full=['orderlist_ex1'=>['View_order'=>'true'],'Clients'=>['View'=>'true'],'Products'=>['View'=>'true'],'orderlist_ex0'=>['View_order_list'=>'true']];
$r=$S($full)->run('٠١٠٠١٢٣');
check(count($r['clients'])===1 && $r['clients'][0]['n']==='عميل تجريبي','بحث: عميل بالهاتف (أرقام عربية تتحول)');
check(count($r['orders'])>=1 && $r['orders'][0]['client']==='عميل تجريبي','بحث: أوامر العميل ضمن النطاق');
$r=$S($full)->run('حذاء رياضي');
check(count($r['products'])===1 && $r['products'][0]['q']==12.0 && !isset($r['products'][0]['cost']) && !array_key_exists('CODE_COST_PRICE',$r['products'][0]),'بحث: منتج برصيد مخزن الفرع فقط وبدون تكلفة');
check($S($full)->run('SHOE')['products'][0]['code']==='SHOE-42','بحث: منتج بالكود');
$r=$S(['orderlist_ex1'=>['View_order'=>'true']])->run('حذاء رياضي');
check($r['products']===[] && $r['clients']===[],'بحث: بدون Products/Clients.View لا تظهر المنتجات والعملاء');
check($S($full,2)->run('0100123')['orders']===[],'بحث: فرع/مخزن آخر لا يرى أوامر');
check($S(['Clients'=>['View'=>'true']])->run('0100123')['orders']===[],'بحث: بدون View_order لا أوامر');
check($S($full)->run('a')['q']==='' && $S($full)->run('12')['q']==='','بحث: نص قصير جدًا يُتجاهل');
check(count($S($full)->run('50% ')['clients'])===1 && $S($full)->run('%%')['clients']===[],'بحث: % و _ مهروبة كحروف عادية');
check(count($S($full)->run("x' OR '1'='1")['clients'])===0,'بحث: محاولة حقن لا ترجع شيئًا');
check(count($S($full)->clientOrders(5))>=1 && $S($full,2)->clientOrders(5)===[],'أوامر عميل: بنطاق الفرع');
check(count($S($full)->run('عملاء')['links'])>=1 && $S(['Clients'=>[]])->run('عملاء')['links']===[],'اختصارات الشاشات بالصلاحية');
echo $ok?"ALL PASS\n":"FAILED\n"; exit($ok?0:1);
