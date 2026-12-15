import { Router } from 'express';
import { getAnonClient, getUserClient } from '../lib/supabase.js';
import { formatProfile } from '../lib/formatters.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const supabase = getAnonClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ profiles: (data || []).map(formatProfile) });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const supabase = getAnonClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Artesão não encontrado.' });

    return res.json({ user: formatProfile(data) });
  } catch (err) {
    return next(err);
  }
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const nome = String(req.body?.nome || '').trim();
    if (!nome) {
      return res.status(400).json({ error: 'O nome não pode ficar em branco.' });
    }

    const updates = {
      nome,
      oficio: String(req.body?.oficio || '').trim(),
      cidade: String(req.body?.cidade || '').trim() || 'São Luís, MA',
      sobre: {
        historia: String(req.body?.sobre?.historia || '').trim(),
        inspiracoes: String(req.body?.sobre?.inspiracoes || '').trim(),
        tecnicas: String(req.body?.sobre?.tecnicas || '').trim()
      },
      contato: {
        instagram: String(req.body?.contato?.instagram || '').trim(),
        whatsapp: String(req.body?.contato?.whatsapp || '').trim()
      }
    };

    if (req.body?.avatar !== undefined) {
      updates.avatar_url = req.body.avatar || null;
    }

    const userClient = getUserClient(req.accessToken);
    const { data, error } = await userClient
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    return res.json({ user: formatProfile(data) });
  } catch (err) {
    return next(err);
  }
});

export default router;
