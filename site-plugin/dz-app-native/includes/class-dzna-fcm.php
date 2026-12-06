<?php
/**
 * Envoi par Firebase Cloud Messaging (API HTTP v1), avec les seules fonctions OpenSSL de PHP :
 * jeton d'accès Google signé RS256 avec le compte de service, mis en cache 55 minutes.
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DZNA_FCM {

	const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
	const TOPIC = 'tous'; // tous les téléphones qui ont l'appli et ont accepté les notifications

	public static function ready() {
		return null !== DZNA_Store::service_account();
	}

	private static function b64u( $s ) {
		return rtrim( strtr( base64_encode( (string) $s ), '+/', '-_' ), '=' );
	}

	/** @return string|WP_Error */
	private static function access_token() {
		$cached = get_transient( 'dzna_fcm_token' );
		if ( $cached ) {
			return (string) $cached;
		}
		$sa = DZNA_Store::service_account();
		if ( ! $sa ) {
			return new WP_Error( 'dzna', 'Firebase n\'est pas encore configuré.' );
		}
		$aud = ! empty( $sa['token_uri'] ) ? (string) $sa['token_uri'] : 'https://oauth2.googleapis.com/token';
		$now = time();
		$h   = self::b64u( wp_json_encode( array( 'alg' => 'RS256', 'typ' => 'JWT' ) ) );
		$c   = self::b64u( wp_json_encode( array( 'iss' => $sa['client_email'], 'scope' => self::SCOPE, 'aud' => $aud, 'iat' => $now, 'exp' => $now + 3600 ), JSON_UNESCAPED_SLASHES ) );
		$sig = '';
		$key = openssl_pkey_get_private( (string) $sa['private_key'] );
		if ( ! $key || ! openssl_sign( $h . '.' . $c, $sig, $key, OPENSSL_ALGO_SHA256 ) ) {
			return new WP_Error( 'dzna', 'Signature impossible avec la clé Firebase.' );
		}
		$res = wp_remote_post(
			$aud,
			array(
				'timeout' => 15,
				'body'    => array(
					'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
					'assertion'  => $h . '.' . $c . '.' . self::b64u( $sig ),
				),
			)
		);
		if ( is_wp_error( $res ) ) {
			return $res;
		}
		$j = json_decode( (string) wp_remote_retrieve_body( $res ), true );
		if ( empty( $j['access_token'] ) ) {
			$msg = isset( $j['error_description'] ) ? $j['error_description'] : ( isset( $j['error'] ) ? $j['error'] : 'réponse inattendue' );
			return new WP_Error( 'dzna', 'Google refuse la clé Firebase : ' . $msg );
		}
		set_transient( 'dzna_fcm_token', $j['access_token'], 55 * MINUTE_IN_SECONDS );
		return (string) $j['access_token'];
	}

	/**
	 * Message au format FCM v1.
	 *
	 * @param array $n { title, body, url, tag }
	 */
	public static function message( $n ) {
		$url  = isset( $n['url'] ) ? (string) $n['url'] : '';
		$tag  = isset( $n['tag'] ) ? substr( preg_replace( '/[^a-z0-9_\-]/', '', strtolower( (string) $n['tag'] ) ), 0, 40 ) : 'dropzone';
		$data = array( 'url' => $url, 'tag' => $tag );
		return array(
			'notification' => array(
				'title' => wp_strip_all_tags( (string) $n['title'] ),
				'body'  => wp_strip_all_tags( (string) $n['body'] ),
			),
			'data'         => $data,
			'android'      => array(
				'priority'     => 'high',
				'notification' => array(
					'channel_id' => 'dropzone',
					'color'      => '#BE0000',
					'icon'       => 'ic_stat_dropzone',
					'sound'      => 'default',
					'tag'        => $tag,
				),
			),
			'apns'         => array(
				'headers' => array( 'apns-priority' => '10' ),
				'payload' => array( 'aps' => array( 'sound' => 'default', 'thread-id' => $tag ) ),
			),
		);
	}

	/**
	 * Envoie à un téléphone (token) ou à un sujet (topic).
	 *
	 * @return array { ok, gone, error }
	 */
	public static function send( $target, $n ) {
		$sa = DZNA_Store::service_account();
		$at = self::access_token();
		if ( ! $sa || is_wp_error( $at ) ) {
			return array( 'ok' => false, 'gone' => false, 'error' => is_wp_error( $at ) ? $at->get_error_message() : 'Firebase non configuré' );
		}
		$msg = self::message( $n ) + $target;
		$res = wp_remote_post(
			'https://fcm.googleapis.com/v1/projects/' . rawurlencode( (string) $sa['project_id'] ) . '/messages:send',
			array(
				'timeout' => 15,
				'headers' => array(
					'Authorization' => 'Bearer ' . $at,
					'Content-Type'  => 'application/json; charset=utf-8',
				),
				'body'    => wp_json_encode( array( 'message' => $msg ), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ),
			)
		);
		if ( is_wp_error( $res ) ) {
			return array( 'ok' => false, 'gone' => false, 'error' => $res->get_error_message() );
		}
		$code = (int) wp_remote_retrieve_response_code( $res );
		if ( $code >= 200 && $code < 300 ) {
			return array( 'ok' => true, 'gone' => false, 'error' => '' );
		}
		if ( 401 === $code ) {
			delete_transient( 'dzna_fcm_token' );
		}
		$j      = json_decode( (string) wp_remote_retrieve_body( $res ), true );
		$status = isset( $j['error']['status'] ) ? (string) $j['error']['status'] : '';
		$detail = '';
		if ( ! empty( $j['error']['details'] ) && is_array( $j['error']['details'] ) ) {
			foreach ( $j['error']['details'] as $d ) {
				if ( ! empty( $d['errorCode'] ) ) {
					$detail = (string) $d['errorCode'];
				}
			}
		}
		// Appli désinstallée ou jeton périmé : on oublie ce téléphone.
		$gone = isset( $target['token'] ) && ( 'UNREGISTERED' === $detail || 404 === $code || ( 'INVALID_ARGUMENT' === $status && 'INVALID_ARGUMENT' === $detail ) );
		$text = isset( $j['error']['message'] ) ? (string) $j['error']['message'] : 'HTTP ' . $code;
		return array( 'ok' => false, 'gone' => $gone, 'error' => $text );
	}

	public static function to_token( $token, $n ) {
		$r = self::send( array( 'token' => (string) $token ), $n );
		if ( $r['gone'] ) {
			DZNA_Store::delete_token( $token );
		}
		return $r;
	}

	public static function to_all( $n ) {
		return self::send( array( 'topic' => self::TOPIC ), $n );
	}
}
