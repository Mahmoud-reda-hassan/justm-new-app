<?php
/** رؤوس أمان خفيفة (لا تغيّر السلوك): تُرسل مرة واحدة قبل أي مخرجات. */
if (!headers_sent()) {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
}
