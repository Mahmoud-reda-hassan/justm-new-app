/* شاشة أداء خدمة العملاء والمناديب: عرض فقط من بيانات موجودة (لا تغيّر أي بيانات). */
(function () {
	'use strict';
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
	var CSS =
		'.cp{direction:rtl;font-family:inherit;color:#1e293b}.cp *{box-sizing:border-box}' +
		'.cp-hd{background:linear-gradient(135deg,#4f46e5,#7c3aed);border-radius:18px;padding:14px 16px;color:#fff;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.cp-hd h5{margin:0;font-weight:800;font-size:17px;flex:1;min-width:150px}' +
		'.cp-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:12px 0}.cp-bar button,.cp-tabs button{border:1px solid #e2e8f0;background:#fff;color:#475569;border-radius:10px;padding:6px 14px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit}' +
		'.cp-bar button.on,.cp-tabs button.on{background:#eef2ff;color:#4338ca;border-color:#c7d2fe}.cp-bar input[type=date]{border:1px solid #e2e8f0;border-radius:10px;padding:5px 8px;font-family:inherit;font-size:13px}' +
		'.cp-go{background:linear-gradient(135deg,#16a34a,#15803d)!important;color:#fff!important;border:0!important}' +
		'.cp-tabs{display:flex;gap:6px;margin-bottom:12px}.cp-tabs button{flex:1;padding:9px}' +
		'.cp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px}.cp-k{background:#fff;border:1px solid #e8edf5;border-inline-start:4px solid #6366f1;border-radius:14px;padding:10px 12px}.cp-k b{display:block;font-size:21px;font-weight:800;color:#1e1b4b}.cp-k small{color:#64748b;font-size:12px}' +
		'.cp-w{background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:12px;padding:8px 12px;font-size:12.5px;margin-bottom:8px}' +
		'.cp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}' +
		'.cp-c{background:#fff;border:1px solid #e8edf5;border-inline-start:4px solid #4f46e5;border-radius:16px;padding:12px 14px}.cp-c h6{margin:0 0 8px;font-weight:800;font-size:15px;display:flex;justify-content:space-between;gap:8px;align-items:center}' +
		'.cp-r{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px dashed #eef2f7;font-size:13px}.cp-r span{color:#64748b}.cp-r b{font-weight:700;text-align:left}' +
		'.cp-q{border-radius:8px;padding:2px 10px;font-size:12px;font-weight:800;white-space:nowrap}.cp-q.g{background:#dcfce7;color:#15803d}.cp-q.m{background:#fef3c7;color:#b45309}.cp-q.b{background:#fee2e2;color:#b91c1c}.cp-q.s{background:#f1f5f9;color:#64748b}' +
		'.cp-e{text-align:center;color:#94a3b8;padding:36px 0}.cp-s{border-top:1px solid #eef2f7;padding:8px 0 2px;margin-top:8px}.cp-st{font-weight:800;font-size:13px;color:#3730a3}.cp-st i{margin-inline-end:6px;color:#6366f1}.cp-sh{font-size:11.5px;color:#94a3b8;margin:2px 0 4px;line-height:1.6}.cp-t{width:100%;font-size:12.5px;border-collapse:collapse;margin:4px 0}.cp-t th{color:#64748b;font-weight:700;text-align:right;padding:3px 4px}.cp-t td{padding:4px;border-top:1px dashed #eef2f7}.cp-t td+td,.cp-t th+th{text-align:center;width:48px}.cp-nd{font-size:12px;color:#64748b;background:#f8fafc;border-radius:8px;padding:6px 8px;margin:4px 0;line-height:1.7}.cp-note{font-size:12px;color:#64748b;margin-top:12px;line-height:1.8;background:#fff;border-radius:12px;padding:10px 12px;border:1px solid #e8edf5}' +
			'.cp .cp-i{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:#eef2ff;border:1px solid #c7d2fe;color:#4338ca;font:italic 800 11px/1 Georgia,serif;margin-inline-start:6px;cursor:pointer;position:relative;vertical-align:middle;flex:none;user-select:none}.cp .cp-i:after{content:"";position:absolute;inset:-8px}.cp .cp-i:hover,.cp .cp-i:focus{background:#4f46e5;color:#fff;outline:0}' +
			'.cp-tabw{flex:1;position:relative}.cp-tabw>button{width:100%;padding-inline-end:30px!important}.cp .cp-tabw .cp-i{position:absolute;inset-inline-end:8px;top:50%;transform:translateY(-50%);margin:0}' +
			'.cpi{direction:rtl;text-align:right;font-size:14px;line-height:1.9;color:#334155;max-height:62vh;overflow:auto;padding:2px 4px}.cpi .cpb{background:#f8fafc;border:1px solid #e8edf5;border-radius:12px;padding:9px 12px;margin-bottom:9px}.cpi .cpl{font-weight:800;font-size:13px;margin-bottom:2px}.cpi .cpl i{margin-inline-end:6px}.cpi .cp1 .cpl{color:#4338ca}.cpi .cp2 .cpl{color:#0f766e}.cpi .cp3 .cpl{color:#15803d}.cpi .cp4 .cpl{color:#b45309}.cpi .cp4{background:#fffbeb;border-color:#fde68a}.cpi ul{margin:4px 18px 0 0;padding:0}.cpi li{margin-bottom:2px}'
;

	/* ===== قاموس الشرح (أيقونة i): كل بند فيه: بيعرض إيه / إزاي البرنامج بيحسبه (حسب إجراء المستخدم) / إزاي تستفيد / خد بالك ===== */
	function I(t, w, h, u, c) { return { t: t, w: w, h: h, u: u, c: c }; }
	var CALLNOTE = 'المدة بتتحسب من لحظة ما الموظف يدوس على رقم العميل ويسيب التطبيق لحد ما يرجع له. هي مؤشر مش دليل قاطع على مدة الكلام.';
	var INFO = {
		/* ----- التبويبات ----- */
		tab_cs: I('تبويب خدمة العملاء',
			'أداء كل موظف بيتعامل مع أوامر البيع قبل الشحن: بيأكّد، بيأجّل، بيلغي، وبيتصل بالعميل.',
			'<ul><li>كل مرة موظف يحوّل أمر من حالة لحالة (مثلاً من "قيد المراجعة" إلى "قيد التجهيز") السيستم بيسجّل اسمه ووقت التحويل. ده أساس التقرير.</li><li>كل مرة يدوس على رقم العميل من التطبيق وبعدها يختار نتيجة المكالمة، بتتسجّل مكالمة.</li><li>لو غاب عن الشاشة أكتر من المدة المحددة في إعدادات الغياب بيتسجّل غياب.</li></ul>',
			'تعرف مين الأسرع في أول تحرك على الأمر، ومين تأكيداته بتنتهي بتسليم فعلاً مش مجرد تأكيد، ومين بيلغي أو بيأجّل كتير. وبناءً عليه توزّع الشغل أو تدرّب حد.',
			'الأرقام مؤشرات متابعة مش حكم نهائي. غيّر الفترة من الأزرار فوق (اليوم / 7 أيام / 30 يومًا / فترة محددة).'),
		tab_dl: I('تبويب المناديب',
			'مكالمات ورسايل مندوبي الشحن مع العملاء لتأكيد الموعد والعنوان، في مرحلة "تأكيد الشحن والتوصيل".',
			'كل مرة المندوب يتصل بالعميل أو يبعتله رسالة من شاشة تأكيد الشحن ويختار النتيجة (أكّد / لم يرد / رقم غلط / الهاتف مغلق / أجّل / اتصل لاحقًا / ألغى) بيتسجّل اسمه والنتيجة والمدة. التقرير بيجمّع السجلات دي.',
			'تعرف مين المندوب اللي بيتواصل فعلاً وبسرعة، ونسبة العملاء اللي بتأكّد معاه، وكام محاولة بيحتاج للأمر الواحد، ومين أوامره المؤكَّدة بتتسلّم فعلاً.',
			'المندوب اللي بيتصل من موبايله العادي بدون التطبيق مش بيظهر هنا.'),
		tab_day: I('تبويب يوم عمل',
			'تفاصيل يوم واحد لكل موظف خدمة عملاء: أول وآخر نشاط، ساعات التواجد، الوقت الضايع في مكالمات طويلة، والأوامر اللي حوّلها لكل حالة.',
			'اختار يوم واضغط "عرض". السيستم بيجمع مكالمات الموظف المسجّلة وتحويلاته في اليوم ده. أول وآخر حركة بيحددوا ساعات التواجد، وأي مكالمة أطول من الحد الأقصى بتتحسب زيادتها وقت ضايع.',
			'تراجع يوم معيّن (شكوى أو تأخير) وتشوف الموظف بدأ إمتى وخلّص إمتى وشغله الفعلي كام ساعة، وهل كان بيتصل بالعميل قبل ما يلغي الأمر أو يسجّله "لا يستجيب".',
			'الغياب المسجّل بيظهر في التبويب العام بس ومش بيتخصم من ساعات اليوم.'),

		/* ----- مؤشرات خدمة العملاء ----- */
		k_staff: I('موظفين اشتغلوا',
			'عدد الموظفين اللي ليهم أي نشاط في الفترة.',
			'بنعدّ كل موظف عمل تحويل واحد على الأقل لأمر بيع، أو سجّل مكالمة من التطبيق، أو ليه غياب مسجّل في الفترة.',
			'تتأكد إن فريقك كله ظاهر، وتلاحظ لو موظف مالوش أي نشاط في فترة.'),
		k_actions: I('إجمالي الإجراءات',
			'حجم الشغل الكلي لخدمة العملاء في الفترة.',
			'كل تحويل لأمر بين الحالات بيتعدّ إجراء واحد. أمر اتحوّل 3 مرات = 3 إجراءات.',
			'تقارن أسبوع بأسبوع وتشوف الضغط كان قد إيه.'),
		k_prep: I('أوامر اتأكدت وراحت للتجهيز',
			'عدد الأوامر اللي الموظفين أكّدوها وحوّلوها لتجهيز المنتجات.',
			'بنعدّ كل تحويل للحالة "طلبات قيد التجهيز"، ويتنسب للموظف اللي عمل التحويل.',
			'ده نتيجة شغل التأكيد: الأوامر اللي فعلاً بدأت تتجهّز.'),
		k_first: I('متوسط السرعة في أول تحرك على الأمر',
			'بيستنى كام العميل بعد ما أمره يتسجّل لحد ما أول موظف يتحرك عليه.',
			'لكل أمر اتعمل داخل الفترة: وقت أول تحويل عليه ناقص وقت إنشائه. بنجمع كل الأوامر ونعرض "الوسيط" (الرقم اللي في نص الترتيب) مش المتوسط الحسابي، عشان أمر واحد اتأخر جدًا ما يبوّظش الرقم.',
			'لو الرقم كبير يبقى الأوامر بتستنى قبل ما حد يلمسها، وممكن تحتاج موظفين أكتر في الورديات دي.',
			'الأوامر اللي اتعملت قبل الفترة مش داخلة في الحساب.'),
		k_quality: I('نسبة اللي اتأكد واتسلّم',
			'من الأوامر اللي اتأكدت وراحت للتجهيز: كام في المية اتسلّمت للعميل فعلاً.',
			'بناخد الأوامر اللي اتحوّلت لقيد التجهيز واتحسمت نتيجتها فقط: اتسلّمت (كامل أو جزئي) = ناجح، اترفضت أو ارتجعت أو اتلغت = فاشل. النسبة = الناجح ÷ (الناجح + الفاشل).',
			'ده أصدق مقياس لجودة التأكيد: الأمر اللي اتأكد وارتجع تأكيده كان ضعيف.',
			'الأوامر اللي لسه في الطريق ما بتدخلش الحساب، فالنسبة بتتغير مع الوقت.'),

		/* ----- بطاقة الموظف (خدمة العملاء) ----- */
		q_badge: I('نسبة الجودة (الشارة بجانب الاسم)',
			'خلاصة جودة تأكيدات الموظف في رقم واحد.',
			'= اللي اتسلّم ÷ (اللي اتسلّم + اللي اترفض أو ارتجع). اللون: أخضر لو 70% أو أكتر، أصفر من 50 لـ 69، أحمر أقل من 50. لو القرارات المحسومة أقل من 20 بتظهر "عينة صغيرة"، ولو مفيش قرارات لسه تظهر "لسه بدري للحكم".',
			'بصّ على الأحمر الأول وراجع أسباب الرفض والمرتجع مع الموظف.',
			'العينة الصغيرة معناها إن النسبة مش مؤكدة، متحكمش بيها.'),
		r_orders: I('أوامر اتعامل معاها',
			'عدد الأوامر المختلفة اللي الموظف لمسها في الفترة.',
			'كل أمر حوّله مرة على الأقل بيتعدّ مرة واحدة، حتى لو حوّله أكتر من مرة.'),
		r_total: I('إجراءات عملها',
			'عدد تحويلات الأوامر اللي عملها الموظف.',
			'كل تحويل = إجراء. لو الرقم أكبر من "أوامر اتعامل معاها" فمعناه إنه رجع لنفس الأمر أكتر من مرة.',
			'فرق كبير بين الرقمين ممكن يعني تردد أو تصحيح أخطاء، يستاهل سؤال.'),
		r_prep: I('أكّد وحوّل للتجهيز',
			'كام مرة الموظف أكّد أمر وحوّله للتجهيز.',
			'عدد تحويلاته للحالة "طلبات قيد التجهيز".'),
		r_hold: I('أجّل / غير متوفر / لا يستجيب',
			'الأوامر اللي الموظف وقّفها مؤقتًا بدل ما يكمّلها أو يلغيها.',
			'عدد تحويلاته للحالات: مؤجل، غير متوفر، العميل لا يستجيب.',
			'رقم كبير معناه أوامر معلّقة محتاجة متابعة، أو عملاء مش بيردّوا، أو منتجات ناقصة.'),
		r_cancel: I('ألغى',
			'الأوامر اللي الموظف ألغاها.',
			'عدد تحويلاته للحالتين: "إلغاء امر البيع" و"الغاء لعدم الرد".',
			'قارنه بعدد المحاولات: إلغاء بدون مكالمات مسجّلة يستاهل مراجعة (شوف تبويب يوم عمل).'),
		r_courier: I('حوّل لتأكيد المندوب',
			'الأوامر اللي الموظف سلّمها لمرحلة اتصال المندوب بالعميل.',
			'عدد تحويلاته للحالة "تأكيد الشحن والتوصيل".'),
		r_other: I('حالات أخرى',
			'تحويلات لحالات مش من اللي فوق.',
			'أي تحويل لحالة غير التجهيز والتأكيد والتأجيل والإلغاء، أو لحالة السيستم مقدرش يتعرّف على اسمها.'),
		r_first: I('بيتحرك على الأمر الجديد بعد',
			'سرعة الموظف في أول تعامل مع الأمر الجديد.',
			'لكل أمر اتعمل داخل الفترة: وقت أول تحويل عليه ناقص وقت إنشائه، وبنعرض "الوسيط". الرقم بين القوسين هو عدد الأوامر اللي اتحسب منها.',
			'السرعة بتأثر على رضا العميل وعلى فرصة إن الأمر يتأكد.',
			'الأمر بيتنسب للموظف اللي عمل أول تحويل عليه بس.'),
		r_good: I('اتسلّمت',
			'من الأوامر اللي أكّدها الموظف، كام واحد اتسلّم فعلاً.',
			'لكل أمر حوّله الموظف لقيد التجهيز، بناخد آخر موظف عمل التحويل ده. لو حالة الأمر دلوقتي "تم التسليم" أو "تسليم جزئي" يتعدّ هنا. الرقم الثاني ("من ...") هو الأوامر اللي اتحسمت (اتسلّمت أو فشلت).'),
		r_bad: I('اترفضت أو ارتجعت',
			'من الأوامر اللي أكّدها الموظف، كام واحد فشل.',
			'نفس الأوامر لكن حالتها دلوقتي مرفوض أو مرتجع أو مرتجع جزئي، أو الأمر اتلغى.',
			'رقم عالي معناه إن التأكيد محتاج مراجعة: ممكن بيأكّد من غير تأكد من العنوان أو جدية العميل.'),
		r_calls: I('مكالمات مسجّلة',
			'عدد مكالمات الموظف اللي اتسجّلت من التطبيق.',
			'كل مرة يدوس على رقم العميل من التطبيق ويرجع ويختار نتيجة المكالمة ("ما نتيجة المكالمة؟") بتتسجّل مكالمة.',
			'لو الموظف بيتعامل مع أوامر كتير ومكالماته قليلة، غالبًا بيتصل من موبايله العادي أو مش بيتصل.',
			'مكالمات الموبايل العادي مش بتظهر.'),
		r_calldur: I('مدتها: قصيرة / عادية / طويلة',
			'توزيع مكالمات الموظف أو المندوب حسب طولها.',
			'<ul><li>' + CALLNOTE + '</li><li><b>قصيرة</b>: أقل من الحد الأدنى (الافتراضي 15 ثانية)، غالبًا يعني إن مفيش ردّ حقيقي.</li><li><b>طويلة</b>: أكتر من الحد الأقصى (الافتراضي 10 دقايق).</li><li>الرقم الأول عدد القصيرة والنسبة، في النص العادية، وآخر رقم عدد الطويلة ونسبتها.</li></ul>',
			'نسبة قصيرة عالية = مكالمات بتتقفل بسرعة. نسبة طويلة عالية = وقت بيضيع أو انشغال بحاجة تانية.',
			'الحدين دول بتعدّلهم من زر "تعديل" فوق، وهما للتقييم بس ومش بيمنعوا حاجة.'),
		r_cdur: I('متوسط المدة',
			'متوسط طول المكالمة الواحدة.',
			'متوسط مدد المكالمات المسجّلة. المكالمة الأطول من ساعة بتتستبعد لأنها غالبًا عدّاد اتنسي. ' + CALLNOTE),
		r_retry: I('طلب إعادة محاولة',
			'كام مرة الموظف أجّل الاتصال بالعميل لوقت لاحق.',
			'عدد المرات اللي اختار فيها بعد المكالمة "إخفاء الأمر X دقيقة" (يعني العميل مردّش أو طلب يتكلم بعدين)، والأمر بيرجع له بعد المدة بلون مميز.',
			'رقم كبير مع عملاء كتير ما بيردّوش ممكن يعني إن وقت الاتصال مش مناسب.'),
		r_skip: I('قال "لم يتم الاتصال"',
			'مرات ضغط فيها على الرقم لكن ما كلّمش العميل فعلاً.',
			'عدد المرات اللي اختار فيها بعد الرجوع للتطبيق زر "لم يتم الاتصال".',
			'رقم كبير ممكن يعني ضغط بالغلط أو بيتهرّب من المكالمات، ويستاهل سؤال.'),
		r_abs: I('مرات الغياب',
			'كام مرة الموظف غاب عن الشاشة أكتر من المدة المسموحة.',
			'السيستم بيسجّل لما الموظف يبعد عن شاشة الأوامر (يقفل التطبيق أو يسيبه) أكتر من المدة المحددة في إعدادات الغياب. بنعدّ المرات ونجمع مدتها (الرقم بين القوسين).',
			'تعرف مين بيغيب كتير أثناء الشغل.',
			'الغياب بيتراقب بس للموظف اللي عنده قوائم التأكيد والمتابعة. ولو ميزة الغياب لسه ما اتفعّلتش في قاعدة البيانات مش هتظهر أرقام.'),

		/* ----- مؤشرات المناديب ----- */
		k_dl_couriers: I('مناديب اتصلوا', 'عدد المناديب اللي ليهم نشاط.', 'كل مندوب سجّل اتصال أو رسالة واحدة على الأقل في الفترة.'),
		k_dl_actions: I('اتصال ورسايل', 'إجمالي تواصل المناديب مع العملاء.', 'عدد كل سجلات الاتصال والرسايل اللي سجّلها المناديب في شاشة تأكيد الشحن.'),
		k_dl_conf: I('نسبة اللي أكّدوه',
			'كام في المية من نتائج مكالمات المناديب انتهت بتأكيد العميل.',
			'= عدد النتائج "أكّد" ÷ كل السجلات اللي ليها نتيجة. "أكّد" بتشمل "تأكيد الشحن" و"تأكيد مع تعديل العنوان".',
			'نسبة منخفضة معناها عملاء كتير مش بيردّوا أو بيأجّلوا، ممكن تحتاج تتحقق من أرقام العملاء.'),
		k_dl_first: I('متوسط السرعة لأول اتصال',
			'بيستنى كام الأمر بعد ما يوصل لمرحلة تأكيد المندوب لحد أول اتصال.',
			'لكل أمر: وقت أول اتصال أو رسالة من المندوب ناقص وقت دخول الأمر مرحلة "تأكيد الشحن والتوصيل"، وبنعرض الوسيط.',
			'لو الرقم كبير يبقى المناديب بياخدوا وقت قبل ما يبدأوا يتصلوا.'),
		k_dl_quality: I('نسبة اللي اتأكد واتسلّم',
			'من الأوامر اللي المندوب أكّدها، كام في المية اتسلّمت.',
			'بناخد الأوامر اللي آخر نتيجة للمندوب عليها "أكّد" واتحسمت: اتسلّمت = ناجح، اترفضت أو ارتجعت أو اتلغت = فاشل. النسبة = الناجح ÷ (الناجح + الفاشل).',
			'تعرف إن تأكيد المندوب بيتحوّل لتسليم فعلي.',
			'الأوامر المفتوحة ما بتدخلش الحساب.'),

		/* ----- بطاقة المندوب ----- */
		r_dl_calls: I('مكالمات / رسايل', 'كام اتصال وكام رسالة سجّلهم المندوب.', 'كل سجل نوعه "اتصال" بيتعدّ مكالمة، وأي نوع تاني (زي واتساب) بيتعدّ رسالة.'),
		r_dl_orders: I('أوامر تواصل بشأنها', 'عدد الأوامر المختلفة اللي المندوب تواصل مع عملائها.', 'كل أمر سجّل عليه المندوب اتصال أو رسالة مرة على الأقل بيتعدّ مرة واحدة.'),
		r_dl_att: I('محاولات لكل أمر',
			'كام محاولة تواصل احتاجها المندوب للأمر الواحد.',
			'= إجمالي سجلاته (اتصالات + رسايل) ÷ عدد الأوامر المختلفة.',
			'رقم كبير معناه إن العملاء صعب الوصول لهم أو المندوب بيحاول كتير، وقارنه بنسبة "ما ردّش".'),
		r_dl_conf: I('أكّد', 'عدد المرات اللي العميل أكّد فيها.', 'نتيجتا "تأكيد الشحن" و"تأكيد مع تعديل العنوان". النسبة بين القوسين = أكّد ÷ كل النتائج المسجّلة.'),
		r_dl_nores: I('ما ردّش / مقفول / رقم غلط', 'مرات ما قدرش المندوب يوصل للعميل.', 'مجموع النتائج: "لم يرد" + "الهاتف مغلق" + "رقم الهاتف خطأ". النسبة بين القوسين = العدد ÷ كل النتائج المسجّلة.', 'نسبة عالية: ابعت الأوامر دي لخدمة العملاء للتأكد من الرقم.'),
		r_dl_post: I('أجّل', 'مرات العميل طلب يأجّل الأمر.', 'عدد النتائج "أجّل".'),
		r_dl_recall: I('اتصل تاني بعدين', 'مرات المندوب طلب يرجع يتصل بعد شوية.', 'عدد المرات اللي اختار فيها "الاتصال في وقت لاحق (بعد 10 دقائق)".'),
		r_dl_cancel: I('ألغى', 'أوامر المندوب ألغاها بعد مكالمة العميل.', 'عدد النتائج "الغاء امر البيع".', 'ألغاء كتير من مندوب معيّن يستاهل تتأكد من الأسباب.'),
		r_dl_first: I('أول اتصال بعد',
			'سرعة المندوب في أول تواصل مع العميل بعد وصول الأمر ليه.',
			'لكل أمر: وقت أول اتصال أو رسالة ناقص وقت دخول الأمر مرحلة "تأكيد الشحن والتوصيل". بنعرض الوسيط، والرقم بين القوسين عدد الأوامر.'),
		r_dl_good: I('اتسلّمت', 'من الأوامر اللي المندوب أكّدها، كام واحد اتسلّم فعلاً.', 'بناخد آخر مندوب سجّل "أكّد" على الأمر. لو حالة الأمر دلوقتي "تم التسليم" أو "تسليم جزئي" يتعدّ هنا. الرقم الثاني هو الأوامر اللي اتحسمت.'),
		r_dl_bad: I('اترفضت أو ارتجعت', 'من الأوامر اللي المندوب أكّدها، كام واحد فشل.', 'نفس الأوامر لكن حالتها دلوقتي مرفوض أو مرتجع أو مرتجع جزئي أو اتلغى.', 'لو كتير: يمكن العميل بيأكّد من غير جدية.'),

		/* ----- يوم عمل ----- */
		d_net: I('صافي ساعات العمل (الشارة)', 'ساعات الشغل الفعلية للموظف في اليوم.', '= ساعات التواجد − الوقت الضايع. التواجد من أول حركة لآخر حركة، والضايع الزيادة في المكالمات الطويلة.'),
		r_d_calls: I('أول مكالمة / آخر مكالمة', 'ميعاد أول وآخر مكالمة مسجّلة للموظف في اليوم.', 'أبكر وأحدث وقت لمكالمة اتسجّلت من التطبيق في اليوم المختار.', 'تشوف الموظف بدأ الاتصال بالعملاء إمتى فعلاً.'),
		r_d_acts: I('أول حركة / آخر حركة', 'ميعاد أول وآخر نشاط للموظف في اليوم.', 'الحركة هي مكالمة مسجّلة أو تحويل أمر. أبكر وأحدث وقت بين الحاجتين دول.', 'ده أساس حساب ساعات التواجد.'),
		r_d_span: I('ساعات التواجد', 'المدة اللي الموظف كان فيها شغال على السيستم في اليوم.', '= وقت آخر حركة ناقص وقت أول حركة.', 'تقارنها بمواعيد الوردية.', 'لو الموظف اشتغل بدون ما يسجّل حركة، الوقت ده مش بيتحسب.'),
		r_d_wasted: I('الوقت الضايع', 'الوقت اللي اتحسب مكالمات طويلة أكتر من اللازم.', 'لكل مكالمة أطول من الحد الأقصى (الافتراضي 10 دقايق) بنحسب الزيادة. مثال: مكالمة 25 دقيقة والحد 10 = 15 دقيقة ضايعة. أقصى مدة بتتحسب لمكالمة واحدة 6 ساعات. الرقم بين القوسين هو عدد المكالمات الطويلة.', 'تتأكد إذا كان فيه مكالمات بتطوّل أو عدّاد مفتوح.', CALLNOTE),
		r_d_netrow: I('صافي ساعات العمل', 'ساعات الشغل الفعلية.', '= ساعات التواجد − الوقت الضايع.'),
		r_d_cm: I('مكالمات مسجّلة / تحويلات', 'حجم شغل الموظف في اليوم.', 'عدد المكالمات اللي سجّلها من التطبيق / عدد الأوامر اللي حوّلها بين الحالات.'),
		nr_state: I('الحالة', 'الحالة اللي حوّل لها الموظف الأوامر.', 'التقرير بيتابع 3 حالات بس: "العميل لا يستجيب" و"إلغاء أمر البيع" و"إلغاء لعدم الرد".'),
		nr_orders: I('أوامر', 'كام أمر حوّلهم الموظف للحالة في اليوم.', 'عدد التحويلات للحالة دي اللي عملها الموظف في اليوم المختار.'),
		nr_att: I('محاولات', 'كام مكالمة اتسجّلت على الأوامر دي قبل ما تتحوّل.', 'لكل أمر بنعدّ مكالمات خدمة العملاء المسجّلة من التطبيق عليه (أي موظف) قبل لحظة التحويل. المجموع هو الرقم.', 'لو قليل: يبقى الإلغاء حصل بدون ما حد يحاول يتصل.'),
		nr_avg: I('المتوسط', 'متوسط المحاولات للأمر الواحد.', '= المحاولات ÷ عدد الأوامر.'),
		nr_zero: I('بلا محاولة', 'أوامر اتحوّلت من غير أي مكالمة مسجّلة قبلها.', 'عدد الأوامر اللي مفيش عليها ولا مكالمة مسجّلة من التطبيق قبل التحويل.', 'رقم أحمر يستاهل مراجعة: ممكن اتصل من موبايله العادي، وممكن لغى من غير ما يحاول.', 'مكالمات الموبايل العادي مش بتتسجّل.'),
		st_in: I('دخل', 'كام أمر الموظف حوّلهم للحالة دي.', 'عدد التحويلات اللي الحالة دي كانت وجهتها.'),
		st_out: I('خرج', 'كام أمر الموظف طلّعهم من الحالة دي.', 'لكل تحويل بنعتبر الحالة اللي كان فيها الأمر قبل التحويل هي "اللي خرج منها". المصدر آخر تحويل مسجّل على الأمر قبله، ولو ده أول تحويل فالمصدر "قيد المراجعة".')
	};
	function ib(key) { return INFO[key] ? '<span class="cp-i" role="button" tabindex="0" aria-label="شرح" data-i="' + key + '">i</span>' : ''; }
	function showInfo(key) {
		var d = INFO[key]; if (!d || !window.Swal) return;
		var blk = function (cls, ic, lab, txt) { return txt ? '<div class="cpb ' + cls + '"><div class="cpl"><i class="fas ' + ic + '"></i>' + lab + '</div>' + txt + '</div>' : ''; };
		Swal.fire({
			title: '<span style="font-size:20px;font-weight:800">' + esc(d.t) + '</span>', width: 600, confirmButtonText: 'فهمت', focusConfirm: false,
			html: '<div class="cpi">' + blk('cp1', 'fa-eye', 'ده بيعرض إيه؟', d.w) + blk('cp2', 'fa-calculator', 'إزاي البرنامج بيحسبه؟', d.h) + blk('cp3', 'fa-lightbulb', 'إزاي تستفيد منه؟', d.u) + blk('cp4', 'fa-triangle-exclamation', 'خد بالك', d.c) + '</div>'
		});
	}

	var st = { tab: 'cs', range: '7', from: '', to: '', data: null, busy: false, day: '', dayData: null, dayBusy: false };
	var $r;

	function fmtT(s) { if (s == null) return '—'; s = Math.round(s); if (s < 60) return s + ' ث'; var m = Math.round(s / 60); if (m < 60) return m + ' د'; var h = Math.floor(m / 60); m = m % 60; if (h < 48) return h + ' س ' + (m ? m + ' د' : ''); return Math.round(h / 24) + ' يوم'; }
	function pc(v) { return v == null ? '—' : v + '%'; }
	function qb(p, small, dec) {
		if (p == null) return '<span class="cp-q s" title="لسه مفيش أوامر اتحسمت">لسه بدري للحكم</span>';
		if (small) return '<span class="cp-q s" title="عدد القرارات قليل (' + dec + ')">' + p + '% · عينة صغيرة</span>';
		return '<span class="cp-q ' + (p >= 70 ? 'g' : p >= 50 ? 'm' : 'b') + '">' + p + '%</span>';
	}
	function ymd(d) { var m = d.getMonth() + 1, x = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (x < 10 ? '0' : '') + x; }
	function dates() {
		var t = new Date(), to = ymd(t);
		if (st.range === 'c') return { from: st.from || to, to: st.to || to };
		var n = st.range === '0' ? 0 : parseInt(st.range, 10) - 1, f = new Date(t.getTime() - n * 86400000);
		return { from: ymd(f), to: to };
	}
	function load() {
		if (st.busy) return; st.busy = true; render();
		var d = dates();
		fetch(urlApi + '?CONTROL=CSPerformance&ptype=1&from=' + d.from + '&to=' + d.to).then(function (r) { return r.json(); }).then(function (r) {
			st.busy = false;
			if (r && r[0] === 's') st.data = r[1]; else { st.data = null; if (window.Swal) Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر التحميل', confirmButtonText: 'حسنًا' }); }
			render();
		}).catch(function () { st.busy = false; render(); });
	}
	function k(v, l, key) { return '<div class="cp-k"><b>' + v + '</b><small>' + l + ib(key) + '</small></div>'; }
	function row(l, v, key) { return '<div class="cp-r"><span>' + l + ib(key) + '</span><b>' + v + '</b></div>'; }

	function callCls(u) {
		var n = (u.cEarly || 0) + (u.cOk || 0) + (u.cLate || 0);
		if (!n) return '—';
		var p = function (x) { return Math.round(x * 100 / n) + '%'; };
		return '<span style="color:#b45309" title="قصيرة">' + (u.cEarly || 0) + ' (' + p(u.cEarly || 0) + ')</span> / ' + (u.cOk || 0) + ' / <span style="color:#b91c1c">' + (u.cLate || 0) + ' (' + p(u.cLate || 0) + ')</span>';
	}
	function hrs(s) { if (s == null) return '—'; s = Math.round(s); var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); if (m === 60) { h++; m = 0; } return (h ? h + ' س ' : '') + m + ' د'; }
	function loadDay() {
		if (st.dayBusy) return; st.dayBusy = true; render();
		fetch(urlApi + '?CONTROL=CSPerformance&ptype=1&day=' + encodeURIComponent(st.day)).then(function (r) { return r.json(); }).then(function (r) {
			st.dayBusy = false;
			if (r && r[0] === 's') st.dayData = r[1]; else { st.dayData = null; if (window.Swal) Swal.fire({ icon: 'error', text: (r && r[1]) || 'تعذّر التحميل', confirmButtonText: 'حسنًا' }); }
			render();
		}).catch(function () { st.dayBusy = false; render(); });
	}
	function dayView(d) {
		var L = d.limits || { max: 600 };
		var h = '<div class="cp-note" style="margin:0 0 10px">اليوم: <b>' + esc(d.day) + '</b>. <b>ساعات التواجد</b> = من أول حركة (مكالمة أو تحويل) لآخر حركة في اليوم. <b>الوقت الضايع</b> = أي زيادة في مدة المكالمة عن ' + fmtT(L.max) + '. <b>الصافي</b> = التواجد − الضايع. <small>(الغياب المسجّل بيظهر في التقرير العام ومش بيتخصم هنا.)</small></div>';
		if (!d.rows || !d.rows.length) return h + '<div class="cp-e">مفيش حركة في اليوم ده</div>';
		h += '<div class="cp-grid">';
		d.rows.forEach(function (u) {
			var stt = (u.statuses || []).map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + x.in + '</td><td>' + x.out + '</td></tr>'; }).join('');
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span><span><span class="cp-q g">صافي ' + hrs(u.netSec) + '</span>' + ib('d_net') + '</span></h6>' +
				sec('fa-clock', 'مواعيده', 'أول وآخر نشاط له في اليوم.',
					row('أول مكالمة / آخر مكالمة', (u.firstCall || '—') + ' / ' + (u.lastCall || '—'), 'r_d_calls') + row('أول حركة / آخر حركة', u.firstAct + ' / ' + u.lastAct, 'r_d_acts')) +
				sec('fa-hourglass-half', 'ساعات العمل', 'التواجد ناقص الوقت الضايع.',
					row('ساعات التواجد', hrs(u.spanSec), 'r_d_span') + row('الوقت الضايع', '<span style="color:' + (u.wastedSec ? '#b91c1c' : 'inherit') + '">' + hrs(u.wastedSec) + '</span>' + (u.longCalls ? ' <small>(' + u.longCalls + ' مكالمة طويلة)</small>' : ''), 'r_d_wasted') + row('صافي ساعات العمل', hrs(u.netSec), 'r_d_netrow') + row('مكالمات مسجّلة / تحويلات', u.calls + ' / ' + u.moves, 'r_d_cm')) +
				((u.noresp || []).length ? sec('fa-phone-slash', 'عدم الرد والإلغاء', 'كام أمر حوّله للحالة دي، وكام محاولة اتصال اتسجّلت على الأمر قبل التحويل.',
					'<table class="cp-t"><thead><tr><th>الحالة' + ib('nr_state') + '</th><th>أوامر' + ib('nr_orders') + '</th><th>محاولات' + ib('nr_att') + '</th><th>المتوسط' + ib('nr_avg') + '</th><th>بلا محاولة' + ib('nr_zero') + '</th></tr></thead><tbody>' +
					u.noresp.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + x.orders + '</td><td>' + x.attempts + '</td><td>' + x.avg + '</td><td' + (x.zero ? ' style="color:#b91c1c;font-weight:700"' : '') + '>' + x.zero + '</td></tr>'; }).join('') + '</tbody></table><div class="cp-nd">المحاولات = مكالمات اتسجّلت من التطبيق على الأمر (أي موظف) قبل لحظة التحويل. "بلا محاولة" = اتحوّل من غير ولا مكالمة مسجّلة (ممكن اتصل من موبايله).</div>') : '') +
				sec('fa-right-left', 'الحالات', 'دخل = كام أمر حوّلهم للحالة دي. خرج = كام أمر خرجوا منها بتحويله.',
					stt ? '<table class="cp-t"><thead><tr><th>الحالة</th><th>دخل' + ib('st_in') + '</th><th>خرج' + ib('st_out') + '</th></tr></thead><tbody>' + stt + '</tbody></table>' : '<div class="cp-nd">ما حوّلش أوامر.</div>') + '</div>';
		});
		return h + '</div>';
	}
	function sec(icon, title, help, body) { return '<div class="cp-s"><div class="cp-st"><i class="fas ' + icon + '"></i>' + title + '</div>' + (help ? '<div class="cp-sh">' + help + '</div>' : '') + body + '</div>'; }
	function qLine(u, who, kg, kb) {
		if (!u.qDecided) return '<div class="cp-nd">لسه مفيش أوامر ' + who + ' اتحسمت نتيجتها (تسليم أو مرتجع). النسبة هتظهر لما الأوامر تخلص.</div>';
		return row('اتسلّمت', u.qGood + ' من ' + u.qDecided, kg) + row('اترفضت أو ارتجعت', u.qBad, kb) + (u.qSmall ? '<div class="cp-nd">العدد قليل (أقل من 20)، فالنسبة غير مؤكدة.</div>' : '');
	}
	function csView(d) {
		var K = d.cs.kpi || {}, rows = d.cs.rows || [];
		var h = '<div class="cp-kpi">' + k(K.staff || 0, 'موظفين اشتغلوا', 'k_staff') + k(K.actions || 0, 'إجمالي الإجراءات', 'k_actions') + k(K.prep || 0, 'أوامر اتأكدت وراحت للتجهيز', 'k_prep') + k(fmtT(K.firstMed), 'متوسط السرعة في أول تحرك على الأمر', 'k_first') + k(pc(K.qPct), 'نسبة اللي اتأكد واتسلّم', 'k_quality') + '</div>';
		if (!rows.length) return h + '<div class="cp-e">مفيش حركة في الفترة دي</div>';
		h += '<div class="cp-grid">';
		rows.forEach(function (u) {
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span><span>' + qb(u.qPct, u.qSmall, u.qDecided) + ib('q_badge') + '</span></h6>' +
				sec('fa-list-check', 'شغله في الفترة', 'كام أمر اتعامل معاه، وعمل فيهم إيه.',
					row('أوامر اتعامل معاها', u.orders, 'r_orders') + row('إجراءات عملها', u.total + (u.total > u.orders ? ' <small>(حوّل بعضها أكتر من مرة)</small>' : ''), 'r_total') +
					row('أكّد وحوّل للتجهيز', u.prep, 'r_prep') + row('أجّل / غير متوفر / لا يستجيب', u.hold, 'r_hold') + row('ألغى', u.cancel, 'r_cancel') + row('حوّل لتأكيد المندوب', u.courier, 'r_courier') + (u.other ? row('حالات أخرى', u.other, 'r_other') : '')) +
				sec('fa-bolt', 'سرعته', 'الوقت من إنشاء الأمر لحد أول مرة اتحرّك فيها. (محسوب للأوامر اللي اتعملت في الفترة بس)',
					u.firstN ? row('بيتحرك على الأمر الجديد بعد', fmtT(u.firstMed) + ' <small>(من ' + u.firstN + ' أمر)</small>', 'r_first') : '<div class="cp-nd">مفيش أوامر جديدة كفاية للحساب.</div>') +
				sec('fa-circle-check', 'جودة تأكيداته', 'من الأوامر اللي حوّلها للتجهيز واتحسمت: كام واحد اتسلّم فعلًا.', qLine(u, 'أكّدها', 'r_good', 'r_bad')) +
				sec('fa-phone', 'مكالماته (من التطبيق)', 'بيتسجّل لما يضغط على رقم العميل. مكالمات موبايله العادية مش بتظهر.',
					(u.calls ? row('مكالمات مسجّلة', u.calls, 'r_calls') + row('مدتها: قصيرة / عادية / طويلة', callCls(u), 'r_calldur') + (u.cDurAvg != null ? row('متوسط المدة', fmtT(u.cDurAvg), 'r_cdur') : '') + row('طلب إعادة محاولة', u.retries || 0, 'r_retry') + row('قال "لم يتم الاتصال"', u.skipped || 0, 'r_skip') : '<div class="cp-nd">ما سجّلش مكالمات بعد.</div>')) +
				sec('fa-user-clock', 'انضباطه', 'مرات غاب فيها عن الشاشة أكتر من المدة المحددة.',
					row('مرات الغياب', (u.absN || 0) + (u.absN ? ' <small>(إجمالي ' + fmtT(u.absSec) + ')</small>' : ''), 'r_abs')) + '</div>';
		});
		return h + '</div>';
	}
	function dlView(d) {
		var K = d.couriers.kpi || {}, rows = d.couriers.rows || [];
		var h = '<div class="cp-kpi">' + k(K.couriers || 0, 'مناديب اتصلوا', 'k_dl_couriers') + k(K.actions || 0, 'اتصال ورسايل', 'k_dl_actions') + k(pc(K.confPct), 'نسبة اللي أكّدوه', 'k_dl_conf') + k(fmtT(K.firstMed), 'متوسط السرعة لأول اتصال', 'k_dl_first') + k(pc(K.qPct), 'نسبة اللي اتأكد واتسلّم', 'k_dl_quality') + '</div>';
		if (!rows.length) return h + '<div class="cp-e">مفيش اتصالات مناديب في الفترة دي</div>';
		h += '<div class="cp-grid">';
		rows.forEach(function (u) {
			h += '<div class="cp-c"><h6><span>' + esc(u.name) + '</span><span>' + qb(u.qPct, u.qSmall, u.qDecided) + ib('q_badge') + '</span></h6>' +
				sec('fa-phone', 'اتصالاته', 'كام مرة اتصل وكام أمر تواصل بشأنه.',
					row('مكالمات / رسايل', u.calls + ' / ' + u.msgs, 'r_dl_calls') + row('أوامر تواصل بشأنها', u.orders, 'r_dl_orders') + row('محاولات لكل أمر', u.attemptsPerOrder == null ? '—' : u.attemptsPerOrder, 'r_dl_att')) +
				sec('fa-clipboard-list', 'نتيجة اتصالاته', 'العميل كان رد وأكّد ولا لأ.',
					row('أكّد', u.conf + ' (' + pc(u.confPct) + ')', 'r_dl_conf') + row('ما ردّش / مقفول / رقم غلط', u.nores + ' (' + pc(u.noresPct) + ')', 'r_dl_nores') + row('أجّل', u.post, 'r_dl_post') + row('اتصل تاني بعدين', u.recall, 'r_dl_recall') + row('ألغى', u.cancel, 'r_dl_cancel')) +
				sec('fa-stopwatch', 'مدة المكالمات', 'من لحظة ما سابوا التطبيق لحد ما رجعوا.',
					row('قصيرة / عادية / طويلة', callCls(u), 'r_calldur') + (u.durAvg != null ? row('متوسط المدة', fmtT(u.durAvg), 'r_cdur') : '')) +
				sec('fa-bolt', 'سرعته', 'الوقت من وصول الأمر لتأكيد المندوب لحد أول اتصال.',
					u.firstN ? row('أول اتصال بعد', fmtT(u.firstMed) + ' <small>(من ' + u.firstN + ' أمر)</small>', 'r_dl_first') : '<div class="cp-nd">مفيش بيانات كفاية.</div>') +
				sec('fa-circle-check', 'جودة تأكيداته', 'من الأوامر اللي أكّدها واتحسمت: كام واحد اتسلّم فعلًا.', qLine(u, 'أكّدها', 'r_dl_good', 'r_dl_bad')) + '</div>';
		});
		return h + '</div>';
	}
	function render() {
		var d = st.data, h = '<div class="cp"><div class="cp-hd" id="cpHd"><i class="fas fa-chart-line"></i><h5>أداء خدمة العملاء والمناديب</h5></div>';
		if (d && d.limits) h += '<div class="cp-note" style="margin:0 0 8px">حدود مدة المكالمة: <b>قصيرة</b> أقل من ' + fmtT(d.limits.min) + ' · <b>طويلة</b> أكثر من ' + fmtT(d.limits.max) + (d.canSet ? ' <button type="button" id="cpLim" style="border:1px solid #c7d2fe;background:#eef2ff;color:#4338ca;border-radius:8px;padding:2px 10px;font-family:inherit;font-weight:700;cursor:pointer">تعديل</button>' : '') + '<br><small>المدة = من مغادرة التطبيق للاتصال حتى رجوعه. تُسجَّل أي نتيجة ولا يُمنع شيء؛ الحدود للتقييم فقط.</small></div>';
		var isDay = st.tab === 'day';
		if (isDay) h += '<div class="cp-bar" id="cpDayBar"><input type="date" id="cpDay" value="' + esc(st.day) + '"><button type="button" class="cp-go" id="cpDayGo">عرض</button></div>';
		h += isDay ? '' : '<div class="cp-bar" id="cpBar">';
		if (!isDay) [['0', 'اليوم'], ['7', '7 أيام'], ['30', '30 يومًا'], ['c', 'فترة محددة']].forEach(function (x) { h += '<button type="button" data-r="' + x[0] + '" class="' + (st.range === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; });
		if (!isDay && st.range === 'c') h += '<input type="date" id="cpFrom" value="' + esc(st.from) + '"><input type="date" id="cpTo" value="' + esc(st.to) + '"><button type="button" class="cp-go" id="cpGo">عرض</button>';
		h += (isDay ? '' : '</div>') + '<div class="cp-tabs" id="cpTabs">' + [['cs', 'خدمة العملاء'], ['dl', 'المناديب'], ['day', 'يوم عمل']].map(function (x) { return '<div class="cp-tabw"><button type="button" data-t="' + x[0] + '" class="' + (st.tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>' + ib('tab_' + x[0]) + '</div>'; }).join('') + '</div>';
		if (isDay) {
			if (st.dayBusy) h += '<div class="cp-e"><i class="fas fa-spinner fa-spin"></i> جارٍ الحساب…</div>';
			else if (!st.dayData) h += '<div class="cp-e">اختر يومًا واضغط عرض</div>';
			else { (st.dayData.warn || []).forEach(function (w) { h += '<div class="cp-w"><i class="fas fa-triangle-exclamation"></i> ' + esc(w) + '</div>'; }); h += dayView(st.dayData); }
		} else if (st.busy) h += '<div class="cp-e"><i class="fas fa-spinner fa-spin"></i> جارٍ الحساب…</div>';
		else if (!d) h += '<div class="cp-e">لا بيانات</div>';
		else {
			(d.warn || []).forEach(function (w) { h += '<div class="cp-w"><i class="fas fa-triangle-exclamation"></i> ' + esc(w) + '</div>'; });
			h += '<div id="cpBody">' + (st.tab === 'cs' ? csView(d) : dlView(d)) + '</div>';
			h += '<div class="cp-note"><b>مهم قبل ما تحكم:</b> الأرقام دي مؤشرات للمتابعة مش حكم نهائي. <b>نسبة اللي اتأكد واتسلّم</b> بتحسب الأوامر اللي خلصت بس (تسليم أو مرتجع)، والأوامر المفتوحة ما بتدخلش. لو العدد أقل من 20 النسبة غير مؤكدة. مكالمات الموظف من موبايله العادي مش بتتسجّل، الشاشة بتعرض اللي حصل <b>جوّه التطبيق</b> بس.</div>';
		}
		$r.html(h + '</div>');
		if (window.scTour && d) window.scTour('csperf', '#cpHd');
	}
	function init() {
		$r = $('#cpRoot'); if (!$r.length) return;
		var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
		$r.on('click', '#cpBar button[data-r]', function () { st.range = $(this).data('r') + ''; if (st.range === 'c') { var d = dates(); st.from = st.from || d.from; st.to = st.to || d.to; render(); } else load(); });
		$r.on('click', '#cpLim', function () {
			var L = st.data.limits;
			Swal.fire({ title: 'حدود مدة المكالمة (بالثواني)', html: '<div style="direction:rtl;text-align:right"><label>الحد الأدنى (أقل منه = مبكرة)</label><input id="lmMin" type="number" min="1" class="swal2-input" value="' + L.min + '"><label>الحد الأقصى (أكثر منه = متأخرة)</label><input id="lmMax" type="number" min="2" class="swal2-input" value="' + L.max + '"></div>',
				showCancelButton: true, confirmButtonText: 'حفظ', cancelButtonText: 'إلغاء', preConfirm: function () { return { min: $('#lmMin').val(), max: $('#lmMax').val() }; } })
				.then(function (r) {
					if (!r.isConfirmed) return;
					var fd = new FormData(); fd.append('min', r.value.min); fd.append('max', r.value.max);
					fetch(urlApi + '?CONTROL=CSCallLimits&ptype=1', { method: 'POST', body: fd }).then(function (x) { return x.json(); }).then(function (x) {
						if (!x || x[0] !== 's') Swal.fire({ icon: 'error', text: (x && x[1]) || 'تعذّر الحفظ', confirmButtonText: 'حسنًا' }); else { st.busy = false; load(); }
					});
				});
		});
		$r.on('click keydown', '.cp-i', function (e) { if (e.type === 'keydown' && e.which !== 13 && e.which !== 32) return; e.preventDefault(); e.stopPropagation(); showInfo($(this).attr('data-i')); });
		$r.on('click', '#cpGo', function () { st.from = $('#cpFrom').val(); st.to = $('#cpTo').val(); load(); });
		$r.on('click', '#cpTabs button', function () { st.tab = $(this).data('t'); if (st.tab === 'day') { if (!st.day) st.day = ymd(new Date()); if (!st.dayData) { loadDay(); return; } } render(); });
		$r.on('click', '#cpDayGo', function () { st.day = $('#cpDay').val() || ymd(new Date()); loadDay(); });
		if (window.scTour) return load();
		var sc = document.createElement('script'); sc.src = '/dist/js/supportTour.js?v=20261210x'; sc.onload = load; sc.onerror = load; document.head.appendChild(sc);
	}
	$(init);
})();
