import crypto from 'node:crypto';
import { Router } from 'express';
import { getUserClient, STORAGE_BUCKET } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const dataUrl = String(req.body?.dataUrl || '');
    const folder = req.body?.folder === 'avatars' ? 'avatars' : 'obras';

    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
    if (!match) {
      return res.status(400).json({ error: 'Formato de imagem inválido. Envie PNG, JPG ou WebP.' });
    }

    const mimeType = match[1].toLowerCase();
    const ext = MIME_TO_EXT[mimeType];
    if (!ext) {
      return res.status(400).json({ error: 'Tipo de imagem não suportado. Use JPG, PNG, WebP ou GIF.' });
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Imagem muito grande. O limite máximo é 5 MB.' });
    }

    const filePath = `${folder}/${req.user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const userClient = getUserClient(req.accessToken);

    const { error: uploadErr } = await userClient.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: false
      });

    if (uploadErr) {
      return res.status(400).json({ error: 'Falha no upload para o Storage: ' + uploadErr.message });
    }

    const { data: pub } = userClient.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    return res.status(201).json({ url: pub.publicUrl, path: filePath });
  } catch (err) {
    return next(err);
  }
});

export default router;
