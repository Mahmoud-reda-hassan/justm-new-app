-- حالة (سليم/تالف) وسبب كل صنف يُستلم في مرتجع العميل بعد البيع.
-- جدول جديد فقط، آمن للتكرار. لا يغيّر أي بيانات قائمة، والكود يعمل بدونه (لا يسجّل الأسباب لحين تشغيله).
CREATE TABLE IF NOT EXISTS `customer_return_reasons` (
  `ID` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `ORDER_ID` bigint(20) UNSIGNED NOT NULL,
  `PRO_CODE` varchar(100) NOT NULL,
  `RETURNED_QTY` decimal(18,3) NOT NULL,
  `ITEM_CONDITION` enum('GOOD','DAMAGED') NOT NULL DEFAULT 'GOOD',
  `REASON_ID` int(11) NULL DEFAULT NULL COMMENT 'reasons_data.ID',
  `COMMENT` varchar(200) NULL DEFAULT NULL,
  `CREATED_BY` int(11) NULL DEFAULT NULL,
  `CREATED_AT` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`ID`),
  KEY `IDX_CRR_ORDER` (`ORDER_ID`),
  KEY `IDX_CRR_REASON` (`REASON_ID`),
  KEY `IDX_CRR_CREATED` (`CREATED_AT`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
