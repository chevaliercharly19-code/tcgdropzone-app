<?php
/**
 * Page publique « Supprimer mon compte » : tcgdropzone.fr/supprimer-mon-compte/
 *
 * Exigée par Google Play (lien web pour demander la suppression du compte sans passer par l'appli).
 * Elle explique les trois façons de supprimer son compte, ce qui est supprimé et ce qui est gardé
 * (durées reprises de la politique de confidentialité), et permet la suppression directe quand on est
 * connecté (mot de passe redemandé, même règle que dans l'appli : DZNA_Account::delete_self).
 */
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DZNA_Delete_Page {

	const SLUG = 'supprimer-mon-compte';

	public static function init() {
		add_action( 'template_redirect', array( __CLASS__, 'maybe_render' ), 1 );
	}

	private static function is_route() {
		$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH );
		$home = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
		if ( $home && 0 === strpos( $path, $home ) ) {
			$path = substr( $path, strlen( $home ) );
		}
		return trim( $path, '/' ) === self::SLUG;
	}

	public static function maybe_render() {
		if ( ! self::is_route() ) {
			return;
		}
		global $wp_query;
		if ( $wp_query ) {
			$wp_query->is_404 = false;
		}
		status_header( 200 );
		nocache_headers();
		do_action( 'litespeed_control_set_nocache', 'dz-app-native : page de suppression de compte' );

		$state = 'form';
		$error = '';
		if ( 'POST' === ( isset( $_SERVER['REQUEST_METHOD'] ) ? $_SERVER['REQUEST_METHOD'] : '' ) && isset( $_POST['dzna_del'] ) ) {
			if ( ! is_user_logged_in() ) {
				$error = 'Ta session a expiré : connecte-toi à nouveau.';
			} elseif ( ! isset( $_POST['_dzna'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['_dzna'] ) ), 'dzna_del_page' ) ) {
				$error = 'La page a expiré : recharge-la et réessaie.';
			} elseif ( empty( $_POST['dzna_ok'] ) ) {
				$error = 'Coche la case pour confirmer la suppression.';
			} else {
				$pwd = isset( $_POST['dzna_pwd'] ) ? (string) wp_unslash( $_POST['dzna_pwd'] ) : '';
				$r   = DZNA_Account::delete_self( $pwd );
				if ( is_wp_error( $r ) ) {
					$error = $r->get_error_message();
				} else {
					$state = 'done';
				}
			}
		}

		self::render( $state, $error );
		exit;
	}

	private static function render( $state, $error ) {
		$logged = is_user_logged_in();
		$u      = $logged ? wp_get_current_user() : null;
		$team   = $logged && ! DZNA_Account::can_self_delete( $u->ID );
		$url    = home_url( '/' . self::SLUG . '/' );
		$font   = DZNA_URL . 'assets/fonts/anton-latin-400.woff2';
		$h      = function ( $s ) { return esc_html( $s ); };
		?><!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Supprimer mon compte – TCG DropZone</title>
<style>
@font-face { font-family: 'DZ Anton'; src: url('<?php echo esc_url( $font ); ?>') format('woff2'); font-display: swap; }
:root { color-scheme: dark; --red: #ff2d46; --line: rgba(255,255,255,.1); --muted: #a3a3ad; }
* { box-sizing: border-box; }
body { margin: 0; background: #050505; color: #ececf1; font: 16px/1.55 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; }
body::before { content: ''; position: fixed; inset: 0; pointer-events: none; background: radial-gradient(60% 40% at 50% 0%, rgba(255,45,70,.16), transparent 70%); }
.wrap { position: relative; max-width: 680px; margin: 0 auto; padding: 28px 20px 56px; }
.brand { display: inline-block; color: var(--red); font: 700 12px/1 -apple-system, sans-serif; letter-spacing: .18em; text-transform: uppercase; text-decoration: none; }
h1 { margin: 10px 0 8px; font: 400 clamp(32px, 8vw, 44px)/1.05 'DZ Anton', Impact, sans-serif; letter-spacing: .01em; text-transform: uppercase; }
.lead { margin: 0 0 22px; color: #cfcfd6; }
h2 { margin: 0 0 10px; font-size: 17px; }
.card { margin: 0 0 14px; padding: 18px; border: 1px solid var(--line); border-radius: 16px; background: #0e0e12; }
.card p { margin: 0 0 10px; }
.card p:last-child { margin-bottom: 0; }
.num { display: inline-grid; place-items: center; width: 24px; height: 24px; margin-right: 8px; border-radius: 50%; background: var(--red); color: #fff; font-size: 13px; font-weight: 700; vertical-align: 1px; }
ul { margin: 0; padding-left: 20px; }
li { margin: 0 0 6px; }
.muted { color: var(--muted); font-size: 14px; }
a { color: #ff6b7d; }
label { display: block; margin: 0 0 6px; font-size: 14px; font-weight: 600; }
input[type=password], input[type=text] { width: 100%; height: 48px; padding: 0 14px; border: 1px solid rgba(255,255,255,.14); border-radius: 12px; background: #050505; color: #fff; font-size: 16px; }
.check { display: flex; gap: 10px; align-items: flex-start; margin: 14px 0; font-weight: 400; }
.check input { width: 20px; height: 20px; margin: 2px 0 0; accent-color: var(--red); flex: none; }
.btn { display: inline-flex; align-items: center; justify-content: center; width: 100%; min-height: 50px; padding: 0 18px; border: 0; border-radius: 12px; background: var(--red); color: #fff; font: 700 16px/1 -apple-system, sans-serif; text-decoration: none; cursor: pointer; }
.btn.ghost { background: transparent; border: 1px solid rgba(255,255,255,.2); }
.err { margin: 0 0 12px; padding: 10px 12px; border-radius: 10px; background: rgba(255,45,70,.12); color: #ffb3bd; font-size: 14px; }
.ok { border-color: rgba(52,211,153,.35); }
.login p { margin: 0 0 12px; }
.login .login-remember { display: none; }
.login input[type=submit] { width: 100%; min-height: 50px; border: 0; border-radius: 12px; background: var(--red); color: #fff; font-weight: 700; font-size: 16px; cursor: pointer; }
footer { margin-top: 26px; color: var(--muted); font-size: 13px; }
</style>
</head>
<body>
<main class="wrap">
	<a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>">TCG DropZone</a>
	<h1>Supprimer mon compte</h1>
	<p class="lead">Cette page concerne l'application <strong>TCG DropZone</strong> et le site tcgdropzone.fr, édités par <strong>CNE Distrib</strong>. Ton compte est le même dans l'appli et sur le site : le supprimer efface aussi ton accès à l'appli.</p>

<?php if ( 'done' === $state ) : ?>
	<section class="card ok">
		<h2>C'est fait : ton compte est supprimé.</h2>
		<p>Ton compte TCG DropZone et les données listées plus bas sont effacés. Si l'appli est installée sur ton téléphone, tu peux la désinstaller.</p>
		<p><a class="btn ghost" href="<?php echo esc_url( home_url( '/' ) ); ?>">Retour à l'accueil</a></p>
	</section>
<?php else : ?>
	<section class="card">
		<h2><span class="num">1</span>Depuis l'appli</h2>
		<p>Ouvre l'appli TCG DropZone, touche ton avatar pour aller dans <strong>Profil</strong>, puis <strong>Supprimer mon compte</strong> (sous « Se déconnecter »). Ton mot de passe t'est demandé pour confirmer.</p>
	</section>

	<section class="card" id="ici">
		<h2><span class="num">2</span>Ici, directement</h2>
		<?php if ( $error ) : ?><p class="err"><?php echo $h( $error ); ?></p><?php endif; ?>
		<?php if ( $logged && $team ) : ?>
			<p>Tu es connecté avec un compte de l'équipe TCG DropZone : il ne peut pas être supprimé depuis cette page.</p>
		<?php elseif ( $logged ) : ?>
			<p>Tu es connecté en tant que <strong><?php echo $h( $u->user_login ); ?></strong>. La suppression est immédiate et définitive.</p>
			<form method="post" action="<?php echo esc_url( $url ); ?>#ici" autocomplete="off">
				<input type="hidden" name="dzna_del" value="1">
				<input type="hidden" name="_dzna" value="<?php echo esc_attr( wp_create_nonce( 'dzna_del_page' ) ); ?>">
				<label for="dzna_pwd">Ton mot de passe</label>
				<input type="password" id="dzna_pwd" name="dzna_pwd" required autocomplete="current-password">
				<label class="check"><input type="checkbox" name="dzna_ok" value="1" required> Je comprends que mon compte, mes DropCoins, mon niveau et mes boosters digitaux seront perdus définitivement.</label>
				<button type="submit" class="btn">Supprimer définitivement mon compte</button>
			</form>
		<?php else : ?>
			<p>Connecte-toi avec ton compte : tu reviendras sur cette page pour confirmer la suppression.</p>
			<div class="login">
			<?php
			wp_login_form(
				array(
					'redirect'       => $url . '#ici',
					'label_username' => 'E-mail ou pseudo',
					'label_password' => 'Mot de passe',
					'label_log_in'   => 'Me connecter',
					'remember'       => false,
				)
			);
			?>
			</div>
			<p class="muted"><a href="<?php echo esc_url( wp_lostpassword_url( $url ) ); ?>">Mot de passe oublié ?</a></p>
		<?php endif; ?>
	</section>

	<section class="card">
		<h2><span class="num">3</span>Par e-mail</h2>
		<p>Tu n'as plus accès à ton compte ? Écris à <a href="mailto:contact@tcgdropzone.fr?subject=Suppression%20de%20compte">contact@tcgdropzone.fr</a> avec l'objet « Suppression de compte », depuis l'adresse e-mail de ton compte. On supprime ton compte et on te répond dans un délai d'un mois au plus.</p>
	</section>
<?php endif; ?>

	<section class="card">
		<h2>Ce qui est supprimé</h2>
		<ul>
			<li>Ton compte et ton profil : prénom, nom, pseudo, e-mail, téléphone, mot de passe, date de naissance, photo et préférences.</li>
			<li>Ton QR code personnel, ton niveau, ton XP, ton solde de DropCoins et tes boosters digitaux.</li>
			<li>Ta carte liée et l'historique de tes achats en borne rattachés à ton compte.</li>
			<li>Les téléphones enregistrés pour recevoir les notifications de l'appli.</li>
		</ul>
	</section>

	<section class="card">
		<h2>Ce qui est conservé, et combien de temps</h2>
		<ul>
			<li>Les données comptables des ventes : 10 ans, sous une forme limitée, car la loi nous y oblige.</li>
			<li>Si tu as participé à une Tombola ou à un Ticket d'Or : les données de l'opération pendant sa durée, puis 1 an pour traiter les réclamations (dont l'adresse d'envoi d'un lot gagné).</li>
			<li>Tes échanges avec le support : 3 ans après la clôture de ta demande.</li>
			<li>Les journaux techniques de sécurité : 1 an.</li>
		</ul>
		<p class="muted" style="margin-top:10px">Newsletter ou SMS : pour ne plus en recevoir, utilise aussi le lien de désinscription présent dans chaque e-mail ou réponds « STOP » à un SMS.</p>
	</section>

	<footer>
		Plus de détails : <a href="<?php echo esc_url( home_url( '/politique-de-confidentialite/' ) ); ?>">politique de confidentialité</a>.<br>
		CNE Distrib, SAS — RCS Nîmes 104 623 269 — 7 bis rue Mistral, 30190 Castelnau-Valence.
	</footer>
</main>
</body>
</html>
		<?php
	}
}

DZNA_Delete_Page::init();
