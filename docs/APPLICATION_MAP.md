# خريطة تطبيق Just-M (نظام الطلبات والشحن والمحاسبة)

> مستخرجة من الكود نفسه (فرع `accounting-complete`، الإصدار `1.8.2`). كل رقم أو اسم هنا مأخوذ من الملفات مباشرة، وما لم أستطع تأكيده مكتوب كـ«غير مؤكد».
> المرجع للقرارات المحاسبية والمخزنية المعتمدة: `docs/LEGACY_TO_GL_INVENTORY_AR.md` و`docs/ACCOUNTING_TEST_PLAN_AR.md`.

---

## 1) نظرة عامة

| البند | القيمة |
|---|---|
| النوع | تطبيق PHP تقليدي (بدون إطار عمل)، واجهة AdminLTE + jQuery + DataTables + SweetAlert2 |
| قاعدة البيانات | MySQL/MariaDB، 84 تعريف جدول و4 Views و18 إجراءً مخزنًا (`inc/Databases/createDatabase.sql` + ملفات `migrations/`) |
| اللغة | واجهة عربية RTL (`Languages/AR`)، مجلدات `EN` و`CP_APP` موجودة |
| الحجم | حوالي 788 ملف PHP (بينها 367 ملف مكتبة `inc/tcpdf`)، 54 ملف JS للشاشات في `dist/js` |
| النشر | cPanel Git ← «Update from Remote» ← «Deploy HEAD Commit» ← شاشة «تحديث قاعدة البيانات» |
| الاختبار الآلي | GitHub Actions: فحص الصياغة + استيراد المخطط على MariaDB 10.5 و10.11 + `tests/accounting/courier_delivery_test.php` |
| ملف الإعدادات | `config.php` (غير موجود في المستودع بقرار `.gitignore`)، يعرّف `ABSPATH` وبيانات قاعدة البيانات |

---

## 2) نقاط الدخول ودورة الطلب

```
المتصفح
  ├─ Admin.php      → أدمن (pageType=1)        → inc/routes/admin_router.php   + user_permission.php
  ├─ Shipping.php   → موظف الشحن (pageType=3)  → inc/routes/delivery_router.php
  ├─ Affiliate.php  → المسوق (pageType=2)      → inc/routes/affiliate_router.php
  ├─ home.php       → منطقة المستخدمين المميزين (pageType=0)
  ├─ track.php      → صفحة تتبع/طلب عامة
  ├─ index.php      → يحمّل home.php
  └─ ping.php       → اختبار سرعة (ملف عشوائي بحجم محدد)
```

**مسار صفحة**: `Admin.php` ← `config.php` ← `dbconn` ← `auth_system.php` (`Auth::login/check`) ← `user_permission::app_request()` يحدد `Pagelink` والعنوان وملفات JS من `?Go=` والصلاحيات ← `inc/template/header.php` ← `body.php` يضمّن `inc/Views/<Pagelink>.php` ← `footer.php` يطبع ملفات JS مع `?ver=filemtime`.

**مسار عملية (AJAX)**: ملف JS في `dist/js` ← `$.post` أو `sendRequest(url, {CONTROL: '...'})` ← ملف `inc/controller/*.control.php` (switch على `CONTROL`) ← كلاس في `inc/controller/BackEnd/*_BE.php` أو `inc/Classes` ← قاعدة البيانات (PDO) ← JSON (غالبًا مصفوفة `['success'|'error'|'warning', عنوان, رسالة, بيانات]`).

**الحماية**: `inc/Api.php` يمرّ على `TrafficGuard` (تحديد معدل الطلبات، جداول `traffic_logs` و`traffic_blocks`) ويتحقق من الجلسة وبصمة المتصفح (`fpId`)، و`inc/security.php`. الجلسات بمتغيرات: `USER_ID` `BRANCH_ID` `ADMIN_TYPE` `MERCHANT_TYPE` `AFFILIATE_TYPE` `INTERMEDIARY_TYPE` `DELIVERY_TYPE` `USER_SCRIPT` (الصلاحيات مُسلسلة) `USER_GRUOP_NAME`.

---

## 3) المستخدمون والصلاحيات

| النوع | الجدول | ما يراه |
|---|---|---|
| إداري | `users` + `user_gruop` | كل الشاشات حسب الصلاحيات |
| مندوب شحن | `users_delivery` (نسبة العمولة `PERCENT`) | تأكيد الشحن، تسليم الطلبات، سجل التسليم، تقرير العهدة |
| مسوق | `users_affiliate` | أمر جديد، مبيعاتي، كشف حسابي، تقرير يومي |
| وسيط / تاجر | أعلام `INTERMEDIARY_TYPE` و`MERCHANT_TYPE` | غير مكتمل التفعيل (غير مؤكد) |

