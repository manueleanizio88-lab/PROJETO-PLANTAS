require('dotenv').config();
const express = require('express');
const { engine } = require('express-handlebars');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { OAuth2Client } = require('google-auth-library');
const path = require('path');
const rotas = require('./routes/index');

const app = express();

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const googleAuthEnabled = Boolean(googleClientId && googleClientSecret);
const oauthClient = googleAuthEnabled ? new OAuth2Client(googleClientId) : null;

if (googleAuthEnabled) {
    const callbackURL = process.env.GOOGLE_CALLBACK_URL
        || (process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}/auth/google/callback`
            : 'http://localhost:3000/auth/google/callback');

    passport.use(new GoogleStrategy({
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL
    }, (accessToken, refreshToken, profile, done) => {
        const simplifiedProfile = {
            id: profile.id,
            displayName: profile.displayName,
            email: profile.emails && profile.emails[0] ? profile.emails[0].value : null,
            photo: profile.photos && profile.photos[0] ? profile.photos[0].value : null
        };
        return done(null, simplifiedProfile);
    }));
} else {
    console.warn('Login com Google desabilitado: defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET.');
}

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: process.env.SESSION_SECRET || 'alma-de-planta-secret',
    resave: false,
    saveUninitialized: true
}));

app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
    if (!req.user && req.session.identityUser) {
        req.user = req.session.identityUser;
    }
    const carrinho = req.session.carrinho || {};
    const totalItens = Object.values(carrinho).reduce((acc, qtd) => acc + qtd, 0);
    res.locals.cartCount = totalItens;
    res.locals.currentUser = req.user || null;
    res.locals.authEnabled = googleAuthEnabled;
    res.locals.googleClientId = googleAuthEnabled ? googleClientId : null;
    next();
});

app.engine('handlebars', engine({
    helpers: {
        for: function (from, to, incr, block) {
            let accum = '';
            for (let i = from; i <= to; i += incr) {
                accum += block.fn(i);
            }
            return accum;
        },
        ifEquals: function (arg1, arg2, options) {
            return (arg1 == arg2) ? options.fn(this) : options.inverse(this);
        }
    }
}));
app.set('view engine', 'handlebars');

app.use(express.static(path.join(__dirname, 'public')));

const ensureGoogleEnabled = (req, res, next) => {
    if (!googleAuthEnabled) {
        return res.status(503).send('Login com Google desabilitado.');
    }
    return next();
};

app.get('/auth/google', ensureGoogleEnabled, passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account'
}));

app.get('/auth/google/callback', ensureGoogleEnabled, passport.authenticate('google', {
    failureRedirect: '/?login=failed'
}), (req, res) => {
    res.redirect('/');
});

app.post('/auth/google/identity', ensureGoogleEnabled, express.json(), async (req, res, next) => {
    try {
        const credential = req.body && req.body.credential;
        if (!credential || !oauthClient) {
            return res.status(400).json({ error: 'Credencial inválida.' });
        }

        const ticket = await oauthClient.verifyIdToken({
            idToken: credential,
            audience: googleClientId
        });

        const payload = ticket.getPayload();
        if (!payload) {
            return res.status(401).json({ error: 'Não foi possível validar o token.' });
        }

        const userProfile = {
            id: payload.sub,
            displayName: payload.name || payload.email,
            email: payload.email,
            photo: payload.picture || null
        };

        req.session.identityUser = userProfile;

        req.login(userProfile, (err) => {
            if (err) {
                return next(err);
            }
            return res.json({ success: true });
        });
    } catch (error) {
        console.error('Erro ao validar token do Google Identity Services:', error.message);
        return res.status(401).json({ error: 'Falha ao autenticar com Google.' });
    }
});

app.post('/logout', (req, res, next) => {
    req.session.identityUser = null;
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        res.redirect('/');
    });
});

app.use('/', rotas);

app.use((req, res) => {
    res.status(404).render('404', { mensagem: 'Ops! Essa página fugiu do jardim.' });
});

module.exports = app;