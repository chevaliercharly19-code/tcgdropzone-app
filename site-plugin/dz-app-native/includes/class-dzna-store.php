<?php
/**
 * Données : téléphones des clients (jetons Firebase), réglage Firebase (chiffré), journal des envois.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DZNA_Store {

	const DB_VER  = '1';
	const OPT_DB  = 'dzna_db';
	const OPT_SA  = 'dzna_fcm_sa';   // compte de service Firebase (JSON chiffré)
	const OPT_LOG = 'dzna_log';      // 40 derniers envois

	public static function t() {
		global $wpdb;
		return $wpdb->prefix . 'dzna_devices';
	}

	public static function maybe_install() {
		if ( get_option( self::OPT_DB ) !== self::DB_VER ) {
			self::install();
		}
	}

	public static function install() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$c = $wpdb->get_charset_collate();
		dbDelta(
			'CREATE TABLE ' . self::t() . " (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			user_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
			token VARCHAR(255) NOT NULL,
			platform VARCHAR(10) NOT NULL DEFAULT '',
			app_version VARCHAR(20) NOT NULL DEFAULT '',
			created_at DATETIME NOT NULL,
			seen_at DATETIME NOT NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY token (token),
			KEY user_id (user_id)
		) {$c};"
		);
		update_option( self::OPT_DB, self::DB_VER, false );
	}

	/* ---------------- Téléphones ---------------- */

	public static function valid_token( $t ) {
		return is_string( $t ) && strlen( $t ) >= 20 && strlen( $t ) <= 255 && preg_match( '/^[A-Za-z0-9:_\-]+$/', $t );
	}

	public static function save_device( $user_id, $token, $platform, $version ) {
		global $wpdb;
		$now      = current_time( 'mysql', true );
		$platform = in_array( $platform, array( 'ios', 'android' ), true ) ? $platform : '';
		$version  = substr( preg_replace( '/[^0-9A-Za-z.\-]/', '', (string) $version ), 0, 20 );
		$wpdb->query( // phpcs:ignore
			$wpdb->prepare(
				'INSERT INTO ' . self::t() . ' (user_id, token, platform, app_version, created_at, seen_at) VALUES (%d, %s, %s, %s, %s, %s)
				ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), platform = VALUES(platform), app_version = VALUES(app_version), seen_at = VALUES(seen_at)',
				(int) $user_id,
				$token,
				$platform,
				$version,
				$now,
				$now
			)
		);
	}

	public static function delete_token( $token ) {
		global $wpdb;
		$wpdb->delete( self::t(), array( 'token' => (string) $token ) ); // phpcs:ignore
	}

	public static function delete_user_devices( $user_id ) {
		global $wpdb;
		$wpdb->delete( self::t(), array( 'user_id' => (int) $user_id ) ); // phpcs:ignore
	}

	public static function user_tokens( $user_id ) {
		global $wpdb;
		return $wpdb->get_col( $wpdb->prepare( 'SELECT token FROM ' . self::t() . ' WHERE user_id = %d ORDER BY seen_at DESC LIMIT 10', (int) $user_id ) ); // phpcs:ignore
	}

	public static function stats() {
		global $wpdb;
		$t   = self::t();
		$row = $wpdb->get_row( "SELECT COUNT(*) total, SUM(platform = 'ios') ios, SUM(platform = 'android') android, COUNT(DISTINCT NULLIF(user_id, 0)) users FROM {$t}" ); // phpcs:ignore
		return array(
			'total'   => $row ? (int) $row->total : 0,
			'ios'     => $row ? (int) $row->ios : 0,
			'android' => $row ? (int) $row->android : 0,
			'users'   => $row ? (int) $row->users : 0,
		);
	}

	/* ---------------- Réglage Firebase ---------------- */

	public static function service_account() {
		$s = get_option( self::OPT_SA, '' );
		if ( ! $s ) {
			return null;
		}
		$json = class_exists( 'DZC_Crypto' ) ? (string) DZC_Crypto::decrypt( $s ) : (string) $s;
		$sa   = json_decode( $json, true );
		return is_array( $sa ) && ! empty( $sa['client_email'] ) && ! empty( $sa['private_key'] ) && ! empty( $sa['project_id'] ) ? $sa : null;
	}

	/** @return true|WP_Error */
	public static function set_service_account( $json ) {
		$json = trim( (string) $json );
		if ( '' === $json ) {
			delete_option( self::OPT_SA );
			delete_transient( 'dzna_fcm_token' );
			return true;
		}
		$sa = json_decode( $json, true );
		if ( ! is_array( $sa ) || ( isset( $sa['type'] ) && 'service_account' !== $sa['type'] ) || empty( $sa['client_email'] ) || empty( $sa['private_key'] ) || empty( $sa['project_id'] ) ) {
			return new WP_Error( 'dzna', 'Ce n\'est pas un fichier de compte de service Firebase (il doit contenir project_id, client_email et private_key).', array( 'status' => 400 ) );
		}
		if ( ! openssl_pkey_get_private( (string) $sa['private_key'] ) ) {
			return new WP_Error( 'dzna', 'La clé privée du fichier est illisible.', array( 'status' => 400 ) );
		}
		$keep  = wp_json_encode( array_intersect_key( $sa, array_flip( array( 'type', 'project_id', 'private_key_id', 'private_key', 'client_email', 'token_uri' ) ) ) );
		$store = class_exists( 'DZC_Crypto' ) ? DZC_Crypto::encrypt( $keep ) : $keep;
		update_option( self::OPT_SA, $store, false );
		delete_transient( 'dzna_fcm_token' );
		return true;
	}

	/* ---------------- Journal ---------------- */

	public static function log( $entry ) {
		$log = get_option( self::OPT_LOG, array() );
		$log = is_array( $log ) ? $log : array();
		array_unshift( $log, array_merge( array( 't' => time() ), $entry ) );
		update_option( self::OPT_LOG, array_slice( $log, 0, 40 ), false );
	}

	public static function get_log() {
		$log = get_option( self::OPT_LOG, array() );
		return is_array( $log ) ? $log : array();
	}
}
