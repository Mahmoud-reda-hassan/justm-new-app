<?php
// اختبار بيانات تجريبية (SQLite في الذاكرة) لاستعلامات مركز التنبيهات — لا يلمس أي قاعدة بيانات حقيقية
require dirname(__DIR__) . '/inc/Classes/Admin_Alerts.php';
class Order_Service_Case { function __construct($d){} function inbox(){ return ['rows'=>[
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
echo $ok?"ALL PASS\n":"FAILED\n"; exit($ok?0:1);
