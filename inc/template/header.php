<?php

?>
<!DOCTYPE html>
<html lang="ar">
<head>

<meta charset="utf-8">
<meta name="google" content="notranslate">
<meta http-equiv="X-UA-Compatible" content="IE=edge">

<title>
<?php 
$company = (!empty($_SESSION["COMPANY_NAME"])) ? $_SESSION["COMPANY_NAME"] : $_SERVER["SERVER_NAME"];
$company .= !empty($perm->title) ? " | " . $perm->title : "";
echo $company;
?>
</title>

<meta name="viewport" content="width=device-width, initial-scale=1">
<?php if (isset($login) && $login == true): ?>
<!-- لودر مبكر لتحميل الصفحة (يظهر قبل تحميل باقي الملفات ويستلمه jmLoader.js) -->
<style id="jm-early-css">#jm-early{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(79,70,229,.72),rgba(124,58,237,.72));-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);direction:rtl;font:600 15px/1.5 system-ui,sans-serif;color:#fff}#jm-early .c{width:230px;height:92px;border-radius:20px;overflow:hidden;padding:2px;position:relative;box-shadow:0 20px 40px rgba(0,0,0,.25),0 0 30px rgba(99,102,241,.35);animation:jme2 5s ease-in-out infinite}#jm-early .st{width:min(340px,92vw);height:240px;display:flex;align-items:center;justify-content:center}#jm-early .br{width:120px;height:4px;border-radius:2px;background:rgba(255,255,255,.28);overflow:hidden;margin-top:12px}#jm-early .br span{display:block;height:100%;width:40%;border-radius:2px;background:linear-gradient(90deg,#c7d2fe,#22d3ee);animation:jme3 1.3s ease-in-out infinite}@keyframes jme3{from{transform:translateX(-100%)}to{transform:translateX(260%)}}#jm-early .c::before{content:"";position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px;background:conic-gradient(from 0deg,transparent 0 55%,#22d3ee 70%,#a78bfa 85%,#6366f1 95%,transparent 100%);animation:jme1 2.2s linear infinite}#jm-early .i{position:relative;height:100%;border-radius:18px;background:linear-gradient(145deg,#1e1b4b,#0f172a);display:flex;align-items:center;justify-content:center}#jm-early b{font:800 28px/1 system-ui,sans-serif;direction:ltr;letter-spacing:1px;background:linear-gradient(135deg,#c7d2fe,#fff 45%,#a78bfa);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}#jm-early p{margin:6px 0 0}@keyframes jme1{to{transform:rotate(360deg)}}@keyframes jme2{0%,100%{transform:perspective(600px) rotateX(12deg) rotateY(-16deg)}50%{transform:perspective(600px) rotateX(-8deg) rotateY(16deg)}}</style>
<script id="jm-early-js">
(function(){try{
var co=<?php echo json_encode((string)($_SESSION['COMPANY_NAME'] ?? 'Just-M'), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP); ?>;
window.JM_CO=co; var nm=/^[\x20-\x7E]+$/.test(co)?co:'Just-M';
var d=document.createElement('div');d.id='jm-early';
d.innerHTML='<div class="st"><div class="c"><div class="i"><b></b></div></div></div><p>جارى تحميل الصفحة…</p><div class="br"><span></span></div>';
d.querySelector('b').textContent=nm;document.documentElement.appendChild(d);
setTimeout(function(){var e=document.getElementById('jm-early');if(e)e.remove();},12000);
}catch(e){}})();
</script>
<link rel="preload" href="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js" as="script" crossorigin>
<link rel="preload" href="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/fonts/helvetiker_bold.typeface.json" as="fetch" crossorigin>
<script src="/dist/js/jmLoader.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/jmLoader.js'); ?>" async></script>
<script src="/dist/js/jmDT.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/jmDT.js'); ?>" async></script>
<?php endif; ?>
<link rel="icon" type="image/x-icon" href="image/logo.png">
<!-- ======================
   JavaScript Libraries
====================== -->
<?php 

$perm->header_CSS();
$perm->array_CSS();
if(DEBUG === true || isset($_GET["debug"])){
	echo'
			<!-- dubg mood -->
			<script src="//cdn.jsdelivr.net/npm/eruda"></script>
			<script>
				if (typeof eruda != "undefined") {
				    eruda.init();
				}
			</script>
		';
}

?>
<!-- FingerprintJS -->
<script src="/libraries/fingerprint/fp.min.js"></script>
<!-- <script src="https://cdn.jsdelivr.net/npm/@fingerprintjs/fingerprintjs@3/dist/fp.min.js"></script>-->

