<?php
if (!defined('ABSPATH')) exit;

class TAG_Connections_REST_API {

    const NAMESPACE = 'tag-connections/v1';

    // Per-user/per-IP transient buckets. Mirrors Rank Arena's pattern from the
    // 2026-04-08 audit — see plugins/rank-arena/includes/class-rest-api.php.
    const SUBMIT_RATE_LIMIT = 30; // per 60s, /puzzle/submit + /puzzle/complete
    const REVEAL_RATE_LIMIT = 60; // per 60s, /puzzle/reveal

    /** Cheap per-user/per-IP rate limiter using transients. */
    private static function rate_limit($key_suffix, $max_per_minute) {
        $uid = get_current_user_id();
        $ip  = isset($_SERVER['REMOTE_ADDR']) ? preg_replace('/[^0-9a-fA-F:.]/', '', $_SERVER['REMOTE_ADDR']) : '0';
        $bucket = 'tc_rl_' . $key_suffix . '_' . ($uid ?: 'a' . $ip);
        $hits = (int) get_transient($bucket);
        if ($hits >= $max_per_minute) {
            return new WP_Error('rate_limited', 'Too many requests, slow down.', ['status' => 429]);
        }
        set_transient($bucket, $hits + 1, 60);
        return true;
    }

    public static function register_routes() {
        // --- Public game endpoints ---
        register_rest_route(self::NAMESPACE, '/puzzle/today', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'get_today_puzzle'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NAMESPACE, '/puzzle/(?P<date>\d{4}-\d{2}-\d{2})', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'get_puzzle_by_date'],
            'permission_callback' => '__return_true',
            'args' => [
                'date' => [
                    'validate_callback' => function($param) {
                        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $param);
                    },
                ],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/puzzle/archive', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'get_archive_index'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NAMESPACE, '/puzzle/leaderboard', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'get_leaderboard'],
            'permission_callback' => '__return_true',
            'args' => [
                'date' => [
                    'required' => false,
                    'validate_callback' => function($param) {
                        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $param);
                    },
                ],
            ],
        ]);

        register_rest_route(self::NAMESPACE, '/puzzle/submit', [
            'methods' => 'POST',
            'callback' => [__CLASS__, 'submit_guess'],
            'permission_callback' => '__return_true',
        ]);

        // Open to guests since 2026-12-18: reveal_all_groups itself only
        // answers after four server-counted misses (a hashed address for a
        // guest) or a stored result, so a loss shows the answers to everyone.
        register_rest_route(self::NAMESPACE, '/puzzle/reveal', [
            'methods' => 'POST',
            'callback' => [__CLASS__, 'reveal_all_groups'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NAMESPACE, '/puzzle/complete', [
            'methods' => 'POST',
            'callback' => [__CLASS__, 'complete_puzzle'],
            'permission_callback' => function() {
                return is_user_logged_in();
            },
        ]);

        // --- Authenticated user endpoints ---
        register_rest_route(self::NAMESPACE, '/user/stats', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'get_user_stats'],
            'permission_callback' => function() {
                return is_user_logged_in();
            },
        ]);

        // --- Admin endpoints ---
        register_rest_route(self::NAMESPACE, '/admin/puzzles', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'admin_get_puzzles'],
            'permission_callback' => [__CLASS__, 'check_admin'],
        ]);

        register_rest_route(self::NAMESPACE, '/admin/puzzle/(?P<date>\d{4}-\d{2}-\d{2})', [
            'methods' => 'GET',
            'callback' => [__CLASS__, 'admin_get_puzzle'],
            'permission_callback' => [__CLASS__, 'check_admin'],
        ]);

        register_rest_route(self::NAMESPACE, '/admin/puzzle', [
            'methods' => 'POST',
            'callback' => [__CLASS__, 'admin_save_puzzle'],
            'permission_callback' => [__CLASS__, 'check_admin'],
        ]);

        register_rest_route(self::NAMESPACE, '/admin/schedule', [
            'methods' => 'POST',
            'callback' => [__CLASS__, 'admin_trigger_schedule'],
            'permission_callback' => [__CLASS__, 'check_admin'],
        ]);

        register_rest_route(self::NAMESPACE, '/admin/puzzle/(?P<id>\d+)', [
            'methods' => 'DELETE',
            'callback' => [__CLASS__, 'admin_delete_puzzle'],
            'permission_callback' => [__CLASS__, 'check_admin'],
        ]);
    }

    public static function check_admin() {
        return current_user_can('manage_options');
    }

    /**
     * Security 2026-11-05: who may see a given date. Future puzzles are
     * admin-only (they were fetchable by anyone); past dates are the Pro
     * archive. Returns WP_Error or true.
     */
    private static function date_access($date) {
        $today = current_time('Y-m-d');
        if ($date > $today && !current_user_can('manage_options')) {
            return new WP_Error('not_found', 'No puzzle found for this date', ['status' => 404]);
        }
        if ($date < $today && function_exists('tag_arcade_user_can_play') && !tag_arcade_user_can_play('pro')) {
            return new WP_Error('pro_required', 'The Connections archive is a Pro feature. Upgrade to play past puzzles.', [
                'status' => 403,
                'upgrade_url' => function_exists('home_url') ? home_url('/founding/') : null,
            ]);
        }
        return true;
    }

    /**
     * Security 2026-11-05: stored item ids follow the groups (1-4 group A,
     * 5-8 B...), so handing them out leaked every answer. Players only ever
     * see opaque ids from a keyed per-puzzle permutation. Returns
     * [stored_id => public_id].
     */
    private static function id_map($puzzle) {
        $items = json_decode($puzzle->items, true);
        if (!is_array($items)) return [];
        // Puzzles up to the cutover keep their stored ids, so games already in
        // progress (saved in the browser by id) are not broken mid-day.
        if ((string) $puzzle->puzzle_date < '2026-11-06') {
            $same = [];
            foreach ($items as $item) { $same[(int) $item['id']] = (int) $item['id']; }
            return $same;
        }
        $seed = hash_hmac('sha256', 'tag-conn-ids|' . $puzzle->puzzle_date . '|' . $puzzle->id, wp_salt('auth'));
        $order = [];
        foreach ($items as $item) {
            $orig = (int) $item['id'];
            $order[$orig] = hash_hmac('sha256', (string) $orig, $seed);
        }
        asort($order);
        $map = [];
        $n = 0;
        foreach (array_keys($order) as $orig) {
            $map[$orig] = 101 + $n++;
        }
        return $map;
    }

    private static function public_items($items, $map) {
        $out = [];
        foreach ($items as $item) {
            $orig = (int) $item['id'];
            $out[] = ['id' => $map[$orig] ?? $orig, 'text' => $item['text']];
        }
        usort($out, function ($a, $b) { return $a['id'] <=> $b['id']; });
        return $out;
    }

    private static function miss_key($user_id, $date) {
        return 'tag_conn_miss_' . (int) $user_id . '_' . $date;
    }

    // Who the server-side miss count belongs to: the account when signed in,
    // otherwise a guest key built from a hash of the visitor's address, so a
    // guest who loses can see the answers too (2026-12-18). Origin lock means
    // only Cloudflare reaches the site, so CF-Connecting-IP is the visitor.
    // A faked address only starts a fresh count at zero, so it gains nothing.
    private static function miss_subject_key($date) {
        $uid = get_current_user_id();
        if ($uid > 0) {
            return self::miss_key($uid, $date);
        }
        $ip = '';
        foreach (['HTTP_CF_CONNECTING_IP', 'REMOTE_ADDR'] as $h) {
            if (!empty($_SERVER[$h]) && filter_var($_SERVER[$h], FILTER_VALIDATE_IP)) {
                $ip = $_SERVER[$h];
                break;
            }
        }
        if ($ip === '') {
            return '';
        }
        return 'tag_conn_miss_g' . substr(wp_hash('tc-guest|' . $ip), 0, 16) . '_' . $date;
    }

    private static function has_result($user_id, $date) {
        global $wpdb;
        return (bool) $wpdb->get_var($wpdb->prepare(
            "SELECT 1 FROM {$wpdb->prefix}tag_results WHERE user_id = %d AND puzzle_date = %s LIMIT 1",
            $user_id,
            $date
        ));
    }

    // =========================================================
    // Game endpoints
    // =========================================================

    public static function get_today_puzzle($request) {
        $today = current_time('Y-m-d');
        $puzzle = TAG_Connections_Database::get_puzzle_by_date($today);

        if (!$puzzle) {
            return new WP_Error('not_found', 'No puzzle available for today', ['status' => 404]);
        }

        // P2: unauthenticated (permission_callback is __return_true, no
        // Authorization or Cookie needed) and the puzzle changes once a day,
        // so a short public cache cuts DB hits on high-traffic days without
        // ever serving a visitor yesterday's puzzle for more than a minute
        // past rollover.
        $response = rest_ensure_response(self::strip_answers($puzzle));
        $response->header('Cache-Control', 'public, max-age=60, s-maxage=60');
        $response->header('CDN-Cache-Control', 'max-age=300');
        return $response;
    }

    /**
     * Public archive index. Returns puzzle dates older than today, plus a
     * boolean flagging whether the caller has Pro access. The puzzle dates
     * themselves are not gated, only the puzzle CONTENT (handled in
     * get_puzzle_by_date). This lets the UI list archive entries even to
     * free users and show an upsell on click.
     */
    public static function get_archive_index($request) {
        $today = current_time('Y-m-d');
        global $wpdb;
        $table = $wpdb->prefix . 'tag_puzzles';
        $rows = $wpdb->get_results($wpdb->prepare(
            "SELECT puzzle_date, title FROM $table WHERE puzzle_date < %s ORDER BY puzzle_date DESC LIMIT 60",
            $today
        ));

        $entries = [];
        foreach ((array) $rows as $row) {
            $entries[] = [
                'date'  => (string) $row->puzzle_date,
                'title' => (string) $row->title,
            ];
        }

        $can_play_past = function_exists('tag_arcade_user_can_play')
            ? (bool) tag_arcade_user_can_play('pro')
            : false;

        return rest_ensure_response([
            'entries'      => $entries,
            'pro_required' => !$can_play_past,
            'upgrade_url'  => function_exists('home_url') ? home_url('/founding/') : null,
        ]);
    }

    public static function get_puzzle_by_date($request) {
        $date = $request['date'];

        // Pro archive gate: any date older than today is Pro-only. Today and
        // future dates remain free. Falls open if tag-membership isn't loaded
        // (e.g. plugin deactivated) so the game keeps working in isolation.
        $today = current_time('Y-m-d');
        if ($date > $today && !current_user_can('manage_options')) {
            return new WP_Error('not_found', 'No puzzle found for this date', ['status' => 404]);
        }
        if ($date < $today && function_exists('tag_arcade_user_can_play')) {
            if (!tag_arcade_user_can_play('pro')) {
                return new WP_Error(
                    'pro_required',
                    'The Connections archive is a Pro feature. Upgrade to play past puzzles.',
                    [
                        'status'      => 403,
                        'upgrade_url' => function_exists('home_url') ? home_url('/founding/') : null,
                    ]
                );
            }
        }

        $puzzle = TAG_Connections_Database::get_puzzle_by_date($date);

        if (!$puzzle) {
            return new WP_Error('not_found', 'No puzzle found for this date', ['status' => 404]);
        }

        return rest_ensure_response(self::strip_answers($puzzle));
    }

    public static function submit_guess($request) {
        $rl = self::rate_limit('submit', self::SUBMIT_RATE_LIMIT);
        if (is_wp_error($rl)) return $rl;

        $params = $request->get_json_params();
        $puzzle_date = sanitize_text_field($params['puzzle_date'] ?? current_time('Y-m-d'));
        $selected_ids = $params['selected_ids'] ?? [];

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $puzzle_date)) {
            return new WP_Error('invalid', 'Invalid date format', ['status' => 400]);
        }

        if (!is_array($selected_ids) || count($selected_ids) !== 4) {
            return new WP_Error('invalid', 'Must submit exactly 4 item IDs', ['status' => 400]);
        }

        $selected_ids = array_map('intval', $selected_ids);

        // Same date rules as reveal: no future puzzles, archive is Pro.
        $access = self::date_access($puzzle_date);
        if (is_wp_error($access)) {
            return $access;
        }

        $puzzle = TAG_Connections_Database::get_puzzle_by_date($puzzle_date);
        if (!$puzzle) {
            return new WP_Error('not_found', 'No puzzle found', ['status' => 404]);
        }

        $items = json_decode($puzzle->items, true);
        // Translate the player's opaque ids back to stored ids.
        $id_map = self::id_map($puzzle);
        $to_stored = array_flip($id_map);
        $selected_ids = array_map(function ($pid) use ($to_stored) { return $to_stored[$pid] ?? -1; }, $selected_ids);
        $groups = json_decode($puzzle->groups_data, true);

        if (!is_array($items) || !is_array($groups)) {
            return new WP_Error('server_error', 'Invalid puzzle data', ['status' => 500]);
        }

        // Find group_ids for selected items
        $group_ids = [];
        foreach ($items as $item) {
            if (in_array((int)$item['id'], $selected_ids, true)) {
                $group_ids[] = $item['group_id'];
            }
        }

        if (count($group_ids) !== 4) {
            return new WP_Error('invalid', 'Invalid item IDs', ['status' => 400]);
        }

        // Check if all same group
        if (count(array_unique($group_ids)) === 1) {
            $target_group_id = $group_ids[0];
            $group = null;
            foreach ($groups as $g) {
                if ($g['id'] === $target_group_id) {
                    $group = $g;
                    break;
                }
            }

            $group_items = [];
            foreach ($items as $item) {
                if ($item['group_id'] === $target_group_id) {
                    $group_items[] = ['id' => $id_map[(int)$item['id']] ?? (int)$item['id'], 'text' => $item['text']];
                }
            }

            return rest_ensure_response([
                'correct' => true,
                'group' => [
                    'id' => $group['id'],
                    'name' => $group['name'],
                    'tier' => (int)$group['tier'],
                    'color' => $group['color'],
                    'items' => $group_items,
                ],
            ]);
        }

        // Near miss: exactly 3 of the 4 picks share a group. The client has
        // shown a "One away!" toast for this since the playtest fix, but the
        // endpoint never sent the flag, so the toast could not appear. Only
        // a boolean is returned; which tile is the odd one stays server-side.
        $counts = array_count_values(array_map('strval', $group_ids));
        $one_away = max($counts) === 3;

        // Server-side miss count, so /puzzle/reveal can require a real loss.
        // Guests are counted too, by a hashed address (see miss_subject_key).
        $mk = self::miss_subject_key($puzzle_date);
        if ($mk !== '') {
            set_transient($mk, (int) get_transient($mk) + 1, 2 * DAY_IN_SECONDS);
        }

        return rest_ensure_response(['correct' => false, 'one_away' => $one_away]);
    }

    public static function reveal_all_groups($request) {
        $rl = self::rate_limit('reveal', self::REVEAL_RATE_LIMIT);
        if (is_wp_error($rl)) return $rl;

        $params = $request->get_json_params();
        $puzzle_date = sanitize_text_field($params['puzzle_date'] ?? current_time('Y-m-d'));

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $puzzle_date)) {
            return new WP_Error('invalid', 'Invalid date format', ['status' => 400]);
        }

        // Reveal hands over every answer, so it is only for a player who has
        // actually lost this puzzle (4 server-counted misses) or already has
        // a stored result for it, and only for dates they may play.
        $access = self::date_access($puzzle_date);
        if (is_wp_error($access)) {
            return $access;
        }
        $uid = get_current_user_id();
        $mk = self::miss_subject_key($puzzle_date);
        if (!current_user_can('manage_options')
            && ($mk === '' || (int) get_transient($mk) < 4)
            && !($uid > 0 && self::has_result($uid, $puzzle_date))) {
            return new WP_Error('forbidden', 'Finish the puzzle first.', ['status' => 403]);
        }

        $puzzle = TAG_Connections_Database::get_puzzle_by_date($puzzle_date);
        if (!$puzzle) {
            return new WP_Error('not_found', 'No puzzle found', ['status' => 404]);
        }

        $items = json_decode($puzzle->items, true);
        $groups = json_decode($puzzle->groups_data, true);
        $id_map = self::id_map($puzzle);

        if (!is_array($items) || !is_array($groups)) {
            return new WP_Error('server_error', 'Invalid puzzle data', ['status' => 500]);
        }

        $result_groups = [];
        foreach ($groups as $group) {
            $group_items = [];
            foreach ($items as $item) {
                if ($item['group_id'] === $group['id']) {
                    $group_items[] = ['id' => $id_map[(int)$item['id']] ?? (int)$item['id'], 'text' => $item['text']];
                }
            }
            $result_groups[] = [
                'id' => $group['id'],
                'name' => $group['name'],
                'tier' => (int)$group['tier'],
                'color' => $group['color'],
                'items' => $group_items,
            ];
        }

        return rest_ensure_response(['groups' => $result_groups]);
    }

    public static function complete_puzzle($request) {
        $rl = self::rate_limit('complete', self::SUBMIT_RATE_LIMIT);
        if (is_wp_error($rl)) return $rl;

        $user_id = get_current_user_id();
        $params = $request->get_json_params();

        $puzzle_date = sanitize_text_field($params['puzzle_date'] ?? '');
        $solved = (bool)($params['solved'] ?? false);
        // Clamp client-supplied values (negative mistakes/time topped the board).
        $mistakes = max(0, min(4, (int)($params['mistakes'] ?? 0)));
        $solve_time_secs = isset($params['solve_time_secs']) ? max(0, min(DAY_IN_SECONDS, (int)$params['solve_time_secs'])) : null;
        $groups_order = $params['groups_order'] ?? [];
        $groups_order = is_array($groups_order)
            ? array_slice(array_values(array_filter($groups_order, 'is_scalar')), 0, 4)
            : [];
        $groups_order = array_map(static function ($g) { return substr((string) $g, 0, 64); }, $groups_order);

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $puzzle_date)) {
            return new WP_Error('invalid', 'Invalid date format', ['status' => 400]);
        }

        $access = self::date_access($puzzle_date);
        if (is_wp_error($access)) {
            return $access;
        }

        // Verify puzzle exists before saving result
        $puzzle = TAG_Connections_Database::get_puzzle_by_date($puzzle_date);
        if (!$puzzle) {
            return new WP_Error('not_found', 'No puzzle found for this date', ['status' => 404]);
        }

        // Save result
        TAG_Connections_Database::save_result($user_id, [
            'puzzle_date' => $puzzle_date,
            'solved' => $solved,
            'mistakes' => $mistakes,
            'solve_time_secs' => $solve_time_secs,
            'groups_order' => $groups_order,
        ]);

        // Update streak
        $streak = TAG_Connections_Database::get_streak($user_id);
        $yesterday = date('Y-m-d', strtotime($puzzle_date . ' -1 day'));
        $day_before_yesterday = date('Y-m-d', strtotime($puzzle_date . ' -2 days'));

        $new_streak = 0;
        $shield_consumed = false;
        if ($solved) {
            if ($streak && $streak->last_played === $yesterday) {
                $new_streak = ($streak->current_streak ?? 0) + 1;
            } elseif ($streak && $streak->last_played === $puzzle_date) {
                $new_streak = $streak->current_streak ?? 1;
            } elseif ($streak && $streak->last_played === $day_before_yesterday && $streak->shield_available) {
                // Exactly one day was missed and a shield is available: consume it to
                // bridge the gap instead of resetting the streak to 1.
                $new_streak = ($streak->current_streak ?? 0) + 1;
                $shield_consumed = true;
            } else {
                $new_streak = 1;
            }
        }

        $longest = max($new_streak, ($streak ? $streak->longest_streak : 0));

        TAG_Connections_Database::update_streak($user_id, [
            'current_streak' => $new_streak,
            'longest_streak' => $longest,
            'last_played' => $puzzle_date,
            'shield_available' => $shield_consumed ? false : ($streak ? (bool)$streak->shield_available : true),
        ]);

        return rest_ensure_response(['saved' => true, 'shield_consumed' => $shield_consumed]);
    }

    /**
     * Public daily board: solved results only, fewest mistakes first, then
     * fastest solve. Display names only, same exposure as Rank Arena's board.
     */
    public static function get_leaderboard($request) {
        $date = $request->get_param('date');
        if (!$date) {
            $date = current_time('Y-m-d');
        }

        $rows = TAG_Connections_Database::get_leaderboard($date, 100);
        $entries = [];
        foreach ($rows as $i => $row) {
            $entries[] = [
                'rank' => $i + 1,
                'display_name' => $row['display_name'],
                'mistakes' => (int) $row['mistakes'],
                'solve_time_secs' => $row['solve_time_secs'] === null ? null : (int) $row['solve_time_secs'],
            ];
        }

        return rest_ensure_response([
            'date' => $date,
            'entries' => $entries,
        ]);
    }

    public static function get_user_stats($request) {
        $user_id = get_current_user_id();

        $stats = TAG_Connections_Database::get_user_stats($user_id);
        $streak = TAG_Connections_Database::get_streak($user_id);

        $played = (int)($stats->played ?? 0);
        $won = (int)($stats->won ?? 0);

        return rest_ensure_response([
            'played' => $played,
            'won' => $won,
            'win_rate' => $played > 0 ? round(($won / $played) * 100) : 0,
            'avg_mistakes' => round((float)($stats->avg_mistakes ?? 0), 1),
            'avg_solve_time' => (int)round((float)($stats->avg_solve_time ?? 0)),
            'current_streak' => (int)($streak ? $streak->current_streak : 0),
            'longest_streak' => (int)($streak ? $streak->longest_streak : 0),
            'last_played' => $streak ? $streak->last_played : null,
            'shield_available' => $streak ? (bool)$streak->shield_available : true,
        ]);
    }

    // =========================================================
    // Admin endpoints
    // =========================================================

    public static function admin_get_puzzles($request) {
        $puzzles = TAG_Connections_Database::get_all_puzzles();
        return rest_ensure_response($puzzles);
    }

    public static function admin_get_puzzle($request) {
        $date = $request['date'];
        $puzzle = TAG_Connections_Database::get_puzzle_by_date($date);

        if (!$puzzle) {
            return new WP_Error('not_found', 'No puzzle found', ['status' => 404]);
        }

        // Return full puzzle with answers for admin
        return rest_ensure_response([
            'id' => (int)$puzzle->id,
            'puzzle_date' => $puzzle->puzzle_date,
            'title' => $puzzle->title,
            'items' => json_decode($puzzle->items, true),
            'groups' => json_decode($puzzle->groups_data, true),
            'created_at' => $puzzle->created_at,
        ]);
    }

    public static function admin_save_puzzle($request) {
        $params = $request->get_json_params();

        $puzzle_date = sanitize_text_field($params['puzzle_date'] ?? '');
        $title = sanitize_text_field($params['title'] ?? '');
        $items = $params['items'] ?? [];
        $groups = $params['groups'] ?? [];

        // Validate counts
        if (count($items) !== 16) {
            return new WP_Error('invalid', 'Must have exactly 16 items', ['status' => 400]);
        }
        if (count($groups) !== 4) {
            return new WP_Error('invalid', 'Must have exactly 4 groups', ['status' => 400]);
        }

        // Validate date format
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $puzzle_date)) {
            return new WP_Error('invalid', 'Invalid date format', ['status' => 400]);
        }

        // Validate each group has required fields
        $group_ids = [];
        foreach ($groups as $group) {
            if (empty($group['id']) || empty(trim($group['name'] ?? ''))) {
                return new WP_Error('invalid', 'Each group must have an id and name', ['status' => 400]);
            }
            $group_ids[] = $group['id'];
        }

        // Validate each item has required fields and valid group reference
        $item_texts = [];
        foreach ($items as $item) {
            if (empty(trim($item['text'] ?? ''))) {
                return new WP_Error('invalid', 'Each item must have text', ['status' => 400]);
            }
            if (!isset($item['group_id']) || !in_array($item['group_id'], $group_ids, true)) {
                return new WP_Error('invalid', 'Each item must reference a valid group', ['status' => 400]);
            }
            $lower = strtolower(trim($item['text']));
            if (in_array($lower, $item_texts, true)) {
                return new WP_Error('invalid', 'Duplicate item text: ' . $item['text'], ['status' => 400]);
            }
            $item_texts[] = $lower;
        }

        $result = TAG_Connections_Database::save_puzzle([
            'puzzle_date' => $puzzle_date,
            'title' => $title,
            'items' => $items,
            'groups_data' => $groups,
        ]);

        return rest_ensure_response($result);
    }

    public static function admin_delete_puzzle($request) {
        $id = (int)$request['id'];
        $deleted = TAG_Connections_Database::delete_puzzle($id);

        if (!$deleted) {
            return new WP_Error('not_found', 'Puzzle not found', ['status' => 404]);
        }

        return rest_ensure_response(['success' => true]);
    }

    public static function admin_trigger_schedule($request) {
        $params = $request->get_json_params();
        $days = (int)($params['days'] ?? 30);
        $days = max(1, min($days, 60));

        TAG_Connections_Scheduler::fill_upcoming_puzzles($days);

        return rest_ensure_response([
            'success' => true,
            'message' => "Scheduled puzzles for the next {$days} days",
        ]);
    }

    // =========================================================
    // Helpers
    // =========================================================

    private static function strip_answers($puzzle) {
        $items = json_decode($puzzle->items, true);
        $groups = json_decode($puzzle->groups_data, true);

        if (!is_array($items) || !is_array($groups)) {
            return ['id' => (int)$puzzle->id, 'puzzle_date' => $puzzle->puzzle_date, 'title' => $puzzle->title, 'items' => [], 'group_count' => 0];
        }

        // Strip group_id from items, and hand out opaque ids in a shuffled order.
        $safe_items = self::public_items($items, self::id_map($puzzle));

        return [
            'id' => (int)$puzzle->id,
            'puzzle_date' => $puzzle->puzzle_date,
            'title' => $puzzle->title,
            'items' => $safe_items,
            'group_count' => count($groups),
        ];
    }
}
