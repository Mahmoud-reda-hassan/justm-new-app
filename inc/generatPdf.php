<?php

ob_start();  // يبدأ التخزين المؤقت للمخرجات
// إرسال PDF للمتصفح

//header('Content-Disposition: attachment; filename="f.pdf"');
// Cell($width, $height, $text, $border, $ln, $align, $fill, $link)`: هذه هي توقيع الدالة الأكثر استخدامًا. تحدد العرض والارتفاع للخلية، والنص الذي يتم عرضه في الخلية، وما إذا كانت تحتوي على حدود، وما إذا كانت تنتقل إلى السطر التالي بعد الانتهاء من الخلية.
// Cell(float $w, float $h = 0, string $txt = '', mixed $border = 0, int $ln = 0, string $align = '', bool $fill = false, string $link = '')
// MultiCell($w, $h, $txt, $border=0, $align='J', $fill=0, $ln=1, $x='', $y='', $reseth=true, $stretch=0, $ishtml=false, $autopadding=true, $maxh=0)
// write1DBarcode($code, $type, $x, $y, $w, $h, $xres, $style, $align)
// write2DBarcode('QR Code Data', 'QRCODE,H', $x, $y, $w, $h);
// http://test.just-m.net/invoices/salesOrderInvoic.php

session_start(); 


require_once($_SERVER["DOCUMENT_ROOT"].'/config.php');
require_once($_SERVER["DOCUMENT_ROOT"].'/inc/Databases/dbconn.php');
require_once($_SERVER["DOCUMENT_ROOT"].'/inc/tcpdf/tcpdf.php');
$Database = new dbconn();

$db       = $Database->getConnection(DB_HOST,DB_PORT,DB_USER,DB_PASSWORD,DB_NAME,DB_CHARSET);
$data     = json_decode(file_get_contents('php://input'),true);

$invtype  = $data['pdf'];
$orders   = array_keys($data['odata']);
$odata    = $data['odata'];