- الصلاحيات تُخزَّن في `user_gruop` وتُحمَّل في `$_SESSION['USER_SCRIPT']` بالشكل `['Admin'][<شاشة>][<صلاحية>] = 'true'`.
- مفاتيح الصلاحيات المستخدمة في الكود: `Countries Gov City Local-Shipping International-Shipping Enterprise Administrative-Structure Branches Warehouse Users Clients Suppliers Product-Categories ProductOption Products NewOrder orderlist_ex0…ex13 SupportAfterSales SupportOrders OrdersCustody(View_order_list, ShipmentApproved) StockReceipt StockIssue StockTransfer StockAudit CourierReopen(view, reopen) GlLedger(view, post, admin) ShippingCompanies(view, admin) PaymentsReceipt PaymentDisbursement CashReceiptVouchers DelegatesShipmentReport DelegatesInventoryReport suppliersQtyReport CriticalItemsReport AccountStatement{Client,Supplier,Marketer,Delivery} Reports`.
- شاشات تتجاوز الصلاحيات بالمجموعة: المجموعات `Administrator` و`Owner` و`المدير المالي` (الأستاذ العام، رد أوامر المندوب، شركات الشحن). تحديث قاعدة البيانات لـ`Administrator` و`Owner` فقط.

---

## 4) خريطة الشاشات (الأدمن)

`?Go=` هو مفتاح الشاشة. الأعمدة: القسم ← الشاشة ← view (`inc/Views`) ← JS (`dist/js`) ← مصدر البيانات الأساسي.

### 4.1 الإعدادات والبيانات الأساسية
| Go | الشاشة | View | JS | الخلفية |
|---|---|---|---|---|
| Countries / Gov / City / LocalShipping | الدول، المحافظات، المدن، الشحن المحلي | Countries | Countries.js | `Api.php` (`add/update/delete…`) + `Classes/Countries_tbl, Gov_tbl, City_tbl, Zones_tbl` |
| International-Shipping | الشحن الدولي | International-Shipping | — | `Api.php` |
| Enterprise | بيانات المؤسسة | Enterprise | — | `Api.php` `updateEnterprise` + `Companies_tbl` |
| Branches | الفروع | Branches | — | `Branches_tbl` |
| Warehouse | المخازن | Warehouse | — | `Stores_tbl` + جداول `stores`, `stores_type` |
| Administrative-Structure | الهيكل الإداري والمجموعات | Administrative-Structure | Administrative-Structure.js | `User_group_tbl` |
| Users | المستخدمون | Users | users.js | `Users_tbl` (+ `insertUser`, `updateUser`, `uppass`) |
| Clients | العملاء | Clients | Clients.js | `Client_tbl` (عناوين وتليفونات) |
| Suppliers | الموردون | Suppliers | Suppliers.js | `Suppliers_tbl` |
| Product-Categories / ProductOption / Products | الأقسام، الصفات، المنتجات | Categoris / ProductOption / AddProduct | Categoris.js / productOption.js / products.js | `Products_tbl`, `ProductOption_tbl`, `Product_category_tbl` |
| ShippingCompanies | شركات الشحن (الإعداد والاستيراد) | ShippingCompanies | ShippingCompanies.js, ShippingCompanyImport.js | `shippingCompanies.control.php` + `ShippingCompanies.php` |
| DatabaseUpdate | تحديث قاعدة البيانات | DatabaseUpdate | DatabaseUpdate.js | `shipment.control.php` `dbUpdateStatus/dbUpdateRun` + `DatabaseUpdater` |

### 4.2 الطلبات
| Go | الشاشة | View | JS |
|---|---|---|---|
| NewOrder / EditOrder | أمر جديد / تحرير | Neworder | selectProduct.js, sreach_client.js |
| Orderlist&ex=0…13 | قوائم الطلبات (انظر 4.2.1) | viewOrders | filterOrderList.js, viewOrders.js, viewOrderData.js, DatatablesFromObject.js |
| OrderFollowUpConfirmation | المراجعة والتأكيد | OrderFollowUpConfirmation | (نفس مجموعة viewOrders) |
| SupportAfterSales / SupportOrders | ما بعد الشحن / طلبات المنسقين | viewOrders | نفس المجموعة |
| OrdersCustody | **عهدة المندوبين** (العهدة، استلام المرتجعات، كشف الشركة) | viewOrders | + ScHelp.js, ShippingCompanyImport.js, ShippingCustodyStatement.js |
| CourierReopen | رد أوامر المندوب للمخزن للتصحيح | CourierReopen | CourierReopen.js |
| ShippingConfirmation / ListOrdersDelivery / ListOrdersDelivered | شاشات موظف الشحن | viewOrders | نفس المجموعة |

**4.2.1 قوائم `Orderlist` حسب `ex`**: 0 طلبات العملاء، 1 تأكيد الطلبات، 2 مؤجلة، 3 غير متوفرة، 4 عملاء غير مستجيبين، 5 ملغاة بطلب العميل، 6 تأكيد الشحن والتوصيل، 7 قيد التجهيز، 8 جاهز للشحن، 9 جارٍ الشحن، 10 تم شحنها، 11 بيع مباشر، 12 تتبع تأكيد الشحن، 13 ملغاة لعدم الرد.

