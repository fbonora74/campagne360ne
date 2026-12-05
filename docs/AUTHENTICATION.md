# Authentification par lien électronique

## Utilisation locale

```powershell
npm.cmd run supabase:start
npm.cmd run supabase:migrate
npm.cmd run dev:supabase
```

Ouvrir http://127.0.0.1:3000/connexion. Le lanceur récupère les clés locales via la CLI et transmet la clé d’administration Auth uniquement au processus serveur. Utiliser uniquement des adresses fictives en `.invalid`. Les liens sont distribués par l’API de Mailpit sur http://127.0.0.1:54324. La réponse du formulaire de connexion reste identique qu’un compte actif existe ou non.

La vérification du lien et la session reposent sur Supabase Auth et `@supabase/ssr`. Le lien transporte le jeton dans le fragment. La page retire ce fragment de l’adresse du navigateur dès son chargement. Le bouton Continuer soumet le jeton au serveur, où `verifyOtp` le consomme. Les identifiants sont vérifiés par le serveur Auth, puis le compte et ses droits sont lus en base. Les redirections restent sur les routes de l’application.

Les cookies de session sont `HttpOnly` et `SameSite=Lax`, avec `Secure` quand l’origine est HTTPS. Le proxy Next.js renouvelle les sessions via le client SSR officiel lorsque le jeton arrive à expiration. Une session révoquée ou impossible à renouveler provoque un retour à Connexion avec un message d’expiration. La déconnexion ferme la session courante et efface les cookies de cette session.

Les clés et jetons restent côté serveur ou dans les cookies et les fragments prévus à cet effet. Les accès privés sont rendus à la demande avec `Cache-Control: private, no-store`. Le service worker renvoie uniquement sa réponse publique de secours hors connexion. La pile locale désactive la journalisation conteneur GoTrue et la persistance de son audit Auth. Les messages Mailpit contiennent les liens de test et doivent rester dans l’environnement local.

## Variables et prérequis SMTP futurs

`APP_AUTH_ORIGIN` est l’origine utilisée pour les liens et la sécurité des cookies. `SUPABASE_AUTH_ADMIN_KEY` est réservé au serveur, hors Git. `AUTH_MAILPIT_URL` définit le transport local et est contrôlé pour rester sur la boucle locale. Le mode démonstration conserve ses parcours indépendants.

Avant production, remplacer ce transport local par un fournisseur SMTP autorisé. Vérifier l’authentification du domaine, la délivrabilité, les listes de redirection exactes, la résidence des données, la rétention et l’absence de journalisation des corps de messages et des jetons. Imposer HTTPS et appliquer l’exigence MFA pour les administrateurs. Fixer la stratégie de quotas par origine à partir de métadonnées fiables du frontal. [Intégration SSR officielle](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
