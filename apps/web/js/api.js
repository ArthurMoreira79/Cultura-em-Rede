/* =========================================================
   Cultura em Rede — Cliente HTTP para a API REST (apps/api)
   ========================================================= */

window.CulturaAPI = (function () {
  'use strict';

  const TOKEN_KEY = 'cultura_rede_token';
  const API_BASE = window.CULTURA_API_BASE || '/api';

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch (_e) {
      return null;
    }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (_e) {}
  }

  async function request(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token) {
      headers.Authorization = 'Bearer ' + token;
    }

    const res = await fetch(API_BASE + path, Object.assign({}, options, { headers }));
    let body = null;
    try {
      body = await res.json();
    } catch (_e) {
      body = null;
    }

    if (!res.ok) {
      const err = new Error((body && body.error) || 'Erro de comunicação com o servidor.');
      err.status = res.status;
      throw err;
    }
    return body;
  }

  return {
    getToken,
    setToken,

    async fetchBootstrap() {
      const [profilesRes, postsRes] = await Promise.all([
        request('/profiles'),
        request('/posts')
      ]);

      let me = null;
      if (getToken()) {
        try {
          const meRes = await request('/auth/me');
          me = meRes.user || null;
        } catch (_e) {
          setToken(null);
        }
      }

      return {
        usuarios: profilesRes.profiles || [],
        posts: postsRes.posts || [],
        sessao: me ? me.id : null,
        me
      };
    },

    async login(email, senha) {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha })
      });
      if (data.token) setToken(data.token);
      return data;
    },

    async register(payload) {
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (data.token) setToken(data.token);
      return data;
    },

    async logout() {
      try {
        await request('/auth/logout', { method: 'POST' });
      } catch (_e) {}
      setToken(null);
    },

    async updateProfile(payload) {
      return request('/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
    },

    async createPost(payload) {
      return request('/posts', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },

    async updatePost(id, payload) {
      return request('/posts/' + encodeURIComponent(id), {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
    },

    async deletePost(id) {
      return request('/posts/' + encodeURIComponent(id), {
        method: 'DELETE'
      });
    },

    async toggleLike(id) {
      return request('/posts/' + encodeURIComponent(id) + '/like', {
        method: 'POST'
      });
    },

    async addComment(id, texto) {
      return request('/posts/' + encodeURIComponent(id) + '/comments', {
        method: 'POST',
        body: JSON.stringify({ texto })
      });
    },

    async uploadImage(dataUrl, folder) {
      return request('/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, folder })
      });
    }
  };
})();
