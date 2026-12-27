# Treino

App pessoal de musculação e corrida (PWA). Sem servidor: os registros ficam no celular.

- `dados.js`: exercícios, cargas iniciais e etapas da corrida
- `figuras.js`: animações
- `app.js`: telas, progressão e backup
- `sw.js`: uso sem internet. Aumente a versão a cada mudança.

## Ao atualizar

- Aumente `V` em `sw.js`; sem isso os celulares continuam na versão antiga.
- Não mude nem apague os códigos dos exercícios em `dados.js` (`leg`, `sup`...): o histórico e os backups dependem deles. Para tirar um exercício da rotina, remova só da lista `TR`.
- Não mude as chaves `treino1*` do `localStorage`.