### 4.3 المخزون
| Go | الشاشة | View | JS | الخلفية |
|---|---|---|---|---|
| AddStock | إذن استلام مخزني (من المورد) | AddStockPermission | AddStockPermission.js | `inventory.control.php`, `purchases.control.php` |
| StockIssue | إذن صرف (مرتجع مورد / بيع مباشر / **هالك**) | inventoryIssue | inventoryIssue.js | `inventory.control.php` ← `inventory_BE` ← `InventoryManager` |
| StockTransfer | إذن تحويل | StockTransfer | StockTransfer.js | `InventoryManager::processTransfer` |
| StockAudit | جرد ومطابقة | InventoryReconciliation | InventoryReconciliation.js | `setStockAudit`, جداول `inventory_counts*` |
| AddPurchaseOrder | طلب توريد | AddPurchaseOrder | AddPurchaseOrder.js | `purchases.control.php`, `supplyOrders.control.php` |

### 4.4 المالية والمحاسبة
| Go | الشاشة | View | JS | الخلفية |
|---|---|---|---|---|
| ReceivePayments | استلام المدفوعات (تحصيل المندوب) | ReceivePayments | ReceivePayments.js, ShippingFinanceDetail.js, ScHelp.js | `accounts.control.php` + `finance.control.php` ← `finance_BE::registerCollection` |
| CashReceiptVouchers | إذن استلام نقدية (الشاشة المستخدمة فعليًا وتضمّن ReceivePayments) | CashReceiptVouchers | ReceivePayments.js, CashReceiptVouchers.js, … | نفسه + `openCash.control.php` |
| PaymentDisbursement | إذن صرف نقدية (مندوب/مسوق/مورد/عميل) | PaymentDisbursement | PaymentDisbursement.js | `PaymentDisbursement.control.php` + `finance.control.php` |
| GlLedger | الأستاذ العام (ميزان، كشف حساب/طرف، يومية، إقفال فترات، تصحيح تحصيل) | GlLedger | GlLedger.js | `gl.control.php` ← `Accounting/Reports`, `JournalManager` |
| AccountStatement&ptr=CLIENT/SUPPLIER/MARKETER/DELIVERY | كشوف حساب الأطراف | AccountStatementReport | reports.js | `reports.control.php` `AccountStatement` |

### 4.5 التقارير
| Go | التقرير | View | الإجراء في `reports.control.php` |
|---|---|---|---|
| DelegatesShipmentReport | **حركة عهدة المندوبين** — تبويبات: عهدة المندوب، عهدة شركة الشحن، قيد الشحن على العهدة، لم تُسوَّ مخزنيًا، لم تُسوَّ ماليًا | DelegatesReport (+ DelegatesShipmentReport.js) | `DelegatesReportTotal/Daily/Details`, `ShippingReport`, `ShippingCustodyReport`, `ShippingUnsettledWarehouse`, `ShippingUnsettledFinancial` |
| DelegatesInventoryReport | يومية حركة المخزون | InventoryMovement-report | `inventoryProDailyReport`, `inventoryDailyReport`, `inventoryDailyDetails`, `inventoryMovementProducts` |
| SuppliersQtyReport | استلامات الموردين | PurchasesReports | `SuppliersQtyReport` |
| stockShortageReport | الأصناف الحرجة | WarehouseShortageReport | `stockShortageReport` |
| SalesMovementReport | حركة المبيعات | SalesMovementReport | `SalesMovementReport(+Export)` |
| PublicReports | تقارير عامة | Reports | `PublicReport` |

### 4.6 المسوق والمندوب
- **المسوق** (`Affiliate.php`): `NewOrder`, `EditOrder`, `ListOrdersMarketer` (مبيعاتي), `MyEarnings` (كشف حسابي), `mDailyReport` (تفاصيل أوامر البيع), `Profile`.
- **موظف الشحن** (`Shipping.php`): `ShippingConfirmation`, `ListOrdersDelivery`, `ListOrdersDelivered`, `EditOrder`, `DelegatesShipmentReport`, `Profile`.

---

## 5) خريطة الـ Controllers (`inc/controller`)

