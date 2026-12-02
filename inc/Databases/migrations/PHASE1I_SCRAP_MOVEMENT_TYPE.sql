-- Phase 1i: نوع حركة مخزنية مستقل للهالك (SCRAP) بدل تسجيله كتسوية (SETTLEMENT) بمرجع SCRAP:
-- إضافة قيمة للـ ENUM آمنة وتُبقي كل الصفوف الحالية كما هي (الهالك القديم يبقى SETTLEMENT بمرجع SCRAP: وتقرأه التقارير).
-- أثر ذلك: إجراء update_stores يمنع أي حركة غير SETTLEMENT أثناء الجرد، فيصبح الهالك ممنوعًا أثناء الجرد.
-- تُجرَّب على نسخة اختبار أولًا.
ALTER TABLE `inventory_movement`
  MODIFY `IM_MOVE_TYPE` enum('RECEIVING','SHIPPING','SALES','TRANSFER','SETTLEMENT','REFUND','RETURN_SHIPP','RETURN_SALES','RETURN_SHIPP_SALSE','REFUNDPURCHISES','REOPEN_RETURN_SHIPP','SCRAP') NOT NULL;
