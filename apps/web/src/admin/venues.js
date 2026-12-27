// O venues-service não tem uma rota que lista os locais: os dois são fixos, com estes ids
export const venues = [
  { id: '01a25bc5-291f-7009-9b98-c68b2082fc73', name: 'Allianz Parque' },
  { id: '01a25bc5-291f-7bb8-9df5-810e567863b5', name: 'Vibra São Paulo' },
]

// Os setores do layout, iguais nos dois locais. O preço só vale com o mesmo nome.
export const sectorNames = [
  'Pista Premium', 'Camarote', 'Cadeira Inferior Leste', 'Cadeira Inferior Oeste',
  'Cadeira Superior Leste', 'Cadeira Superior Oeste', 'Arquibancada Norte', 'Arquibancada Sul',
]
