const express = require('express');
const router = express.Router();
const plantas = require('../data/plantas'); // Importa os dados das plantas

const LIMIT_POR_PAGINA = 8; // Define o número de plantas por página

const precoParaNumero = (preco) => parseFloat(String(preco).replace('.', '').replace(',', '.'));

// ROTA PRINCIPAL: Filtra por categoria E lida com a busca por nome e paginação
router.get('/', (req, res) => {
    const { categoria, busca, page = 1 } = req.query; // Pega 'categoria', 'busca' e 'page' da URL
    const paginaAtual = parseInt(page); // Converte o número da página para inteiro

    let plantasFiltradas = plantas;

    // Filtro por Categoria
    if (categoria) {
        plantasFiltradas = plantasFiltradas.filter(p => 
            p.categoria.toLowerCase().trim() === categoria.toLowerCase().trim()
        );
    }

    // Filtro por Nome (Barra de Busca)
    if (busca) {
        plantasFiltradas = plantasFiltradas.filter(p => 
            p.nome.toLowerCase().includes(busca.toLowerCase().trim())
        );
    }

    // Lógica de Paginação
    const totalPlantas = plantasFiltradas.length;
    const totalPaginas = Math.ceil(totalPlantas / LIMIT_POR_PAGINA);
    const offset = (paginaAtual - 1) * LIMIT_POR_PAGINA;
    const plantasPaginadas = plantasFiltradas.slice(offset, offset + LIMIT_POR_PAGINA);

    res.render('home', { 
        plantas: plantasPaginadas, 
        tituloPagina: busca ? `Resultados para: \"${busca}\"` : 'Almas de Planta',
        paginaAtual, 
        totalPaginas, 
        temPaginaAnterior: paginaAtual > 1, 
        temProximaPagina: paginaAtual < totalPaginas, 
        paginaAnterior: paginaAtual - 1, 
        proximaPagina: paginaAtual + 1,
        // Parâmetros de consulta para manter filtros na paginação
        queryCategoria: categoria, 
        queryBusca: busca
    });
});

// ROTA DE CARRINHO: Página do carrinho com subtotal
router.get('/carrinho', (req, res) => {
    const compraFinalizada = req.query.finalizado === '1';
    const carrinho = req.session.carrinho || {};
    const itens = Object.entries(carrinho)
        .map(([id, quantidade]) => {
            const planta = plantas.find(p => p.id == id);
            if (!planta) return null;

            const precoUnitario = precoParaNumero(planta.preco);
            const subtotal = precoUnitario * quantidade;

            return {
                ...planta,
                quantidade,
                precoUnitario,
                subtotal,
                subtotalFormatado: subtotal.toFixed(2).replace('.', ',')
            };
        })
        .filter(Boolean);

    const subtotalGeral = itens.reduce((acc, item) => acc + item.subtotal, 0);

    res.render('carrinho', {
        itens,
        carrinhoVazio: itens.length === 0,
        compraFinalizada,
        subtotalGeral,
        subtotalGeralFormatado: subtotalGeral.toFixed(2).replace('.', ',')
    });
});

// ADICIONAR ITEM AO CARRINHO
router.post('/carrinho/adicionar/:id', (req, res) => {
    const planta = plantas.find(p => p.id == req.params.id);
    if (!planta) {
        return res.status(404).render('404', { mensagem: 'Ops! Essa planta fugiu do jardim.' });
    }

    const quantidadeInformada = parseInt(req.body.qtd, 10);
    const quantidade = Number.isNaN(quantidadeInformada) ? 1 : Math.max(1, quantidadeInformada);

    if (!req.session.carrinho) req.session.carrinho = {};
    const atual = req.session.carrinho[planta.id] || 0;
    req.session.carrinho[planta.id] = atual + quantidade;

    res.redirect(`/produto/${planta.id}`);
});

// ATUALIZAR QUANTIDADE
router.post('/carrinho/atualizar/:id', (req, res) => {
    const id = req.params.id;
    const quantidade = parseInt(req.body.quantidade, 10);

    if (!req.session.carrinho) req.session.carrinho = {};

    if (Number.isNaN(quantidade) || quantidade <= 0) {
        delete req.session.carrinho[id];
    } else {
        req.session.carrinho[id] = quantidade;
    }

    res.redirect('/carrinho');
});

// REMOVER ITEM
router.post('/carrinho/remover/:id', (req, res) => {
    const id = req.params.id;
    if (req.session.carrinho) {
        delete req.session.carrinho[id];
    }
    res.redirect('/carrinho');
});

// FINALIZAR COMPRA
router.post('/carrinho/finalizar', (req, res) => {
    const carrinho = req.session.carrinho || {};
    const temItens = Object.keys(carrinho).length > 0;

    if (!temItens) {
        return res.redirect('/carrinho');
    }

    req.session.carrinho = {};
    return res.redirect('/carrinho?finalizado=1');
});

// ROTA DE DETALHES: Mostra uma planta individual
router.get('/produto/:id', (req, res) => {
    const planta = plantas.find(p => p.id == req.params.id);
    if (planta) {
        res.render('detalhe', { planta });
    } else {
        res.status(404).render('404', { mensagem: 'Ops! Essa planta fugiu do jardim.' });
    }
});

module.exports = router;
