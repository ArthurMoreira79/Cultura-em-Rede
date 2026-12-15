import { createApp } from './app.js';
import { supabaseConfigReady } from './lib/supabase.js';

const port = Number(process.env.PORT || 3001);
const app = createApp();

app.listen(port, () => {
  console.log(`[Cultura em Rede] Servidor rodando em http://localhost:${port}`);
  if (!supabaseConfigReady()) {
    console.warn('[Cultura em Rede] ATENÇÃO: SUPABASE_URL e SUPABASE_ANON_KEY não configurados no .env.');
  }
});
