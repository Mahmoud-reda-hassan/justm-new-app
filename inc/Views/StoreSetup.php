<div class="container-fluid my-3" id="storeSetupPage">
    <div class="alert alert-info mb-3">
        المتجر الإلكتروني ميزة اختيارية (التفعيل والإيقاف والمايجريشن لمُنشئ النظام فقط). من هنا تجهّز مستخدم المتجر وتفعّله وتوقفه. مستخدم المتجر مستخدم نظام (موقوف الدخول) ومخفي من شاشة المستخدمين.
    </div>
    <div class="card mb-3">
        <div class="card-header"><h5 class="mb-0">حالة المتجر</h5></div>
        <div class="card-body"><ul class="list-unstyled mb-0" id="ss-checks">جارٍ الفحص...</ul></div>
    </div>
    <div class="card mb-3" id="ss-step1" style="display:none">
        <div class="card-header"><h5 class="mb-0">١) مستخدم المتجر</h5></div>
        <div class="card-body">
            <p class="text-muted mb-2">بيتسجّل في الفرع الرئيسي، وأوامر المتجر هتتسجل باسمه.</p>
            <div class="form-row">
                <div class="col-md-3 mb-2"><input id="ss-first" class="form-control" value="المتجر" placeholder="الاسم الأول"></div>
                <div class="col-md-3 mb-2"><input id="ss-last" class="form-control" value="الإلكتروني" placeholder="اسم العائلة"></div>
                <div class="col-md-3 mb-2"><button type="button" class="btn btn-primary btn-block" id="ss-create"><i class="fa fa-user-plus"></i> إنشاء مستخدم المتجر</button></div>
            </div>
        </div>
    </div>
    <div class="card mb-3" id="ss-step2" style="display:none">
        <div class="card-header"><h5 class="mb-0">٢) التفعيل</h5></div>
        <div class="card-body">
            <div class="form-row">
                <div class="col-md-4 mb-2"><label class="mb-1">اسم المتجر (بيظهر للعملاء)</label><input id="ss-name" class="form-control" value="Just-M"></div>
            </div>
            <button type="button" class="btn btn-success" id="ss-activate"><i class="fa fa-power-off"></i> تفعيل المتجر</button>
            <button type="button" class="btn btn-outline-danger" id="ss-deactivate" style="display:none"><i class="fa fa-ban"></i> إيقاف المتجر</button>
            <a class="btn btn-outline-secondary" id="ss-open" href="/store/" target="_blank" style="display:none"><i class="fa fa-external-link-alt"></i> فتح المتجر</a>
            <div class="small text-muted mt-2">التفعيل بيكتب الإعدادات وبيضيف نوع الأمر "متجر إلكتروني" لقاعدة البيانات (سطر واحد، آمن للتكرار).</div>
        </div>
    </div>
</div>
