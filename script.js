// =========================================================
// 1. DADOS INICIAIS E ESTADO (localStorage)
// =========================================================
const dadosIniciais = [
    { id: 1, descricao: "Salário Mensal", valor: 6500.00, tipo: "entrada", categoria: "Salário", data: "2026-12-05" },
    { id: 2, descricao: " Freelance", valor: 1850.00, tipo: "entrada", categoria: "Freelance", data: "2026-12-10" },
    { id: 3, descricao: "Mensalidade Academia", valor: 160.00, tipo: "saida", categoria: "Outros", data: "2026-12-06" },
    { id: 4, descricao: "Aluguel & Condomínio", valor: 650.00, tipo: "saida", categoria: "Moradia", data: "2026-12-06" },
    { id: 5, descricao: "Supermercado do Mês", valor: 780.50, tipo: "saida", categoria: "Alimentação", data: "2026-12-08" },
    { id: 6, descricao: "Combustível & Uber", valor: 340.00, tipo: "saida", categoria: "Transporte", data: "2026-12-12" },
    { id: 7, descricao: "Cinema & Restaurante", valor: 220.00, tipo: "saida", categoria: "Lazer", data: "2026-12-14" },
    // --- Mais exemplos para Dezembro/2026 ---
    { id: 8,  descricao: "Conta de Luz", valor: 185.40, tipo: "saida", categoria: "Moradia", data: "2026-12-10" },
    { id: 9,  descricao: "Internet Fibra", valor: 119.90, tipo: "saida", categoria: "Moradia", data: "2026-12-10" },
    { id: 10, descricao: "iFood / Lanche", valor: 68.50, tipo: "saida", categoria: "Alimentação", data: "2026-12-13" },
    { id: 11, descricao: "Padaria & Café", valor: 42.00, tipo: "saida", categoria: "Alimentação", data: "2026-12-15" },
    { id: 12, descricao: "Recarga Cartão Transporte", valor: 120.00, tipo: "saida", categoria: "Transporte", data: "2026-12-03" },
    { id: 13, descricao: "Assinatura Streaming", valor: 39.90, tipo: "saida", categoria: "Lazer", data: "2026-12-11" },
    { id: 14, descricao: "Farmácia", valor: 84.30, tipo: "saida", categoria: "Outros", data: "2026-12-09" },
    { id: 15, descricao: "Compra Online (Acessório PC)", valor: 149.90, tipo: "saida", categoria: "Outros", data: "2026-12-16" },
    { id: 16, descricao: "Reembolso / Cashback", valor: 75.00, tipo: "entrada", categoria: "Outros", data: "2026-12-17" },

    // --- Exemplos de Novembro/2026 (ótimo para testar o filtro de mês!) ---
    { id: 17, descricao: "Salário Mensal", valor: 6500.00, tipo: "entrada", categoria: "Salário", data: "2026-11-05" },
    { id: 18, descricao: "Aluguel & Condomínio", valor: 650.00, tipo: "saida", categoria: "Moradia", data: "2026-11-06" },
    { id: 19, descricao: "Supermercado do Mês", valor: 710.00, tipo: "saida", categoria: "Alimentação", data: "2026-11-09" },
    { id: 20, descricao: "Show / Passeio Fim de Semana", valor: 190.00, tipo: "saida", categoria: "Lazer", data: "2026-11-22" }
];

let transacoes = JSON.parse(localStorage.getItem('fintrack_transacoes')) || dadosIniciais;

let chartCategorias = null;
let chartComparativo = null;

const monthFilter = document.getElementById('month-filter');
const incomeGoalInput = document.getElementById('monthly-income-goal');

// Define o mês atual como padrão (ex: "2026-12")
monthFilter.value = new Date().toISOString().slice(0, 7);

// Recupera a entrada mensal base salva no localStorage
const rendaSalva = localStorage.getItem('fintrack_renda_base');
if (rendaSalva !== null) {
    incomeGoalInput.value = rendaSalva;
}