if(isset($_SESSION['USER_ID']) && !empty($_SESSION['USER_ID']) && isset($invtype)){
    if($invtype === "INVOICES"){
        $pdf = new TCPDF('L', PDF_UNIT, 'A5', true, 'UTF-8', false);
        
    // ---------------------------------------------------------
        require_once $_SERVER["DOCUMENT_ROOT"].'/inc/Classes/Invoices_tbl.php';
        $inv           = new Invoices_tbl($db);
        $inv->dataArr  = array(
            "oidPrint" => implode(",",$orders),
            "osubid"   => $odata
        );
        
        $data = $inv->in_Invoices();
		
        if(is_array($data[3]) && $data[0] == 's'){
            $dataRQ = $data[3];
            // set document information
            $pdf->setCreator(PDF_CREATOR);
            $pdf->setAuthor($_SESSION['FNAME'] .' '. $_SESSION['LNAME']);
            $pdf->setTitle('PDF_HEADER_TITLE');
            $pdf->setSubject('TCPDF Tutorial');
            //$pdf->setKeywords('just-m, PDF, example, test, guide');
            // set default header data
             $imgpath ='logoPDF.jpg';
            
            $pdf->setHeaderData($imgpath, 35, '', '', array(0,64,255), array(29,78,216));
            //$pdf->setFooterData(array(0,64,0), array(0,64,128));
            // set header and footer fonts
            $pdf->setHeaderFont(Array(PDF_FONT_NAME_MAIN, '', PDF_FONT_SIZE_MAIN));
            $pdf->setFooterFont(Array(PDF_FONT_NAME_DATA, '', PDF_FONT_SIZE_DATA));
            // set default monospaced font
            $pdf->setDefaultMonospacedFont(PDF_FONT_MONOSPACED);
            // set margins
            $pdf->setMargins(PDF_MARGIN_LEFT, PDF_MARGIN_TOP, PDF_MARGIN_RIGHT);
            $pdf->setHeaderMargin(PDF_MARGIN_HEADER);
            $pdf->setFooterMargin(PDF_MARGIN_FOOTER);
            
            // set auto page breaks
            $pdf->setAutoPageBreak(true, 9);
            
            // set image scale factor
            $pdf->setImageScale(PDF_IMAGE_SCALE_RATIO);
            
            // ضبط ترميز اللغة العربية
            $pdf->setLanguageArray(array('a_meta_charset' => 'UTF-8'));
            // ضبط ترميز الخطوط للغة العربية
            $pdf->SetFont('aealarabiya', 'B', 12, '', true);
            function addPageSetting($xyz){
                //  set page direction 
                $xyz->setRTL(true);
                // add a page
                $xyz->AddPage();
                // set cell padding
                $xyz->setCellPaddings(1, 0, 1, 0);
                // set cell margins
                $xyz->setCellMargins(0, 0, 0, 0);
                // set color for background
                $xyz->setFillColor(220, 255, 220);
            }
            if(isset($dataRQ['UNPRINT']) && count($dataRQ['UNPRINT'])>0){
                addPageSetting($pdf);
                $title = 'قائمة أوامر البيع التى لاتستوفي شروط الطباعة والتجهيز';
                $lblorderid       = "أمر بيع";
                $lblservece    = "طلبات خدمة العملاء";
                $lblupdate     = "تغيرات تمت فى الخلفية";
                $lblPrint      = "جاهز للطباعة";
                //$lblsqty        = "المخزون";
                // إنشاء رأس الجدول
                $pdf->SetFont('aealarabiya', 'B', 12, '', true);
                $pdf->setCellMargins(0, 0, 0, 0);
                $pdf->MultiCell(180, 10, $title      , 0, 'C', 0, 1, '', '15', true, 0, false, true, 10, 'M');
                $pdf->MultiCell(60, 10, $lblorderid   , 1, 'C', 1, 0, '', '', true, 0, false, true, 10, 'M');
                $pdf->MultiCell(60, 10, $lblservece   , 1, 'C', 1, 0, '', '', true, 0, false, true, 10, 'M');
                $pdf->MultiCell(60, 10, $lblupdate    , 1, 'C', 1, 1, '', '', true, 0, false, true, 10, 'M');
                //$pdf->MultiCell(45, 10, $lblPrint    , 1, 'C', 1, 1, '', '', true, 0, false, true, 10, 'M');
                
                //$pdf->MultiCell(15, 10, $lbldiscount, 1, 'C', 1, 0, '', '', true, 0, false, true, 10, 'M');
                
                foreach($dataRQ['UNPRINT'] as $rej) {
                    //echo "<pre>";
                    //print_r($rej);
                    //echo "<pre>";
                    $lupCh  = 'مرفوض';
                    $servCh = 'مرفوض';
                    $printCh = 'مرفوض';
                    if($odata[$rej['order_id']]['olup'] == $rej['last_update']){
                        $lupCh = 'مقبول';
                    }
                    if($rej['MSGCS'] == 0){
                        $servCh ='مقبول';
                    }
                    
                    $pdf->MultiCell(60 , 7, $rej['sub_id'] , 1, 'C', 0, 0, '', '', true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(60 , 7, $servCh, 1, 'C', 0, 0, '', '', true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(60 , 7, $lupCh, 1, 'C', 0, 1, '', '', true, 0, false, true, 7, 'M');
                    //$pdf->MultiCell(45 , 7, $lupCh, 1, 'C', 0, 1, '', '', true, 0, false, true, 7, 'M');
                    
                    
                }
            }
            if(count($dataRQ['PRO'])>0){
                addPageSetting($pdf);
                $title = 'الكميات المطلوبة من كل صنف لتجهيز الاوامر المرفقة بنفس ملف الطباعة';
                $lblcode       = "كود الصنف";
                $lblproduct    = "المنتج";
                $lblqty      = "الكمية";
                //$lblsqty        = "المخزون";
                // إنشاء رأس الجدول
                $pdf->SetFont('aealarabiya', 'B', 12, '', true);
                $pdf->setCellMargins(0, 0, 0, 0);
                $pdf->MultiCell(180, 10, $title      , 0, 'C', 0, 1, '', '15', true, 0, false, true, 10, 'M');
     
                $pdf->MultiCell(50, 10, $lblcode      , 1, 'C', 1, 0, '', '', true, 0, false, true, 10, 'M');
                $pdf->MultiCell(100, 10, $lblproduct   , 1, 'C', 1, 0, '', '', true, 0, false, true, 10, 'M');
                $pdf->MultiCell(30, 10, $lblqty       , 1, 'C', 1, 1, '', '', true, 0, false, true, 10, 'M');
                //$pdf->MultiCell(15, 10, $lbldiscount, 1, 'C', 1, 0, '', '', true, 0, false, true, 10, 'M');
                foreach($dataRQ['PRO'] as $pro) {
                    //print_r($pro);
                    $pdf->MultiCell(50 , 7, $pro['PRO_CODE'] , 1, 'C', 0, 0, '', '', true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(100, 7, $pro['PRO_NAME']   , 1, 'R', 0, 0, '', '', true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(30 , 7, number_format($pro['qty'],2), 1, 'C', 0, 1, '', '', true, 0, false, true, 7, 'M');
                    //$pdf->MultiCell(20, 7, number_format($qty,2)     , 1, 'C', 0, 0, '', '', true, 0, false, true, 7, 'M');
                    
                }
            }
            if(count($dataRQ['PRINT'])>0){
            	$barcodeStyle = [
				    'position' => '',
				    'align' => 'L',
				    'stretch' => false,
				    'fitwidth' => true,
				    'border' => false,
				    'padding' => 2,
				    'fgcolor' => [0,0,0],
				    'bgcolor' => false,
				    'text' => true,
				    'font' => 'helvetica',
				    'fontsize' => 10
				];

				$qrStyle = [
				    'border' => 0,
				    'padding' => 2,
				    'fgcolor' => [0, 0, 0],
				    'bgcolor' => false
				];
                foreach($dataRQ['PRINT'] as $orderVal){
                    $pdf->setPrintHeader(false);   // الشعار والبيانات داخل الشريط الجانبي
                    $pdf->setPrintFooter(false);
                    $pdf->setMargins(10, 10, 54);  // مساحة المحتوى = 146مم (من 10 إلى 156)، واليمنى للشريط الجانبي
                    $pdf->setAutoPageBreak(true, 8);
                    addPageSetting($pdf);
                    $od= $orderVal['orderData'];
                    $op= $orderVal['orderPro'];
                    //order data
                    $lbl_oBy       = "المسوق";
                    $lbl_oByPh     = "هاتف المسوق";
                    $lbl_Cli       = "العميل";
                    $lbl_CliPh     = "هاتف العميل";
                    $lbl_CliAdd    = "عنوان العميل";
                    $lblproduct    = "المنتج";
                    $lblprice      = "سعر الوحده";
                    $lblqty        = "الكميه";
                    $lbldiscount   = "الخصم";
                    $lbltotal      = "الاجمالى";
                    $lblinval      = "قيمة الفاتورة";
                    $lblship       = "قيمة الشحن";
                    $lblTotal      = "إجمالى";
                    $lblZName      = "خط السير";
                    $inv           = $od['sub_id'];;
                    $id            = $od['order_id'];
                    $oid           = $od['sub_id'];
                    $oBy           = $od['uorderby'];
                    $oByPh         = " ";
                    $Cli           = $od['uname'];
                    $CliPh         = $od['telstr'];
                    $exchange      = $od['EXCHANGE'];
                    $CliAdd        = $text = str_replace(["\r", "\n"], '', $od['addstr']);
                    //$CliAdd = preg_replace('/\s+/', '', $od['addstr']);
                    $invoVal       = 0;
                    $shipVal       = number_format($od['shipval'],2);
                    $totalval      = 0;
                    
                    $customerserv  = "فى حال واجهتاتك اى مشاكل يمكنك الاتصال بنا على الارقام التاليه :";
                    $customPhone   = "01018797001\n01030910888\n01060052620";
                    $customEndText = "مواعيد العمل من ٩ صباحا حتى ٧ مساءً";
                    $ZName 			= isset($od['ZName']) ? $od['ZName']:'غير معروف';
                            
                    //$pdf->MultiCell(40 , 7, $ZName , 0, 'C', 0, 1, '155', '10', true, 1, false, true, 7, 'T');
                    //$pdf->write1DBarcode($oid, "C128", 55, 20, 40, 7, null, array(), '') ;
					//  $pdf->write1DBarcode(
					//    $oid,
					//    'C128',
					//    85,   // X (مكانه الحالي تقريبًا)
					//    18,    // Y
					//    75,    // العرض (مهم جدًا)
					//    25,    // الارتفاع
					//    0.4,   // سماكة الخط
					//    $barcodeStyle,
					//   'N'
					//);	
                    // ===== تصميم الفاتورة (أبيض وأسود): شريط جانبي رمادي فاتح + عنوان + جدول بترويسة سوداء =====
                    $pdf->SetTextColor(0, 0, 0);
                    $pdf->SetDrawColor(0, 0, 0);
                    $pdf->SetLineStyle(array('width' => 0.3, 'color' => array(0, 0, 0)));
                    // --- الشريط الجانبي (يمين الصفحة): x من 168 إلى 210 ---
                    $pdf->Rect(168, 0, 42, 148, 'F', array(), array(238, 238, 238));
                    $pdf->SetLineStyle(array('width' => 0.6, 'color' => array(0, 0, 0)));
                    $pdf->Line(168, 0, 168, 148);
                    $pdf->Image(K_PATH_IMAGES.$imgpath, 206, 7, 34, 0, '', '', '', false, 300); // RTL: x = الحافة اليمنى
                    // خط السير داخل مستطيل أسود (SetFillColor الوسيط يتفادى تجاهل TCPDF للون بعد Rect بلون تعبئة)
                    $pdf->RoundedRect(172, 27, 34, 9, 1.5, '1111', 'F', array(), array(0, 0, 0));
                    $pdf->SetTextColor(255, 255, 255);
                    $pdf->SetFont('aealarabiya', 'B', 12, '', true);
                    $pdf->setCellPaddings(1, 1, 1, 1);
                    $pdf->MultiCell(34, 9, 'خط : '.$ZName, 0, 'C', 0, 1, 4, 27, true, 0, false, true, 9, 'M');
                    $pdf->SetTextColor(0, 0, 0);
                    if($exchange){
                        $pdf->SetFont('aealarabiya', 'B', 11, '', true);
                        $pdf->MultiCell(34, 7, '{(استبـــدال)}', 0, 'C', 0, 1, 4, 38, true, 0, false, true, 7, 'M');
                        $pdf->SetFont('msungstdlight', 'B', 8, '', true);
                        $pdf->MultiCell(34, 5, 'EX:'.$exchange, 0, 'C', 0, 1, 4, 45, true, 0, false, true, 5, 'M');
                    }
                    // QR الأمر (إحداثياته عادية من اليسار؛ نخلي الهامش الأيمن 0 وإلا يقص TCPDF حجمه)
                    $pdf->setRTL(false);
                    $pdf->setRightMargin(0);
                    $pdf->write2DBarcode($oid, 'QRCODE,M', 173, 52, 32, 32, array('border' => 0, 'padding' => 0, 'fgcolor' => array(0, 0, 0), 'bgcolor' => false), 'N');
                    $pdf->setRightMargin(54);
                    $pdf->setRTL(true);
                    $pdf->SetFont('msungstdlight', 'B', 8, '', true);
                    $pdf->MultiCell(34, 5, 'OR:'.$oid, 0, 'C', 0, 1, 4, 85, true, 0, false, true, 5, 'M');
                    // المسوق أسفل الشريط
                    $pdf->SetLineStyle(array('width' => 0.3, 'color' => array(0, 0, 0)));
                    $pdf->Line(172, 112, 206, 112);
                    $pdf->SetFont('aealarabiya', 'B', 10, '', true);
                    $pdf->MultiCell(34, 6, $lbl_oBy, 0, 'C', 0, 1, 4, 114, true, 0, false, true, 6, 'M');
                    $pdf->SetFont('aealarabiya', 'B', 12, '', true);
                    $pdf->MultiCell(34, 7, $oBy, 0, 'C', 0, 1, 4, '', true, 0, false, true, 7, 'T');

                    // --- عنوان الفاتورة + تاريخ الأمر ---
                    $pdf->SetFont('aealarabiya', 'B', 15, '', true);
                    $pdf->setCellPaddings(0, 0, 0, 0);
                    $pdf->MultiCell(70, 8, 'فاتورة بيع', 0, 'R', 0, 0, 54, 5, true, 0, false, true, 8, 'M');
                    $pdf->SetFont('aealarabiya', '', 10, '', true);
                    $ordDate = !empty($od['orderDate']) ? substr($od['orderDate'], 0, 10) : '';
                    $pdf->MultiCell(76, 8, ($ordDate !== '' ? 'تاريخ الأمر : '.$ordDate : ''), 0, 'L', 0, 1, 124, 5, true, 0, false, true, 8, 'M');
                    $pdf->SetLineStyle(array('width' => 0.6, 'color' => array(0, 0, 0)));
                    $pdf->Line(10, 14, 156, 14);

                    // --- بيانات العميل: لوحة رمادية فاتحة بشريط جانبي أسود (بدون جدول) ---
                    $esc = function($t){ return htmlspecialchars((string)$t, ENT_QUOTES, 'UTF-8'); };
                    $lblH = function($t) { return '<span style="color:#555555;font-size:9pt">'.$t.' :</span> '; };
                    $pdf->SetFont('aealarabiya', 'B', 11.5, '', true);
                    $pdf->setCellPaddings(0, 0, 0, 0);
                    $addrH = max(6.5, $pdf->getStringHeight(134, 'العنوان : '.$CliAdd) + 0.5);
                    $hPan  = 1.5 + 6.5 + $addrH + 1.5;
                    $yC    = 17;
                    $pdf->SetFillColor(255, 255, 255);
                    $pdf->SetFillColor(243, 243, 243);
                    $pdf->RoundedRect(10, $yC, 146, $hPan, 1.5, '1111', 'F', array(), array(243, 243, 243));
                    $pdf->Rect(154.6, $yC, 1.4, $hPan, 'F', array(), array(0, 0, 0)); // شريط جانبي أسود
                    $hasT2 = !empty($od['telstr2']); // رقم التواصل الإضافي (اختياري)
                    $y1 = $yC + 1.5;
                    $pdf->SetFont('aealarabiya', 'B', 12.5, '', true);
                    if ($hasT2) {
                        $pdf->MultiCell(60, 6.5, $lblH($lbl_Cli).'<b>'.$esc($Cli).'</b>', 0, 'R', 0, 0, 58, $y1, true, 0, true, true, 6.5, 'M');
                        $pdf->MultiCell(40, 6.5, $lblH('الهاتف').'<b style="font-size:10pt">'.$esc($CliPh).'</b>', 0, 'R', 0, 0, 118, $y1, true, 0, true, true, 6.5, 'M');
                        $pdf->MultiCell(40, 6.5, $lblH('إضافي').'<b style="font-size:10pt">'.$esc($od['telstr2']).'</b>', 0, 'R', 0, 1, 158, $y1, true, 0, true, true, 6.5, 'M');
                    } else {
                        $pdf->MultiCell(98, 6.5, $lblH($lbl_Cli).'<b>'.$esc($Cli).'</b>', 0, 'R', 0, 0, 58, $y1, true, 0, true, true, 6.5, 'M');
                        $pdf->MultiCell(40, 6.5, $lblH('الهاتف').'<b style="font-size:10pt">'.$esc($CliPh).'</b>', 0, 'R', 0, 1, 156, $y1, true, 0, true, true, 6.5, 'M');
                    }
                    $pdf->MultiCell(138, $addrH, $lblH('العنوان').'<span style="font-size:11.5pt">'.$esc($CliAdd).'</span>', 0, 'R', 0, 1, 58, $y1 + 6.5, true, 0, true, true, $addrH, 'T');
                    $pdf->SetY($yC + $hPan + 3);

                    // --- الجدول: م | المنتج | الكمية | سعر الوحدة | الخصم | الإجمالى ---
                    $pdf->SetFont('aealarabiya', 'B', 11, '', true);
                    $pdf->setCellMargins(0, 0, 0, 0);
                    $pdf->setCellPaddings(1, 0, 1, 0);
                    $pdf->SetFillColor(0, 0, 0);
                    $pdf->SetTextColor(255, 255, 255);
                    $pdf->MultiCell(8 , 8, 'م'         , 0, 'C', 1, 0, '', '', true, 0, false, true, 8, 'M');
                    $pdf->MultiCell(44, 8, $lblproduct , 0, 'C', 1, 0, '', '', true, 0, false, true, 8, 'M');
                    $pdf->MultiCell(6 , 8, ''          , 0, 'C', 1, 0, '', '', true, 0, false, true, 8, 'M'); // عمود علامة (بدون عنوان)
                    $pdf->MultiCell(16, 8, $lblqty     , 0, 'C', 1, 0, '', '', true, 0, false, true, 8, 'M');
                    $pdf->MultiCell(26, 8, $lblprice   , 0, 'C', 1, 0, '', '', true, 0, false, true, 8, 'M');
                    $pdf->MultiCell(20, 8, $lbldiscount, 0, 'C', 1, 0, '', '', true, 0, false, true, 8, 'M');
                    $pdf->MultiCell(26, 8, $lblTotal   , 0, 'C', 1, 1, '', '', true, 0, false, true, 8, 'M');
                    $pdf->SetTextColor(0, 0, 0);
                    $pdf->SetLineStyle(array('width' => 0.2, 'color' => array(0, 0, 0)));

                    $pdf->SetFont('aealarabiya', 'B', 11, '', true);
                    $shipNum = (float)$od['shipval']; // رقم خام للحساب (التنسيق بفواصل الآلاف كان يكسر الإجمالى)
                    $rowNo   = 0;
                    foreach($op as $oProVal){
                        if(isset($oProVal['OPTION_TEXT']) && count($oProVal['OPTION_TEXT']) > 0){
                            $Proname = $oProVal['PRO_NAME']. " | " . implode( " | ",$oProVal['OPTION_TEXT']);
                        } else {
                            $Proname = $oProVal['PRO_NAME'];
                        }
                        $product       = $Proname;
                        $price         = $oProVal['CODE_PRICE'];
                        $qty           = $oProVal['qty'];
                        $discount      = $oProVal['dis'];
                        $total         = (($price-$discount) * $qty);
                        $invoVal       = ($invoVal+$total);
                        $totalval      = ($invoVal + $shipNum);
                        $rowNo++;
                        $yRow = $pdf->GetY();
                        $pdf->MultiCell(8 , 8, $rowNo                    , 'B', 'C', 0, 0, '', '', true, 0, false, true, 8, 'M');
                        $pdf->MultiCell(44, 8, $product                  , 'B', 'R', 0, 0, '', '', true, 0, false, true, 8, 'M');
                        $pdf->MultiCell(6 , 8, ''                        , 'B', 'C', 0, 0, '', '', true, 0, false, true, 8, 'M');
                        if ($qty > 1) { // دائرة سوداء للصف اللي كميته أكبر من 1 (مركز العمود: 109مم من اليمين = 101مم من اليسار)
                            $pdf->Circle(101, $yRow + 4, 1.7, 0, 360, 'F', array(), array(0, 0, 0));
                        }
                        $pdf->MultiCell(16, 8, number_format($qty,0)     , 'B', 'C', 0, 0, '', '', true, 0, false, true, 8, 'M');
                        $pdf->MultiCell(26, 8, number_format($price,2)   , 'B', 'C', 0, 0, '', '', true, 0, false, true, 8, 'M');
                        $pdf->MultiCell(20, 8, number_format($discount,2), 'B', 'C', 0, 0, '', '', true, 0, false, true, 8, 'M');
                        $pdf->MultiCell(26, 8, number_format($total,2)   , 'B', 'C', 0, 1, '', '', true, 0, false, true, 8, 'M');
                    }

                    // --- الإجماليات تحت أعمدة (الخصم/الإجمالى) + خدمة العملاء بإطار: تثبيت أسفل الصفحة ---
                    $yT = max($pdf->GetY() + 3, 106);
                    if ($yT + 25 > 143) { $pdf->AddPage(); $yT = 12; } // لا تنقسم الإجماليات بين صفحتين
                    $pdf->setAutoPageBreak(false, 0);
                    $pdf->SetLineStyle(array('width' => 0.3, 'color' => array(0, 0, 0)));
                    $pdf->RoundedRect(80, $yT, 76, 25, 1.5, '1111', 'D');
                    $pdf->SetFont('aealarabiya', 'B', 8, '', true);
                    $pdf->setCellPaddings(1, 1, 1, 1);
                    $pdf->MultiCell(76, 25, $customerserv."\n".$customPhone."\n".$customEndText, 0, 'C', 0, 0, 54, $yT, true, 0, false, true, 24, 'T');
                    $pdf->SetLineStyle(array('width' => 0.2, 'color' => array(0, 0, 0)));
                    $pdf->SetFont('aealarabiya', 'B', 11, '', true);
                    $pdf->setCellPaddings(2, 1, 2, 1);
                    $pdf->MultiCell(34, 7, $lblinval, 'B', 'R', 0, 0, 132, $yT, true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(34, 7, number_format($invoVal,2), 'B', 'C', 0, 1, 166, $yT, true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(34, 7, $lblship, 'B', 'R', 0, 0, 132, $yT+7, true, 0, false, true, 7, 'M');
                    $pdf->MultiCell(34, 7, number_format($shipNum,2), 'B', 'C', 0, 1, 166, $yT+7, true, 0, false, true, 7, 'M');
                    $pdf->SetFont('aealarabiya', 'B', 13, '', true);
                    $pdf->SetFillColor(0, 0, 0);
                    $pdf->SetTextColor(255, 255, 255);
                    $pdf->MultiCell(34, 10, $lblTotal, 0, 'R', 1, 0, 132, $yT+14, true, 0, false, true, 10, 'M');
                    $pdf->MultiCell(34, 10, number_format($totalval,2), 0, 'C', 1, 1, 166, $yT+14, true, 0, false, true, 10, 'M');
                    $pdf->SetTextColor(0, 0, 0);
                    $pdf->SetLineStyle(array('width' => 0.2, 'color' => array(0, 0, 0)));
                    $pdf->SetFillColor(220, 255, 220);
                    $pdf->setAutoPageBreak(true, 8);
                }
            }
            $pdf->close(true);
            /*ob_end_clean();
            header('Content-Type: application/pdf');
			header('Content-Disposition: attachment; filename="invoice.pdf"');
			header('Cache-Control: private, max-age=0, must-revalidate');
			header('Pragma: public');
            $pdf->Output('inv.pdf' , 'I');*/
            //ob_end_clean();
			while (ob_get_level()) {
			    ob_end_clean();
			}
			header('Content-Type: application/pdf');
			header('Content-Disposition: attachment; filename="invoice.pdf"');
			header('Cache-Control: private, max-age=0, must-revalidate');
			header('Pragma: public');
			
			$pdf->Output('invoice.', 'D');


            exit;
        }else{
            header('Content-Type: text/html; charset=UTF-8');
            ob_end_clean();



            echo json_encode($data[2]);
        }
        
    }
    // ---------------------------------------------------------
        
   

}
//============================================================+
// END OF FILE
//============================================================+




?>


