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
CREATE TABLE stores(STO_ID,STO_NAME);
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
INSERT INTO stores VALUES(1,'المخزن الرئيسي');
INSERT INTO stores_product VALUES(1,'P1',0),(1,'P2',8);
INSERT INTO order_product VALUES(1,'P1',2),(2,'P2',10),(10,'P2',100),(7,'P2',50)");
$a=new Admin_Alerts($db);
$r=$a->summary();
foreach($r['items'] as $i){ printf("%-12s %-7s %2d  %s | %s\n",$i['key'],$i['sev'],$i['count'],$i['title'],$i['hint']); foreach($i['rows'] as $x) echo "     - ".json_encode($x,JSON_UNESCAPED_UNICODE)."\n"; }
echo "active={$r['active']} high=".var_export($r['high'],true)."\n";
