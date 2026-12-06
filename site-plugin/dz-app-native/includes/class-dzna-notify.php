<?php
/**
 * Notifications aux clients : envoi à un client (tous ses téléphones), à tout le monde,
 * et notification automatique quand un booster digital est crédité (achat en borne, parrainage…).
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DZNA_Notify {

	const META_BOOSTERS = 'dz_boosters_available';

	private static $before  = array(); // compteur de boosters avant la mise à jour, par client
	private static $pending = array(); // clients à prévenir en fin de requête

	public static function init() {
		add_action( 'update_user_meta', array( __CLASS__, 'before_meta' ), 10, 4 );
		add_action( 'updated_user_meta', array( __CLASS__, 'after_meta' ), 10, 4 );
		add_action( 'dzna_send_booster', array( __CLASS__, 'send_booster' ), 10, 2 );
	}

	/* ---------------- Envois ---------------- */

	/** @return array { sent, failed, errors[] } */
	public static function to_user( $user_id, $n, $source = 'auto' ) {
		$sent   = 0;
		$failed = 0;
		$errors = array();
		foreach ( DZNA_Store::user_tokens( $user_id ) as $token ) {
			$r = DZNA_FCM::to_token( $token, $n );
			if ( $r['ok'] ) {
				++$sent;
			} else {
				++$failed;
				$errors[] = $r['error'];
			}
		}
		DZNA_Store::log(
			array(
				'src'    => $source,
				'to'     => 'user',
				'uid'    => (int) $user_id,
				'title'  => (string) $n['title'],
				'body'   => (string) $n['body'],
				'sent'   => $sent,
				'failed' => $failed,
				'err'    => $errors ? $errors[0] : '',
			)
		);
		return array( 'sent' => $sent, 'failed' => $failed, 'errors' => $errors );
	}

	public static function to_all( $n, $source = 'manual' ) {
		$r = DZNA_FCM::to_all( $n );
		DZNA_Store::log(
			array(
				'src'    => $source,
				'to'     => 'all',
				'title'  => (string) $n['title'],
				'body'   => (string) $n['body'],
				'sent'   => $r['ok'] ? 1 : 0,
				'failed' => $r['ok'] ? 0 : 1,
				'err'    => $r['error'],
			)
		);
		return $r;
	}

	/* ---------------- Booster digital crédité ---------------- */

	public static function before_meta( $meta_id, $user_id, $key, $value ) {
		if ( self::META_BOOSTERS !== $key ) {
			return;
		}
		$uid = (int) $user_id;
		if ( ! isset( self::$before[ $uid ] ) ) {
			self::$before[ $uid ] = (int) get_user_meta( $uid, self::META_BOOSTERS, true );
		}
	}

	public static function after_meta( $meta_id, $user_id, $key, $value ) {
		$uid = (int) $user_id;
		if ( self::META_BOOSTERS !== $key || ! isset( self::$before[ $uid ] ) ) {
			return;
		}
		if ( (int) $value > self::$before[ $uid ] && ! isset( self::$pending[ $uid ] ) && DZNA_FCM::ready() ) {
			self::$pending[ $uid ] = true;
			// Envoi juste après la requête (jamais au milieu de l'enregistrement d'un achat).
			if ( ! wp_next_scheduled( 'dzna_send_booster', array( $uid, (int) $value ) ) ) {
				wp_schedule_single_event( time() + 5, 'dzna_send_booster', array( $uid, (int) $value ) );
			}
		}
	}

	public static function send_booster( $user_id, $count ) {
		if ( ! DZNA_FCM::ready() || ! DZNA_Store::user_tokens( $user_id ) ) {
			return;
		}
		$now = (int) get_user_meta( $user_id, self::META_BOOSTERS, true );
		if ( $now <= 0 ) {
			return; // déjà ouvert entre-temps
		}
		$n = array(
			'title' => $now > 1 ? sprintf( '%d boosters digitaux t\'attendent 🎁', $now ) : 'Un booster digital t\'attend 🎁',
			'body'  => 'Ouvre-le dans ton compte pour découvrir combien de DropCoins il te rapporte.',
			'url'   => add_query_arg( array( 'dzbc_open' => 1, 'app' => 1 ), home_url( '/mon-compte/' ) ),
			'tag'   => 'booster',
		);
		self::to_user( $user_id, $n, 'booster' );
	}
}
