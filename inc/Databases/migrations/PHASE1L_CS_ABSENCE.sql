-- PHASE1L: تسجيل غياب موظفي خدمة العملاء عن الشاشة (إضافي فقط، لا يغيّر أي جدول موجود).
-- التشغيل يدويًا بواسطة المسؤول. آمن لإعادة التشغيل (IF NOT EXISTS / INSERT IGNORE).

CREATE TABLE IF NOT EXISTS `system_flags` (
  `flag_key` varchar(60) NOT NULL,
  `flag_value` varchar(255) NOT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`flag_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

CREATE TABLE IF NOT EXISTS `cs_absence_log` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `USER_ID` int(11) NOT NULL COMMENT 'الموظف الذي غاب',
  `STARTED_AT` datetime NOT NULL COMMENT 'بداية الغياب (آخر نشاط)',
  `ENDED_AT` datetime NOT NULL COMMENT 'عودته للشاشة',
  `DURATION_SEC` int(11) NOT NULL,
  `ACK_BY` int(11) DEFAULT NULL COMMENT 'من راجع التنبيه وأخفاه',
  `ACK_AT` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_cs_abs_user` (`USER_ID`, `ENDED_AT`),
  KEY `idx_cs_abs_open` (`ACK_AT`, `ENDED_AT`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;

-- مدة الغياب (بالدقائق) التي يُسجَّل بعدها تنبيه. 0 = إيقاف. يمكن تغييرها من لوحة التنبيهات.
INSERT IGNORE INTO `system_flags` (`flag_key`, `flag_value`) VALUES ('CS_ABSENCE_MINUTES', '15');
