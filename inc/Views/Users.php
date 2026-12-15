<?php

?>
<!-- user view-->
<div id="usersView" class="jmu">
<!-- user card Templet (يُنسخ بواسطة users.js - لا تغيّر الكلاسات: userType userName userPhone userEmail userAdress job userImg btnUEdit) -->
<div id="userCard" style="display: none !important;">
	<div class="jmu-card">
		<div class="jmu-hd">
			<div class="jmu-av userImg"></div>
			<div class="jmu-id">
				<div class="userName"></div>
				<div class="jmu-roles job"></div>
			</div>
			<span class="jmu-st userType"></span>
		</div>
		<div class="jmu-meta">
			<div class="jmu-cell jmu-c-phone">التليفون<b><a class="userPhone"></a></b></div>
			<div class="jmu-cell jmu-c-mail">اسم الدخول<b><a class="userEmail"></a></b></div>
			<div class="jmu-cell wide jmu-c-addr">العنوان<b><a class="userAdress"></a></b></div>
		</div>
		<div class="jmu-acts">
			<a href="#" id="btnNew" data-userid="" data-addressid="" data-telid="" class="jmu-btn p btnUEdit">
				<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>عرض وتعديل
			</a>
			<a href="#" class="jmu-btn c jmu-tel" aria-label="اتصال">
				<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>
			</a>
		</div>
	</div>
</div>
<!-- user card view -->
<div class="jmu-bar">
	<h2>المستخدمين</h2><span class="jmu-cnt" id="jmuCount">0</span>
	<button type="button" class="jmu-add jmu-addbtn"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>مستخدم جديد</button>
</div>
<div class="jmu-filters">
	<div class="jmu-search">
		<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>
		<input id="userSearch" type="search" name="statuse" placeholder="ابحث بالاسم أو التليفون أو الإيميل" autocomplete="off">
	</div>
	<div class="jmu-chips" id="jmuChips">
		<button type="button" class="jmu-chip on" data-v="">كل المستخدمين</button>
		<button type="button" class="jmu-chip" data-v="1" style="--c:#2563eb"><i></i>الاداريين</button>
		<button type="button" class="jmu-chip" data-v="3" style="--c:#d97706"><i></i>مندوبين الشحن</button>
		<button type="button" class="jmu-chip" data-v="2" style="--c:#db2777"><i></i>المسوقين</button>
		<button type="button" class="jmu-chip" data-v="4" style="--c:#059669"><i></i>الوسطاء</button>
		<button type="button" class="jmu-chip" data-v="5" style="--c:#7c3aed"><i></i>التجار</button>
		<button type="button" class="jmu-chip" data-v="6"><i></i>التجزئة</button>
		<button type="button" class="jmu-chip" data-v="-1" style="--c:#ef4444"><i></i>الحسابات الموقوفة</button>
	</div>
	<select id="userTypeoption" name="userType" class="form-control">
		<option value="" selected>كل المستخدمين</option>
		<option value="1">الاداريين</option>
		<option value="3">مندوبين الشحن</option>
		<option value="2">المسوقين</option>
		<option value="4">الوسطاء</option>
		<option value="5">التجار</option>
		<option value="6">التجزئة</option>
		<option value="-1">الحسابات الموقوفة</option>
	</select>
</div>
<div class="jmu-main">
	<div id="userView" class="jmu-list"></div>
	<aside class="jmu-side"><div class="jmu-panel" id="jmuPanel"></div></aside>
	<div class="jmu-pgw">
		<nav aria-label="Contacts Page Navigation" class="jmu-pg">
			<ul id="pageNav" class="pagination justify-content-center m-0"></ul>
		</nav>
	</div>
