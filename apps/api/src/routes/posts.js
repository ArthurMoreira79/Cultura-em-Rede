import { Router } from 'express';
import { getAnonClient, getUserClient } from '../lib/supabase.js';
import { formatComment, formatPost } from '../lib/formatters.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const POST_SELECT = '*, likes(user_id), comments(id, autor_id, texto, created_at)';

router.get('/', async (req, res, next) => {
  try {
    const supabase = getAnonClient();
    let query = supabase
      .from('posts')
      .select(POST_SELECT)
      .order('created_at', { ascending: false });

    if (req.query.tecnica && req.query.tecnica !== 'Todas') {
      query = query.eq('tecnica', String(req.query.tecnica));
    }
    if (req.query.autorId) {
      query = query.eq('autor_id', String(req.query.autorId));
    }

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });

    let posts = (data || []).map(row => formatPost(row, row.likes || [], row.comments || []));

    if (req.query.q) {
      const q = String(req.query.q).trim().toLowerCase();
      if (q) {
        posts = posts.filter(
          p =>
            p.titulo.toLowerCase().includes(q) ||
            p.descricao.toLowerCase().includes(q) ||
            p.tecnica.toLowerCase().includes(q)
        );
      }
    }

    return res.json({ posts });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const supabase = getAnonClient();
    const { data, error } = await supabase
      .from('posts')
      .select(POST_SELECT)
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Obra não encontrada.' });

    return res.json({ post: formatPost(data, data.likes || [], data.comments || []) });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const titulo = String(req.body?.titulo || '').trim();
    const tecnica = String(req.body?.tecnica || '').trim();
    const descricao = String(req.body?.descricao || '').trim();
    const imagem = req.body?.imagem || null;
    const arte = req.body?.arte || { tipo: 'ceramica', cores: ['#F3E3CF', '#2F4A6B', '#B5532F'] };

    if (!titulo || !tecnica || !descricao) {
      return res.status(400).json({ error: 'Preencha título, técnica e descrição da obra.' });
    }

    const userClient = getUserClient(req.accessToken);
    const { data, error } = await userClient
      .from('posts')
      .insert({
        autor_id: req.user.id,
        titulo,
        tecnica,
        descricao,
        imagem_url: imagem,
        arte
      })
      .select(POST_SELECT)
      .single();

    if (error) return res.status(400).json({ error: error.message });

    return res.status(201).json({
      post: formatPost(data, data.likes || [], data.comments || [])
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const titulo = String(req.body?.titulo || '').trim();
    const tecnica = String(req.body?.tecnica || '').trim();
    const descricao = String(req.body?.descricao || '').trim();

    if (!titulo || !tecnica || !descricao) {
      return res.status(400).json({ error: 'Preencha título, técnica e descrição da obra.' });
    }

    const updates = { titulo, tecnica, descricao };
    if (req.body?.imagem !== undefined) {
      updates.imagem_url = req.body.imagem || null;
    }
    if (req.body?.arte) {
      updates.arte = req.body.arte;
    }

    const userClient = getUserClient(req.accessToken);
    const { data, error } = await userClient
      .from('posts')
      .update(updates)
      .eq('id', req.params.id)
      .eq('autor_id', req.user.id)
      .select(POST_SELECT)
      .maybeSingle();

    if (error) return res.status(400).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Obra não encontrada ou sem permissão.' });

    return res.json({
      post: formatPost(data, data.likes || [], data.comments || [])
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const userClient = getUserClient(req.accessToken);
    const { data, error } = await userClient
      .from('posts')
      .delete()
      .eq('id', req.params.id)
      .eq('autor_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) return res.status(400).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Obra não encontrada ou sem permissão.' });

    return res.json({ ok: true, id: data.id });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/like', requireAuth, async (req, res, next) => {
  try {
    const userClient = getUserClient(req.accessToken);
    const postId = req.params.id;
    const userId = req.user.id;

    const { data: existing, error: checkErr } = await userClient
      .from('likes')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .maybeSingle();

    if (checkErr) return res.status(400).json({ error: checkErr.message });

    let liked = false;
    if (existing) {
      const { error: delErr } = await userClient
        .from('likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId);
      if (delErr) return res.status(400).json({ error: delErr.message });
      liked = false;
    } else {
      const { error: insErr } = await userClient
        .from('likes')
        .insert({ post_id: postId, user_id: userId });
      if (insErr) return res.status(400).json({ error: insErr.message });
      liked = true;
    }

    const { data: allLikes } = await userClient
      .from('likes')
      .select('user_id')
      .eq('post_id', postId);

    return res.json({
      liked,
      curtidas: (allLikes || []).map(l => l.user_id)
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const texto = String(req.body?.texto || '').trim();
    if (!texto) {
      return res.status(400).json({ error: 'Escreva um comentário antes de enviar.' });
    }

    const userClient = getUserClient(req.accessToken);
    const { data, error } = await userClient
      .from('comments')
      .insert({
        post_id: req.params.id,
        autor_id: req.user.id,
        texto
      })
      .select('*')
      .single();

    if (error) return res.status(400).json({ error: error.message });

    return res.status(201).json({ comment: formatComment(data) });
  } catch (err) {
    return next(err);
  }
});

export default router;