| الملف | الإجراءات (`CONTROL`) |
|---|---|
| `inc/Api.php` (2211 سطر، الأقدم والأكبر) | تسجيل الدخول والمستخدمون والمجموعات؛ الدول والمحافظات والمدن والشحن المحلي؛ المؤسسة والفروع والمخازن؛ الأقسام والصفات والمنتجات؛ العملاء والموردون وعناوينهم وهواتفهم؛ أوامر البيع (`addOrder`, `updateOrder`, `delOrder`, `orderView`, `listOrders`, `filterOrder`)؛ خدمة الأوامر (`OrderServeice*`)؛ إجراءات الشحن القديمة (`shipmentOut/Ref`, `shipDelivery/Delivered`, `approvedShip`)؛ توليد PDF (`tcpdf`) |
| `viewOrders.control.php` | قوائم الطلبات بأنواعها (`Orderlist`, `OrdersCustody`, `DirectSale`, `SalesReturn`, `ShippingConfirmation[Action]`, …) |
| `shipment.control.php` | `shipmentOut/Ref`, `approvedShip`, `courierReceiveAll`, `companyReceiveAll`, `shipDelivery`, `shipDelivered`, `returnedOrderSales`, `confirmDirectOrderSales`, `reopenCourierOrder`, `listCourierReopen`, `backfillCourierOrder`, `listBackfillOrders`, `listOpeningBalances/postOpeningBalance`, `listUnpostedReturns/postReturnEntry`, `dbUpdateStatus/dbUpdateRun`, `legacySummary/legacyRunAll`, `addRejectionReason`, `getRejectionReasons`, `custodySettlement` (*دالة غير معرّفة، انظر 14*) |
| `shippingCompanies.control.php` | شركات: `scList scCouriers scGet scSave scSetActive scZones scRatesSave`؛ كشف الشركة: `scImportSave scPreview scStatementOrders scStatementIds scStatementSave scApplyStatement`؛ العهدة: `scCustodyInfo scPendingReturns`؛ المالية: `scFinanceInfo scNetPreview scShippingCalc scOverrideSave scOverrideClear`؛ العجز: `scShortageLines scShortageRecord scShortagePending scShortagePost scShortageList` |
| `accounts.control.php` | قوائم الاستلام المالي (`ReceivePayments`, `ListOrdersDelivery/Delivered`, `OrdersCustody`) |
| `finance.control.php` | `CollectingFinancialPledge` (تحصيل)، `PaymentOfCustomerDues/Direct`، `PaymentOfMarketerDues`، `PaymentOfDeliveryDues`، `SaveSupplierPayment/Refund`، `GetSupplierRefundable`, `GetSupplierUnsettledReturns` |
| `PaymentDisbursement.control.php` | بيانات أرصدة وأوامر الأطراف لإذن الصرف (`GetDeliveryDueData`, `GetMasouqDueData`, `GetClientReturnDueData`, `GetPartnersBalance`, …) |
| `inventory.control.php` | `Productlist`, `ProAttributes`, `AddStockAndPurchises`, `AddPurchises`, `SuppliedStock`, `StockAudit`, `setStockAudit`, `setInTransfer`, `refreshStoreCountingLock`, `unlockStore`, `addScrapPro`, `setReturnOrderPurchises` |
| `purchases.control.php` / `supplyOrders.control.php` | `listPurchasesDT`, `listPurchasesWanted` (+ DAO في `DataAccessObject/`) |
| `gl.control.php` | `glTrialBalance`, `glAccountsList`, `glAccountStatement`, `glPartnerSearch/Statement`, `glJournal`, `glRefTypes`, `glEntryLines`, `glValuation`, `glCashList/Set`, `glCorrectionFind/Post`, `glPeriods/PeriodClose/PeriodOpen`, `glFlagGet/Set` |
| `openCash.control.php` | `OpenCashAccounts`, `OpenCashAddAccount`, `OpenCashSave` (صرف/استلام مفتوح) |
| `reports.control.php` | انظر 4.5 |
| `crmOrderLog.control.php` | `AddCRM` (سجل متابعة العميل) |
| `sendMail.control.php` | فارغ |
| `viewOrders.control_old.php` | نسخة قديمة غير مستخدمة (غير مؤكد) |

---

## 6) الكلاسات (`inc/Classes`)

**كيانات وبيانات أساسية**: `Order_tbl` (2214 سطر، أمر البيع)، `Products_tbl`, `ProductOption_tbl`, `Product_category_tbl`, `Client_tbl`, `Suppliers_tbl`, `Users_tbl`, `User_group_tbl`, `Branches_tbl`, `Stores_tbl`, `Companies_tbl`, `Countries_tbl`, `Gov_tbl`, `City_tbl`, `Zones_tbl`, `Shipping_type_tbl`, `Invoices_tbl`, `Order_Service_tbl`, `Shipment_tbl`.

**البنية التحتية**: `user_permission` (التوجيه والصلاحيات والـheader/footer)، `DataTables.ssp` (استعلامات DataTables من الخادم)، `LogManager` (سجلات)، `dberror`، `secure/TrafficGuard` (تحديد المعدل)، `DatabaseUpdater` (تشغيل ملفات `migrations/` بقيود: يمنع UPDATE/DELETE/DROP/TRUNCATE ويدعم `@PROC-BEGIN/END`)، `OrderListFields`.