const formatarMoeda = (valor) => {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const formatarData = (dataISO) => {
    if (!dataISO) return '';
    return dataISO.split('-').reverse().join('/');
};

function obterTransacoesDoMes() {
    const mesSelecionado = monthFilter.value;
    if (!mesSelecionado) return transacoes;
    return transacoes.filter(t => t.data.startsWith(mesSelecionado));
}

monthFilter.addEventListener('change', () => {
    atualizarKPIs();
    renderizarTabela();
    atualizarGraficos();
    atualizarRegra503020();
});

incomeGoalInput.addEventListener('input', () => {
    localStorage.setItem('fintrack_renda_base', incomeGoalInput.value);
    atualizarRegra503020();
});

// =========================================================
// 2. ATUALIZAÇÃO DOS CARDS DE KPI
// =========================================================
function atualizarKPIs() {
    const doMes = obterTransacoesDoMes();
    const entradas = doMes.filter(t => t.tipo === 'entrada');
    const saidas = doMes.filter(t => t.tipo === 'saida');

    const totalEntradas = entradas.reduce((acc, t) => acc + t.valor, 0);
    const totalSaidas = saidas.reduce((acc, t) => acc + t.valor, 0);
    const saldo = totalEntradas - totalSaidas;

    const balanceEl = document.getElementById('total-balance');
    balanceEl.textContent = formatarMoeda(saldo);
    balanceEl.style.color = saldo >= 0 ? '#f8fafc' : '#ef4444';

    document.getElementById('balance-status').textContent =
        saldo >= 0 ? 'Saldo positivo no período' : 'Atenção: despesas superam receitas';

    document.getElementById('total-income').textContent = formatarMoeda(totalEntradas);
    document.getElementById('income-count').textContent = `${entradas.length} lançamento(s)`;

    document.getElementById('total-expense').textContent = formatarMoeda(totalSaidas);
    document.getElementById('expense-count').textContent = `${saidas.length} lançamento(s)`;
}

// =========================================================
// 3. RENDERIZAÇÃO DA TABELA E FILTROS
// =========================================================
function obterTransacoesFiltradas() {
    const busca = document.getElementById('search-input').value.toLowerCase();
    const tipoFiltro = document.getElementById('type-filter').value;
    const categoriaFiltro = document.getElementById('category-filter').value;

    return obterTransacoesDoMes()
        .filter(t => {
            const bateBusca = t.descricao.toLowerCase().includes(busca);
            const bateTipo = tipoFiltro === 'todos' || t.tipo === tipoFiltro;
            const bateCategoria = categoriaFiltro === 'todas' || t.categoria === categoriaFiltro;
            return bateBusca && bateTipo && bateCategoria;
        })
        .sort((a, b) => new Date(b.data) - new Date(a.data));
}

function renderizarTabela() {
    const tbody = document.getElementById('transactions-tbody');
    const lista = obterTransacoesFiltradas();

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted); padding:28px;">Nenhuma transação encontrada.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(t => {
        const sinal = t.tipo === 'entrada' ? '+' : '-';
        const classeValor = t.tipo === 'entrada' ? 'text-income' : 'text-expense';

        return `
            <tr>
                <td><strong>${t.descricao}</strong></td>
                <td><span class="category-pill">${t.categoria}</span></td>
                <td style="color:var(--text-muted);">${formatarData(t.data)}</td>
                <td class="${classeValor}"><strong>${sinal} ${formatarMoeda(t.valor)}</strong></td>
                <td class="text-right">
                    <button class="action-btn edit" onclick="editarTransacao(${t.id})" title="Editar">✎</button>
                    <button class="action-btn delete" onclick="excluirTransacao(${t.id})" title="Excluir">🗑</button>
                </td>
            </tr>
        `;
    }).join('');
}

// Eventos dos filtros
['search-input', 'type-filter', 'category-filter'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderizarTabela);
});