<script>

/* ======================
   Browser Fingerprint
====================== */

window.fpid = null;

// قراءة الكوكي
function getCookie(name){
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? match[2] : null;
}

// إنشاء fingerprint
async function getBrowserFingerprint(){

    if(typeof FingerprintJS === "undefined"){
        return null;
    }

    const fp = await FingerprintJS.load();
    const result = await fp.get();

    return result.visitorId;
}


// التنفيذ
(async function(){

    let fpId = await getBrowserFingerprint();

    if(fpId){
        document.cookie = "fpId=" + fpId + "; path=/; max-age=" + (10*24*60*60) + "; true;true";
    }

    window.fpid = fpId;

})();


/* ======================
   APP CONFIG
====================== */

window.APP_CONFIG = {
    datatablesServerSide:    <?= DATATABLES_SERVER_SIDE ? "true" : "false" ?>,
    datatablesServerSideEx0: <?= DATATABLES_SERVER_SIDE_EX0 ? "true" : "false" ?>,
    datatablesServerSideEx1: <?= DATATABLES_SERVER_SIDE_EX1 ? "true" : "false" ?>,
    datatablesServerSideEx2: <?= DATATABLES_SERVER_SIDE_EX2 ? "true" : "false" ?>,
    datatablesServerSideEx3: <?= DATATABLES_SERVER_SIDE_EX3 ? "true" : "false" ?>,
    datatablesServerSideEx4: <?= DATATABLES_SERVER_SIDE_EX4 ? "true" : "false" ?>,
    datatablesServerSideEx5: <?= DATATABLES_SERVER_SIDE_EX5 ? "true" : "false" ?>,
    datatablesServerSideEx7: <?= DATATABLES_SERVER_SIDE_EX7 ? "true" : "false" ?>,
    datatablesServerSideEx8: <?= DATATABLES_SERVER_SIDE_EX8 ? "true" : "false" ?>,
    datatablesServerSideEx9: <?= DATATABLES_SERVER_SIDE_EX9 ? "true" : "false" ?>,
    datatablesServerSideEx10: <?= DATATABLES_SERVER_SIDE_EX10 ? "true" : "false" ?>,
    datatablesRowCount: <?= (int) DATATABLES_ROW_COUNT_IN_PAGE ?>

};
</script>

<!-- App 
<script src="/dest/asassets/js/app.js"></script>-->

<!-- jQuery -->
<script src="/libraries/jQuery/jquery-3.6.1.min.js"></script>
<!-- Cookies -->
<script src="/libraries/jquery-cookie/jquery.cookie.min.js"></script>

<script src="/libraries/inputmask/jquery.inputmask.min.js"></script>
<script src="/libraries/ping-js/ping.min.js"></script>

<!-- Raphael -->
<script src="/libraries/raphael/raphael.min.js"></script>

<!-- Mapael -->
<script src="/libraries/jquery-mapael/jquery.mapael.min.js"></script>

<!-- خرائط Mapael -->
<script src="/libraries/jquery-mapael/maps/world_countries.min.js"></script>
<!-- Select2 Library -->
<!--<script src="/libraries/select2-4.1.0/select2.min.js"></script>-->
<!--<script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>-->
<!--<script src="/libraries/select2/js/i18n/ar.js"></script>-->
<!--<script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/i18n/ar.js"></script>-->

<?php 

//$perm->header_CSS();
//$perm->array_CSS();

$perm->header_JS();
$perm->array_headr_js();


if($login == false && ($loginType === 1 || $loginType === 0)){
    include ABSPATH."/inc/template/login.php";
}else if(
    $login == true
    && $loginType === 1
    && !(
        ($_SESSION["ADMIN_TYPE"] == 1 && $pageType == 1) ||
        ($_SESSION["AFFILIATE_TYPE"] == 1 && $pageType == 2) ||
        ($_SESSION["DELIVERY_TYPE"] == 1 && $pageType == 3) ||
        ($_SESSION["INTERMEDIARY_TYPE"] == 1 && $pageType == 4) ||
        ($_SESSION["MERCHANT_TYPE"] == 1 && $pageType == 5)
    )
){

    include ABSPATH."/inc/Views/404.php";
    exit;

}
else{

    if(isset($_SESSION["SUSPENDED"]) && $_SESSION["SUSPENDED"] == 1){

        include ABSPATH."/inc/template/body.php";

    }else{

        include ABSPATH."/inc/Views/suspended_login.php";

    }

    exit;
}

?>

</head>
</html>