</div>
<div class="jmu-fab"><button type="button" class="jmu-add jmu-addbtn"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>مستخدم جديد</button></div>
</div>
<!-- add New user -->
<div id="addNewUser" class="jmu-form" style="display:none;">
	<div class="jmu-fbar">
		<div class="jmu-ft"><h2 id="jmuFormTitle">بيانات المستخدم</h2><small id="jmuFormSub"></small></div>
		<div class="jmu-fa jmu-fa-top">
			<button type="button" class="jmu-fbtn ok jmu-do-save"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>حفظ</button>
			<button type="button" class="jmu-fbtn no jmu-do-cancel"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>إلغاء</button>
		</div>
	</div>
	<div class="jmu-fa jmu-fa-bot">
		<button type="button" class="jmu-fbtn ok jmu-do-save"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>حفظ</button>
		<button type="button" class="jmu-fbtn no jmu-do-cancel"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>إلغاء</button>
	</div>
	<div class="card">
		<div class="card-body">
			<div class="">
			   <div class="row">
                    <div class="col-sm-6">
						<div class="jmu-sec"><h4 class="jmu-sec-t">البيانات الشخصية</h4>
						    <div class="row">
						        <div class="col-6 form-group">
							        <label for="FORENAME">الاسم الاول</label>
							        <input id="FORENAME" name="FORENAME" type="text" class="form-control cli req" placeholder="أدخل الاسم الاول" inputmode="text" required="">
						        </div>
						        <div class="col-6 form-group">
							        <label for="LASTNAME">الاسم الاخير</label>
							        <input id="LASTNAME" name="LASTNAME" type="text" class="form-control cli req" placeholder="ادخل الاسم الاخير" required inputmode="text" required="">
						        </div>
						        <div class="form-group row ml-3">
                                    <div class="form-check">
                                        <input id="gender1" class="form-check-input req" type="radio" name="GENDER" value="male" checked>
                                        <label class="form-check-label text-primary">ذكر</label>
                                    </div>
                                    <div class="form-check">
                                        <input id="gender2" class="form-check-input req" type="radio" name="GENDER" value="female">
                                        <label class="form-check-label text-primary">انثى</label>
                                    </div>
                                </div>
						    </div>
						    <div id="userTel" class=""></div>
					        <div id="userAddress-Option" class=''></div>
					    </div>
                    </div>
					<div class="col-sm-6">
					    <div class="jmu-sec"><h4 class="jmu-sec-t">بيانات تسجيل الدخول</h4>
                            <div class="form-group">
                                <label for="exampleInputEmail1">البريدالالكترونى</label>
                               <div class="input-group">
                                <input type="email" class="form-control email req" name="USER_LOGIN" id="USER_LOGIN" placeholder="Enter email" required="">
                            	<button class="btn btnPass btn-danger">تغير كلمة السر</button>
                               </div>
                            </div>
                            <div class="form-group">
                                <label for="USER_PASSWORD">كلمة المرور</label>
                                <input type="password" class="form-control pass  req" name="USER_PASSWORD" id="USER_PASSWORD" placeholder="Password" required="">
                            </div>
                            <div class="form-group">
                                <label>تابع لـ شركة</label>
                                <select id="COMPANY_ID" class="form-control cli req" name="COMPANY_ID" required >
                                <option val="1">JastM</option>
								</select>
                            </div>
							<div class="form-group">
                                <label>تابع لـ فرع</label>
                                <select id="BRANCH_ID" class="form-control cli req" name="BRANCH_ID" required >
                                </select>
                            </div>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input req" id="SUSPENDED" name="SUSPENDED" checked>
                                <label class="custom-control-label text-primary" for="SUSPENDED">الحساب نشط</label>
                            </div>
                        </div>
						<div class="jmu-sec"><h4 class="jmu-sec-t">صلاحيات تسجيل الدخول</h4>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input sw req" id="switch1" name="ADMIN_TYPE">
                                <label class="custom-control-label text-primary " for="switch1">الدخول الى لوحة تحكم الادارة</label>
                            </div>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input sw req" id="switch2" name="DELIVERY_TYPE">
                                <label class="custom-control-label text-primary " for="switch2">الدخول كـ موظف شحن</label>
                            </div>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input sw req" id="switch3" name="AFFILIATE_TYPE">
                                <label class="custom-control-label text-primary " for="switch3">الدخول كـ مسوق</label>
                            </div>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input sw req" id="switch4" name="INTERMEDIARY_TYPE">
                                <label class="custom-control-label text-primary " for="switch4">الدخول كـ وسيط بيع <small class="text-muted">(مسوّق بعمولة فرق السعر)</small></label>
                            </div>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input sw req" id="switch5" name="MERCHANT_TYPE" disabled>
                                <label class="custom-control-label text-primary" for="switch5">الدخول كـ تاجر </label>
                            </div>
                            <div class="custom-control custom-switch">
                                <input type="checkbox" class="custom-control-input sw req" id="switch6" name="customer" disabled>
                                <label class="custom-control-label text-primary " for="switch6">الدخول كـ عميل تجزئة</label>
                            </div>
                        </div>
                        <div id="admin_setting" class="jmu-sec" style="display:none;"><h4 class="jmu-sec-t">قم بإعداد الحساب الادارى</h4>
                            <div class="form-group">
                                <label>الوظيفة</label>
                                <select id="USER_GRUOP_ID" class="form-control cli req" name="USER_GRUOP_ID" required >
                                    
                                </select>
                            </div>
                        </div>
                        <div id="shipping_setting" class="jmu-sec" style="display:none;"><h4 class="jmu-sec-t">قم بإعداد حساب موظف الشحن</h4>
								<div class="form-group">
                                    <label for="ZONE_ID">خط السير</label>
						            <div class="input-group mb-3">
                                        <select id="ZONE_ID" class="form-control cli req" name="ZONE_ID" required >
									    </select>
                                        <div class="input-group-prepend">
                                            <span class="input-group-text"><i class="fas fa-location-dot"></i></span>
                                        </div>
                                    </div>
                                </div>
								
						        <div class="form-group">
                                    <label for="SHIPP_PERCENT">يتقاضى الموظف نسبة  مئوية من قيمة الشحن وتساوى:</label>
						            <div class="input-group mb-3">
                                        <input id="SHIPP_PERCENT" type="number" class="form-control cli req" name="SHIPP_PERCENT" placeholder="0.00" required inputmode="number" required="">
                                        <div class="input-group-prepend">
                                            <span class="input-group-text"><i class="fas fa-percent"></i></span>
                                        </div>
                                    </div>
                                </div>
                        </div>
						<div id="affiliate_setting" class="jmu-sec" style="display:none;"><h4 class="jmu-sec-t">قم بإعداد حساب المسوق</h4>
                            <div class="form-group">
                                <label for="COMMISSION_SALES">تحت قيادة</label>
						        <div class="input-group mb-3">
                                    <select id="AFFILIATEED_WITH" class="form-control affw req" name="AFFILIATEED_WITH" required >
                                    </select>
                                    <div class="input-group-prepend">
                                        <span class="input-group-text"><i class="fas fa-user"></i></span>
                                    </div>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="COMMISSION_TYPE">طريقة حساب العمولة</label>
                                <div class="input-group mb-3">
                                    <select id="COMMISSION_TYPE" class="form-control cli" name="COMMISSION_TYPE">
                                        <option value="PER_PIECE" selected>مسوق: مبلغ ثابت عن كل قطعة مستلمة</option>
                                        <option value="PRICE_DIFF">وسيط: فرق سعر البيع عن الحد الأدنى للمنتج</option>
                                    </select>
                                    <div class="input-group-prepend">
                                        <span class="input-group-text"><i class="fas fa-calculator"></i></span>
                                    </div>
                                </div>
                            </div>
                            <div class="row">
                                <div id="commission_sales_box" class="col-6 form-group">
                                    <label for="COMMISSION_SALES">عمولة المسوق</label>
						            <div class="input-group mb-3">
                                        <input id="COMMISSION_SALES" type="number" class="form-control cli req" name="COMMISSION_SALES" placeholder="0.00" inputmode="number" required="">
                                        <div class="input-group-prepend">
                                            <span class="input-group-text"><i class="fa fa-sack-dollar" aria-hidden="true"></i></span>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-6 form-group">
                                    <label for="TEAM_COMMISSION">عمولة مبيعات الفريق</label>
						            <div class="input-group mb-3">
                                        <input id="TEAM_COMMISSION" type="number" class="form-control cli req" name="TEAM_COMMISSION" placeholder="0.00" required inputmode="number" required="">
                                        <div class="input-group-prepend">
                                            <span class="input-group-text"><i class="fa fa-sack-dollar" aria-hidden="true"></i></span>
                                        </div>
                                    </div>
                                </div>
                            </div>
					    </div> 
			        </div>
		        </div>
<!-- /.card-body -->
	</div>
        </div>
    </div>
</div>