export function formatProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    oficio: row.oficio || '',
    cidade: row.cidade || 'São Luís, MA',
    cor: row.cor || '#2F4A6B',
    avatar: row.avatar_url || null,
    sobre: {
      historia: row.sobre?.historia || '',
      inspiracoes: row.sobre?.inspiracoes || '',
      tecnicas: row.sobre?.tecnicas || ''
    },
    contato: {
      instagram: row.contato?.instagram || '',
      whatsapp: row.contato?.whatsapp || ''
    },
    criadoEm: row.created_at ? new Date(row.created_at).getTime() : Date.now()
  };
}

export function formatComment(row) {
  return {
    id: row.id,
    autorId: row.autor_id,
    texto: row.texto,
    criadoEm: row.created_at ? new Date(row.created_at).getTime() : Date.now()
  };
}

export function formatPost(row, likesRows = [], commentsRows = []) {
  return {
    id: row.id,
    autorId: row.autor_id,
    titulo: row.titulo,
    descricao: row.descricao,
    tecnica: row.tecnica,
    imagem: row.imagem_url || null,
    arte: row.arte || { tipo: 'ceramica', cores: ['#F3E3CF', '#2F4A6B', '#B5532F'] },
    criadoEm: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    editadoEm: row.updated_at ? new Date(row.updated_at).getTime() : undefined,
    curtidas: likesRows.map(l => l.user_id),
    comentarios: commentsRows
      .slice()
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map(formatComment)
  };
}
