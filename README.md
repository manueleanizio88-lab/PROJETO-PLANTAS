# Alma de Planta 🌿

Loja virtual de plantas construída com **Node.js + Express + Handlebars**, com foco em experiência de navegação simples: catálogo, busca, filtros por categoria, paginação, página de produto e carrinho com finalização de compra.

---

## 1) Ideia e objetivo do projeto

O projeto simula um e-commerce de plantas ornamentais chamado **Alma de Planta**.

### Objetivo principal
- Oferecer uma experiência de compra clara e rápida para catálogo de plantas.
- Demonstrar um fluxo completo de loja em aplicação server-side render:
  - listagem de produtos,
  - busca e filtro,
  - visualização de detalhes,
  - carrinho com atualização/remoção,
  - finalização de compra.

### Objetivo técnico
- Praticar arquitetura MVC simplificada (rotas + dados + views).
- Trabalhar com sessão (`express-session`) para estado do carrinho.
- Organizar front-end com Handlebars e CSS customizado responsivo.

---

## 2) Funcionalidades implementadas

- **Catálogo de plantas** com cards de produto.
- **Busca por nome** via query string (`?busca=`).
- **Filtro por categoria** (`Interior`, `Sol-pleno`, `Exterior`, `Flores`).
- **Paginação** do catálogo (8 itens por página).
- **Página de detalhes** com preço, estoque e descrição.
- **Carrinho em sessão**:
  - adicionar com quantidade,
  - atualizar quantidade,
  - remover item,
  - subtotal por item e subtotal geral,
  - finalizar compra (limpa sessão e mostra mensagem de sucesso).
- **Login com Google** usando OAuth 2.0 (Passport) e o botão oficial "Sign in with Google" (Google Identity Services).
- **Contador de itens no header** disponível globalmente.
- **Página 404 personalizada** para rotas inexistentes.
- **Layout responsivo** com sidebar, header de busca e rodapé institucional.

---

## 3) Stack e dependências

### Backend
- **Node.js**
- **Express 5**
- **express-session**
- **dotenv**
- **Passport + passport-google-oauth20 + google-auth-library**

### Template engine
- **express-handlebars**

### Front-end
- **HTML (Handlebars)**
- **CSS customizado**
- **Bootstrap Icons (CDN)**
- **Google Fonts (Montserrat)**

---

## 4) Arquitetura do projeto

```text
.
├─ app.js                    # configuração do Express (exporta o app)
├─ index.js                  # bootstrap local (app.listen)
├─ vercel.json               # configuração de rotas para deploy na Vercel
├─ api/
│  └─ index.js               # entrypoint serverless da Vercel
├─ package.json              # metadados, scripts e dependências
├─ data/
│  └─ plantas.js             # base de dados estática (array de plantas)
├─ routes/
│  └─ index.js               # rotas de catálogo, produto e carrinho
├─ public/
│  └─ css/
│     └─ style.css           # estilos globais e responsividade
└─ views/
   ├─ home.handlebars        # página inicial com listagem e paginação
   ├─ detalhe.handlebars     # página de detalhe do produto
   ├─ carrinho.handlebars    # página de carrinho
   ├─ 404.handlebars         # página de erro 404
   └─ layouts/
      ├─ main.handlebars     # layout principal da aplicação
      └─ recipe-details.handlebars # layout alternativo/legado (não usado nas rotas atuais)
```

---

## 5) Rotas da aplicação

### Catálogo e produto
- `GET /`
  - Lista produtos com suporte a:
  - `?categoria=...`
  - `?busca=...`
  - `?page=...`
- `GET /produto/:id`
  - Exibe detalhes de uma planta.

### Carrinho
- `GET /carrinho`
  - Exibe itens do carrinho, subtotais e status de finalização.
- `POST /carrinho/adicionar/:id`
  - Adiciona item ao carrinho (aceita `qtd` no corpo do formulário).
- `POST /carrinho/atualizar/:id`
  - Atualiza quantidade de item (remove se quantidade inválida ou <= 0).
- `POST /carrinho/remover/:id`
  - Remove item do carrinho.
- `POST /carrinho/finalizar`
  - Limpa carrinho e redireciona com confirmação.

### Erros
- Middleware global para `404` em rotas não encontradas.

---

## 6) Fluxo do carrinho (regra de negócio)

O carrinho é armazenado em sessão no formato:

```js
req.session.carrinho = {
  [idDaPlanta]: quantidade,
  ...
}
```

No carregamento de `/carrinho`, cada item é enriquecido com:
- dados da planta,
- preço unitário numérico,
- subtotal por item,
- subtotal geral do carrinho.

Também existe um middleware global que calcula a soma de itens e injeta em `res.locals.cartCount` para exibir no header.

---

## 7) Como executar localmente

### Pré-requisitos
- Node.js 18+ (recomendado)
- npm

### Passos
```bash
npm install
npm start
```

Aplicação disponível em:
- `http://localhost:3000`

---

## 8) Variáveis de ambiente

Arquivo `.env` esperado:

```env
PORT=3000
SESSION_SECRET=sua_chave_secreta_aqui
GOOGLE_CLIENT_ID=seu_client_id
GOOGLE_CLIENT_SECRET=seu_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

> Observação: se `SESSION_SECRET` não for informado, a aplicação usa um valor padrão definido no código.
> Na Vercel, configure as variáveis no painel do projeto e atualize `GOOGLE_CALLBACK_URL` para `https://SEU_DOMINIO/auth/google/callback`.

---

## 9) Scripts disponíveis

- `npm start` → inicia o servidor (`node index.js`)
- `npm test` → script placeholder (ainda não há suíte de testes)

---

## 10) Pontos de UX/UI já contemplados

- Sidebar de navegação por categoria.
- Header com busca e atalho para carrinho.
- Cards consistentes no catálogo.
- Feedback visual de estoque e finalização da compra.
- Botões de ação claros no carrinho.
- Responsividade para tablet e mobile.

---

## 11) Melhorias futuras sugeridas

- Persistência em banco de dados (ex.: PostgreSQL/MongoDB).
- Autenticação de usuários e histórico de pedidos.
- Cálculo de frete e cupons.
- Testes automatizados (unitários e integração).
- Painel administrativo para gestão de produtos/estoque.
- Internacionalização e acessibilidade avançada.

---

## 12) Status do projeto

Projeto funcional para estudo e portfólio, com fluxo principal de e-commerce implementado em renderização server-side.

---

## 13) Deploy na Vercel (via GitHub)

1. Suba este projeto na **raiz do repositório** no GitHub.
2. No painel da Vercel, clique em **Add New Project** e importe o repositório.
3. Framework preset: **Other** (Node.js/Express).
4. Build/Output: deixe padrão (não precisa comando customizado).
5. Configure as variáveis de ambiente:
  - `SESSION_SECRET`
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - `GOOGLE_CALLBACK_URL` (URL pública da Vercel + `/auth/google/callback`)
6. Faça o deploy.

Pronto: as requisições são roteadas para `api/index.js` na Vercel e, localmente, o projeto continua com `npm start`.