**المخزون**: `InventoryManager` (حركات sales/shipping/refund/return_*/receiving/refundpurchises/partialreceipt/transfer/settlement/**scrap**؛ يعمل داخل Transaction ويستدعي `update_stores`).

**الشحن**: `CourierReopen` (رد الأمر للمخزن بقيد عكسي)، `ShippingCompanies` (إعداد الشركات والمناطق والأسعار)، `ShippingCompanyFees` (رسم الشركة لكل أمر + التسوية اليدوية `shipping_settlement_overrides`)، `ShippingCompanyImport` (قراءة كشف الشركة وتحليل الصفوف إلى OK/REVIEW/ERROR)، `ShippingCompanyReceipt` (استلام مرتجعات العهدة)، `ShippingCompanyShortage` (عجز المرتجع على مرحلتين: تسجيل المخزن ثم ترحيل المالية).

**المحاسبة** (`Accounting/`): `JournalManager` (إنشاء/ترحيل/عكس القيود)، `AccountingEvents` (أحداث العمل ← قيود، انظر 9)، `AccountSettings` (ربط الأدوار بالحسابات من `account_settings`)، `AccountManager`، `Reports` (ميزان/كشوف)، `PeriodGuard` (يمنع القيود في فترة مقفلة)، `SystemFlags` (مثل `BALANCE_SOURCE = legacy|gl`)، `CollectionCorrection`، `CashOpening`، `OpenCash`، `OpeningBalanceManager`، `LegacyMigration`. ملفات فارغة محجوزة: `Bank`, `CashBox`, `CostCenter`, `FinancialYear`, `Helpers`, `PartnerBalance`.

**طبقة العمليات (`controller/BackEnd`)**: `shipment_BE` (الأكبر: تأكيد التسليم والمرتجعات)، `finance_BE` (التحصيل والصرف)، `accounts_BE` (قوائم الاستلام المالي)، `inventory_BE`, `purchases_BE`, `supplyOrders_BE`, `ordersList_BE`, `reports_BE`, `returnSelse_BE`, `PaymentDisbursement_BE`, `crmOrderLog_BE`, `sendMail_BE`.

---

## 7) قاعدة البيانات (84 تعريف جدول)

| المجال | الجداول |
|---|---|
| الجغرافيا والمؤسسة | `countries`, `gov`, `city`, `zones`, `regional_areas`, `companies`, `branches`, `entities`, `currencies` |
| المستخدمون | `users`, `user_gruop`, `users_delivery`, `users_affiliate`, `traffic_logs`, `traffic_blocks` |
| العملاء والموردون | `client`, `addresses`, `telephones`, `suppliers` |
| المنتجات | `products`, `product_codes`, `product_category`, `product_option`, `product_code_join_option`, `product_join_option_group`, `product_options_view`* |
| الطلبات | `orders`, `order_product`, `order_statuse`, `order_type`, `order_exists`, `orders_log`, `order_service_text/type`, `crm_order_logs`, `invoices`, `sales_returns`, `reasons_data`, `reasons_for_product_rejection` |
| الشحن والعهدة | `shipping_type`, `shipping_movement`, `custody_orders`, `custody_product`, `custody_return_orders`, `custody_return_product` |
| شركات الشحن | `shipping_companies`, `shipping_company_rates`, `shipping_company_fees`, `shipping_company_imports`, `shipping_company_statement_rows`, `shipping_company_statement_history`, `shipping_company_shortages`, `shipping_settlement_overrides` |
| المخزون | `stores`, `stores_type`, `stores_product`, `inventory_movement`, `inventory_product_movement`, `inventory_counts`, `inventory_count_details`, `barcode_counter` |
| المشتريات | `purchases_orders`, `purchases_return_orders`, `purchases_return_products`, `supply_orders`, `supply_order_details`, `purchases_orders_view`* |
| المالية القديمة | `financial_transactions`, `transaction_categories`, `partners_balance`, `payment_methods` |
| الأستاذ العام | `accounts`, `account_settings`, `journal_entries`, `journal_entry_details`, `accounting_periods`, `financial_years`, `cost_centers`, `cash_boxes`, `banks`, `system_flags` |

(* بعضها View يظهر أيضًا كجدول في تعريفات الاستيراد.) Views: `product_options_view`, `purchases_orders_view`, `gl_trial_balance`, `gl_partner_balances`.

**الإجراءات المخزنة**: `update_stores` (تطبيق حركات المخزون على الأرصدة)، `setDeliveryConfirmation[Optimized]`، `setRetunedConfirmationOptimized`، `confirm_orders_with_stock`، `up_custody_returns`، `sp_reg_employee_custody`، `shipping_movement`/`st_shipping_movement`، `inventory_movement_sales_order`/`…_purchases_orders`/`…_transfer`، `set_inventory_movement_orders`، `set_orders_log`، `reduceClientCredit[Batch]`، `restClientDebt[Batch]`.

**الحالات المهمة**
- `order_statuse`: 0 قيد التأكيد، 1 قيد التجهيز، 2 جارٍ الشحن، 3 تم التسليم، 4 تسليم جزئي، 5 مرفوض، 6 مرتجع، 7 مرتجع جزئي.
- `custody_orders.CUST_STAT`: `WAITING` (قيد الشحن) / `FREEZE` (مجمّد) / `REFUND` / `DELIVERED` / `SETTLEMENT`، و`RETURNS` = 1 بعد الاستلام المخزني للمرتجع.
- `orders.ORDER_SUCCESS = 1` بعد الاستلام المالي (الأمر يُغلق).
- `inventory_movement.IM_MOVE_TYPE`: RECEIVING, SHIPPING, SALES, TRANSFER, SETTLEMENT, REFUND, RETURN_SHIPP, RETURN_SALES, RETURN_SHIPP_SALSE, REFUNDPURCHISES, REOPEN_RETURN_SHIPP, SCRAP. (حركات **الهالك** و**عجز الشركة** تُسجَّل كـ`SETTLEMENT` بمرجع `SCRAP:` / `SC-SHORTAGE:`.)

---

## 8) دورة حياة أمر البيع (التدفق الكامل)

```
إنشاء أمر (NewOrder)
  → تأكيد وتجهيز (Orderlist ex1/7/8)
  → صرف للمندوب (shipmentOut): حركة مخزون SHIPPING + سجل عهدة custody_orders(WAITING)
  → المندوب يسلّم (ShippingConfirmation / shipDelivered):
        تسليم كامل    → CUST_STAT=DELIVERED, حالة 3
        تسليم جزئي    → DELIVERED, حالة 4  (المرتجع الجزئي يبقى على العهدة)
        مرفوض         → DELIVERED, حالة 5  (يبقى على العهدة)
        مجمّد         → FREEZE
        ** التسليم قابل للتعديل حتى الاستلام المالي **
  → الاستلام المخزني للمرتجع (approvedShip / courierReceiveAll / companyReceiveAll):
        ShipmentRefund: دخول مخزون + RETURNS=1
        (المندوب العادي: بالمسح أو بالزر الجماعي؛ شركة الشحن: بالزر الجماعي فقط بعد تحديد نتيجة كل أمر)
  → الاستلام المالي (CashReceiptVouchers / registerCollection):
        تحصيل + عمولة المندوب + عمولة المسوق + حساب العميل + ORDER_SUCCESS=1 + قيد COURIER_COLLECTION
  → إعادة فتح (CourierReopen / reopenCourierOrder): قيود عكسية، لا حذف سجلات
```

قواعد أقرّت سابقًا: المندوب يسلّم؛ التسليم قابل للتعديل حتى الاستلام المالي؛ بعده يُغلق؛ إعادة الفتح بقيود مضادة؛ المرفوض يبقى في العهدة بعد الاستلام المخزني ويظهر في تبويب «المرفوضات» (قيمة الشحن إن دفعها العميل، وإلا صفر؛ عمولة المندوب العادي = قيمة الشحن × `users_delivery.PERCENT`).

**شركات الشحن**: تعامل المندوب-الشركة (`shipping_companies.user_id`). رسم الشركة أو رسم المرتجع يذهب إلى 5720/2240. طريقة التسوية الافتراضية من إعداد الشركة ويمكن اختيارها لكل عملية («خصم من المبلغ المحصَّل» NET / GROSS). تسوية الشحن للأمر قابلة للتعديل بسبب إلزامي (`shipping_settlement_overrides`).

**رفع كشف الشركة** (`scStatementSave` ثم `scApplyStatement`): تحليل كل صف إلى OK / REVIEW / ERROR؛ الأوامر السليمة بتسليم كامل تُسجَّل تلقائيًا (بدون استلام مخزني)؛ المرفوض والمراجعة والأخطاء تظهر في جدول للمراجعة اليدوية.

**عجز مرتجع شركة الشحن**: المخزن يسجّل الحدث (خروج مخزون دون قيد) ثم المالية تُرحِّل القيد (مدين 1520 / دائن 1300 + فرق التقييم 4320).

---

## 9) المحاسبة: أحداث العمل ← القيود (`AccountingEvents`)

| الحدث | القيد |
|---|---|
| `courierDelivery` (تسليم المندوب) | مدين العملاء (1200، الطرف العميل) ← دائن المبيعات 4100 وإيراد الشحن 4200؛ ومدين تكلفة البضاعة 5100 ← دائن المخزون 1300 |
| `courierCollection` (التحصيل) | مدين الصندوق (1110) ← دائن العملاء 1200؛ عمولة المندوب: مدين 5700 ← دائن 2210؛ عمولة المسوق: مدين 5710 ← دائن 2220؛ رسم شركة الشحن: مدين 5720 ← دائن 2240 (أو يُخصم من النقدية عند اختيار الخصم من المحصَّل) |
| `reverseCourierDelivery`, `courierSalesReturn` | عكس التسليم / مرتجع المندوب |
| `shippingShortage` | مدين 1520 (مستحق من شركات الشحن) ← دائن المخزون 1300، والفرق 4320 |
| `inventoryScrap` | مدين 5800 (خسائر هالك المخزون) ← دائن 1300 بالتكلفة |
| `commissionPayout` | صرف عمولة مندوب/مسوق نقدًا: مدين 2210/2220، دائن الصندوق (المرجع `DELIVERY_PAYOUT` / `MARKETER_PAYOUT`) |
| `supplierReceipt`, `purchasePartialReceipt`, `supplierReturn`, `supplierPayment`, `supplierRefund` | المشتريات: المخزون/الموردون/الصندوق |
| `directSale`, `directSalePayment`, `salesReturn`, `salesReturnPayment` | البيع المباشر ومرتجعاته |
| `backfillClosedCourierOrder` | استكمال قيود أوامر مغلقة قديمًا |

أنواع المرجع في `journal_entries.reference_type`: `COURIER_DELIVERY COURIER_COLLECTION DELIVERY_PAYOUT MARKETER_PAYOUT COURIER_SALES_RETURN SHIPPING_SHORTAGE INVENTORY_SCRAP DIRECT_SALE DIRECT_SALE_PAYMENT SALES_RETURN SALES_RETURN_PAYMENT OPENING_CASH OPENING_BALANCE JOURNAL_REVERSE`.

**إعادة شحن الأمر المرفوض (`Order_tbl::resetOrder`)**: الموظف يختار الحالة (EXISTS_ID ∈ 1,2,3,4,7؛ حالة الأمر من `order_exists.STA_ID`). تبدأ محاولة جديدة: `orders.ATTEMPT_NO += 1` و`ATTEMPT_STARTED_AT = NOW()` و`SALE_ENTRY_ID = NULL` (ملف `PHASE1J_ORDER_ATTEMPT.sql`)، والقيود القديمة لا تُمس. حاجز «تحصيل مكرر» في `courierCollection` وbackfill يعدّ فقط قيود `COURIER_COLLECTION` التي `created_at` بعد `ATTEMPT_STARTED_AT`، ووصف القيد يأخذ «(محاولة N)» من الثانية. قيد التجهيز (7) يتحقق من الرصيد المتاح. أسباب الرفض القديمة تُحفظ نصًا في `orders_log` ثم تُفرَّغ، ويُعاد حساب `partners_balance` للأمر. الكود يعمل بدون الملف (سلوك قديم).

**الحسابات الأساسية (`account_settings`)**: 1110 الصندوق، 1200 العملاء، 1300 المخزون، 1400 البنوك، 1510 عهدة المندوبين (معرَّف في الإعدادات `DELIVERY_CUSTODY` ولم أجد قيدًا يستخدمه في `AccountingEvents`)، 1520 مستحق من شركات الشحن، 2100 الموردون، 2210/2220/2230 عمولات مستحقة (مندوبين/مسوقين/وسطاء)، 2240 مستحق لشركات الشحن، 3300 أرصدة افتتاحية، 4100 مبيعات، 4200 إيراد الشحن، 4300 إيرادات أخرى، 4310 مكاسب الجرد، 4320 فروق تقييم العجز، 5100 تكلفة البضاعة، 5200 مرتبات، 5300 مصروفات التشغيل، 5700 عمولات المندوبين، 5710 عمولات المسوقين، 5720 رسوم شركات الشحن، 5800 خسائر الهالك، 5900 مصروفات أخرى.

**الازدواجية الحالية**: القديم (`partners_balance` + `financial_transactions`) والجديد (الأستاذ) يعملان معًا؛ `system_flags.BALANCE_SOURCE` يحدد مصدر عرض الأرصدة (افتراضي `legacy`). إيقاف الكتابة في القديم بعد فترة تشغيل مزدوج بفروق صفرية.

---

## 10) الاختبار والنشر

- **CI** (`.github/workflows/schema-validation.yml`): استيراد `createDatabase.sql` على MariaDB 10.5 و10.11، تقرير الجداول والإجراءات، تشغيل `tests/accounting/courier_delivery_test.php` (يغطي تسليم/تحصيل المندوب، العمولات، رسوم الشركات، العجز، الهالك)، تكرار تشغيل الـmigration للتأكد أنه قابل للإعادة، وفحص صياغة PHP للملفات الأساسية.
- **النشر على الاختبار (testar)**: Update from Remote ← Deploy HEAD Commit ← «تحديث قاعدة البيانات» (يشغّل `ACCOUNTING_COMPLETE_MIGRATION.sql` عبر `DatabaseUpdater`).
- **ممنوع**: الدمج في `main`، النشر على الإنتاج، تعديل قاعدة الإنتاج.
- **ملفات الـmigration**: `ACCOUNTING_COMPLETE_MIGRATION.sql` (الشامل)، و`PHASE1*.sql` (مراحل سابقة).

---

## 11) الوثائق الموجودة

`docs/LEGACY_TO_GL_INVENTORY_AR.md` (جرد الاعتماد على القديم)، `docs/ACCOUNTING_TEST_PLAN_AR.md` (خطة التجربة)، `docs/JustM_Management_Reports_Claude_Prompt.md` (مشروع التقارير الإدارية، غير معتمد بعد)، `docs/viewOrder_js.text`، وهذا الملف.

---

## 12) ما اكتمل مؤخرًا على هذا الفرع (للمرجع)

شاشة الاستلام المالي بصف تفاصيل لكل أمر وأزرار التسوية، خانة خصم العمولة/الرسم من المحصَّل، تسوية الشحن القابلة للتعديل، عجز الشركة على مرحلتين، أيقونات الشرح (`ScHelp.js`)، الاستلام الجماعي للمرتجعات (شركة ومندوب عادي) بتفصيل الأصناف، رفع الكشف مع تسجيل التسليم الكامل تلقائيًا وجدول المراجعة، أربعة تقارير عهدة جديدة، وإصلاح إذن صرف الهالك مع قيده المحاسبي.

---

## 13) مواضع التعامل والاعتماد المتبادل (أين أبحث عند عطل؟)

| العَرَض | ابحث في |
|---|---|
| زر لا يظهر في شاشة | `user_permission.php` (هل الـJS مُحمَّل لهذه الشاشة؟) ثم الـ`Go` في `dist/js/<شاشة>.js` |
| خطأ في تأكيد التسليم | `shipment_BE::setConfirmShipment` ← الإجراءات المخزنة `setDeliveryConfirmation*` |
| فرق بين القديم والأستاذ | شاشة الأستاذ العام (كشف طرف مع مقارنة) و`LEGACY_TO_GL_INVENTORY_AR.md` |
| قيد لم يُنشأ | `AccountingEvents` + `journal_entries.reference_type` + فترة مقفلة (`PeriodGuard`) |
| رصيد مخزون خاطئ | `inventory_product_movement` (IS_PROCESSED) والإجراء `update_stores` |
| طلب مرفوض 429 | `TrafficGuard` (`traffic_blocks`) |

---

## 14) ملاحظات ومخاطر مرصودة أثناء الجرد

1. **ملفات جلسات داخل المستودع**: `inc/sessions/` فيه 58 ملف `sess_*` متتبَّعة في git. ملفات الجلسات قد تحتوي بيانات مستخدمين وهويات جلسة؛ يُنصح بحذفها من المستودع وإضافتها إلى `.gitignore` وتدوير أي جلسات (يحتاج قرارًا منك لأن الحذف يغيّر المستودع).
2. **`custodySettlement`** في `shipment.control.php` تستدعي دالة غير معرّفة (مسجَّلة في وثيقة الجرد، ولا استدعاء لها من الواجهة).
3. **`const_mod.js`** يعرّف `urlControl = '../../rest-api/index.php'` ولا يوجد مجلد `rest-api` في المستودع.
4. **ملفات قديمة/جانبية**: `885816765-old.php` (صفحة طلب منتج عامة)، `inc/public_functionsold_.php`، `inc/template/SidebarMenu_old.php`، `inc/controller/viewOrders.control_old.php`، `inc/Databases/DefinitionDBtables.old.php`، `inc/orders.txt` (روابط خرائط لأوامر، بيانات تشغيل داخل المستودع)، `styletest.css`.
5. **`InventoryManager::processTransfer`** يستخدم `$this->imDetails` بينما الخاصية الفعلية `$imdetails` (حالة غير حرجة لأن الشرط يقع على الفرع الافتراضي، لكنها تحتاج مراجعة قبل الاعتماد على التحويل).
6. **`Order_tbl.php`** (2214 سطر) و`Api.php` (2211) و`viewOrders.js` (4343 سطر) كبيرة جدًا وتجمع مسؤوليات كثيرة؛ أي تعديل فيها يحتاج حذرًا واختبارًا.
7. **مكتبة TCPDF** مضمّنة داخل `inc/tcpdf` (367 ملفًا) وليست عبر composer؛ `composer.json` فارغ من الاعتماديات.
8. **الازدواجية** بين المنطق القديم والجديد تعني أن أي تعديل مالي يجب أن يحافظ على الاثنين حتى يُعتمد الإلغاء.

---

## 15) بنود مفتوحة (غير مكتملة)

- كشف حساب الشركة وسداد مستحق 2240 مع خصم العجز.
- فروق التحصيل (شطب بصلاحية وسبب).
- تسجيل فرق الشحن من كشف الشركة (تنبيه أم تلقائي).
- عجز المندوب العادي (غير مبني؛ يحتاج قرارًا بحساب المندوب).
- تصحيح `SHIPP_PAYMENT` للأوامر القديمة.
- مشروع التقارير الإدارية (مراحل 2–3) وتحويل الإجراء المخزن `setDeliveryConfirmationOptimized` إلى PHP (يحتاجان اعتمادًا).
- تقارير جديدة تحتاج مطابقة أرقامها مع الشاشات على testar.

## رقم تواصل إضافي لأمر البيع
- `orders.TEL_ID2` / `orders.TELEPHONE2` (migration `PHASE1K_ORDER_TEL2.sql`): رقم تواصل إضافي اختياري، الحد الأقصى رقمان للأمر (الأساسي + إضافي). الرقم الإضافي يُسجل بشكل دائم في `telephones` للعميل.
- الحفظ: `Order_tbl::saveSecondPhone` (يتحقق أنه من أرقام نفس العميل وغير الأساسي). المفتاح `telid2` غير موجود في الطلب = لا تغيير.
- API: `clientPhoneList`, `orderSecondPhone` (Api.php / Client_tbl). الكلاس `OrderPhone` يعطي NULL لو الـ migration لم تُطبّق.
- العرض: تفاصيل الأمر، قوائم المندوب/المخزن/خدمة العملاء (`window.telExtra`)، والبحث بالرقمين. لم يُعدَّل: قيود المحاسبة، `OrderListFields` (شاشة رد أوامر المندوب للمخزن)، `accounts_BE`/التقارير.
