import { Router } from 'express';
import { getAdminClient, getAnonClient, getUserClient } from '../lib/supabase.js';
import { formatProfile } from '../lib/formatters.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const CORES_AVATAR = ['#2F4A6B', '#B5532F', '#5B7553', '#9A6B1F', '#7A3E5C', '#3D6B6B'];

router.post('/register', async (req, res, next) => {
  try {
    const nome = String(req.body?.nome || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const oficio = String(req.body?.oficio || '').trim();
    const senha = String(req.body?.senha || '');
    const cidade = String(req.body?.cidade || 'São Luís, MA').trim() || 'São Luís, MA';
    const instagram = String(req.body?.instagram || '').trim();
    const whatsapp = String(req.body?.whatsapp || '').trim();

    if (!nome || !email || !oficio || !senha) {
      return res.status(400).json({ error: 'Preencha nome, ofício, e-mail e senha.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Digite um e-mail válido.' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ error: 'A senha precisa ter pelo menos 6 caracteres.' });
    }

    const anon = getAnonClient();
    const admin = getAdminClient();

    let userId;
    let session = null;

    if (admin) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: senha,
        email_confirm: true,
        user_metadata: { nome }
      });

      if (createErr) {
        const msg = createErr.message?.toLowerCase() || '';
        if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
          return res.status(409).json({ error: 'Já existe uma conta com este e-mail.' });
        }
        return res.status(400).json({ error: createErr.message });
      }
      userId = created.user.id;
    } else {
      const { data: signedUp, error: signUpErr } = await anon.auth.signUp({
        email,
        password: senha,
        options: { data: { nome } }
      });

      if (signUpErr) {
        const msg = signUpErr.message?.toLowerCase() || '';
        if (msg.includes('already') || msg.includes('registered')) {
          return res.status(409).json({ error: 'Já existe uma conta com este e-mail.' });
        }
        return res.status(400).json({ error: signUpErr.message });
      }
      if (!signedUp.user) {
        return res.status(400).json({ error: 'Não foi possível criar a conta.' });
      }
      userId = signedUp.user.id;
      session = signedUp.session;
    }

    if (!session) {
      const { data: loginData, error: loginErr } = await anon.auth.signInWithPassword({
        email,
        password: senha
      });
      if (loginErr || !loginData?.session) {
        return res.status(201).json({
          requiresEmailConfirmation: true,
          message: 'Conta criada! Confirme seu e-mail para entrar.'
        });
      }
      session = loginData.session;
    }

    const cor = CORES_AVATAR[Math.floor(Math.random() * CORES_AVATAR.length)];
    const dbClient = admin || getUserClient(session.access_token);

    const { data: profile, error: profileErr } = await dbClient
      .from('profiles')
      .upsert(
        {
          id: userId,
          nome,
          email,
          oficio,
          cidade,
          cor,
          avatar_url: null,
          sobre: { historia: '', inspiracoes: '', tecnicas: '' },
          contato: { instagram, whatsapp }
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (profileErr) {
      return res.status(500).json({ error: 'Erro ao salvar perfil do artesão: ' + profileErr.message });
    }

    return res.status(201).json({
      token: session.access_token,
      refreshToken: session.refresh_token,
      user: formatProfile(profile)
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const senha = String(req.body?.senha || '');

    if (!email || !senha) {
      return res.status(400).json({ error: 'Preencha seu e-mail e senha.' });
    }

    const anon = getAnonClient();
    const { data, error } = await anon.auth.signInWithPassword({ email, password: senha });
    if (error || !data?.session || !data?.user) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    const userClient = getUserClient(data.session.access_token);
    let { data: profile } = await userClient
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (!profile) {
      const { data: created } = await userClient
        .from('profiles')
        .insert({
          id: data.user.id,
          nome: data.user.user_metadata?.nome || email.split('@')[0],
          email,
          oficio: 'Artesão de São Luís',
          cidade: 'São Luís, MA'
        })
        .select()
        .single();
      profile = created;
    }

    return res.json({
      token: data.session.access_token,
      refreshToken: data.session.refresh_token,
      user: formatProfile(profile)
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const userClient = getUserClient(req.accessToken);
    const { data: profile, error } = await userClient
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      return res.status(404).json({ error: 'Perfil não encontrado.' });
    }

    return res.json({ user: formatProfile(profile) });
  } catch (err) {
    return next(err);
  }
});

export default router;
