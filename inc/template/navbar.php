<?php

if ($loginType ==1 && $pageType>0){
?>
<!-- Navbar -->
<div>
  <nav class="main-header navbar navbar-expand navbar-white navbar-light">
    <!-- Left navbar links -->
    <ul class="navbar-nav">
      <li class="nav-item">
        <a class="nav-link" data-widget="pushmenu" href="#" role="button"><i class="fas fa-bars"></i></a>
      </li>
      <li class="nav-item dt-none d-sm-inline-block">
        <a href="/" class="nav-link">
            <i class="fas fa-people-arrows"></i>
        </a>
      </li>
      <li class="nav-item d-none d-sm-inline-block">
        <a href="/" class="nav-link">تواصل معنا</a>
      </li>
    </ul>

    <!-- SEARCH FORM -->
    <form class="form-inline ml-3" id="navSearchForm" onsubmit="return false;">
      <div class="input-group input-group-sm">
        <input class="form-control form-control-navbar" id="navSearchInput" type="search" placeholder="<?php echo ($pageType == 1) ? 'بحث' : 'Search'; ?>" aria-label="Search"<?php echo ($pageType == 1) ? ' readonly' : ''; ?>>
        <div class="input-group-append">
          <button class="btn btn-navbar" type="button" id="navSearchBtn">
            <i class="fas fa-search"></i>
          </button>
        </div>
      </div>
    </form>
    <?php if ($pageType == 1) { ?>
    <script>
    (function(){
      // البحث الموحد (للإدارة): يُحمَّل عند أول استخدام فقط. readonly يمنع فتح كيبورد الموبايل قبل ظهور نافذة البحث
      var loading = null;
      function load(){
        if (window.GlobalSearch) return Promise.resolve();
        return loading = loading || new Promise(function(res, rej){
          var s = document.createElement('script'); s.src = '/dist/js/globalSearch.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/globalSearch.js'); ?>';
          s.onload = res; s.onerror = function(){ loading = null; rej(); }; document.head.appendChild(s);
        });
      }
      function go(){
        if (!(window.jQuery && typeof urlApi !== 'undefined' && typeof Swal !== 'undefined' && window.AdminAlerts)) { setTimeout(go, 250); return; }
        load().then(function(){ GlobalSearch.open(); }).catch(function(){});
      }
      document.addEventListener('DOMContentLoaded', function(){
        var i = document.getElementById('navSearchInput'), b = document.getElementById('navSearchBtn');
        if (i) i.addEventListener('click', go); if (b) b.addEventListener('click', go);
        document.addEventListener('keydown', function(e){ if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); go(); } });
      });
    })();
    </script>
    <?php } ?>
 
    <!-- Right navbar links -->
    <ul class="navbar-nav ml-auto mt-0 mr-0" style="font-size:1.2rem;">
      
      <!-- زر تذاكر الدعم (للإدارة) -->
      <?php if ($pageType == 1) { ?>
      <li class="nav-item">
        <a class="nav-link" id="navSupportInbox" href="#" role="button" title="تذاكر الدعم">
          <i class="far fa-comments"></i>
          <span id="navSupportBadge" class="badge badge-danger navbar-badge" style="display:none">0</span>
        </a>
      </li>
      <script>
      (function(){
        function ready(f){ (window.jQuery && typeof urlApi !== 'undefined' && typeof loadSupportChat !== 'undefined') ? f() : setTimeout(function(){ ready(f); }, 200); }
        ready(function(){
          var $b = $('#navSupportBadge');
          function refresh(){
            if (document.hidden) return;
            fetch(urlApi + '?CONTROL=OrderServeiceINBOX&ptype=1').then(function(r){ return r.json(); }).then(function(r){
              if (!r || r[0] !== 's') return;
              var n = r[1].rows.filter(function(x){ return x.unread > 0; }).length;
              $b.text(n > 99 ? '99+' : n).toggle(n > 0);
            }).catch(function(){});
          }
          refresh(); setInterval(refresh, 60000);
          // تنبيه لمرة واحدة: الزر لم يعد تجريبيًا
          try {
            if (!localStorage.getItem('scTourNav_v1')) {
              var sc = document.createElement('script');
              sc.src = '/dist/js/supportTour.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/supportTour.js'); ?>';
              sc.onload = function(){ if (window.scTour) window.scTour('nav'); };
              document.head.appendChild(sc);
            }
          } catch (e) {}
          $(document).on('click', '#navSupportInbox', async function(e){
            e.preventDefault();
            if (typeof loadSupportChat === 'function' && await loadSupportChat() && window.SupportChat) { SupportChat.openInbox(); }
          });
        });
      })();
      </script>
      <?php } ?>
      <!-- مركز التنبيهات (للإدارة) -->
      <?php if ($pageType == 1) { ?>
      <li class="nav-item">
        <a class="nav-link" id="navAlerts" href="#" role="button" title="مركز التنبيهات">
          <i class="far fa-bell"></i>
          <span id="navAlertsBadge" class="badge badge-warning navbar-badge" style="display:none">0</span>
        </a>
      </li>
      <script>
      (function(){
        function ready(f){ (window.jQuery && typeof urlApi !== 'undefined' && typeof Swal !== 'undefined') ? f() : setTimeout(function(){ ready(f); }, 200); }
        ready(function(){
          var sc = document.createElement('script');
          sc.src = '/dist/js/adminAlerts.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/adminAlerts.js'); ?>';
          sc.onload = function(){
            function refresh(){ if (document.hidden) return; AdminAlerts.fetchSummary().then(function(d){ AdminAlerts.setBadge(d); }).catch(function(){}); }
            refresh(); setInterval(refresh, 300000);
            // تنبيه لمرة واحدة بعد تنبيه زر الشات: الجرس صار حقيقيًا
            try {
              if (!localStorage.getItem('scTourBell_v1')) {
                var tries = 0, t = setInterval(function(){
                  tries++;
                  if (localStorage.getItem('scTourNav_v1') || tries > 60) {
                    clearInterval(t);
                    var ts = document.createElement('script'); ts.src = '/dist/js/supportTour.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/supportTour.js'); ?>';
                    ts.onload = function(){ if (window.scTour) window.scTour('bell'); };
                    document.head.appendChild(ts);
                  }
                }, 1000);
              }
            } catch (e) {}
          };
          document.head.appendChild(sc);
          window.JM_CO = <?php echo json_encode((string)($_SESSION['COMPANY_NAME'] ?? 'Just-M'), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP); ?>;
          (function () { if (window.jmDT) return; var jd = document.createElement('script'); jd.src = '/dist/js/jmDT.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/jmDT.js'); ?>'; document.head.appendChild(jd); })();
          (function () { if (window.jmLoader || document.getElementById('jm-early-js')) return; var jl = document.createElement('script'); jl.src = '/dist/js/jmLoader.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/jmLoader.js'); ?>'; document.head.appendChild(jl); })();
          if (!/[?&]nocs=1/.test(location.search)) { var cc = document.createElement('script'); cc.src = '/dist/js/csCall.js?v=<?php echo @filemtime($_SERVER['DOCUMENT_ROOT'].'/dist/js/csCall.js'); ?>'; document.head.appendChild(cc); } // nocs=1 للاختبار فقط
          $(document).on('click', '#navAlerts', function(e){ e.preventDefault(); if (window.AdminAlerts) AdminAlerts.open(); });
        });
      })();
      </script>
      <?php } ?>
      <li class="nav-item">
        <a id="logoutbtn" class="nav-link" data-widget="control-sidebar" data-slide="true" role="button"><i
            class="fa fa-sign-out-alt right"></i></a>
      </li>
    </ul>
    
  </nav>
   <span class=" main-header border col-12 text-left  bg-light text-muted" style="font-size:12px; margin-top: 53px ; margin-bottom: 56px; z-index:auto;"><?php echo $_SESSION["FNAME"] . " انت تابع لـ " . $_SESSION["COMPANY_NAME"] . " - " . $_SESSION["BRANCH_NAME"]; ?></span>
</div>
    <!-- Notification Bar -->
    <div id="notificationMSG" class="main-header notification-bar  bg-warning text-white align-items-center text-center mt-5 py-1" style="display:none;">
        <i class="notification-icon fas fa-exclamation-triangle"></i> <!-- Icon -->
        <span class="notification-title">Warning:</span> <!-- Title -->
        <span class="notification-message">This is a warning message!</span> <!-- Message -->
    </div>
<?php
}
?>
  <!-- /.navbar -->