// =========================================================
// 4. GRÁFICOS DINÂMICOS (CHART.JS)
// =========================================================
function atualizarGraficos() {
    const doMes = obterTransacoesDoMes();

    // 1) Agrupar despesas por categoria
    const despesas = doMes.filter(t => t.tipo === 'saida');
    const mapaCategorias = {};

    despesas.forEach(d => {
        mapaCategorias[d.categoria] = (mapaCategorias[d.categoria] || 0) + d.valor;
    });

    const labelsCat = Object.keys(mapaCategorias);
    const valoresCat = Object.values(mapaCategorias);

    if (chartCategorias) chartCategorias.destroy();

    const ctxCat = document.getElementById('categoryChart').getContext('2d');
    chartCategorias = new Chart(ctxCat, {
        type: 'doughnut',
        data: {
            labels: labelsCat.length ? labelsCat : ['Sem despesas'],
            datasets: [{
                data: valoresCat.length ? valoresCat : [1],
                backgroundColor: labelsCat.length
                    ? ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']
                    : ['#334155'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#cbd5e1', font: { size: 12 } }
                }
            }
        }
    });

    // 2) Comparativo Receitas vs Despesas
    const totalEntradas = doMes.filter(t => t.tipo === 'entrada').reduce((acc, t) => acc + t.valor, 0);
    const totalSaidas = despesas.reduce((acc, t) => acc + t.valor, 0);

    if (chartComparativo) chartComparativo.destroy();

    const ctxComp = document.getElementById('comparisonChart').getContext('2d');
    chartComparativo = new Chart(ctxComp, {
        type: 'bar',
        data: {
            labels: ['Receitas', 'Despesas', 'Saldo Líquido'],
            datasets: [{
                label: 'Valor (R$)',
                data: [totalEntradas, totalSaidas, Math.max(0, totalEntradas - totalSaidas)],
                backgroundColor: ['#10b981', '#ef4444', '#6366f1'],
                borderRadius: 8,
                barThickness: 45
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    ticks: { color: '#94a3b8' },
                    grid: { color: 'rgba(148, 163, 184, 0.1)' }
                },
                x: {
                    ticks: { color: '#cbd5e1' },
                    grid: { display: false }
                }
            }
        }
    });
}

// =========================================================
// 5. CRUD: ADICIONAR, EDITAR E EXCLUIR TRANSAÇÕES
// =========================================================
const modal = document.getElementById('transaction-modal');
const form = document.getElementById('transaction-form');

function abrirModalNovo() {
    form.reset();
    document.getElementById('transaction-id').value = '';
    document.getElementById('modal-title').textContent = 'Nova Transação';
    document.getElementById('date-input').value = new Date().toISOString().split('T')[0];
    modal.classList.add('open');
}

window.editarTransacao = function(id) {
    const item = transacoes.find(t => t.id === id);
    if (!item) return;

    document.getElementById('transaction-id').value = item.id;
    document.getElementById('modal-title').textContent = 'Editar Transação';
    document.querySelector(`input[name="tipo"][value="${item.tipo}"]`).checked = true;
    document.getElementById('desc-input').value = item.descricao;
    document.getElementById('amount-input').value = item.valor;
    document.getElementById('date-input').value = item.data;
    document.getElementById('category-input').value = item.categoria;

    modal.classList.add('open');
};

window.excluirTransacao = function(id) {
    transacoes = transacoes.filter(t => t.id !== id);
    salvarEAtualizarTudo();
    mostrarToast('Transação removida.');
};

form.addEventListener('submit', (e) => {
    e.preventDefault();

    const idEdicao = document.getElementById('transaction-id').value;
    const novaTransacao = {
        id: idEdicao ? Number(idEdicao) : Date.now(),
        tipo: document.querySelector('input[name="tipo"]:checked').value,
        descricao: document.getElementById('desc-input').value.trim(),
        valor: parseFloat(document.getElementById('amount-input').value),
        data: document.getElementById('date-input').value,
        categoria: document.getElementById('category-input').value
    };

    if (idEdicao) {
        const index = transacoes.findIndex(t => t.id === Number(idEdicao));
        transacoes[index] = novaTransacao;
        mostrarToast('Transação atualizada!');
    } else {
        transacoes.push(novaTransacao);
        mostrarToast('Transação adicionada!');
    }

    modal.classList.remove('open');
    salvarEAtualizarTudo();
});

document.getElementById('open-modal-btn').addEventListener('click', abrirModalNovo);
document.getElementById('close-modal-btn').addEventListener('click', () => modal.classList.remove('open'));

// =========================================================
// 6. REGRA 50-30-20 E META DE ECONOMIA
// =========================================================
function atualizarRegra503020() {
    const doMes = obterTransacoesDoMes();
    const entradasReais = doMes
        .filter(t => t.tipo === 'entrada')
        .reduce((acc, t) => acc + t.valor, 0);

    // Usa o valor digitado pelo usuário; se estiver vazio ou 0, usa as entradas reais do mês
    const entradaBase = parseFloat(incomeGoalInput.value) || entradasReais;

    const categoriasEssenciais = ['Moradia', 'Alimentação', 'Transporte'];
    const categoriasPessoais = ['Lazer', 'Outros'];

    const gastoEssencial = doMes
        .filter(t => t.tipo === 'saida' && categoriasEssenciais.includes(t.categoria))
        .reduce((acc, t) => acc + t.valor, 0);

    const gastoPessoal = doMes
        .filter(t => t.tipo === 'saida' && categoriasPessoais.includes(t.categoria))
        .reduce((acc, t) => acc + t.valor, 0);

    const totalSaidas = doMes
        .filter(t => t.tipo === 'saida')
        .reduce((acc, t) => acc + t.valor, 0);

    const sobra = entradaBase - totalSaidas;
    const pctGuardado = entradaBase > 0 ? (sobra / entradaBase) * 100 : 0;

    // Atualiza o destaque de sobra e %
    document.getElementById('savings-amount').textContent = formatarMoeda(sobra);
    const pill = document.getElementById('savings-percent');
    pill.textContent = `${pctGuardado.toFixed(1)}% guardado`;
    pill.className = 'savings-pill';
    if (sobra < 0) {
        pill.classList.add('negative');
    } else if (pctGuardado < 20) {
        pill.classList.add('low');
    }

    // Metas 50 / 30 / 20
    const metaEssencial = entradaBase * 0.50;
    const metaPessoal = entradaBase * 0.30;
    const metaGuardar = entradaBase * 0.20;

    atualizarBarra('rule-essential', gastoEssencial, metaEssencial, false);
    atualizarBarra('rule-personal', gastoPessoal, metaPessoal, false);
    atualizarBarra('rule-save', Math.max(0, sobra), metaGuardar, true);
}

function atualizarBarra(prefixo, atual, meta, ehMetaEconomia) {
    const textEl = document.getElementById(`${prefixo}-text`);
    const barEl = document.getElementById(`${prefixo}-bar`);

    textEl.textContent = `${formatarMoeda(atual)} / ${formatarMoeda(meta)}`;
    const pct = meta > 0 ? Math.min(100, (atual / meta) * 100) : 0;
    barEl.style.width = `${pct}%`;

    barEl.className = 'progress-fill';
    if (ehMetaEconomia) {
        barEl.classList.add(atual >= meta && meta > 0 ? 'ok' : 'warn');
    } else {
        if (atual > meta && meta > 0) barEl.classList.add('over');
        else if (atual >= meta * 0.8 && meta > 0) barEl.classList.add('warn');
        else barEl.classList.add('ok');
    }
}

// =========================================================
// 7. EXPORTAÇÃO PARA CSV
// =========================================================
document.getElementById('export-csv-btn').addEventListener('click', () => {
    const lista = obterTransacoesFiltradas();
    if (lista.length === 0) {
        mostrarToast('Não há dados para exportar.');
        return;
    }

    const cabecalho = ['ID;Descricao;Tipo;Categoria;Data;Valor'];
    const linhas = lista.map(t =>
        `${t.id};"${t.descricao}";${t.tipo};${t.categoria};${formatarData(t.data)};${t.valor.toFixed(2).replace('.', ',')}`
    );

    const csvConteudo = '\uFEFF' + [cabecalho, ...linhas].join('\n');
    const blob = new Blob([csvConteudo], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-fintrack-${monthFilter.value || new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    mostrarToast('Relatório CSV baixado!');
});

// =========================================================
// 8. PERSISTÊNCIA E INICIALIZAÇÃO
// =========================================================
function salvarEAtualizarTudo() {
    localStorage.setItem('fintrack_transacoes', JSON.stringify(transacoes));
    atualizarKPIs();
    renderizarTabela();
    atualizarGraficos();
    atualizarRegra503020();
}

function mostrarToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// Inicia o dashboard
salvarEAtualizarTudo();