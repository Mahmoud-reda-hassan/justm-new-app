<?php
/**
 * SqlSafe — small helpers for values that are still concatenated into SQL
 * in legacy list classes (DataTables search / order / limit / ids).
 * Prefer prepared statements in new code.
 */
class SqlSafe {
    /** Escape a value for use inside a quoted SQL string literal (no surrounding quotes). */
    public static function str($v): string {
        $v = (string)$v;
        return str_replace(
            ['\\', "\0", "\n", "\r", "'", '"', "\x1a"],
            ['\\\\', '\\0', '\\n', '\\r', "\\'", '\\"', '\\Z'],
            $v
        );
    }
    /** Sort direction: only ASC or DESC. */
    public static function dir($v): string {
        return strtoupper((string)$v) === 'ASC' ? 'ASC' : 'DESC';
    }
    /** Non-negative integer (offsets, limits, ids). */
    public static function int($v): int {
        return max(0, (int)$v);
    }
    /** Pick a column from a whitelist by index; falls back to the first one. */
    public static function col(array $cols, $idx): string {
        $idx = (int)$idx;
        return $cols[$idx] ?? reset($cols);
    }
}
