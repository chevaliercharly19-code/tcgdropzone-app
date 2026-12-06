<?php
/**
 * API (namespace dz-app/v1).
 *  - clients connectés : enregistrer / oublier le téléphone, supprimer son compte ;
 *  - direction (session DropZone Analysis) : état, réglage Firebase, envoi de notifications.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DZNA_Rest {

	const NS = 'dz-app/v1';

	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	public static function logged() {
		return is_user_logged_in();
	}

	/** Direction uniquement (pas les franchisés), avec la session à double authentification du cockpit. */
	public static function direction() {
		try {
			if ( ! class_exists( 'DZC_Access' ) || ! DZC_Access::can_api() ) {
				return false;
			}
		} catch ( Throwable $e ) {
			return false;
		}
		$u = wp_get_current_user();
		return $u && ( user_can( $u, 'manage_options' ) || in_array( 'dz_direction', (array) $u->roles, true ) );
	}

	private static function out( $data ) {
		if ( is_wp_error( $data ) ) {
			return $data;
		}
		$res = rest_ensure_response( $data );
		$res->header( 'Cache-Control', 'no-store, private' );
		return $res;
	}

	private static function txt( $s, $max ) {
		$s = trim( wp_strip_all_tags( (string) $s ) );
		return function_exists( 'mb_substr' ) ? mb_substr( $s, 0, $max ) : substr( $s, 0, $max );
	}

	public static function routes() {
		register_rest_route(
			self::NS,
			'/device',
			array(
				'methods'             => 'POST',
				'permission_callback' => array( __CLASS__, 'logged' ),
				'callback'            => function ( WP_REST_Request $r ) {
					$token = (string) $r->get_param( 'token' );
					if ( ! DZNA_Store::valid_token( $token ) ) {
						return new WP_Error( 'dzna', 'Jeton invalide.', array( 'status' => 400 ) );
					}
					DZNA_Store::save_device( get_current_user_id(), $token, (string) $r->get_param( 'platform' ), (string) $r->get_param( 'version' ) );
					return self::out( array( 'ok' => true ) );
				},
			)
		);

		register_rest_route(
			self::NS,
			'/device/forget',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true', // appelé à la déconnexion : le jeton suffit à oublier ce téléphone
				'callback'            => function ( WP_REST_Request $r ) {
					$token = (string) $r->get_param( 'token' );
					if ( DZNA_Store::valid_token( $token ) ) {
						DZNA_Store::delete_token( $token );
					}
					return self::out( array( 'ok' => true ) );
				},
			)
		);

		register_rest_route(
			self::NS,
			'/account/delete',
			array(
				'methods'             => 'POST',
				'permission_callback' => array( __CLASS__, 'logged' ),
				'callback'            => function ( WP_REST_Request $r ) {
					if ( 'SUPPRIMER' !== strtoupper( trim( (string) $r->get_param( 'confirm' ) ) ) ) {
						return new WP_Error( 'dzna', 'Écris SUPPRIMER pour confirmer.', array( 'status' => 400 ) );
					}
					$res = DZNA_Account::delete_self( (string) $r->get_param( 'password' ) );
					return is_wp_error( $res ) ? $res : self::out( array( 'ok' => true, 'home' => home_url( '/?compte_supprime=1' ) ) );
				},
			)
		);

		/* ---------------- Direction (cockpit) ---------------- */

		register_rest_route(
			self::NS,
			'/admin/state',
			array(
				'methods'             => 'GET',
				'permission_callback' => array( __CLASS__, 'direction' ),
				'callback'            => function () {
					$sa = DZNA_Store::service_account();
					return self::out(
						array(
							'ready'   => (bool) $sa,
							'project' => $sa ? (string) $sa['project_id'] : '',
							'devices' => DZNA_Store::stats(),
							'log'     => array_map(
								function ( $l ) {
									$l['who'] = ! empty( $l['uid'] ) ? self::client_label( (int) $l['uid'] ) : '';
									$l['at']  = wp_date( 'd/m H:i', (int) $l['t'] );
									return $l;
								},
								array_slice( DZNA_Store::get_log(), 0, 15 )
							),
						)
					);
				},
			)
		);

		register_rest_route(
			self::NS,
			'/admin/config',
			array(
				'methods'             => 'POST',
				'permission_callback' => array( __CLASS__, 'direction' ),
				'callback'            => function ( WP_REST_Request $r ) {
					$res = DZNA_Store::set_service_account( (string) $r->get_param( 'json' ) );
					return is_wp_error( $res ) ? $res : self::out( array( 'ok' => true, 'ready' => DZNA_FCM::ready() ) );
				},
			)
		);

		register_rest_route(
			self::NS,
			'/admin/client',
			array(
				'methods'             => 'GET',
				'permission_callback' => array( __CLASS__, 'direction' ),
				'callback'            => function ( WP_REST_Request $r ) {
					$u = self::find_client( (string) $r->get_param( 'q' ) );
					if ( ! $u ) {
						return self::out( array( 'found' => false ) );
					}
					return self::out(
						array(
							'found'  => true,
							'id'     => (int) $u->ID,
							'label'  => self::client_label( (int) $u->ID ),
							'phones' => count( DZNA_Store::user_tokens( (int) $u->ID ) ),
						)
					);
				},
			)
		);

		register_rest_route(
			self::NS,
			'/admin/send',
			array(
				'methods'             => 'POST',
				'permission_callback' => array( __CLASS__, 'direction' ),
				'callback'            => function ( WP_REST_Request $r ) {
					if ( ! DZNA_FCM::ready() ) {
						return new WP_Error( 'dzna', 'Firebase n\'est pas encore configuré.', array( 'status' => 400 ) );
					}
					$title = self::txt( $r->get_param( 'title' ), 65 );
					$body  = self::txt( $r->get_param( 'body' ), 240 );
					if ( '' === $title || '' === $body ) {
						return new WP_Error( 'dzna', 'Il faut un titre et un message.', array( 'status' => 400 ) );
					}
					$url = self::safe_url( (string) $r->get_param( 'url' ) );
					$n   = array( 'title' => $title, 'body' => $body, 'url' => $url, 'tag' => 'annonce' );
					$who = wp_get_current_user();
					if ( 'client' === $r->get_param( 'target' ) ) {
						$uid = (int) $r->get_param( 'user_id' );
						if ( ! $uid || ! get_userdata( $uid ) ) {
							return new WP_Error( 'dzna', 'Client introuvable.', array( 'status' => 404 ) );
						}
						$res = DZNA_Notify::to_user( $uid, $n, 'manual:' . $who->display_name );
						if ( ! $res['sent'] ) {
							return new WP_Error( 'dzna', $res['failed'] ? 'Envoi refusé : ' . $res['errors'][0] : 'Ce client n\'a pas activé les notifications sur l\'appli.', array( 'status' => 400 ) );
						}
						return self::out( array( 'ok' => true, 'sent' => $res['sent'] ) );
					}
					$res = DZNA_Notify::to_all( $n, 'manual:' . $who->display_name );
					return $res['ok'] ? self::out( array( 'ok' => true ) ) : new WP_Error( 'dzna', 'Envoi refusé : ' . $res['error'], array( 'status' => 400 ) );
				},
			)
		);
	}

	/** Lien ouvert au toucher de la notification : une page de tcgdropzone.fr uniquement. */
	private static function safe_url( $url ) {
		$url = trim( $url );
		if ( '' === $url ) {
			return add_query_arg( 'app', 1, home_url( '/mon-compte/' ) );
		}
		if ( 0 === strpos( $url, '/' ) ) {
			$url = home_url( $url );
		}
		$h = wp_parse_url( $url, PHP_URL_HOST );
		$s = wp_parse_url( home_url(), PHP_URL_HOST );
		return $h && ( $h === $s || 'www.' . $s === $h ) ? esc_url_raw( $url ) : add_query_arg( 'app', 1, home_url( '/mon-compte/' ) );
	}

	/** Client par ID, e-mail ou pseudo. */
	private static function find_client( $q ) {
		$q = trim( ltrim( trim( $q ), '#' ) );
		if ( '' === $q ) {
			return null;
		}
		if ( ctype_digit( $q ) ) {
			$u = get_userdata( (int) $q );
			if ( $u ) {
				return $u;
			}
		}
		if ( is_email( $q ) ) {
			$u = get_user_by( 'email', $q );
			if ( $u ) {
				return $u;
			}
		}
		$u = get_user_by( 'login', $q );
		if ( $u ) {
			return $u;
		}
		$found = get_users( array( 'search' => $q, 'search_columns' => array( 'display_name', 'user_nicename' ), 'number' => 1 ) );
		return $found ? $found[0] : null;
	}

	private static function client_label( $uid ) {
		$u = get_userdata( $uid );
		return $u ? $u->display_name . ' (#' . $uid . ')' : 'compte supprimé (#' . $uid . ')';
	}
}
