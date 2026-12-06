<?php
/**
 * Suppression du compte par le client lui-même (exigée par Apple et Google pour une appli qui
 * permet de créer un compte, et prévue par le RGPD). Mot de passe redemandé, comptes de
 * l'équipe exclus. La suppression passe par wp_delete_user() : chaque module nettoie ses
 * données sur le crochet « deleted_user » (la carte liée le fait déjà).
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DZNA_Account {

	/** Les comptes de l'équipe (administrateur, direction, franchisé) ne se suppriment pas d'ici. */
	public static function can_self_delete( $uid ) {
		$u = get_userdata( (int) $uid );
		if ( ! $u ) {
			return false;
		}
		if ( user_can( $u, 'manage_options' ) || ( defined( 'DZC_CAP' ) && user_can( $u, DZC_CAP ) ) ) {
			return false;
		}
		return ! array_intersect( (array) $u->roles, array( 'administrator', 'editor', 'dz_direction', 'dz_franchise', 'dzan_franchise' ) );
	}

	/** @return true|WP_Error */
	public static function delete_self( $password ) {
		$uid = get_current_user_id();
		if ( ! $uid ) {
			return new WP_Error( 'dzna', 'Connecte-toi d\'abord.', array( 'status' => 401 ) );
		}
		if ( ! self::can_self_delete( $uid ) ) {
			return new WP_Error( 'dzna', 'Ce compte fait partie de l\'équipe : il ne peut pas être supprimé depuis l\'appli.', array( 'status' => 403 ) );
		}
		$key   = 'dzna_del_try_' . $uid;
		$tries = (int) get_transient( $key );
		if ( $tries >= 5 ) {
			return new WP_Error( 'dzna', 'Trop d\'essais. Réessaie dans 15 minutes.', array( 'status' => 429 ) );
		}
		$u = get_userdata( $uid );
		if ( ! $u || ! wp_check_password( (string) $password, $u->user_pass, $uid ) ) {
			set_transient( $key, $tries + 1, 15 * MINUTE_IN_SECONDS );
			return new WP_Error( 'dzna', 'Mot de passe incorrect.', array( 'status' => 403 ) );
		}
		delete_transient( $key );

		do_action( 'dzna_before_self_delete', $uid );
		DZNA_Store::delete_user_devices( $uid );
		DZNA_Store::log(
			array(
				'src'   => 'account',
				'to'    => 'user',
				'uid'   => $uid,
				'title' => 'Compte supprimé par le client',
				'body'  => '',
				'sent'  => 0,
				'failed'=> 0,
				'err'   => '',
			)
		);

		require_once ABSPATH . 'wp-admin/includes/user.php';
		wp_logout();
		if ( ! wp_delete_user( $uid ) ) {
			return new WP_Error( 'dzna', 'La suppression a échoué. Écris-nous via le formulaire Support joueur.', array( 'status' => 500 ) );
		}
		return true;
	}
}
