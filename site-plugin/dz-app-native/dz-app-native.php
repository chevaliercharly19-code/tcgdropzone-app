<?php
/**
 * Plugin Name:       DropZone App native (Google Play / App Store)
 * Description:       Lien entre l'appli TCG DropZone des stores et le site : notifications sur les téléphones (Firebase), pass borne gardé sur le téléphone pour le mode hors réseau, luminosité maximale sur le pass, vibrations, suppression du compte depuis l'appli, et carte « Notifications de l'appli » dans DropZone Analysis (Fidélité), carte des bornes dans l'écran Bornes, pages Connexion et Inscription adaptées au téléphone. Sans effet sur le site vu dans un navigateur, à part la suppression du compte dans le Profil.
 * Version:           1.2.0
 * Author:            CNE Distrib
 * Requires at least: 6.0
 * Requires PHP:      7.4
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'DZNA_VERSION', '1.2.0' );
define( 'DZNA_DIR', plugin_dir_path( __FILE__ ) );
define( 'DZNA_URL', plugin_dir_url( __FILE__ ) );

require_once DZNA_DIR . 'includes/class-dzna-store.php';
require_once DZNA_DIR . 'includes/class-dzna-fcm.php';
require_once DZNA_DIR . 'includes/class-dzna-notify.php';
require_once DZNA_DIR . 'includes/class-dzna-account.php';
require_once DZNA_DIR . 'includes/class-dzna-rest.php';

register_activation_hook( __FILE__, array( 'DZNA_Store', 'install' ) );

final class DZNA {

	const UA = 'TCGDropZoneApp';

	public static function init() {
		DZNA_Store::maybe_install();
		DZNA_Rest::init();
		DZNA_Notify::init();
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'assets' ), 40 );
		add_action( 'template_redirect', array( __CLASS__, 'cockpit' ), -3 );
		add_filter( 'body_class', array( __CLASS__, 'body_class' ) );
		add_action( 'init', array( __CLASS__, 'after_update' ), 20 );
	}

	/** Pages Connexion et Inscription (mise en page téléphone). */
	public static function is_auth_page() {
		return is_page( array( 'login', 'rejoindre-la-zone' ) );
	}

	public static function body_class( $c ) {
		if ( self::is_auth_page() ) {
			$c[] = 'dzn-auth';
		}
		return $c;
	}

	/** Après une mise à jour du plugin : on vide le cache LiteSpeed pour servir les nouveaux fichiers. */
	public static function after_update() {
		if ( get_option( 'dzna_ver' ) !== DZNA_VERSION ) {
			update_option( 'dzna_ver', DZNA_VERSION, false );
			do_action( 'litespeed_purge_all' );
		}
	}

	/** Requête venant de l'appli des stores (marqueur ajouté au user-agent par l'appli). */
	public static function is_native() {
		return isset( $_SERVER['HTTP_USER_AGENT'] ) && false !== strpos( (string) $_SERVER['HTTP_USER_AGENT'], self::UA ); // phpcs:ignore
	}

	/**
	 * Script chargé sur tout le site : il ne fait rien dans un navigateur (il vérifie la présence
	 * du pont natif de l'appli), sauf ajouter « Supprimer mon compte » au Profil de l'espace client.
	 * Il ne dépend pas du user-agent côté serveur : une page servie depuis le cache marche aussi.
	 */
	public static function assets() {
		$v = DZNA_VERSION . '-' . (int) @filemtime( DZNA_DIR . 'assets/dz-native.js' ); // phpcs:ignore
		wp_enqueue_style( 'dz-native', DZNA_URL . 'assets/dz-native.css', array(), DZNA_VERSION . '-' . (int) @filemtime( DZNA_DIR . 'assets/dz-native.css' ) ); // phpcs:ignore
		wp_enqueue_script( 'dz-native', DZNA_URL . 'assets/dz-native.js', array(), $v, true );
		if ( self::is_auth_page() ) {
			wp_enqueue_style( 'dz-auth', DZNA_URL . 'assets/dz-auth.css', array(), DZNA_VERSION . '-' . (int) @filemtime( DZNA_DIR . 'assets/dz-auth.css' ) ); // phpcs:ignore
			wp_enqueue_script( 'dz-auth', DZNA_URL . 'assets/dz-auth.js', array(), DZNA_VERSION . '-' . (int) @filemtime( DZNA_DIR . 'assets/dz-auth.js' ), true ); // phpcs:ignore
		}
		$logged = is_user_logged_in();
		wp_localize_script(
			'dz-native',
			'DZNative',
			array(
				'rest'    => esc_url_raw( rest_url( DZNA_Rest::NS . '/' ) ),
				'nonce'   => $logged ? wp_create_nonce( 'wp_rest' ) : '',
				'logged'  => $logged ? 1 : 0,
				'account' => esc_url_raw( home_url( '/mon-compte/' ) ),
				'home'    => esc_url_raw( home_url( '/' ) ),
				'canDel'  => $logged && DZNA_Account::can_self_delete( get_current_user_id() ) ? 1 : 0,
			)
		);
	}

	/** Cockpit DropZone Analysis : carte « Notifications de l'appli » ajoutée à l'écran Fidélité (sans modifier le cockpit). */
	public static function cockpit() {
		if ( '1' !== (string) get_query_var( 'dzc' ) ) {
			return;
		}
		ob_start( array( __CLASS__, 'inject' ) );
	}

	public static function inject( $html ) {
		$end = strrpos( (string) $html, '</body>' );
		if ( false === $end || false === strpos( $html, 'dza.js' ) ) {
			return $html;
		}
		$f   = DZNA_DIR . 'assets/dzna-cockpit.js';
		$ver = DZNA_VERSION . '-' . ( file_exists( $f ) ? (int) filemtime( $f ) : 0 );
		$tag = '<script src="' . esc_url( DZNA_URL . 'assets/dzna-cockpit.js?v=' . $ver ) . '"></script>' . "\n";
		return substr( $html, 0, $end ) . $tag . substr( $html, $end );
	}
}

add_action( 'plugins_loaded', array( 'DZNA', 'init' ), 25 );
