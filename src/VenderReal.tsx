// VenderReal.tsx - V89 = V87 + PORTA DE ENTRADA: conta geral entra uma vez, modulo nao pede username/password outra vez. Procura a loja existente por conta_id, telefone (ultimos 9), username ou email e entra directo; formulario de perfil so se ainda nao houver loja. Ecrã LOGIN username/password removido do modulo.
// VenderReal.tsx - V87 = V86 + FORMULARIO VIATURAS REFEITO sem repeticao: cliente (a) sobe para lugar dados comprador (b), viatura sobe para lugar produtos (2), preco/pagamento (M) sobe para lugar itens (N). Botao PRODUTOS passa a VIATURA e abre painel Minhas Viaturas; selecionar preenche tudo automatico. So em viaturas.
// VenderReal.tsx - V86 = V85 + 4 botoes de documentos no menu (Cotacao, Factura, Guia de Entrega, Recibo): clicar abre o Facturar com o formulario desse documento, campos proprios de cada um, preenchimento automatico, botao gerar so desse documento.
// VenderReal.tsx - V85 = V84 + menu viaturas so com 4 botoes: Painel, Facturar, Registo de Viaturas (formulario), Viaturas Registadas (lista VER/EDITAR). Saem Clientes, Caixa, Fechar, Relatorios nesse modo.
// VenderReal.tsx - V84 = V83 + MENU DE VIATURAS: ao selecionar Venda de Viaturas e Acessorios o menu de cima muda logo (saem Vender, Vendas Offline, Stock, Fornecedores; ficam Painel, Facturar, Registo de Viaturas, Clientes, Caixa & Turnos), Registo de Viaturas mostra so formulario + viaturas registadas, sem tabela de stock. Menu lateral igual.
// VenderReal.tsx - V83 = V82 + botao ABRIR/FECHAR formulario da viatura + lista viaturas registadas com VER (ficha toda + 6 fotos) e EDITAR (carrega no formulario e grava alteracoes no Supabase, sem duplicar produto).
// VenderReal.tsx - V82 = V81 + botao Preenchimento automatico a serio: vai ao Supabase buscar a viatura toda (produto_id, codigo, marca+modelo) e preenche todos os campos; se nao existir registo, avisa em vez de fingir.
// VenderReal.tsx - V81 = V80 + preenchimento automatico ao SELECIONAR produto outra vez a funcionar: cada produto novo no carrinho preenche de novo (antes so preenchia se marca estivesse vazia), busca viatura_loja por produto_id directo no Supabase se nao estiver na lista.
// VenderReal.tsx - V80 = V79 + correcao parenteses a mais na condicao do gerarDocViatura que fazia falhar o build.
// VenderReal.tsx - V79 = V78 + CORRECAO botoes documentos viatura (fv/dv referenciavam-se a si proprios, erro silencioso) + try/catch com alerta + PDF baixa e WhatsApp directo do cliente igual a factura.
// VenderReal.tsx - V78 = V77 + PREENCHIMENTO AUTOMATICO documentos viatura: cliente vem do Faturar, viatura vem de viaturas_loja ligada ao produto do carrinho (produto_id/codigo/nome), extenso e proveniente automaticos. Nao escrever outra vez.
// VenderReal.tsx - V77 = V76 + SEM MOCKS (viaturas_loja + documentos_viaturas no Supabase) + PDF dos 4 documentos com MESMO cabecalho da factura do Vender, descricao da viatura em TABELA e rodape com endereco, contacto, nome da loja e data de emissao.
// VenderReal.tsx - V76 = V75.2 + PROTOTIPO VIATURAS APROVADO: ramo Venda de Viaturas e Acessorios abre registo de viatura como produto da loja (stock loja=1, armazem=0, 6 fotos, localizacao) + Cotacao/Factura/Guia de Entrega/Recibo com logo da loja. Outros ramos sem mexer.
// VenderReal.tsx - V75.2 = V75 + COTAÇÃO VIATURA + RECIBO VIATURA (folhas de papel) quando o ramo e Venda de Viaturas e Acessorios; outros ramos ficam com COTAÇÃO + RECIBO genericos (sem mexer no resto): conta de telefone ja nao bloqueia | botao desbloquear como dono (1) tira palavra IA -> Forma Automática | (2) Vendas Offline ja nao estica os botoes em barras | (3) Menu lateral esquerdo com todos os botoes for function minha_loja: 'Could not find telefone column of lojas' — criarContaLoja agora tenta com todos os campos e, se o Supabase ainda nao tiver a coluna, volta a tentar so com as colunas base (sem telefone/username/logoData/estado) para a loja guardar na mesma. Corre o SQL-V71 primeiro para criar as colunas em falta.
// VenderReal.tsx - V51 = V50 + envia email ao criar/reparar conta (a tabela 'lojas' exige email).

import React, { useState, useEffect } from 'react';
import { supabase, type UserProfile } from './supabase';

export default function VenderFixIVATabs({ authUser, profile, requireAuth, onSignOut }: { authUser?: any; profile?: UserProfile | null; requireAuth?: () => boolean; onSignOut?: () => void } = {}){
  const [lojaLogada, setLojaLogada] = useState<any>(null);
  const [aProcurarLoja, setAProcurarLoja] = useState(true);
  const [negocioTab, setNegocioTab] = useState<'painel'|'faturar'|'vender'|'vendas'|'stock'|'registadas'|'clientes'|'fornecedores'|'caixa'|'relatorios'|'fechar'>('painel');
  const [mostrarMenu, setMostrarMenu] = useState(false); // V73 - Menu lateral esquerdo
  // V74 - ASSOCIAR A ENCONTRAR: o que fica exposto em Encontrar > Produtos
  const [associarAberto, setAssociarAberto] = useState(false);
  const [associarModo, setAssociarModo] = useState<'produto'|'categoria'>('produto');
  const [assocProdutos, setAssocProdutos] = useState<any>({}); // {produtoId: {assoc, valor, stock, entrega:[], pagamento:[], visivel}}
  const [assocCat, setAssocCat] = useState<any>({}); // {categoria: {assoc, entrega:[], pagamento:[], visivel}}
  const [associarBusca, setAssociarBusca] = useState('');
  const [associarFiltroCat, setAssociarFiltroCat] = useState('Todas');
  const [associarFiltroPag, setAssociarFiltroPag] = useState('Todos');
  const ENTREGAS_OPS = ['Levantamento na loja','Entrega ao domicilio','Envio / Transporte'];
  const PAGAMENTOS_OPS = ['M-Pesa','e-Mola','Dinheiro','Cartao','Transferencia'];
  const toggleLista = (lista:any[], v:string) => lista.includes(v) ? lista.filter((x:any)=>x!==v) : [...lista, v];
  const assocDe = (prod:any) => assocProdutos[prod.id] || {assoc:false, valor:String(prod.precoUnit ?? prod.preco ?? ''), stock:String(prod.stockFinalLoja ?? prod.stock_loja ?? ''), entrega:['Levantamento na loja'], pagamento:['M-Pesa','Dinheiro'], visivel:true};
  const guardarAssociacao = () => {
    try{
      const expostos = (stockProdutos||[]).filter((prod:any)=>assocDe(prod).assoc && assocDe(prod).visivel).map((prod:any)=>{ const a:any = assocDe(prod); return { produto_id: prod.id, loja_id: lojaLogada?.conta_id, loja: lojaLogada?.nome_loja, provincia: lojaLogada?.provincia, cidade: lojaLogada?.cidade, ramo: lojaLogada?.ramo, telefone: profile?.telefone||'', email: profile?.email||'', nome: prod.nome, codigo: prod.codigo, categoria: prod.cat||prod.categoria||'', valor: parseFloat(a.valor)||0, stock: parseInt(a.stock)||0, entrega: a.entrega, pagamento: a.pagamento, visivel: true }; });
      localStorage.setItem(`wezha_encontrar_assoc_${lojaLogada?.conta_id||'geral'}`, JSON.stringify({produtos: assocProdutos, categorias: assocCat}));
      // Chave partilhada que o Encontrar le para mostrar estes produtos em Produtos:
      const todas:any[] = JSON.parse(localStorage.getItem('wezha_encontrar_produtos')||'[]').filter((x:any)=>String(x.loja_id)!==String(lojaLogada?.conta_id));
      localStorage.setItem('wezha_encontrar_produtos', JSON.stringify([...todas, ...expostos]));
      alert(expostos.length + ' produto(s) associado(s) a Encontrar > Produtos. Ja ficam visiveis no Encontrar com valor, stock, entrega e pagamento.');
    }catch(e:any){ alert('Nao consegui guardar a associacao: '+String(e?.message||e)); }
  };
  const desassociarProduto = (prod:any) => {
    if(!confirm('Retirar ' + prod.nome + ' do Encontrar > Produtos? O produto continua no teu Stock, so sai da montra.')) return;
    try{
      const novos = {...assocProdutos, [prod.id]: {...assocDe(prod), assoc:false}};
      setAssocProdutos(novos);
      localStorage.setItem(`wezha_encontrar_assoc_${lojaLogada?.conta_id||'geral'}`, JSON.stringify({produtos: novos, categorias: assocCat}));
      const todas:any[] = JSON.parse(localStorage.getItem('wezha_encontrar_produtos')||'[]').filter((x:any)=>!(String(x.loja_id)===String(lojaLogada?.conta_id) && String(x.produto_id)===String(prod.id)));
      localStorage.setItem('wezha_encontrar_produtos', JSON.stringify(todas));
      alert(prod.nome + ' retirado do Encontrar > Produtos.');
    }catch(e:any){ alert('Nao consegui desassociar: '+String(e?.message||e)); }
  };
  // Carrega associacao guardada quando a loja abre
  useEffect(()=>{ try{ const raw = localStorage.getItem(`wezha_encontrar_assoc_${lojaLogada?.conta_id||'geral'}`); if(raw){ const j = JSON.parse(raw); setAssocProdutos(j.produtos||{}); setAssocCat(j.categorias||{}); } }catch(e){} },[lojaLogada?.conta_id]);
  const [stockProdutos, setStockProdutos] = useState<any[]>([]);
  const [faturas, setFaturas] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [dataStockDiario, setDataStockDiario] = useState(new Date().toISOString().slice(0,10));
  const [filtroRapidoStock, setFiltroRapidoStock] = useState('');
  const [filtroEstadoStock, setFiltroEstadoStock] = useState('Todos');
  // RELATORIO REAL - filtros (não mock)
  const [relFiltroProduto, setRelFiltroProduto] = useState('Todos');
  const [relFiltroGrupo, setRelFiltroGrupo] = useState('Todos');
  const [relDataInicio, setRelDataInicio] = useState('');
  const [relDataFim, setRelDataFim] = useState('');
  const [relAplicado, setRelAplicado] = useState(false);
  // FECHO - Turno / Caixa do Turno / Dia (guardado por loja, sem mexer no Supabase)
  const [relFiltroFecho, setRelFiltroFecho] = useState('Todos');
  const [relFiltroFechoId, setRelFiltroFechoId] = useState('');
  const [fechos, setFechos] = useState<any[]>([]);
const hojePT = new Date().toLocaleDateString('pt-MZ');
const hojeISO = new Date().toISOString().slice(0,10);
  const [fechoAberto, setFechoAberto] = useState<any>(null);
  const [fornecedores, setFornecedores] = useState<any[]>([]); // REAL: carregado por loja (conta_id) - loja nova nao ve fornecedores da outra
  const [formForn, setFormForn] = useState({nome:'', tel:'', produto:'', nota:''});
  const [caixaTurno, setCaixaTurno] = useState<'Manha'|'Tarde'|'Noite'>('Manha');
  const [armazemAtivo, setArmazemAtivo] = useState('Todos');
  const [mostrarNovoItem, setMostrarNovoItem] = useState(false);
  // REGRA FIXA - LAPTOP NÃO MEXER: Faturar é página única, sem Mais Vendidos, sem Passo 1/2.
  // Qualquer tela de telefone futura tem de usar isMobile abaixo e NUNCA esconder o bloco
  // Produtos + ITENS + WhatsApp/DIVIDAS + botão Descarregar PDF da fatura.
  const [isMobile, setIsMobile] = useState(typeof window!=='undefined' ? window.innerWidth<768 : false);
  useEffect(()=>{ const f=()=>setIsMobile(window.innerWidth<768); window.addEventListener('resize',f); return ()=>window.removeEventListener('resize',f); },[]);
  const [mostrarEntrada, setMostrarEntrada] = useState(false);
  // V26: 1) tela cheia de produtos  2) azul (cliente) escondido SO no telefone, atras do botao vermelho
  const [mostrarProdutosCheio, setMostrarProdutosCheio] = useState(false);
  // Tela de produtos = V22 exacto: Lista / Grelha + categorias
  const [vistaProdutos, setVistaProdutos] = useState<'lista'|'grelha'>('grelha');
  const [catProdutos, setCatProdutos] = useState('Todos');
  const [mostrarClienteFat, setMostrarClienteFat] = useState(false);
  const [mostrarSaida, setMostrarSaida] = useState(false);
  const [produtoSelecionado, setProdutoSelecionado] = useState<any>(null);
  const [qtdEntrada, setQtdEntrada] = useState('');
  const [qtdSaida, setQtdSaida] = useState('');
  const [tipoSaida, setTipoSaida] = useState<'saida_usa'|'transferencia'>('transferencia');

  // FATURAR V90 - IVA FUNCIONAL
  const [produtosFat, setProdutosFat] = useState<any[]>([]);
  const [buscaFat, setBuscaFat] = useState('');
  const [telFat, setTelFat] = useState('');
  const [nomeFat, setNomeFat] = useState('');
  const [nuitFat, setNuitFat] = useState('');
  const [ivaTipo, setIvaTipo] = useState<'0'|'5'|'16'>('16'); // Local apenas, não grava no Supabase

  const [formNovoItem, setFormNovoItem] = useState({codigo:'', nome:'', marca:'', categoria:'Cimento', preco:'', stockInicialArmazem:'', stockInicialLoja:'', armazem:'Matola - Principal'});
  const [perfilEdit, setPerfilEdit] = useState({nomeLoja:'', nuit:'', endereco:'', provincia:'', distrito:'', ramo:'', tel:'', password:'', novaPassword:'', logoData:'', funcionarios: [] as any[]});
  const [formLojaLogin, setFormLojaLogin] = useState({nomeLoja:'', tel:'', password:'', email:'', nuit:'', endereco:'', provincia:'Maputo Cidade', distrito:'', ramo:'', logoData:''});
  const [mostrarLogin, setMostrarLogin] = useState<'cadastro'|'login'>('cadastro');
  const [activacao, setActivacao] = useState<any>(null);
  const [codigoActivacao, setCodigoActivacao] = useState('');
  const [cliquesDono, setCliquesDono] = useState(0);
  const tocarLogoDono = () => { const n = cliquesDono + 1; setCliquesDono(n); if (n >= 3) { setCliquesDono(0); setMostrarAdmin(true); } setTimeout(()=>setCliquesDono(0), 2000); }; // REAL: loja nova comeca vazia, sem dados da loja anterior

  const criarContaLoja = async () => {
    if(!authUser){ requireAuth?.(); return; }
    if(!profile){ alert('O perfil Supabase ainda não está disponível. Volta a entrar antes de criar a loja.'); return; }
    if(!formLojaLogin.nomeLoja.trim()){ alert('Escreve o Nome da Loja / Empresa.'); return; }
    const novaLoja:any = {
      conta_id:authUser.id,
      nome_loja:formLojaLogin.nomeLoja.trim(),
      username:profile.telefone||profile.email||'',
      email:profile.email||'',
      telefone:profile.telefone||'',
      nuit:formLojaLogin.nuit,
      endereco:formLojaLogin.endereco,
      provincia:formLojaLogin.provincia,
      cidade:formLojaLogin.distrito,
      ramo:formLojaLogin.ramo,
      logoData:formLojaLogin.logoData,
      estado:'activa'
    };
    // V71 FIX - schema cache: se a tabela 'lojas' ainda nao tiver telefone/username/logoData/estado, o 1o insert falha.
    // Nesse caso volta a tentar SO com as colunas base que ja existem em qualquer versao da tabela.
    let {data,error}=await supabase.from('lojas').insert([novaLoja]).select().single();
    if(error && /could not find.*column|schema cache/i.test(error.message||'')){
      const lojaBase:any = { conta_id:novaLoja.conta_id, nome_loja:novaLoja.nome_loja, email:novaLoja.email, nuit:novaLoja.nuit, endereco:novaLoja.endereco, provincia:novaLoja.provincia, cidade:novaLoja.cidade, ramo:novaLoja.ramo };
      const r2:any = await supabase.from('lojas').insert([lojaBase]).select().single();
      data = r2.data; error = r2.error;
      if(!error) alert('Loja guardada. Corre o SQL-V71 no Supabase para criar as colunas telefone/username/logoData/estado e o telefone passar a ficar guardado tambem.');
    }
    if(error){ alert('Não foi possível guardar a loja no Supabase: '+error.message+' — Corre o SQL-V71 no Supabase (cria a coluna telefone em lojas).'); return; }
    const loja=data||novaLoja;
    setLojaLogada(loja);
    setPerfilEdit({nomeLoja:loja.nome_loja||'', nuit:loja.nuit||'', endereco:loja.endereco||'', provincia:loja.provincia||'', distrito:loja.cidade||'', ramo:loja.ramo||'', tel:profile.telefone||'', password:'', novaPassword:'', logoData:loja.logoData||'', funcionarios: []});
    carregarTudo(authUser.id);
  };
  const fazerLoginLoja = () => { requireAuth?.(); };
  const reenviarCodigo = () => { alert('A ativação e o login são geridos pelo Supabase Auth.'); };

  const [novoFunc, setNovoFunc] = useState({nome:'', tel:'', password:'', cargo:'Vendedor Caixa'});

  // V31 - RAMOS COMPLETOS + FORMA AUTOMÁTICA CRIAR PRODUTOS COM REVISAO: nada entra com stock inventado.
  const RAMOS_ATIVIDADE = ['Ferragem e Material de Construcao','Mercearia e Mini Mercado','Boutique e Vestuario','Farmacia','Restaurante e Take Away','Padaria e Pastelaria','Talhao e Bebidas','Papelaria e Livraria','Cosmetica e Beleza','Eletronica e Telemoveis','Informatica e Acessorios','Eletrodomesticos','Auto Pecas e Oficina','Lubrificantes e Baterias','Agropecuaria e Racoes','Sementes e Fertilizantes','Material Escolar','Brinquedos','Moveis e Decoracao','Material Eletrico','Canalizacao e Hidraulica','Tintas e Vernizes','Vidros e Aluminio','Carpintaria e Marcenaria','Serralharia','Grafica e Impressao','Foto e Video','Florista e Presentes','Ourivesaria e Bijuteria','Otica','Clinica e Saude','Ginasio e Desporto','Pet Shop','Lava Jato e Car Wash','Salao de Beleza e Barbeiro','Cabeleireiro','Confeitaria','Cafe e Bar','Lanchonete','Acougue e Talho','Peixaria','Frutaria e Legumes','Armazem e Atacado','Distribuidora','Ferragem e Ferramentas','Construcao Civil','Venda de Viaturas e Acessorios','Outro'];
  const CATALOGO_IA:any = {
    'Ferragem e Material de Construcao': ['Cimento 50kg','Cimento 25kg','Varao 6mm 6m','Varao 8mm 6m','Varao 10mm 6m','Varao 12mm 6m','Varao 16mm 6m','Arame Recozido 1kg','Arame Farpado 500m','Prego 2 polegadas 1kg','Prego 3 polegadas 1kg','Prego 4 polegadas 1kg','Chapa Zinco 2m','Chapa Zinco 3m','Chapa Ondulada 2m','Tubo PVC 50mm','Tubo PVC 75mm','Tubo PVC 110mm','Tubo Galvanizado 1/2','Tubo Galvanizado 3/4','Bloco 15cm','Bloco 20cm','Tijolo 15cm','Areia 1m3','Brita 1m3','Cal Hidratada 20kg','Tinta Branca 5L','Tinta Branca 20L','Tinta Cor 5L','Massa Corrida 20kg','Lixa 80','Lixa 120','Fechadura Porta','Dobradica 3 polegadas','Cadeado 40mm','Cadeado 50mm','Parafuso 4x40 100un','Bucha 8mm 100un','Serra Manual','Martelo','Chave de Fenda','Alicate Universal','Trena 5m','Balde 20L','Pa','Enxada','Carro de Mao','Escada 6m','Mangueira 20m'],
    'Mercearia e Mini Mercado': ['Arroz 10kg','Arroz 25kg','Arroz 5kg','Feijao 1kg','Feijao 5kg','Acuar 1kg','Acuar 5kg','Farinha 1kg','Farinha 5kg','Oleo 1L','Oleo 5L','Sal 1kg','Massa Espaguete 500g','Massa Macarrao 500g','Leite em Po 400g','Leite UHT 1L','Cha 100g','Cafe 250g','Bolacha Maria','Bolacha Agua e Sal','Chocolate 100g','Sumo 1L','Refrigerante 500ml','Refrigerante 1L','Agua 500ml','Agua 5L','Cerveja 330ml','Vinho 750ml','Conserva Atum','Conserva Sardinha','Milho 1kg','Ervilha 400g','Tomate Pelado 400g','Ketchup 500g','Maionese 500g','Mostarda 300g','Vinagre 750ml','Pimenta 100g','Alho 500g','Cebola 1kg','Batata 1kg','Sabao em Po 1kg','Sabao em Barra','Detergente 1L','Lixivia 1L','Papel Higienico 4 rolos','Fralda M 20un','Fralda G 20un','Pasta de Dentes','Sabonete','Shampoo 400ml'],
    'Farmacia': ['Paracetamol 500mg 20comp','Ibuprofeno 400mg 20comp','Amoxicilina 500mg','Vitamina C 1000mg','Xarope Tosse 120ml','Pomada 30g','Alcool 70% 500ml','Algodao 100g','Gaze 10un','Pensio Rapido 20un','Soro Fisiologico 500ml','Omeprazol 20mg','Diclofenac Gel 50g','Antigripal 20comp','Anti-histaminico 10comp','Protetor Solar 50','Creme Hidratante 200ml','Termometro Digital','Mascara 50un','Luvas 100un'],
    'Boutique e Vestuario': ['Camiseta M','Camiseta G','Camiseta P','Calca Jeans 32','Calca Jeans 34','Calca Jeans 36','Vestido M','Vestido G','Saia M','Camisa Social M','Camisa Social G','Casaco M','Casaco G','Tenis 40','Tenis 41','Tenis 42','Tenis 43','Sandalias 38','Sandalias 39','Sandalias 40','Meia 3 pares','Cinto','Bone','Mala','Carteira','Cueca M','Cueca G','Soutien M','Meia-calca','Blusa M'],
    'Restaurante e Take Away': ['Frango Grelhado','Carne Grelhada','Peixe Grelhado','Arroz de Frango','Arroz de Carne','Massa a Bolonhesa','Pizza Media','Pizza Grande','Hamburger','Prego no Pao','Sandes de Frango','Batata Frita','Salada Mista','Sopa do Dia','Feijoada','Xima com Caril','Refrigerante 330ml','Sumo Natural 500ml','Agua 500ml','Cerveja 330ml','Sobremesa do Dia','Cafe','Cha','Bolo de Chocolate','Pudim'],
    'Papelaria e Livraria': ['Caderno A4 100fl','Caderno A5 80fl','Caneta Azul','Caneta Preta','Caneta Vermelha','Lapis HB','Borracha','Regua 30cm','Tesoura','Cola 100ml','Fita Cola','Papel A4 500fl','Envelope A4 10un','Marcador','Corretor','Mochila Escolar','Estojo','Calculadora','Dicionario','Livro Infantil','Caderno de Desenho'],
    'Cosmetica e Beleza': ['Shampoo 400ml','Condicionador 400ml','Creme de Pentear','Oleo de Coco 200ml','Pomada Capilar','Base Facial','Batom','Mascara de Cilios','Esmalte','Removedor 100ml','Sabonete Facial','Creme Hidratante 200ml','Perfume 50ml','Desodorizante 150ml','Pincel de Maquilhagem','Esponja','Secador de Cabelo','Prancha de Cabelo','Tesoura de Cabelo','Pente'],
    'Eletronica e Telemoveis': ['Carregador USB','Cabo USB 1m','Cabo USB 2m','Fone de Ouvido','Auricular Bluetooth','Capa Telemovel','Película Vidro','Power Bank 10000mAh','Cartao SD 32GB','Cartao SD 64GB','Lampada LED 9W','Lampada LED 12W','Extensao 3m','Pilhas AA 4un','Pilhas AAA 4un','Radio FM','Coluna Bluetooth','Telemovel Basico','Smartphone','Relogio Digital'],
  };
  const [mostrarIaProdutos, setMostrarIaProdutos] = useState(false);
  const [iaRamo, setIaRamo] = useState('Mercearia e Mini Mercado');
  const [iaQtd, setIaQtd] = useState(20);
  const [iaLista, setIaLista] = useState<any[]>([]);
  const gerarIaLista = () => {
    const base = CATALOGO_IA[iaRamo] || [];
    const lista = Array.from({length: iaQtd}, (_, i) => {
      const nome = base[i] || `${iaRamo} - Produto ${i+1}`;
      return { nome, codigo: `AUTO-${String(i+1).padStart(3,'0')}`, preco: '', stockArm: '', stockLoja: '' };
    });
    setIaLista(lista);
  };
  const salvarIaLista = async () => {
    const falta = iaLista.filter((r:any)=> !r.nome || r.preco==='' || r.preco===null);
    if(falta.length>0){ alert('Preenche o PRECO de todos os produtos antes de guardar. O preco e o stock sao teus numeros.'); return; }
    if(!confirm(`Guardar ${iaLista.length} produtos no Stock com os TEUS precos e stocks?`)) return;
    for(const r of iaLista){
      const novo:any = { conta_id: lojaLogada.conta_id, codigo: r.codigo, nome: r.nome, cat: iaRamo, preco: parseFloat(r.preco)||0, stock_armazem: parseInt(r.stockArm)||0, stock_loja: parseInt(r.stockLoja)||0, stock_inicial_armazem: parseInt(r.stockArm)||0, stock_inicial_loja: parseInt(r.stockLoja)||0, entrada:0, saida:0, recepcao:0, venda_hoje:0, armazem:'Matola - Principal', marca:'' };
      const { error } = await supabase.from('produtos_loja').insert([novo]);
      if(error){ alert('Erro a guardar: '+error.message); return; }
    }
    alert(`${iaLista.length} produtos guardados no Stock com os teus numeros!`);
    setMostrarIaProdutos(false); setIaLista([]); carregarTudo(lojaLogada.conta_id);
  };

  // V28 - PRECO SO DONO (opcao A): mudar preco pede a password da conta da loja. Sem ela, ninguem muda.
  const [mostrarMudarPreco, setMostrarMudarPreco] = useState(false);
  const [senhaDono, setSenhaDono] = useState('');
  const [precoDonoOk, setPrecoDonoOk] = useState(false);
  const [buscaPreco, setBuscaPreco] = useState('');
  const [novoPrecoPorId, setNovoPrecoPorId] = useState<any>({});
  const [historicoPrecos, setHistoricoPrecos] = useState<any[]>([]);

  // ===== V37 - DONO DA APLICACAO (administrador de todas as lojas) =====
  // Separado do dono da loja. Entra pela tela de entrada com a password de admin.
  // 1a vez: password = wezha-admin-2026 (muda logo a seguir). Depois de correres o SQL, a password fica guardada na tabela config_admin.
  // Bloquear: a loja nao consegue entrar mesmo com a password certa. Apagar: apaga loja + produtos + faturas dessa conta.
  const [mostrarAdmin, setMostrarAdmin] = useState(false);
  const [senhaAdmin, setSenhaAdmin] = useState('');
  const [adminOk, setAdminOk] = useState(false);
  const [lojasAdmin, setLojasAdmin] = useState<any[]>([]);
  const [buscaAdmin, setBuscaAdmin] = useState('');
  const [novaSenhaAdmin, setNovaSenhaAdmin] = useState('');
  // COLABORADORES - contas criadas pelo dono (V38)
  const [colaboradores, setColaboradores] = useState<any[]>([]);
  const [registosColab, setRegistosColab] = useState<any[]>([]);
  const [comissoesColab, setComissoesColab] = useState<any[]>([]);
  const [formColab, setFormColab] = useState({nome:'', tel:'', senha:'', percentagem:'10'});
  const carregarLojasAdmin = async () => {
    const { data, error } = await supabase.from('lojas').select('*').order('created_at',{ascending:false});
    if(error){ alert('Nao consegui listar as lojas: '+error.message+' - Corre o SQL da V37 no Supabase.'); return; }
    setLojasAdmin((data as any)||[]);
  };
  const carregarColaboradores = async () => {
    try{ const { data } = await supabase.from('colaboradores').select('*').order('created_at',{ascending:false}); setColaboradores((data as any)||[]); }catch(e){ setColaboradores([]); }
    try{ const { data } = await supabase.from('loja_registo').select('*').order('created_at',{ascending:false}); setRegistosColab((data as any)||[]); }catch(e){ setRegistosColab([]); }
    try{ const { data } = await supabase.from('comissoes').select('*').order('created_at',{ascending:false}); setComissoesColab((data as any)||[]); }catch(e){ setComissoesColab([]); }
  };
  const criarColaborador = async () => {
    const nome = (formColab.nome||'').trim(); const tel = String(formColab.tel||'').replace(/\D/g,'').replace(/^258/,''); const senha = (formColab.senha||'').trim(); let perc = Number(formColab.percentagem); if(isNaN(perc)) perc = 10; if(perc<0) perc=0; if(perc>100) perc=100;
    if(!nome || !senha){ alert('Nome e Palavra-passe do colaborador sao obrigatorios.'); return; }
    if(tel.length!==9){ alert('Telefone do colaborador tem de ter 9 digitos (ex: 84 123 4567).'); return; }
    const { error } = await supabase.from('colaboradores').insert([{ nome, tel, senha, percentagem: perc, ativo: true }]);
    if(error){ alert('Nao consegui criar: '+error.message+' - Corre o SQL das 3 tabelas (colaboradores) no Supabase.'); return; }
    setFormColab({nome:'', tel:'', senha:'', percentagem:'10'}); carregarColaboradores(); alert('Conta de colaborador criada! '+nome+' entra com Telefone '+tel+' e a palavra-passe que meteste.');
  };
  const alternarColaborador = async (c:any) => {
    const novo = !c.ativo; if(!confirm((novo?'ATIVAR':'DESATIVAR')+' o colaborador '+c.nome+'?')) return;
    const { error } = await supabase.from('colaboradores').update({ ativo: novo }).eq('id', c.id);
    if(error){ alert('Erro: '+error.message); return; }
    carregarColaboradores();
  };
  const verificarSenhaAdmin = async () => {
    let senhaCerta = '';
    try{ const { data } = await supabase.from('config_admin').select('senha').eq('id', 1).limit(1); senhaCerta = data?.[0]?.senha||''; }catch(e){}
    if(!senhaCerta) senhaCerta = 'wezha-admin-2026';
    if(senhaAdmin && senhaAdmin===senhaCerta){ setAdminOk(true); setSenhaAdmin(''); carregarLojasAdmin(); carregarColaboradores(); if(!senhaCerta || senhaCerta==='wezha-admin-2026') alert('Entrou como Dono da Aplicação. Corre o SQL da V37 no Supabase e muda a tua password de admin aqui dentro.'); }
    else alert('Password de admin errada.');
  };
  const bloquearLojaAdmin = async (loja:any) => {
    if(!confirm(`BLOQUEAR a loja ${loja.nome_loja} (${loja.username})? Ela deixa de conseguir entrar.`)) return;
    const { error } = await supabase.from('lojas').update({ bloqueada: true }).eq('conta_id', loja.conta_id);
    if(error){ alert('Erro bloquear: '+error.message); return; }
    carregarLojasAdmin();
  };
  const desbloquearLojaAdmin = async (loja:any) => {
    const { error } = await supabase.from('lojas').update({ bloqueada: false }).eq('conta_id', loja.conta_id);
    if(error){ alert('Erro desbloquear: '+error.message); return; }
    carregarLojasAdmin();
  };
  const apagarLojaAdmin = async (loja:any) => {
    if(!confirm(`APAGAR a loja ${loja.nome_loja} (${loja.username}) PARA SEMPRE?`)) return;
    if(!confirm(`Tens a certeza? Vai apagar a loja, os produtos e as faturas da conta ${loja.conta_id}. Nao ha voltar atras.`)) return;
    const e1 = await supabase.from('produtos_loja').delete().eq('conta_id', loja.conta_id);
    if(e1.error){ alert('Erro apagar produtos: '+e1.error.message); return; }
    const e2 = await supabase.from('faturas_loja').delete().eq('conta_id', loja.conta_id);
    if(e2.error){ alert('Erro apagar faturas: '+e2.error.message); return; }
    const e3 = await supabase.from('lojas').delete().eq('conta_id', loja.conta_id);
    if(e3.error){ alert('Erro apagar loja: '+e3.error.message); return; }
    alert(`Loja ${loja.nome_loja} apagada com tudo.`);
    carregarLojasAdmin();
  };
  const mudarSenhaAdmin = async () => {
    const nova = (novaSenhaAdmin||'').trim();
    if(nova.length<6){ alert('A password nova tem de ter pelo menos 6 caracteres.'); return; }
    const { error } = await supabase.from('config_admin').upsert([{ id: 1, senha: nova }]);
    if(error){ alert('Corre primeiro o SQL da V37 no Supabase (cria a tabela config_admin). Erro: '+error.message); return; }
    setNovaSenhaAdmin('');
    alert('Password de admin mudada! Da proxima vez entra com a nova.');
  };


  // ===== V35 - VENDAS OFFLINE 2 CAIXAS (Opcao B) + PAINEL DONO COMPLETO =====
  // Sem internet: cada caixa vende no seu telefone, a venda fica guardada no telefone.
  // No fim do dia o dono junta as vendas dos 2 caixas. Conflitos (vender o ultimo produto 2x) aparecem em vermelho.
  // PDF da venda: nasce no telefone, sem internet. WhatsApp: fica na fila e envia quando a internet voltar.
  const [destinoProdutos, setDestinoProdutos] = useState<'faturar'|'vendas'>('faturar');
  const [caixaVendas, setCaixaVendas] = useState<'Caixa 1'|'Caixa 2'>('Caixa 1');
  const [cestoVendas, setCestoVendas] = useState<any[]>([]);
  const [buscaVendas, setBuscaVendas] = useState('');
  const [clienteVendas, setClienteVendas] = useState({nome:'', tel:''});
  const [formaVendas, setFormaVendas] = useState('Dinheiro');
  const [ultimaVendaOffline, setUltimaVendaOffline] = useState<any>(null);
  const [vendasOffline, setVendasOffline] = useState<any[]>(()=>{ try{ return JSON.parse(localStorage.getItem('vendas_offline_v35')||'[]'); }catch(e){ return []; } });
  const [conflitosResolvidos, setConflitosResolvidos] = useState<any[]>(()=>{ try{ return JSON.parse(localStorage.getItem('conflitos_resolvidos_v35')||'[]'); }catch(e){ return []; } });
  const [novoNomePorId, setNovoNomePorId] = useState<any>({});
  const [fotosV35, setFotosV35] = useState<any>(()=>{ try{ return JSON.parse(localStorage.getItem('fotos_v35')||'{}'); }catch(e){ return {}; } });
  const salvarVendasOffline = (lista:any[]) => { setVendasOffline(lista); try{ localStorage.setItem('vendas_offline_v35', JSON.stringify(lista)); }catch(e){} };
  const vendidoOfflineDe = (id:any) => vendasOffline.filter((v:any)=>v.estado!=='cancelada').reduce((s:number,v:any)=>s + (v.itens||[]).filter((x:any)=>String(x.id)===String(id)).reduce((a:number,x:any)=>a+(x.qtd||0),0),0);
  const stockMostradoV35 = (p:any) => Math.max(0, (p.stockFinalLoja||0) - vendidoOfflineDe(p.id));
  const totalCestoVendas = cestoVendas.reduce((s:number,x:any)=>s + (x.preco||x.precoUnit||0)*(x.qtd||0),0);
  const adicionarAVendas = (p:any) => {
    const disp = stockMostradoV35(p);
    const noCesto = cestoVendas.find(x=>String(x.id)===String(p.id));
    if(((noCesto?.qtd||0)+1) > disp){ alert(`SEM STOCK - ${p.nome} - só tem ${disp} na loja. Não dá para vender.`); return; }
    if(noCesto) setCestoVendas(cestoVendas.map(x=>String(x.id)===String(p.id)?{...x,qtd:x.qtd+1}:x));
    else setCestoVendas([...cestoVendas, {...p, qtd:1, preco: p.precoUnit}]);
  };
  const confirmarVendaOffline = () => {
    if(cestoVendas.length===0){ alert('Cesto vazio - escolhe produtos primeiro.'); return; }
    const semStockOff = cestoVendas.filter((x:any)=> x.qtd > stockMostradoV35(x));
    if(semStockOff.length>0){ alert(`SEM STOCK - não dá para vender: ${semStockOff.map((x:any)=>`${x.nome} (quer ${x.qtd}, tem ${stockMostradoV35(x)})`).join(' | ')}`); return; }
    const venda:any = { id:'V35-'+Date.now(), data:new Date().toLocaleDateString('pt-MZ'), hora:new Date().toLocaleTimeString('pt-MZ',{hour:'2-digit',minute:'2-digit'}), caixa: caixaVendas, cliente: clienteVendas.nome||'Cliente Balcão', tel: clienteVendas.tel||'', forma: formaVendas, itens: cestoVendas.map(x=>({id:x.id, nome:x.nome, qtd:x.qtd, preco:x.preco})), total: totalCestoVendas, estado:'guardada', whatsapp: clienteVendas.tel ? 'pendente' : 'sem-numero', origem:'vendas-offline' };
    const lista = [venda, ...vendasOffline];
    salvarVendasOffline(lista);
    setUltimaVendaOffline(venda);
    setCestoVendas([]);
    alert(`Venda guardada SEM INTERNET! ${caixaVendas} - ${venda.total.toFixed(0)} MT. Baixa o PDF agora. O WhatsApp envia quando houver internet.`);
  };
  const baixarPdfVendaOffline = () => {
    const v = ultimaVendaOffline;
    if(!v){ alert('Ainda nao ha venda guardada neste telefone. Confirma uma venda primeiro.'); return; }
    const linhas = (v.itens||[]).map((x:any)=>`<tr><td>${x.nome}</td><td>${x.qtd}</td><td>${x.preco} MT</td><td>${(x.preco*x.qtd).toFixed(0)} MT</td></tr>`).join('');
    const w:any = window.open('', '_blank');
    if(!w){ alert('O navegador bloqueou. Permite popups para baixar o PDF.'); return; }
    w.document.write(`<html><head><title>Venda ${v.id}</title></head><body style="font-family:Arial;padding:16px"><h2>${lojaLogada?.nomeLoja||'WEZHA TOTSHE'}</h2><p>Venda offline - ${v.caixa} - ${v.data} ${v.hora}</p><p>Cliente: ${v.cliente} ${v.tel||''} - Pagamento: ${v.forma}</p><table border="1" cellpadding="6" cellspacing="0" width="100%"><tr><th>Produto</th><th>Qtd</th><th>Preço</th><th>Total</th></tr>${linhas}</table><h3>TOTAL: ${v.total.toFixed(0)} MT</h3><p style="font-size:11px">Venda guardada sem internet. Obrigado pela preferência!</p><script>window.onload=function(){window.print()}</script></body></html>`);
    w.document.close();
  };
  const normalizarTelMZ = (t:string) => { const d=String(t||'').replace(/[^0-9]/g,''); if(!d) return ''; if(d.startsWith('258')) return d; if(d.length===9) return '258'+d; return d; };
  const enviarWhatsAppPendente = () => {
    const p = vendasOffline.find((v:any)=>v.whatsapp==='pendente' && v.estado!=='cancelada');
    if(!p){ alert('Nenhum WhatsApp pendente.'); return; }
    const tel = normalizarTelMZ(p.tel);
    if(!tel){ alert('Esta venda nao tem telefone do cliente.'); return; }
    // V46 - SEM NUMEROS NO TEXTO: os valores vao DENTRO do recibo PDF (nao editavel).
    const texto = `Olá ${p.cliente}! Obrigado pela compra na ${lojaLogada?.nomeLoja||'nossa loja'}. Segue o seu recibo em PDF - ja baixou, vou anexar aqui.`;
    window.open('https://wa.me/'+tel+'?text='+encodeURIComponent(texto), '_blank');
    salvarVendasOffline(vendasOffline.map((v:any)=>v.id===p.id?{...v, whatsapp:'enviado'}:v));
  };
  const juntarVendasDia = () => {
    if(!vendasOffline.some((v:any)=>v.estado==='guardada')){ alert('Nada por juntar - todas as vendas ja estao juntas.'); return; }
    if(!confirm(`Juntar ${vendasOffline.filter((v:any)=>v.estado==='guardada').length} venda(s) guardada(s)?`)) return;
    salvarVendasOffline(vendasOffline.map((v:any)=>v.estado==='guardada'?{...v, estado:'juntada'}:v));
    alert('Vendas juntas! Confere os conflitos em vermelho, se houver.');
  };
  const calcularConflitosV35 = () => {
    const out:any[] = [];
    (stockProdutos||[]).forEach((p:any)=>{
      const vendido = vendidoOfflineDe(p.id);
      if(vendido > (p.stockFinalLoja||0)) out.push({ produto:p, stock:p.stockFinalLoja||0, vendido, falta: vendido-(p.stockFinalLoja||0) });
    });
    return out.filter((c:any)=>!conflitosResolvidos.includes(String(c.produto.id)));
  };
  const resolverConflitoManter = (prodId:any) => { const l=[...conflitosResolvidos, String(prodId)]; setConflitosResolvidos(l); try{ localStorage.setItem('conflitos_resolvidos_v35', JSON.stringify(l)); }catch(e){} };
  const resolverConflitoCancelar2a = (prodId:any) => {
    const comProd = vendasOffline.filter((v:any)=>v.estado!=='cancelada' && (v.itens||[]).some((x:any)=>String(x.id)===String(prodId)));
    if(comProd.length<2){ alert('So ha 1 venda com este produto.'); return; }
    const segunda = comProd[comProd.length-1];
    if(!confirm(`Cancelar a 2ª venda deste produto? Venda ${segunda.id} - ${segunda.caixa} - ${segunda.total.toFixed(0)} MT - passa a CANCELADA.`)) return;
    salvarVendasOffline(vendasOffline.map((v:any)=>v.id===segunda.id?{...v, estado:'cancelada'}:v));
    resolverConflitoManter(prodId);
  };
  const exportarExcelVendas = () => {
    const linhas:any[] = [['ID Venda','Data','Hora','Caixa','Cliente','Telefone','Forma','Produto','Qtd','Preço','Total item','Total venda','Estado','WhatsApp']];
    vendasOffline.forEach((v:any)=>{ (v.itens||[]).forEach((x:any)=>{ linhas.push([v.id, v.data, v.hora, v.caixa, String(v.cliente||'').replace(/;/g,','), v.tel||'', v.forma, String(x.nome||'').replace(/;/g,','), x.qtd, x.preco, (x.preco*x.qtd).toFixed(0), v.total.toFixed(0), v.estado, v.whatsapp]); }); });
    const csv = linhas.map((r:any)=>r.join(';')).join('\n');
    const blob = new Blob(['\ufeff'+csv], {type:'text/csv;charset=utf-8'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `vendas_offline_${new Date().toISOString().slice(0,10)}.csv`; a.click();
  };
  const importarVendasExcel = (file:any) => {
    if(!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const texto = String(reader.result||'');
        const ls = texto.split('\n').slice(1).filter((l:string)=>l.trim());
        const mapa:any = {};
        ls.forEach((l:string)=>{ const c = l.split(';'); if(c.length<9) return; const id=c[0]; if(!mapa[id]) mapa[id]={ id, data:c[1], hora:c[2], caixa:c[3], cliente:c[4], tel:c[5], forma:c[6], itens:[], total:Number(c[11])||0, estado:'guardada', whatsapp:c[13]?.trim()||'pendente', origem:'importado-excel' }; mapa[id].itens.push({ id:'imp-'+c[7], nome:c[7], qtd:Number(c[8])||0, preco:Number(c[9])||0 }); });
        const novas = Object.values(mapa).filter((v:any)=>!vendasOffline.some((x:any)=>x.id===v.id));
        if(novas.length===0){ alert('Nenhuma venda nova neste ficheiro.'); return; }
        salvarVendasOffline([...novas, ...vendasOffline] as any);
        alert(`${novas.length} venda(s) importadas! Agora carrega em Juntar vendas do dia.`);
      }catch(e){ alert('Erro a ler o ficheiro. Usa o ficheiro exportado por esta app.'); }
    };
    reader.readAsText(file);
  };
  const salvarNomeProduto = async (prod:any) => {
    const novo = (novoNomePorId[prod.id]||'').trim();
    if(!novo){ alert('Escreve o nome novo.'); return; }
    if(!confirm(`Mudar nome: ${prod.nome} -> ${novo} ?`)) return;
    const { error } = await supabase.from('produtos_loja').update({ nome: novo }).eq('id', prod.id);
    if(error){ alert('Erro mudar nome: '+error.message); return; }
    setNovoNomePorId({...novoNomePorId, [prod.id]:''});
    carregarTudo(lojaLogada.conta_id);
  };
  const salvarFotoProduto = async (prod:any, file:any) => {
    if(!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const url = reader.result as any;
      const nf = {...fotosV35, [prod.id]: url};
      setFotosV35(nf);
      try{ localStorage.setItem('fotos_v35', JSON.stringify(nf)); }catch(e){}
      let { error } = await supabase.from('produtos_loja').update({ imagem: url }).eq('id', prod.id);
      if(error){ const r2 = await supabase.from('produtos_loja').update({ foto: url }).eq('id', prod.id); error = r2.error; }
      if(error) alert('Foto guardada neste telefone. Quando houver internet, tenta outra vez para ficar no servidor.');
      carregarTudo(lojaLogada.conta_id);
    };
    reader.readAsDataURL(file);
  };
  const apagarProdutoDono = async (prod:any) => {
    if(!precoDonoOk){ alert('Sem permissão. Entra com a password de gestor.'); return; }
    if(!confirm(`APAGAR o produto ${prod.nome} para sempre?`)) return;
    if(!confirm(`Tens a certeza? ${prod.nome} vai desaparecer do Stock, Faturar e Vendas.`)) return;
    const { error } = await supabase.from('produtos_loja').delete().eq('id', prod.id);
    if(error){ alert('Erro apagar: '+error.message); return; }
    carregarTudo(lojaLogada.conta_id);
  };

  // V75 CORRIGIDO - O ERRO: o codigo antigo exigia profile.email. A tua conta entrou com TELEFONE (823832513),
  // por isso profile.email estava vazio e o codigo caia sempre no alert 'Escreve a palavra-passe...' mesmo com a password certa.
  // Agora: 1) tenta com profile.email OU authUser.email OU loja.email; 2) se a conta e de telefone (sem email),
  // a propria sessao ja prova que es o dono desta loja (authUser.id === conta_id) - desbloqueia sem re-login.
  const souDonoDaLoja = !!(authUser && lojaLogada && String(authUser.id)===String(lojaLogada.conta_id));
  const desbloquearComoDono = () => { if(!authUser){ requireAuth?.(); return; } if(!souDonoDaLoja){ alert('Esta conta nao e a dona desta loja. Entra com a conta que criou a loja.'); return; } setPrecoDonoOk(true); setSenhaDono(''); };
  const verificarSenhaDono = async () => {
    if(!authUser){ requireAuth?.(); return; }
    if(!senhaDono){ alert('Escreve a palavra-passe com que entraste na tua loja.'); return; }
    const emailDono = (profile?.email || (authUser as any)?.email || (lojaLogada as any)?.email || '').trim();
    if(!emailDono){
      // Conta de telefone, sem email no perfil: a sessao ja prova que es o dono.
      if(souDonoDaLoja){ setPrecoDonoOk(true); setSenhaDono(''); return; }
      alert('Esta conta nao tem email e nao e a dona desta loja. Entra com a conta que criou a loja.'); return;
    }
    const {error}=await supabase.auth.signInWithPassword({email:emailDono,password:senhaDono});
    if(!error){ setPrecoDonoOk(true); setSenhaDono(''); return; }
    // Se o Supabase diz 'credenciais invalidas' mas a sessao e do dono da loja, a conta entrou com telefone
    // e o email guardado nao bate com a password do telefone - nao bloquear o dono: desbloqueia pela sessao.
    if(/invalid login|invalid.*credential/i.test(error.message||'') && souDonoDaLoja){ setPrecoDonoOk(true); setSenhaDono(''); return; }
    alert('Palavra-passe errada para '+emailDono+': '+error.message+'. Se a tua conta e de telefone, carrega no botao amarelo em baixo.');
  };
  const salvarNovoPreco = async (prod:any) => {
    const novo = Number(novoPrecoPorId[prod.id]);
    if(!novo || novo<=0){ alert('Mete um preco valido'); return; }
    if(!confirm(`Mudar preco de ${prod.nome}: ${prod.precoUnit}MT -> ${novo}MT ?`)) return;
    const { error } = await supabase.from('produtos_loja').update({ preco: novo }).eq('id', prod.id);
    if(error){ alert('Erro mudar preco: '+error.message); return; }
    const reg = { produto: prod.nome, codigo: prod.codigo||'', antigo: prod.precoUnit, novo, data: new Date().toLocaleString('pt-MZ') };
    const lista = [reg, ...historicoPrecos].slice(0, 30);
    setHistoricoPrecos(lista);
    try{ localStorage.setItem(`precos_historico_${authUser.id}`, JSON.stringify(lista)); }catch(e){}
    setNovoPrecoPorId({...novoPrecoPorId, [prod.id]: ''});
    alert(`Preco mudado! ${prod.nome}: ${prod.precoUnit}MT -> ${novo}MT`);
    carregarTudo(lojaLogada.conta_id);
  };

  useEffect(()=>{
    let active=true;
    setCarregando(false);
    if(!authUser){
      setLojaLogada(null);
      setStockProdutos([]);
      setFaturas([]);
      return ()=>{active=false;};
    }
    setLojaLogada(null);
    setStockProdutos([]);
    setFaturas([]);
    // V72 FIX - NUNCA mais usa rpc('minha_loja'): essa funcao nao tem permissao para o utilizador logado
    // e bloqueava a entrada com 'permission denied'. Le direto da tabela lojas (RLS) — sem funcao, sem permissao.
    // Se ainda nao houver loja, NAO mostra erro: mostra o formulario de criar loja (e offline funciona na mesma).
    setAProcurarLoja(true);
    const tel9=String(profile?.telefone||'').replace(/\D/g,'').slice(-9);
    const filtrosLoja=['conta_id.eq.'+authUser.id];
    if(tel9 && tel9.length===9){ filtrosLoja.push('telefone.ilike.%'+tel9); filtrosLoja.push('username.ilike.%'+tel9); }
    if(profile?.email) filtrosLoja.push('email.eq.'+profile.email);
    supabase.from('lojas').select('*').or(filtrosLoja.join(',')).limit(1).then(({data,error}:any)=>{
      if(!active) return;
      setAProcurarLoja(false);
      if(error){ console.log('V89: erro ao ler lojas:', error.message); setLojaLogada(null); setStockProdutos([]); setFaturas([]); return; }
      const loja=(data&&data[0])||null;
      if(!loja){ setLojaLogada(null); setStockProdutos([]); setFaturas([]); return; }
      setLojaLogada(loja);
      setPerfilEdit({nomeLoja:loja.nome_loja||'', nuit:loja.nuit||'', endereco:loja.endereco||'', provincia:loja.provincia||'', distrito:loja.cidade||'', ramo:loja.ramo||'', tel:profile?.telefone||'', password:'', novaPassword:'', logoData:loja.logoData||'', funcionarios:loja.funcionarios||[]});
      void carregarTudo(loja.conta_id||authUser.id,()=>active);
    });
    return ()=>{active=false;};
  },[authUser?.id,profile?.telefone]);
  useEffect(()=>{
    if(!authUser?.id) { setHistoricoPrecos([]); return; }
    try{ setHistoricoPrecos(JSON.parse(localStorage.getItem(`precos_historico_${authUser.id}`)||'[]')); }
    catch(error:any){ alert('Erro ao ler o histórico local de preços: '+String(error?.message||error)); setHistoricoPrecos([]); }
  },[authUser?.id]);
  useEffect(()=>{ if(lojaLogada?.conta_id){ try{ const v=JSON.parse(localStorage.getItem(`loja_fornecedores_${lojaLogada.conta_id}`)||'[]'); setFornecedores(v); }catch(e){ setFornecedores([]); } try{ const f=JSON.parse(localStorage.getItem(`loja_fechos_${lojaLogada.conta_id}`)||'[]'); setFechos(f); }catch(e){ setFechos([]); } } },[lojaLogada?.conta_id]);

  const carregarTudo = async (conta_id:string,isCurrent:()=>boolean=()=>true) => {
    setCarregando(true);
    const { data: prods, error: errP } = await supabase.from('produtos_loja').select('*').eq('conta_id', conta_id).order('created_at',{ascending:true});
    if(!isCurrent()) return;
    if(errP) console.error(errP);
    const lista = (prods||[]).map((p:any)=>{
      const stockInicialArm = p.stock_inicial_armazem ?? p.stock_armazem ?? 0;
      const entrada = p.entrada ?? 0;
      const saida = p.saida ?? 0;
      const stockFinalArm = stockInicialArm + entrada - saida;
      const stockInicialLoja = p.stock_inicial_loja ?? p.stock_loja ?? 0;
      const recepcao = p.recepcao ?? 0;
      const vendaHoje = p.venda_hoje ?? 0;
      const stockFinalLoja = stockInicialLoja + recepcao - vendaHoje;
      return {...p, codigo:p.codigo||`COD-${Math.floor(Math.random()*90000)+10000}`, dataEntrada:p.created_at?new Date(p.created_at).toISOString().slice(0,10):dataStockDiario, stockInicialArmazem:stockInicialArm, entrada, saida, stockFinalArmazem:stockFinalArm, stockInicialLoja, recepcao, vendaHoje, stockFinalLoja, stockTotal:stockFinalArm+stockFinalLoja, precoUnit:p.preco||0, armazem:p.armazem||'Matola - Principal'};
    });
    lista.forEach((p:any)=>{ if(fotosV35[p.id]) p.imagem = fotosV35[p.id]; }); setStockProdutos(lista);
    // FIX RELATORIOS/FATURAS RECENTES/FECHAR: carregar faturas reais do Supabase (antes setFaturas([]) apagava tudo)
    const { data: fats, error: errF } = await supabase.from('faturas_loja').select('*').eq('conta_id', conta_id).order('created_at',{ascending:false});
    if(!isCurrent()) return;
    if(errF) console.error('Erro ao ler faturas_loja:', errF);
    setFaturas((fats as any)||[]);
    setCarregando(false);
  };

  const salvarNovoItemReal = async () => {
    if(!formNovoItem.nome || !formNovoItem.codigo){ alert('Código e Nome'); return; }
    const novo:any = { conta_id: lojaLogada.conta_id, codigo: formNovoItem.codigo, nome: formNovoItem.nome, cat: formNovoItem.categoria, preco: parseFloat(formNovoItem.preco)||0, stock_armazem: parseInt(formNovoItem.stockInicialArmazem)||0, stock_loja: parseInt(formNovoItem.stockInicialLoja)||0, stock_inicial_armazem: parseInt(formNovoItem.stockInicialArmazem)||0, stock_inicial_loja: parseInt(formNovoItem.stockInicialLoja)||0, entrada:0, saida:0, recepcao:0, venda_hoje:0, armazem: formNovoItem.armazem, marca: formNovoItem.marca };
    const { error } = await supabase.from('produtos_loja').insert([novo]); if(error) alert(error.message); else { setMostrarNovoItem(false); setFormNovoItem({codigo:'', nome:'', marca:'', categoria:'Cimento', preco:'', stockInicialArmazem:'', stockInicialLoja:'', armazem:'Matola - Principal'}); carregarTudo(lojaLogada.conta_id); }
  };

  const fazerEntradaReal = async () => {
    if(!produtoSelecionado){ alert('Escolhe o produto primeiro - abre o seletor no topo do modal.'); return; }
    if(!qtdEntrada){ alert('Escreve a quantidade.'); return; }
    const qtd = parseInt(qtdEntrada)||0;
    const novoEntrada = produtoSelecionado.entrada + qtd;
    const novoFinalArm = produtoSelecionado.stockInicialArmazem + novoEntrada - produtoSelecionado.saida;
    await supabase.from('produtos_loja').update({ entrada: novoEntrada, stock_armazem: novoFinalArm }).eq('id', produtoSelecionado.id);
    alert(`Entrada [F5] - ${qtd} - finalArm ${novoFinalArm}`); setMostrarEntrada(false); setQtdEntrada(''); setProdutoSelecionado(null); carregarTudo(lojaLogada.conta_id);
  };

  const fazerSaidaReal = async () => {
    if(!produtoSelecionado){ alert('Escolhe o produto primeiro - abre o seletor no topo do modal.'); return; }
    if(!qtdSaida){ alert('Escreve a quantidade.'); return; }
    const qtd = parseInt(qtdSaida)||0;
    if(tipoSaida==='saida_usa'){
      if(qtd > produtoSelecionado.stockFinalArmazem){ alert('Stock insuficiente'); return; }
      const novoSaida = produtoSelecionado.saida + qtd;
      const novoFinalArm = produtoSelecionado.stockInicialArmazem + produtoSelecionado.entrada - novoSaida;
      await supabase.from('produtos_loja').update({ saida: novoSaida, stock_armazem: novoFinalArm }).eq('id', produtoSelecionado.id);
    } else {
      if(qtd > produtoSelecionado.stockFinalArmazem){ alert('Stock insuficiente'); return; }
      const novoSaida = produtoSelecionado.saida + qtd;
      const novoFinalArm = produtoSelecionado.stockInicialArmazem + produtoSelecionado.entrada - novoSaida;
      const novaRecepcao = produtoSelecionado.recepcao + qtd;
      const novoFinalLoja = produtoSelecionado.stockInicialLoja + novaRecepcao - produtoSelecionado.vendaHoje;
      await supabase.from('produtos_loja').update({ saida: novoSaida, stock_armazem: novoFinalArm, recepcao: novaRecepcao, stock_loja: novoFinalLoja }).eq('id', produtoSelecionado.id);
    }
    setMostrarSaida(false); setQtdSaida(''); setProdutoSelecionado(null); carregarTudo(lojaLogada.conta_id);
  };

  const adicionarAoFaturar = (p:any) => {
    const disp = p.stockFinalLoja;
    const noCarrinho = produtosFat.find(x=>x.id===p.id);
    if((noCarrinho?.qtd||0)+1 > disp){ alert(`SEM STOCK - ${p.nome} - só tem ${disp} na loja. Não dá para vender.`); return; }
    if(noCarrinho) setProdutosFat(produtosFat.map(x=>x.id===p.id?{...x,qtd:x.qtd+1}:x));
    else setProdutosFat([...produtosFat, {...p, qtd:1, desc:0, preco: p.precoUnit}]);
  };

  // NUMERO FATURA - 01TM06/11/26 : 01=numero do dia+turno, TM=turno, 06/11/26=data. Reinicia cada dia e cada turno.
  const gerarNumeroFatura = (turnoNome:string) => {
    const hoje = new Date();
    const dd = String(hoje.getDate()).padStart(2,'0');
    const mm = String(hoje.getMonth()+1).padStart(2,'0');
    const yy = String(hoje.getFullYear()).slice(2);
    const dataCurta = `${dd}/${mm}/${yy}`;
    const codTurno = turnoNome==='Manha' ? 'TM' : turnoNome==='Tarde' ? 'TT' : 'TN';
    const hojeISO = hoje.toISOString().slice(0,10);
    const hojePT = hoje.toLocaleDateString('pt-MZ');
    const count = (faturas||[]).filter((fat:any)=>{
      const nf = String(fat.numero_fatura||'');
      if(nf && nf.includes(codTurno+dataCurta)) return true;
      if(nf) return false;
      const d = String(fat.data||fat.created_at||'');
      const isHoje = d.slice(0,10)===hojeISO || d.includes(hojePT) || d.includes(`${dd}/${mm}/${hoje.getFullYear()}`);
      return isHoje;
    }).length;
    const seq = String(count+1).padStart(2,'0');
    return `${seq}${codTurno}${dataCurta}`;
  };

  // V75.2 - Documentos de VIATURAS (folhas de papel): so aparecem quando o ramo e Venda de Viaturas e Acessorios.
  const ramoViaturas = String(perfilEdit.ramo || (lojaLogada as any)?.ramo || '').toLowerCase().includes('viatura');
  const [tipoDocViatura, setTipoDocViatura] = useState<any>('COTAÇÃO');
  const [docVCliente, setDocVCliente] = useState({nome:'', morada:'', email:'', nuit:'', tel:'', fax:''});
  const [docVViatura, setDocVViatura] = useState({marca:'', chacim:'', motor:'', modelo:'', cor:'', combustivel:'', cilindrada:'', capacidade:'', origem:''});
  const [docVExtra, setDocVExtra] = useState({validadeDias:'7', prazoEntrega:'', condPagamento:'', guiaRemessa:'', requisicao:'', extenso:'', proveniente:'', formaPagamento:'Em numerario', chequeNum:'', contaBanco:'', nib:''});
  // V76 - Registo de viatura como produto da loja (prototipo aprovado)
  const FOTOS_VIATURA = ['Frente','Traseira','Lado esquerdo','Lado direito','Interior','Motor / Painel'];
  const [formViatura, setFormViatura] = useState({tipo:'Carro', marca:'', modelo:'', ano:'', matricula:'', chacim:'', motor:'', cor:'', combustivel:'Gasolina', caixa:'Manual', quilometragem:'', cilindrada:'', capacidade:'', origem:'', estado:'Usado', preco:'', negociavel:'Sim', provincia:'', distrito:'', bairro:'', parque:'', referencia:'', contacto:'', descricao:''});
  const [fotosViatura, setFotosViatura] = useState<string[]>(['','','','','','']);
  const [mostrarFormViatura, setMostrarFormViatura] = useState(false);
  const [viaturaEditandoId, setViaturaEditandoId] = useState<any>(null);
  const [viaturaVer, setViaturaVer] = useState<any>(null);
  const [salvandoViatura, setSalvandoViatura] = useState(false);
  const [viaturasLoja, setViaturasLoja] = useState<any[]>([]);
  const [viaturaSelecionada, setViaturaSelecionada] = useState<any>(null);
  const carregarViaturasLoja = async () => { if(!lojaLogada?.conta_id) return; const {data,error} = await supabase.from('viaturas_loja').select('*').eq('conta_id', String(lojaLogada.conta_id)).order('created_at',{ascending:false}); if(error){ console.log('viaturas_loja:',error.message); setViaturasLoja([]); return; } setViaturasLoja(data||[]); };
  useEffect(()=>{ if(ramoViaturas) carregarViaturasLoja(); },[lojaLogada?.conta_id, ramoViaturas]);
  const numeroPorExtenso = (valor:number) => {
    const n = Math.round(Math.abs(valor||0));
    if(n===0) return 'Zero meticais';
    const u=['','um','dois','tres','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','catorze','quinze','dezasseis','dezassete','dezoito','dezanove'];
    const d=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
    const c=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
    const ate999=(x:number):string=>{ if(x===0) return ''; if(x===100) return 'cem'; const partes:string[]=[]; const cent=Math.floor(x/100), resto=x%100; if(cent) partes.push(c[cent]); if(resto<20){ if(resto) partes.push(u[resto]); } else { partes.push(d[Math.floor(resto/10)]); if(resto%10) partes.push(u[resto%10]); } return partes.join(' e '); };
    const partes:string[]=[]; const milhoes=Math.floor(n/1000000), mil=Math.floor((n%1000000)/1000), resto=n%1000;
    if(milhoes) partes.push(milhoes===1?'um milhao':ate999(milhoes)+' milhoes');
    if(mil) partes.push(mil===1?'mil':ate999(mil)+' mil');
    if(resto) partes.push(ate999(resto));
    const texto=partes.join(mil||milhoes ? (resto&&resto<100?' e ':' ') : ' ');
    return texto.charAt(0).toUpperCase()+texto.slice(1)+' meticais';
  };
  const preencherDocViaturaAutomatico = (v:any) => {
    if(!v) return;
    setViaturaSelecionada(v);
    setFormViatura((f:any)=>({...f, tipo:v.tipo||f.tipo, marca:v.marca||'', modelo:v.modelo||'', ano:v.ano||'', matricula:v.matricula||'', chacim:v.chacim||'', motor:v.motor||'', cor:v.cor||'', combustivel:v.combustivel||f.combustivel, caixa:v.caixa||f.caixa, quilometragem:v.quilometragem||'', cilindrada:v.cilindrada||'', capacidade:v.capacidade||'', origem:v.origem||'', estado:v.estado||f.estado, preco:String(v.preco||f.preco||''), negociavel:v.negociavel||f.negociavel, provincia:v.provincia||'', distrito:v.distrito||'', bairro:v.bairro||'', parque:v.parque||'', referencia:v.referencia||'', contacto:v.contacto||'', descricao:v.descricao||''}));
    setDocVViatura({marca:v.marca||'', chacim:v.chacim||'', motor:v.motor||'', modelo:[v.modelo,v.ano].filter(Boolean).join(' '), cor:v.cor||'', combustivel:v.combustivel||'', cilindrada:v.cilindrada||'', capacidade:v.capacidade||'', origem:v.origem||''});
    setDocVExtra((x:any)=>({...x, proveniente:x.proveniente||('Venda de '+(v.tipo||'viatura')+' '+[v.marca,v.modelo,v.ano,v.matricula].filter(Boolean).join(' '))}));
  };
  // Busca a viatura TODA no Supabase a partir do produto selecionado e preenche o documento
  const buscarPreencherViaturaCompleta = async (p:any, avisar:boolean) => {
    setDocVCliente((cli:any)=>({...cli, nome:nomeFat||cli.nome||'', tel:telFat||cli.tel||'', nuit:nuitFat||cli.nuit||''}));
    if(!p){ if(avisar) alert('Seleciona primeiro a viatura no Faturar, depois clica neste botao.'); return false; }
    const partes = String(p.nome||'').trim().split(/\s+/).filter(Boolean);
    const tipoConhecido = ['carro','mota','motocicleta','camioneta','autocarro','viatura'].includes((partes[0]||'').toLowerCase());
    const marcaNome = tipoConhecido?partes[1]||'':partes[0]||'';
    const modeloNome = partes.slice(tipoConhecido?2:1).join(' ');
    let v:any = null;
    try{
      let q:any = await supabase.from('viaturas_loja').select('*').eq('produto_id', String(p.id)).maybeSingle();
      v = q.data || null;
      if(!v && p.codigo){ q = await supabase.from('viaturas_loja').select('*').eq('codigo', String(p.codigo)).maybeSingle(); v = q.data || null; }
      if(!v && marcaNome){ q = await supabase.from('viaturas_loja').select('*').ilike('marca', marcaNome); const lista:any[] = q.data||[]; v = lista.find((x:any)=> String(p.nome||'').toLowerCase().includes(String(x.modelo||'').toLowerCase()) && x.modelo) || (lista.length===1?lista[0]:null); }
    }catch(e){}
    if(v){ preencherDocViaturaAutomatico(v); if(avisar) alert('Preenchido automaticamente: '+[v.tipo,v.marca,v.modelo,v.ano,v.matricula].filter(Boolean).join(' ')+' — chassi, motor, cor, combustivel, cilindrada, capacidade e origem vieram do registo da viatura.'); return true; }
    setDocVViatura({marca:marcaNome, chacim:'', motor:'', modelo:modeloNome, cor:'', combustivel:'', cilindrada:'', capacidade:'', origem:''});
    if(avisar) alert('Esta viatura ainda NAO esta registada em viaturas_loja. So existe como produto com o nome "'+String(p.nome||'')+'", por isso so consigo preencher marca e modelo.\n\nPara preencher tudo automaticamente, regista a viatura uma vez em Produtos, no formulario da viatura (marca, modelo, ano, matricula, chassi, motor, cor, combustivel, cilindrada, capacidade, origem, localizacao e 6 fotos), guarda, seleciona esse produto no Faturar e clica outra vez neste botao.');
    return false;
  };
  useEffect(()=>{ if(ramoViaturas && ['vender','vendas','fornecedores','clientes','caixa','fechar','relatorios'].includes(negocioTab)) setNegocioTab('painel'); },[ramoViaturas, negocioTab]);
  const [mostrarMinhasViaturas, setMostrarMinhasViaturas] = useState(false);
  const selecionarViaturaDoc = (v:any) => { preencherDocViaturaAutomatico(v); const nomeV=[v.tipo,v.marca,v.modelo,v.ano].filter(Boolean).join(' '); setProdutosFat([{id:String(v.produto_id||v.id), nome:nomeV, codigo:v.codigo||'', qtd:1, desc:0, preco:Number(v.preco||0), precoUnit:Number(v.preco||0)}]); setUltimoProdutoDoc(String(v.produto_id||v.id)+'|'+nomeV); setMostrarMinhasViaturas(false); };
  const abrirDocViatura = (tipo:any) => { setTipoDocViatura(tipo); setNegocioTab('faturar'); setMostrarMenu(false); const p:any = produtosFat[produtosFat.length-1]; if(p) buscarPreencherViaturaCompleta(p,false); setTimeout(()=>{ try{ document.getElementById('formulario-doc-viatura')?.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){} }, 350); };
  const [ultimoProdutoDoc, setUltimoProdutoDoc] = useState('');
  // AUTOMATICO: ao SELECIONAR o produto, preenche logo o documento. Produto novo = preenche de novo.
  useEffect(()=>{
    if(!ramoViaturas) return;
    setDocVCliente((cli:any)=>({...cli, nome:nomeFat||cli.nome||'', tel:telFat||cli.tel||'', nuit:nuitFat||cli.nuit||''}));
    const p:any = produtosFat[produtosFat.length-1];
    if(!p){ if(ultimoProdutoDoc) setUltimoProdutoDoc(''); return; }
    const chaveProduto = String(p.id||'')+'|'+String(p.nome||'');
    if(chaveProduto===ultimoProdutoDoc) return;
    setUltimoProdutoDoc(chaveProduto);
    const nomeProduto = String(p.nome||'').toLowerCase();
    const match = (viaturasLoja||[]).find((v:any)=> String(v.produto_id||'')===String(p.id||'') || (v.codigo && String(v.codigo)===String(p.codigo||'')) || (v.marca && v.modelo && nomeProduto.includes(String(v.marca).toLowerCase()) && nomeProduto.includes(String(v.modelo).toLowerCase())));
    const preencherDoNome = () => {
      const partes = String(p.nome||'').trim().split(/\s+/).filter(Boolean);
      const tipoConhecido = ['carro','mota','motocicleta','camioneta','autocarro','viatura'].includes((partes[0]||'').toLowerCase());
      setViaturaSelecionada(null);
      setDocVViatura({marca:(tipoConhecido?partes[1]||'':partes[0]||''), chacim:'', motor:'', modelo:partes.slice(tipoConhecido?2:1).join(' '), cor:'', combustivel:'', cilindrada:'', capacidade:'', origem:''});
      setFormViatura((f:any)=>({...f, tipo:tipoConhecido?partes[0]:f.tipo, marca:(tipoConhecido?partes[1]||'':partes[0]||''), modelo:partes.slice(tipoConhecido?2:1).join(' '), preco:String(p.preco||p.precoUnit||f.preco||'')}));
    };
    if(match){ preencherDocViaturaAutomatico(match); return; }
    preencherDoNome();
    // Se a viatura guardada nao estava na lista (conta_id diferente), busca directo pelo produto
    buscarPreencherViaturaCompleta(p, false);
  },[ramoViaturas, produtosFat, viaturasLoja, nomeFat, telFat, nuitFat, ultimoProdutoDoc]);
  // AUTOMATICO: valor por extenso segue o total do carrinho/preco
  useEffect(()=>{
    if(!ramoViaturas) return;
    const totAuto = produtosFat.length ? produtosFat.reduce((s:any,p:any)=>s+Number(p.preco||0)*Number(p.qtd||1)*(1-Number(p.desc||0)/100),0) : (parseFloat(formViatura.preco)||0);
    if(totAuto>0) setDocVExtra((x:any)=> x.extenso===numeroPorExtenso(totAuto) ? x : {...x, extenso:numeroPorExtenso(totAuto)});
  },[ramoViaturas, produtosFat, formViatura.preco]);

  const lerFotoViatura = (idx:number, file:any) => { if(!file) return; const r=new FileReader(); r.onload=()=>{ const img=new Image(); img.onload=()=>{ const cv=document.createElement('canvas'); const max=900; const esc=Math.min(1, max/Math.max(img.naturalWidth||max, img.naturalHeight||max)); cv.width=Math.round((img.naturalWidth||max)*esc); cv.height=Math.round((img.naturalHeight||max)*esc); const ctx=cv.getContext('2d'); if(ctx){ ctx.drawImage(img,0,0,cv.width,cv.height); const url=cv.toDataURL('image/jpeg',0.72); setFotosViatura(prev=>prev.map((f,i)=>i===idx?url:f)); } }; img.src=String(r.result||''); }; r.readAsDataURL(file); };
  const limparFormViatura = () => { setViaturaEditandoId(null); setFormViatura({tipo:'Carro', marca:'', modelo:'', ano:'', matricula:'', chacim:'', motor:'', cor:'', combustivel:'Gasolina', caixa:'Manual', quilometragem:'', cilindrada:'', capacidade:'', origem:'', estado:'Usado', preco:'', negociavel:'Sim', provincia:'', distrito:'', bairro:'', parque:'', referencia:'', contacto:'', descricao:''}); setFotosViatura(['','','','','','']); };
  const editarViaturaRegistada = (v:any) => { setViaturaEditandoId(v.id); setViaturaSelecionada(v); setFormViatura({tipo:v.tipo||'Carro',marca:v.marca||'',modelo:v.modelo||'',ano:v.ano||'',matricula:v.matricula||'',chacim:v.chacim||'',motor:v.motor||'',cor:v.cor||'',combustivel:v.combustivel||'Gasolina',caixa:v.caixa||'Manual',quilometragem:v.quilometragem||'',cilindrada:v.cilindrada||'',capacidade:v.capacidade||'',origem:v.origem||'',estado:v.estado||'Usado',preco:String(v.preco||''),negociavel:v.negociavel||'Sim',provincia:v.provincia||'',distrito:v.distrito||'',bairro:v.bairro||'',parque:v.parque||'',referencia:v.referencia||'',contacto:v.contacto||'',descricao:v.descricao||''}); const f:any[] = Array.isArray(v.fotos)?v.fotos:[]; setFotosViatura([f[0]||'',f[1]||'',f[2]||'',f[3]||'',f[4]||'',f[5]||'']); setViaturaVer(null); setMostrarFormViatura(true); setNegocioTab('stock'); };
  const guardarViaturaProduto = async () => {
    if(!formViatura.marca.trim() || !formViatura.modelo.trim()){ alert('Escreve Marca e Modelo da viatura.'); return; }
    if(!(parseFloat(formViatura.preco)>0)){ alert('Escreve o Preco de venda da viatura.'); return; }
    if(!formViatura.provincia.trim() || !formViatura.distrito.trim() || !formViatura.bairro.trim()){ alert('Escreve a Localizacao da viatura: Provincia, Distrito/Cidade e Bairro.'); return; }
    const fotos = fotosViatura.filter(Boolean);
    if(fotos.length<6){ alert('Carrega as 6 fotos da viatura: Frente, Traseira, Lado esquerdo, Lado direito, Interior e Motor/Painel. Faltam '+(6-fotos.length)+'.'); return; }
    setSalvandoViatura(true);
    try{
      if(viaturaEditandoId){
        const nomeEdit = [formViatura.tipo, formViatura.marca, formViatura.modelo, formViatura.ano].filter(Boolean).join(' ');
        const localEdit = [formViatura.parque, formViatura.bairro, formViatura.distrito, formViatura.provincia, formViatura.referencia].filter(Boolean).join(' - ');
        const dadosEdit:any = { tipo:formViatura.tipo, marca:formViatura.marca, modelo:formViatura.modelo, ano:formViatura.ano, matricula:formViatura.matricula, chacim:formViatura.chacim, motor:formViatura.motor, cor:formViatura.cor, combustivel:formViatura.combustivel, caixa:formViatura.caixa, quilometragem:formViatura.quilometragem, cilindrada:formViatura.cilindrada, capacidade:formViatura.capacidade, origem:formViatura.origem, estado:formViatura.estado, preco:parseFloat(formViatura.preco)||0, negociavel:formViatura.negociavel, provincia:formViatura.provincia, distrito:formViatura.distrito, bairro:formViatura.bairro, parque:formViatura.parque, referencia:formViatura.referencia, localizacao:localEdit, contacto:formViatura.contacto, descricao:formViatura.descricao, fotos };
        const ru:any = await supabase.from('viaturas_loja').update(dadosEdit).eq('id', viaturaEditandoId).select().single();
        if(ru.error){ alert('Erro a guardar alteracoes: '+ru.error.message); return; }
        if(ru.data?.produto_id){ await supabase.from('produtos_loja').update({nome:nomeEdit, preco:parseFloat(formViatura.preco)||0, marca:formViatura.marca, imagem:fotos[0]}).eq('id', ru.data.produto_id); }
        setViaturaSelecionada(ru.data); preencherDocViaturaAutomatico(ru.data);
        alert('Alteracoes guardadas: '+nomeEdit);
        limparFormViatura(); setMostrarFormViatura(false); setNegocioTab('registadas');
        carregarTudo(lojaLogada.conta_id); carregarViaturasLoja();
        return;
      }
      const codigo = 'VIA-' + Date.now().toString().slice(-8);
      const nome = [formViatura.tipo, formViatura.marca, formViatura.modelo, formViatura.ano].filter(Boolean).join(' ');
      const localizacao = [formViatura.parque, formViatura.bairro, formViatura.distrito, formViatura.provincia, formViatura.referencia].filter(Boolean).join(' - ');
      const base:any = { conta_id: lojaLogada.conta_id, codigo, nome, cat:'Venda de Viaturas e Acessorios', preco: parseFloat(formViatura.preco)||0, stock_armazem:0, stock_loja:1, stock_inicial_armazem:0, stock_inicial_loja:1, entrada:0, saida:0, recepcao:0, venda_hoje:0, armazem:'Loja - Viaturas', marca: formViatura.marca };
      let r:any = await supabase.from('produtos_loja').insert([{...base, imagem:fotos[0]}]).select().single();
      if(r.error && /could not find.*column|schema cache/i.test(r.error.message||'')) r = await supabase.from('produtos_loja').insert([base]).select().single();
      if(r.error){ alert('Erro a guardar viatura: '+r.error.message); return; }
      const registoViatura:any = { conta_id: String(lojaLogada.conta_id), produto_id: r.data?.id?String(r.data.id):null, codigo, tipo:formViatura.tipo, marca:formViatura.marca, modelo:formViatura.modelo, ano:formViatura.ano, matricula:formViatura.matricula, chacim:formViatura.chacim, motor:formViatura.motor, cor:formViatura.cor, combustivel:formViatura.combustivel, caixa:formViatura.caixa, quilometragem:formViatura.quilometragem, cilindrada:formViatura.cilindrada, capacidade:formViatura.capacidade, origem:formViatura.origem, estado:formViatura.estado, preco:parseFloat(formViatura.preco)||0, negociavel:formViatura.negociavel, provincia:formViatura.provincia, distrito:formViatura.distrito, bairro:formViatura.bairro, parque:formViatura.parque, referencia:formViatura.referencia, localizacao, contacto:formViatura.contacto, descricao:formViatura.descricao, fotos, stock:1, estado_venda:'disponivel' };
      const rv:any = await supabase.from('viaturas_loja').insert([registoViatura]).select().single();
      if(rv.error){ if(r.data?.id) await supabase.from('produtos_loja').delete().eq('id', r.data.id); alert('NAO GUARDEI A VIATURA: '+rv.error.message+' — Corre o SQL das viaturas no Supabase e tenta outra vez. Nada ficou fingido.'); return; }
      setViaturaSelecionada(rv.data);
      setDocVViatura({marca:formViatura.marca, chacim:formViatura.chacim, motor:formViatura.motor, modelo:formViatura.modelo, cor:formViatura.cor, combustivel:formViatura.combustivel, cilindrada:formViatura.cilindrada, capacidade:formViatura.capacidade, origem:formViatura.origem});
      alert('Viatura guardada como produto da loja: '+nome+' - Stock 1 unidade unica, sem armazem. Ja podes Associar a Encontrar e emitir Cotacao, Factura, Guia de Entrega ou Recibo no Faturar.');
      setFormViatura({tipo:'Carro', marca:'', modelo:'', ano:'', matricula:'', chacim:'', motor:'', cor:'', combustivel:'Gasolina', caixa:'Manual', quilometragem:'', cilindrada:'', capacidade:'', origem:'', estado:'Usado', preco:'', negociavel:'Sim', provincia:'', distrito:'', bairro:'', parque:'', referencia:'', contacto:'', descricao:''});
      setFotosViatura(['','','','','','']); setMostrarFormViatura(false); setNegocioTab('registadas');
      carregarTudo(lojaLogada.conta_id); carregarViaturasLoja();
    } finally { setSalvandoViatura(false); }
  };
  // V75.1 - COTAÇÃO + RECIBO: usam o mesmo carrinho do Faturar (produtosFat, cliente, totais). NAO baixam stock, NAO gravam no Supabase. So geram PDF para baixar / WhatsApp.
  const gerarDocCotacaoRecibo = async (tipo:'COTAÇÃO'|'RECIBO') => {
    if(produtosFat.length===0){ alert('Adicione produtos primeiro'); return; }
    const nomeCli = (nomeFat||telFat||'Cliente Balcao').trim();
    const numeroDoc = gerarNumeroFatura(caixaTurno);
    const dataHoje = new Date().toLocaleDateString('pt-MZ');
    const titulo = tipo==='COTAÇÃO' ? 'Cotacao' : 'Recibo';
    const dizeres = tipo==='COTAÇÃO'
      ? ['Validade: 7 dias. Precos validos ate ' + new Date(Date.now()+7*24*3600*1000).toLocaleDateString('pt-MZ') + '.', 'Esta cotacao NAO e fatura e NAO baixa stock.']
      : ['Recebemos de ' + nomeCli + ' o valor acima, referente aos itens listados.', '', 'Assinatura da loja: ______________________'];
    // Logo igual ao da Factura
    const logoAtual = perfilEdit.logoData || lojaLogada?.logoData || '';
    let logoJpeg = '';
    if(logoAtual){
      try{
        const imgLogo = new Image();
        await Promise.race([new Promise((res, rej)=>{ imgLogo.onload=res; imgLogo.onerror=rej; imgLogo.src=logoAtual; }), new Promise(res=>setTimeout(res, 3000))]);
        const cv = document.createElement('canvas'); const lado = Math.min(imgLogo.naturalWidth||120, imgLogo.naturalHeight||120, 300);
        cv.width=lado; cv.height=lado; const ctx=cv.getContext('2d'); if(ctx){ ctx.drawImage(imgLogo, 0, 0, lado, lado); const dj = cv.toDataURL('image/jpeg', 0.85); logoJpeg = dj.split(',')[1]||''; }
      }catch(e){}
    }
    const b = gerarPdfFatura({ logoJpeg, loja: lojaLogada?.nome_loja||'', nuit: lojaLogada?.nuit||'', telLoja: lojaLogada?.username||'', endereco: (lojaLogada?.endereco||'Maputo') + ' - ' + (lojaLogada?.cidade||''), cliente: nomeCli, telCliente: telFat||'', nuitCliente: nuitFat||'-', numero: numeroDoc, data: dataHoje, turno: caixaTurno==='Manha'?'TM - Manha':caixaTurno==='Tarde'?'TT - Tarde':'TN - Noite', status: tipo==='COTAÇÃO'?'COTACAO':'PAGO', titulo, dizeres, itens: produtosFat.map((p:any)=>({ nome:p.nome, codigo:p.codigo||'', qtd:p.qtd, preco:p.preco, desc:p.desc||0, sub:Number(p.preco)*Number(p.qtd)*(1-Number(p.desc||0)/100) })), subtotal: subtotalFat, desconto: descFat, subtotalLiq: liqFat, ivaPerc: ivaTipo, ivaValor: ivaVal, total: totalFat });
    const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href=u; a.download = titulo + ' ' + numeroDoc + ' - ' + nomeCli + '.pdf'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(u), 2000);
    const linhas = [titulo + ' No: ' + numeroDoc + ' - ' + (lojaLogada?.nome_loja||''), 'Cliente: ' + nomeCli, ...produtosFat.map((p:any)=> p.nome + ' x' + p.qtd + ' = ' + (Number(p.preco)*Number(p.qtd)*(1-Number(p.desc||0)/100)).toFixed(0) + 'MT'), 'TOTAL: ' + totalFat.toFixed(0) + 'MT', ...dizeres];
    const numBruto = String(telFat||'').replace(/\D/g,''); const num = numBruto.length===9 ? '258'+numBruto : numBruto;
    if(num){ window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(linhas.join('\n')), '_blank'); }
    alert(tipo + ' ' + numeroDoc + ' gerada! PDF baixado' + (num ? ' + WhatsApp aberto' : '') + '. Stock NAO foi alterado.');
  };



  // V77 - PDF documento viatura: MESMO cabecalho da factura do Vender (logo 60x60, loja, NUIT|Tel, endereco, cliente a direita, faixa amarela), viatura em TABELA, rodape endereco/contacto/loja/data emissao
  const gerarPdfDocumentoViatura = async (d:any) => {
    const logoAtual = perfilEdit.logoData || lojaLogada?.logoData || '';
    let logoJpeg='', logoW=120, logoH=120;
    if(logoAtual){ try{ const img=new Image(); await Promise.race([new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=logoAtual;}), new Promise(res=>setTimeout(res,3000))]); const cv=document.createElement('canvas'); const lado=Math.min(img.naturalWidth||120,img.naturalHeight||120,300); cv.width=lado; cv.height=lado; const ctx=cv.getContext('2d'); if(ctx){ ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,lado,lado); ctx.drawImage(img,0,0,lado,lado); logoJpeg=cv.toDataURL('image/jpeg',0.85).split(',')[1]||''; logoW=lado; logoH=lado; } }catch(e){} }
    const logoBin = logoJpeg ? (()=>{try{return atob(logoJpeg);}catch(e){return '';}})() : '';
    const limpa=(s:any)=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,' ');
    const esc=(s:any)=>limpa(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
    const txt=(f:string,sz:number,x:number,y:number,s:any)=>`0 0 0 rg BT /${f} ${sz} Tf 1 0 0 1 ${x} ${y} Tm (${esc(s)}) Tj ET `;
    const rect=(x:number,y:number,w:number,h:number,r:number,g:number,b:number,fill:boolean)=>`${r} ${g} ${b} ${fill?'rg':'RG'} ${x} ${y} ${w} ${h} re ${fill?'f':'S'} `;
    const linha=(x1:number,y1:number,x2:number,y2:number)=>`0.5 0.5 0.5 RG ${x1} ${y1} m ${x2} ${y2} l S `;
    let c='';
    // CABECALHO IGUAL A FACTURA
    if(logoBin) c+=`q 60 0 0 60 40 765 cm /Im1 Do Q `;
    else c+=`0.12 0.18 0.29 rg 40 765 60 60 re f 1 1 1 rg BT /F2 26 Tf 1 0 0 1 60 785 Tm (${esc(String(d.loja||'A').charAt(0))}) Tj ET `;
    c+=txt('F2',15,110,800,d.loja);
    c+=txt('F1',9,110,786,'NUIT: '+d.nuit+' | Tel: +'+d.telLoja);
    c+=txt('F1',9,110,774,d.endereco);
    c+=txt('F1',9,330,800,'Cliente: '+d.cliente);
    c+=txt('F1',9,330,788,'Tel: '+d.telCliente);
    c+=txt('F1',9,330,776,'NUIT: '+d.nuitCliente);
    c+=txt('F1',9,330,764,'Morada: '+String(d.moradaCliente||'-').slice(0,38));
    c+=txt('F1',9,330,752,'Data: '+d.data);
    c+=txt('F1',9,330,740,d.titulo+' No: '+d.numero);
    c+=txt('F1',9,330,728,'Turno: '+d.turno);
    c+=txt('F1',9,330,716,'Vendido por: Dono');
    c+=rect(40,696,515,14,0.98,0.8,0.08,true);
    c+=txt('F2',11,40,700,d.titulo+' No: '+d.numero);
    // TABELA DESCRICAO DA VIATURA
    const x0=40,xD=210,xF=555; let y=680;
    c+=rect(x0,y-12,xF-x0,14,0.94,0.96,0.98,true);
    c+=txt('F2',9,x0+4,y-8,'DESCRICAO DA VIATURA');
    c+=txt('F2',9,xD+4,y-8,'DETALHE');
    y-=14;
    (d.campos||[]).forEach((campo:any)=>{
      y-=14;
      c+=txt('F2',9,x0+4,y,campo[0]);
      c+=txt('F1',9,xD+4,y,String(campo[1]||'-').slice(0,62));
      c+=linha(x0,y-3,xF,y-3);
    });
    [x0,xD,xF].forEach((x:number)=>{ c+=linha(x,682,x,y-3); });
    c+=linha(x0,682,xF,682);
    // TOTAIS dentro da tabela, faixa amarela no TOTAL, igual a factura
    const totais=[{label:'Sub - Total',valor:Number(d.subtotal).toFixed(0)+'MT',bold:false},{label:'IVA ('+d.ivaPerc+'%)',valor:Number(d.ivaValor).toFixed(0)+'MT',bold:false},{label:'TOTAL',valor:Number(d.total).toFixed(0)+'MT',bold:true}];
    totais.forEach((lt:any,idx:number)=>{
      y-=15;
      if(idx===totais.length-1) c+=rect(x0,y-3,xF-x0,15,0.98,0.8,0.08,true);
      c+=txt(lt.bold?'F2':'F1',lt.bold?11:9,x0+4,y,lt.label);
      c+=txt(lt.bold?'F2':'F1',lt.bold?11:9,xD+4,y,lt.valor);
      c+=linha(x0,y-3,xF,y-3);
    });
    [x0,xD,xF].forEach((x:number)=>{ c+=linha(x,y+42,x,y-3); });
    // Linhas extra do documento (validade, pagamento, entrega, recibo)
    y-=22;
    (d.extras||[]).forEach((l:string)=>{ if(y>110){ c+=txt('F1',9,40,y,String(l).slice(0,95)); y-=13; } });
    // Assinaturas
    y=Math.max(y-14,92);
    c+=txt('F1',9,40,y,'Assinatura da loja: ______________________');
    c+=txt('F1',9,330,y,'Assinatura do cliente: ______________________');
    c+=txt('F1',8,40,y-12,'(Assinatura e Carimbo)');
    // RODAPE: endereco, contacto, nome da loja, data de emissao
    c+=linha(40,58,555,58);
    c+=txt('F2',8,40,46,d.loja+' | '+d.endereco);
    c+=txt('F1',8,40,34,'Contacto: +'+d.telLoja+(d.emailLoja?' | '+d.emailLoja:'')+' | Data de emissao: '+d.data);
    const objs:string[]=[];
    objs[1]='<< /Type /Catalog /Pages 2 0 R >>'; objs[2]='<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objs[3]=logoBin?'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 5 0 R >>':'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> >> /Contents 5 0 R >>';
    objs[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'; objs[5]=`<< /Length ${c.length} >>\nstream\n${c}\nendstream`; objs[6]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
    const totalObjs=logoBin?7:6;
    if(logoBin) objs[7]=`<< /Type /XObject /Subtype /Image /Width ${logoW} /Height ${logoH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoBin.length} >>\nstream\n${logoBin}\nendstream`;
    let pdf='%PDF-1.4\n'; const offsets:number[]=[0];
    for(let i=1;i<=totalObjs;i++){ offsets[i]=pdf.length; pdf+=`${i} 0 obj\n${objs[i]}\nendobj\n`; }
    const xrefPos=pdf.length; pdf+=`xref\n0 ${totalObjs+1}\n0000000000 65535 f \n`;
    for(let i=1;i<=totalObjs;i++) pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
    pdf+=`trailer\n<< /Size ${totalObjs+1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    const bytes=new Uint8Array(pdf.length); for(let bi=0;bi<pdf.length;bi++) bytes[bi]=pdf.charCodeAt(bi)&0xFF;
    return new Blob([bytes],{type:'application/pdf'});
  };

  // V75.2 - COTAÇÃO VIATURA / RECIBO VIATURA, iguais as folhas de papel. V77: gravam em documentos_viaturas, PDF igual a factura.
  const gerarDocViatura = async (tipo:'COTAÇÃO'|'RECIBO'|'FACTURA'|'GUIA DE ENTREGA') => { try{
    if(produtosFat.length===0 && !(parseFloat(formViatura.preco)>0) && !(parseFloat(String(viaturaSelecionada?.preco||''))>0) ){ alert('Adicione a viatura / produto primeiro, ou preenche o preco no registo da viatura.'); return; }
    const numeroDoc = gerarNumeroFatura(caixaTurno);
    const dataHoje = new Date().toLocaleDateString('pt-MZ');
    let vAuto:any = viaturaSelecionada;
    if(!vAuto && produtosFat[0]?.id){ const q:any = await supabase.from('viaturas_loja').select('*').eq('produto_id', String(produtosFat[0].id)).maybeSingle(); if(q.data){ vAuto=q.data; preencherDocViaturaAutomatico(q.data); } }
    const fv:any = vAuto ? {...formViatura, tipo:vAuto.tipo||formViatura.tipo, marca:vAuto.marca||formViatura.marca, modelo:vAuto.modelo||formViatura.modelo, ano:vAuto.ano||formViatura.ano, matricula:vAuto.matricula||formViatura.matricula, chacim:vAuto.chacim||formViatura.chacim, motor:vAuto.motor||formViatura.motor, cor:vAuto.cor||formViatura.cor, combustivel:vAuto.combustivel||formViatura.combustivel, caixa:vAuto.caixa||formViatura.caixa, quilometragem:vAuto.quilometragem||formViatura.quilometragem, cilindrada:vAuto.cilindrada||formViatura.cilindrada, capacidade:vAuto.capacidade||formViatura.capacidade, origem:vAuto.origem||formViatura.origem, estado:vAuto.estado||formViatura.estado, preco:String(vAuto.preco||formViatura.preco||''), provincia:vAuto.provincia||formViatura.provincia, distrito:vAuto.distrito||formViatura.distrito, bairro:vAuto.bairro||formViatura.bairro, parque:vAuto.parque||formViatura.parque, referencia:vAuto.referencia||formViatura.referencia, descricao:vAuto.descricao||formViatura.descricao} : formViatura;
    const dv:any = {marca:docVViatura.marca||fv.marca, chacim:docVViatura.chacim||fv.chacim, motor:docVViatura.motor||fv.motor, modelo:docVViatura.modelo||[fv.modelo,fv.ano].filter(Boolean).join(' '), cor:docVViatura.cor||fv.cor, combustivel:docVViatura.combustivel||fv.combustivel, cilindrada:docVViatura.cilindrada||fv.cilindrada, capacidade:docVViatura.capacidade||fv.capacidade, origem:docVViatura.origem||fv.origem};
    const cli = {...docVCliente, nome: docVCliente.nome||nomeFat||'Cliente', nuit: docVCliente.nuit||nuitFat||'', tel: docVCliente.tel||telFat||''};
    const precoViatura = parseFloat(fv.preco)||0; const sub = produtosFat.length?subtotalFat:precoViatura; const iva = produtosFat.length?ivaVal:0; const tot = produtosFat.length?totalFat:precoViatura;
    const linhas:string[] = [];
    linhas.push(String((lojaLogada as any)?.nome_loja||(lojaLogada as any)?.nomeLoja||'') + ' - NUIT: ' + String((lojaLogada as any)?.nuit||'-') + ' - Tel: ' + String((lojaLogada as any)?.username||''));
    linhas.push(String((lojaLogada as any)?.endereco||'') + ' - ' + String((lojaLogada as any)?.cidade||''));
    linhas.push('');
    linhas.push(tipo + ' No: ' + numeroDoc + ' - Data: ' + dataHoje);
    linhas.push('CLIENTE');
    linhas.push('Nome: ' + cli.nome); linhas.push('Morada: ' + (cli.morada||'-')); linhas.push('E-mail: ' + (cli.email||'-'));
    linhas.push('NUIT: ' + (cli.nuit||'-')); linhas.push('Tel.: ' + (cli.tel||'-')); linhas.push('Fax: ' + (cli.fax||'-'));
    linhas.push('');
    linhas.push('VIATURA');
    linhas.push('Marca: ' + (dv.marca||'-')); linhas.push('Chacim: ' + (dv.chacim||'-')); linhas.push('N do Motor: ' + (dv.motor||'-'));
    linhas.push('Modelo: ' + (dv.modelo||'-')); linhas.push('Cor: ' + (dv.cor||'-')); linhas.push('Combustivel: ' + (dv.combustivel||'-'));
    linhas.push('Cilindrada: ' + (dv.cilindrada||fv.cilindrada||'-')); linhas.push('Capacidade: ' + (dv.capacidade||fv.capacidade||'-')); linhas.push('Origem: ' + (dv.origem||fv.origem||'-'));
    linhas.push('Tipo: ' + fv.tipo + ' - Ano: ' + (fv.ano||'-') + ' - Matricula: ' + (fv.matricula||'-') + ' - Caixa: ' + fv.caixa + ' - Km: ' + (fv.quilometragem||'-'));
    linhas.push('Localizacao da viatura: ' + ([fv.parque,fv.bairro,fv.distrito,fv.provincia,fv.referencia].filter(Boolean).join(' - ')||'-'));
    linhas.push('');
    if(tipo==='COTAÇÃO' || tipo==='FACTURA' || tipo==='GUIA DE ENTREGA'){
      linhas.push('PRECO');
      linhas.push('Sub - Total: ' + sub.toFixed(0) + ' MT');
      linhas.push('IVA 16%: ' + iva.toFixed(0) + ' MT');
      linhas.push('Total: ' + tot.toFixed(0) + ' MT');
      linhas.push('Validade da Cotacao: ' + (docVExtra.validadeDias||'7') + ' dias');
      linhas.push('Prazo de Entrega: ' + (docVExtra.prazoEntrega||'-'));
      linhas.push('Condicoes de pagamento: ' + (docVExtra.condPagamento||'-') + ' %');
      linhas.push('GUIA DE REMESSA No: ' + (docVExtra.guiaRemessa||'-') + ' - REQUISICAO No: ' + (docVExtra.requisicao||'-'));
      linhas.push('Extenso: ' + (docVExtra.extenso||numeroPorExtenso(tot)));
    } else {
      linhas.push('Recebemos de ' + cli.nome + ' a quantia de ' + tot.toFixed(0) + ' MT');
      linhas.push('Extenso: ' + (docVExtra.extenso||numeroPorExtenso(tot)));
      linhas.push('Proveniente de: ' + (docVExtra.proveniente||('Venda de '+fv.tipo+' '+[fv.marca,fv.modelo,fv.ano,fv.matricula].filter(Boolean).join(' '))));
      linhas.push('Forma de pagamento: ' + docVExtra.formaPagamento + (docVExtra.formaPagamento==='Cheque' ? ' - Cheque n.: ' + docVExtra.chequeNum : ''));
      linhas.push('Conta Bancaria: ' + (docVExtra.contaBanco||'-') + ' - NIB: ' + (docVExtra.nib||'-'));
      linhas.push('de que passamos o presente recibo.');
    }
    if(tipo==='GUIA DE ENTREGA'){ linhas.push(''); linhas.push('ENTREGA'); linhas.push('Quem entregou: ______________________  Quem recebeu: ' + cli.nome); linhas.push('Estado na entrega: ' + fv.estado + ' - Km na entrega: ' + (fv.quilometragem||'-')); linhas.push('Chaves entregues: ____  Documentos entregues: Livre-te / Titulo / Seguro'); }
    linhas.push(''); linhas.push('Assinatura da loja: ______________________   Assinatura do cliente: ______________________'); linhas.push('(Assinatura e Carimbo)');
    const campos:any[] = [['Tipo',fv.tipo],['Marca',dv.marca||fv.marca],['Modelo',dv.modelo||fv.modelo],['Ano',fv.ano],['Matricula',fv.matricula],['Chassi / Chacim',dv.chacim||fv.chacim],['N do Motor',dv.motor||fv.motor],['Cor',dv.cor||fv.cor],['Combustivel',dv.combustivel||fv.combustivel],['Caixa',fv.caixa],['Quilometragem',fv.quilometragem],['Cilindrada',dv.cilindrada||fv.cilindrada],['Capacidade / Lugares',dv.capacidade||fv.capacidade],['Origem',dv.origem||fv.origem],['Estado',fv.estado],['Localizacao',[fv.parque,fv.bairro,fv.distrito,fv.provincia,fv.referencia].filter(Boolean).join(' - ')],['Descricao',fv.descricao]];
    const extras:string[] = linhas.filter((l:string)=>/Validade|Prazo|Condicoes|GUIA DE REMESSA|Extenso|Recebemos|Proveniente|Forma de pagamento|Conta Bancaria|presente recibo|ENTREGA|Quem entregou|Estado na entrega|Chaves entregues/.test(l));
    const registoDoc:any = { conta_id: String(lojaLogada?.conta_id||''), viatura_id: vAuto?.id?String(viaturaSelecionada.id):null, produto_id: produtosFat[0]?.id?String(produtosFat[0].id):(vAuto?.produto_id?String(viaturaSelecionada.produto_id):null), tipo, numero: numeroDoc, cliente: cli.nome, cliente_tel: cli.tel, cliente_nuit: cli.nuit, cliente_morada: cli.morada, cliente_email: cli.email, marca: dv.marca||fv.marca, modelo: dv.modelo||fv.modelo, matricula: fv.matricula, chacim: dv.chacim||fv.chacim, motor: dv.motor||fv.motor, localizacao: [fv.parque,fv.bairro,fv.distrito,fv.provincia,fv.referencia].filter(Boolean).join(' - '), subtotal: sub, iva, total: tot, forma_pagamento: docVExtra.formaPagamento, extenso: docVExtra.extenso||numeroPorExtenso(tot), linhas };
    const rd:any = await supabase.from('documentos_viaturas').insert([registoDoc]).select().single();
    if(rd.error){ alert('NAO GEREI O DOCUMENTO: '+rd.error.message+' — Corre o SQL das viaturas no Supabase e tenta outra vez.'); return; }
    if(tipo==='FACTURA' && vAuto?.id){ await supabase.from('viaturas_loja').update({estado_venda:'vendida', stock:0}).eq('id', vAuto.id); if(vAuto.produto_id) await supabase.from('produtos_loja').update({stock_loja:0, venda_hoje:1}).eq('id', vAuto.produto_id); carregarViaturasLoja(); carregarTudo(lojaLogada.conta_id); }
    const enderecoLoja = [lojaLogada?.endereco, lojaLogada?.cidade, lojaLogada?.provincia].filter(Boolean).join(' - ') || 'Maputo';
    const b = await gerarPdfDocumentoViatura({ titulo: tipo, numero: numeroDoc, data: dataHoje, turno: caixaTurno==='Manha'?'TM - Manha':caixaTurno==='Tarde'?'TT - Tarde':'TN - Noite', loja: lojaLogada?.nome_loja||'', nuit: lojaLogada?.nuit||'-', telLoja: lojaLogada?.username||lojaLogada?.telefone||profile?.telefone||'', emailLoja: lojaLogada?.email||profile?.email||'', endereco: enderecoLoja, cliente: cli.nome, telCliente: cli.tel||'-', nuitCliente: cli.nuit||'-', moradaCliente: cli.morada||'-', campos, extras, subtotal: sub, ivaPerc: produtosFat.length?ivaTipo:'0', ivaValor: iva, total: tot });
    const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href=u; a.download = tipo + ' VIATURA ' + numeroDoc + ' - ' + cli.nome + '.pdf'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(u), 2000);
    const numBrutoDoc = String(cli.tel||telFat||'').replace(/\D/g,'');
    const numDoc = numBrutoDoc.length===9 ? '258'+numBrutoDoc : numBrutoDoc;
    if(numDoc){
      const textoDoc = [String(lojaLogada?.nome_loja||''), tipo+' VIATURA No: '+numeroDoc, 'Data: '+dataHoje, 'Cliente: '+cli.nome, 'Viatura: '+[fv.tipo,fv.marca,fv.modelo,fv.ano,fv.matricula].filter(Boolean).join(' '), '------------------------------', 'Sub-Total: '+sub.toFixed(0)+'MT', 'IVA: '+iva.toFixed(0)+'MT', 'TOTAL: '+tot.toFixed(0)+'MT', 'Extenso: '+(docVExtra.extenso||numeroPorExtenso(tot)), 'O PDF do documento foi baixado, segue em anexo. Obrigado pela preferencia!'].join('\n');
      window.open('https://wa.me/'+numDoc+'?text='+encodeURIComponent(textoDoc), '_blank');
    }
    alert(tipo + ' VIATURA ' + numeroDoc + ' guardada no Supabase, PDF baixado' + (numDoc ? ' e WhatsApp do cliente aberto. Anexa o PDF baixado na conversa.' : '. Sem numero do cliente, WhatsApp nao abriu.') + (tipo==='FACTURA' ? ' Viatura marcada VENDIDA, stock 0.' : ''));
    }catch(e:any){ alert('Erro no documento da viatura: '+(e?.message||e)); }
  };

  // PDF VERDADEIRO - sem biblioteca, gera PDF real .pdf (nao HTML)
  const criarPdfBlob = (titulo:string, linhas:string[]) => {
    const esc = (s:string)=> s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)').replace(/[^\x20-\x7E\u00C0-\u00FF]/g,' ');
    let content = 'BT /F1 11 Tf 40 780 Td 14 TL ';
    content += `(${esc(titulo)}) Tj T* T* `;
    linhas.forEach((l:string)=>{ const partes = l.match(/.{1,95}/g) || [l]; partes.forEach((p:string)=>{ content += `(${esc(p)}) Tj T* `; }); });
    content += 'ET';
    const objs:string[] = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objs[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objs[5] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
    let pdf = '%PDF-1.4\n';
    const offsets:number[] = [0];
    for(let i=1;i<=5;i++){ offsets[i]=pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
    const xrefPos = pdf.length;
    pdf += 'xref\n0 6\n0000000000 65535 f \n';
    for(let i=1;i<=5;i++){ pdf += String(offsets[i]).padStart(10,'0') + ' 00000 n \n'; }
    pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    return new Blob([pdf], {type:'application/pdf'});
  };

  // V46 - PEQUENINO: PDF pequeno em formato talao (80mm) com SO o resumo.
  // Substitui o texto editavel no WhatsApp: os numeros vao DENTRO do PDF, ninguem edita.
  const criarPdfPequenino = (titulo:string, linhas:string[]) => {
    const limpa = (s:any)=> String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,' ');
    const esc = (s:string)=> s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)').replace(/[^\x20-\x7E\u00C0-\u00FF]/g,' ');
    let content = 'BT /F1 10 Tf 10 240 Td 13 TL ';
    content += `(${esc(titulo)}) Tj T* T* `;
    linhas.forEach((l:string)=>{ const partes = l.match(/.{1,34}/g) || [l]; partes.forEach((p:string)=>{ content += `(${esc(p)}) Tj T* `; }); });
    content += 'ET';
    const objs:string[] = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objs[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 227 260] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objs[5] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
    let pdf = '%PDF-1.4\n';
    const offsets:number[] = [0];
    for(let i=1;i<=5;i++){ offsets[i]=pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
    const xrefPos = pdf.length;
    pdf += 'xref\n0 6\n0000000000 65535 f \n';
    for(let i=1;i<=5;i++){ pdf += String(offsets[i]).padStart(10,'0') + ' 00000 n \n'; }
    pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    return new Blob([pdf], {type:'application/pdf'});
  };
  // V27 - PDF REAL da fatura com TABELA (09/11): logotipo em texto, faixa amarela fina, tabela DESCRICAO|QTD|PRECO|DESC%|SUBTOTAL
  const gerarPdfFatura = (d:any) => {
    const logoBin = d.logoJpeg ? (()=>{ try{ return atob(d.logoJpeg); }catch(e){ return ''; } })() : '';
    const limpa = (s:any)=> String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,' ');
    const esc = (s:any)=> limpa(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
    const txt = (f:string, sz:number, x:number, y:number, t:any)=> `0 0 0 rg BT /${f} ${sz} Tf 1 0 0 1 ${x} ${y} Tm (${esc(t)}) Tj ET `;
    const rect = (x:number, y:number, w:number, h:number, r:number, g:number, b:number, fill:boolean)=> `${r} ${g} ${b} ${fill?'rg':'RG'} ${x} ${y} ${w} ${h} re ${fill?'f':'S'} `;
    const linha = (x1:number, y1:number, x2:number, y2:number)=> `0.5 0.5 0.5 RG ${x1} ${y1} m ${x2} ${y2} l S `;
    let c = '';
    // Cabecalho loja - LOGO embutido no PDF (igual ao preview): foto JPEG ou circulo azul com a letra
    if(logoBin){
      c += `q 60 0 0 60 40 765 cm /Im1 Do Q `;
    } else {
      c += `0.12 0.18 0.29 rg 40 765 60 60 re f 1 1 1 rg BT /F2 26 Tf 1 0 0 1 60 785 Tm (${esc(String(d.loja||'A').charAt(0))}) Tj ET `;
    }
    c += txt('F2', 15, 110, 800, d.loja);
    c += txt('F1', 9, 110, 786, 'NUIT: ' + d.nuit + ' | Tel: +' + d.telLoja);
    c += txt('F1', 9, 110, 774, d.endereco);
    // Cliente (direita)
    c += txt('F1', 9, 330, 800, 'Cliente: ' + d.cliente);
    c += txt('F1', 9, 330, 788, 'Tel: ' + d.telCliente);
    c += txt('F1', 9, 330, 776, 'NUIT: ' + d.nuitCliente);
    c += txt('F1', 9, 330, 764, 'Data: ' + d.data);
    c += txt('F1', 9, 330, 752, (d.titulo||'Factura') + ' No: ' + d.numero);
    c += txt('F1', 9, 330, 740, 'Turno: ' + d.turno);
    c += txt('F1', 9, 330, 728, 'Status: ' + d.status);
    c += txt('F1', 9, 330, 716, 'Vendido por: Dono');
    // Faixa amarela FINA
    c += rect(40, 696, 515, 14, 0.98, 0.8, 0.08, true);
    c += txt('F2', 11, 40, 700, (d.titulo||'Factura') + ' No: ' + d.numero);
    // Tabela - cabecalho
    const x0=40, xQ=330, xP=380, xD=440, xS=490, xF=555;
    const yTop=680;
    c += rect(x0, yTop-12, xF-x0, 14, 0.94, 0.96, 0.98, true);
    c += txt('F2', 9, x0+4, yTop-8, 'DESCRICAO');
    c += txt('F2', 9, xQ, yTop-8, 'QTD');
    c += txt('F2', 9, xP, yTop-8, 'PRECO');
    c += txt('F2', 9, xD, yTop-8, 'DESC%');
    c += txt('F2', 9, xS, yTop-8, 'SUBTOTAL');
    let y = yTop - 14;
    d.itens.forEach((it:any)=>{
      y -= 14;
      c += txt('F1', 9, x0+4, y, (it.nome + (it.codigo ? ' - ' + it.codigo : '')).slice(0, 48));
      c += txt('F1', 9, xQ, y, String(it.qtd));
      c += txt('F1', 9, xP, y, Number(it.preco).toFixed(0) + 'MT');
      c += txt('F1', 9, xD, y, Number(it.desc||0) + '%');
      c += txt('F1', 9, xS, y, Number(it.sub).toFixed(0) + 'MT');
      c += linha(x0, y-3, xF, y-3);
    });
    // Grelha vertical da tabela
    [x0, xQ-4, xP-4, xD-4, xS-4, xF].forEach((x:number)=>{ c += linha(x, yTop+2, x, y-3); }); // grelha vertical ate ao fim dos totais
    c += linha(x0, yTop+2, xF, yTop+2);
    // Totais DENTRO da tabela, na ultima coluna (onde o dono circulou a verde) - nao fora em letra clara
    const linhasTot = [
      { label: 'Subtotal', valor: Number(d.subtotal).toFixed(0) + 'MT', bold: false },
      { label: 'Desconto', valor: '-' + Number(d.desconto).toFixed(0) + 'MT', bold: false },
      { label: 'Subtotal liq.', valor: Number(d.subtotalLiq).toFixed(0) + 'MT', bold: false },
      { label: 'IVA (' + d.ivaPerc + '%)', valor: Number(d.ivaValor).toFixed(0) + 'MT', bold: false },
      { label: 'TOTAL', valor: Number(d.total).toFixed(0) + 'MT', bold: true },
    ];
    linhasTot.forEach((lt:any, idx:number)=>{
      y -= 15;
      if(idx===linhasTot.length-1){ c += rect(x0, y-3, xF-x0, 15, 0.98, 0.8, 0.08, true); }
      c += txt(lt.bold?'F2':'F1', lt.bold?11:9, x0+4, y, lt.label);
      c += txt(lt.bold?'F2':'F1', lt.bold?11:9, xS, y, lt.valor);
      c += linha(x0, y-3, xF, y-3);
    });
    y -= 3;
    // Dizeres por baixo do TOTAL (Cotacao/Recibo usam o mesmo layout da Factura)
    (d.dizeres||[]).forEach((dz:any)=>{ y -= 16; c += txt('F1', 9, x0+4, y, String(dz).slice(0,95)); });
    const objs:string[] = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objs[3] = logoBin ? '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> /XObject << /Im1 7 0 R >> >> /Contents 5 0 R >>' : '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> >> /Contents 5 0 R >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objs[5] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`;
    objs[6] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
    const totalObjs = logoBin ? 7 : 6;
    if(logoBin){ objs[7] = `<< /Type /XObject /Subtype /Image /Width ${d.logoW||120} /Height ${d.logoH||120} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logoBin.length} >>\nstream\n${logoBin}\nendstream`; }
    let pdf = '%PDF-1.4\n';
    const offsets:number[] = [0];
    for(let i=1;i<=totalObjs;i++){ offsets[i]=pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${totalObjs+1}\n0000000000 65535 f \n`;
    for(let i=1;i<=totalObjs;i++){ pdf += String(offsets[i]).padStart(10,'0') + ' 00000 n \n'; }
    pdf += `trailer\n<< /Size ${totalObjs+1} /Root 1 0 R >>\nstartxref\n` + xrefPos + '\n%%EOF';
    const bytes = new Uint8Array(pdf.length); for(let bi=0; bi<pdf.length; bi++) bytes[bi] = pdf.charCodeAt(bi) & 0xFF;
    return new Blob([bytes], {type:'application/pdf'});
    // V30 - retorno ja feito acima em bytes
  };

  // V48 - TALAO PEQUENO (o que vai para o WhatsApp, no lugar do texto): pagina estreita, altura conforme os itens.
  const gerarBilhetePdf = (d:any) => {
    const limpa = (s:any)=> String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^ -~]/g,' ');
    const esc = (s:any)=> limpa(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
    const linhas:string[] = [
      d.loja,
      'NUIT: ' + (d.nuit||'-') + ' | Tel: +' + (d.telLoja||''),
      String(d.endereco||'').slice(0, 44),
      '------------------------------',
      'FATURA No: ' + d.numero,
      'Data: ' + d.data + ' | ' + d.turno,
      'Cliente: ' + d.cliente + ' | Tel: ' + (d.telCliente||'-'),
      'NUIT: ' + (d.nuitCliente||'-') + ' | Status: ' + d.status,
      '------------------------------',
    ];
    (d.itens||[]).forEach((it:any)=>{ linhas.push((((it.nome||'') + (it.codigo ? ' - ' + it.codigo : '')).slice(0, 26)) + ' x' + it.qtd + ' = ' + Number(it.sub).toFixed(0) + 'MT'); });
    linhas.push('------------------------------');
    linhas.push('Subtotal: ' + Number(d.subtotal).toFixed(0) + 'MT');
    linhas.push('Desconto: -' + Number(d.desconto).toFixed(0) + 'MT');
    linhas.push('IVA (' + d.ivaPerc + '%): ' + Number(d.ivaValor).toFixed(0) + 'MT');
    linhas.push('TOTAL: ' + Number(d.total).toFixed(0) + 'MT');
    linhas.push('Obrigado pela preferencia!');
    const H = 40 + linhas.length * 13;
    let content = `BT /F1 10 Tf 10 ${H-28} Td 13 TL `;
    linhas.forEach((l:string)=>{ content += `(${esc(l.slice(0,44))}) Tj T* `; });
    content += 'ET';
    const objs:string[] = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objs[3] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 ${H}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`;
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objs[5] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
    let pdf = '%PDF-1.4\n'; const offsets:number[] = [0];
    for(let i=1;i<=5;i++){ offsets[i]=pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
    const xrefPos = pdf.length; pdf += 'xref\n0 6\n0000000000 65535 f \n';
    for(let i=1;i<=5;i++){ pdf += String(offsets[i]).padStart(10,'0') + ' 00000 n \n'; }
    pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    const bytes = new Uint8Array(pdf.length); for(let bi=0; bi<pdf.length; bi++) bytes[bi] = pdf.charCodeAt(bi) & 0xFF;
    return new Blob([bytes], {type:'application/pdf'});
  };

  // ANULAR FATURA - volta stock, tira de tudo (Caixa, Clientes, Relatorios)
  const anularFatura = async (fat:any) => {
    if(!confirm(`Anular ${fat.numero_fatura || 'fatura'} - ${fat.cliente} - ${fat.total}MT ? O stock vai voltar!`)) return;
    const prods = Array.isArray(fat.produtos) ? fat.produtos : [];
    for(let item of prods){
      const prod = stockProdutos.find((pr:any)=> pr.id===item.id || pr.nome===item.nome);
      if(prod){
        const novaVenda = Math.max(0, (prod.vendaHoje||0) - Number(item.qtd||0));
        const novoFinal = (prod.stockInicialLoja||0) + (prod.recepcao||0) - novaVenda;
        await supabase.from('produtos_loja').update({ venda_hoje: novaVenda, stock_loja: novoFinal }).eq('id', prod.id);
      }
    }
    const { error } = await supabase.from('faturas_loja').update({ status: 'ANULADA', is_divida: false }).eq('id', fat.id);
    if(error){ alert('Erro anular: '+error.message); return; }
    alert(`Fatura ANULADA! Stock voltou!`);
    carregarTudo(lojaLogada.conta_id);
  };

  // FECHO - Turno / Caixa do Turno / Dia
  // Regra: o Stock Inicial do periodo novo = Stock Final do periodo anterior.
  // O fecho fica guardado por loja (localStorage), nao mexe no Supabase - sem risco.
  const guardarFechos = (lista:any[]) => { const l = Array.isArray(lista)?lista:[]; setFechos(l); try{ localStorage.setItem(`loja_fechos_${lojaLogada?.conta_id||'geral'}`, JSON.stringify(l)); }catch(e){} };
  const faturasDeHojeSemFecho = () => {
    const idsFechados = new Set((fechos||[]).flatMap((f:any)=> f.faturaIds||[]));
    return (faturas||[]).filter((fat:any)=> fat.status!=='ANULADA' && !idsFechados.has(fat.id) && (String(fat.data||'').includes(hojePT) || String(fat.created_at||'').slice(0,10)===hojeISO));
  };
  const fazerFecho = async (tipo:'Turno'|'Caixa do Turno'|'Dia') => {
    if(!lojaLogada?.conta_id){ alert('Entra na conta da loja primeiro'); return; }
    const fats = faturasDeHojeSemFecho();
    const total = fats.reduce((s:any,f:any)=> s + Number(f.total||0), 0);
    const pago = fats.filter((f:any)=>!f.is_divida).reduce((s:any,f:any)=> s + Number(f.total||0), 0);
    const divida = fats.filter((f:any)=>f.is_divida).reduce((s:any,f:any)=> s + Number(f.total||0), 0);
    const stockSnap = (stockProdutos||[]).map((p:any)=> ({ codigo: p.codigo, nome: p.nome, inicialLoja: Number(p.stockInicialLoja||0), finalLoja: Number(p.stockFinalLoja||0), inicialArm: Number(p.stockInicialArmazem||0), finalArm: Number(p.stockFinalArmazem||0) }));
    const resumo = `${tipo} - Turno ${caixaTurno} - ${hojePT} - ${fats.length} fatura(s) - Total ${total}MT (Pago ${pago}MT + Divida ${divida}MT)`;
    if(!confirm(resumo + '\n\nConfirmar este fecho?')) return;
    const novoFecho:any = { id: Date.now(), tipo, turno: caixaTurno, data: hojeISO, dataPT: hojePT, hora: new Date().toLocaleTimeString('pt-MZ'), qtdFaturas: fats.length, total, pago, divida, faturaIds: fats.map((f:any)=>f.id), stock: stockSnap };
    // Stock: o Final de agora vira o Inicial do proximo periodo (Turno e Dia). Caixa do Turno fecha so o dinheiro.
    // Se o Stock falhar no Supabase, o fecho fica guardado na mesma e o alerta avisa - nunca mais falha em silencio.
    let avisoStock = '';
    if(tipo==='Turno' || tipo==='Dia'){
      try{
        for(let p of stockProdutos){
          const r:any = await supabase.from('produtos_loja').update({ stock_inicial_armazem: Number(p.stockFinalArmazem||0), entrada: 0, saida: 0, stock_armazem: Number(p.stockFinalArmazem||0), stock_inicial_loja: Number(p.stockFinalLoja||0), recepcao: 0, venda_hoje: 0, stock_loja: Number(p.stockFinalLoja||0) }).eq('id', p.id);
          if(r && r.error) throw new Error(r.error.message);
        }
      }catch(e:any){ avisoStock = '\n\nAVISO: o Stock nao atualizou no Supabase ('+(e?.message||e)+'). O fecho ficou guardado na mesma.'; }
    }
    guardarFechos([novoFecho, ...(Array.isArray(fechos)?fechos:[])]);
    if(tipo==='Dia') setCaixaTurno('Manha');
    const msgExtra = (tipo==='Turno'||tipo==='Dia') ? '\n\nStock inicial do proximo periodo = Final deste fecho.' : '\n\nSo o dinheiro fechou. O Stock continua.';
    alert(`FECHO GUARDADO!\n${resumo}${msgExtra}${avisoStock}`);
    carregarTudo(lojaLogada.conta_id);
  };
  const pdfFecho = (f:any) => {
    const linhas = [`FECHO - ${f.tipo} - Turno ${f.turno}`, `LOJA: ${lojaLogada?.nome_loja||''} - DATA: ${f.dataPT} ${f.hora}`, ``, `FATURAS: ${f.qtdFaturas} | TOTAL ${f.total}MT | PAGO ${f.pago}MT | DIVIDA ${f.divida}MT`, ``, `STOCK NO FECHO (Inicial -> Final):`, ...((f.stock||[]).map((s:any)=> `${s.nome} - Loja ${s.inicialLoja} -> ${s.finalLoja} | Armazem ${s.inicialArm} -> ${s.finalArm}`)), ``, `PROXIMO PERIODO COMECA COM: Inicial = Final deste fecho.`];
    const b = criarPdfBlob(`Fecho ${f.tipo} ${f.dataPT}`, linhas);
    const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href=u; a.download=`Fecho-${f.tipo}-${f.dataPT.replace(/\//g,'-')}.pdf`; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(()=>URL.revokeObjectURL(u),2000);
  };

  // BOTAO FATURAS (ao lado de PRODUTOS): desce logo para Faturas Recentes - Anular, sem sair de Faturar
  const irParaFaturas = () => { setNegocioTab('faturar'); setTimeout(()=>{ document.getElementById('faturas-recentes')?.scrollIntoView({behavior:'smooth', block:'start'}); }, 120); };
  const [salvandoPago, setSalvandoPago] = useState(false);
  const [salvandoDivida, setSalvandoDivida] = useState(false);
  const salvarFaturaDuplaFuncao = async (isDivida:boolean) => {
    const setSalvando = isDivida ? setSalvandoDivida : setSalvandoPago;
    if(isDivida ? salvandoDivida : salvandoPago) return;
    setSalvando(true);
    try{
    if(produtosFat.length===0){ alert('Adicione produtos'); return; }
    const semStockFat = produtosFat.map((it:any)=>{ const f=(stockProdutos||[]).find((s:any)=>String(s.id)===String(it.id)); const disp = f ? Number(f.stockFinalLoja||0) : 0; return {it, disp}; }).filter((x:any)=> x.it.qtd > x.disp);
    if(semStockFat.length>0){ alert(`SEM STOCK - não dá para faturar: ${semStockFat.map((x:any)=>`${x.it.nome} (quer ${x.it.qtd}, tem ${x.disp})`).join(' | ')}`); return; }
    // V28 - SEM CONDICAO: fatura baixa SEMPRE, mesmo sem telefone/nome do cliente. Cliente vazio = Cliente Balcao. Se houver numero WhatsApp, tambem envia para esse numero.
    const subtotalBruto = produtosFat.reduce((s,p)=>s+p.preco*p.qtd,0);
    const descontoItens = produtosFat.reduce((s,p)=>s+p.preco*p.qtd*p.desc/100,0);
    const subtotalLiquido = subtotalBruto - descontoItens;
    const ivaPerc = ivaTipo==='16'?16: ivaTipo==='5'?5:0;
    const ivaValor = subtotalLiquido * ivaPerc / 100;
    const total = subtotalLiquido + ivaValor;
    // FIX: NÃO enviar ivaTipo para Supabase, só dados que existem
    const numeroFatura = gerarNumeroFatura(caixaTurno);
    const nomeClienteFatura = (nomeFat||telFat||'Cliente Balcao').trim();
    const nova:any = { conta_id: lojaLogada.conta_id, cliente: nomeFat||telFat||'Cliente Balcao', tel: telFat, nuit: nuitFat||null, produtos: produtosFat, total, status: isDivida?'DIVIDA':'PAGO', is_divida: isDivida, data: new Date().toLocaleString('pt-MZ') }; // FIX: numero_fatura e turno sao SO locais para PDF/WhatsApp/nome ficheiro, NAO gravam no Supabase - igual ivaTipo
    const { error } = await supabase.from('faturas_loja').insert([nova]);
    if(error){ alert('Erro fatura: '+error.message); return; }
    for(let item of produtosFat){
      const prod = stockProdutos.find(pr=>pr.id===item.id);
      if(prod){ const novaVenda = prod.vendaHoje + item.qtd; const novoFinalLoja = prod.stockInicialLoja + prod.recepcao - novaVenda; await supabase.from('produtos_loja').update({ venda_hoje: novaVenda, stock_loja: novoFinalLoja }).eq('id', prod.id); }
    }
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Fatura ${numeroFatura} - ${nomeClienteFatura} - ${isDivida?'DIVIDA':'PAGO'}</title><style>body{font-family:Arial;padding:20px;font-size:11px;max-width:700px;margin:auto} .top{display:flex;justify-content:space-between} .logo{width:60px;height:60px;border-radius:50%;background:#1e2f4a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;overflow:hidden} .logo img{width:100%;height:100%;object-fit:cover} .amarelo{background:#facc15;padding:3px 10px;font-weight:900;text-align:center;margin:6px 0;font-size:12px} table{width:100%;border-collapse:collapse;margin-top:8px} th,td{border:1px solid #ddd;padding:6px;font-size:10px} th{background:#f1f5f9;text-align:left} .tot{text-align:right;margin-top:10px;line-height:1.7} .tot b{font-size:13px}</style></head><body><div class="top"><div style="display:flex;gap:12px"><div class="logo">${perfilEdit.logoData ? `<img src="${perfilEdit.logoData}" />` : (lojaLogada?.nome_loja?.charAt(0)||'A')}</div><div><b style="font-size:14px">${lojaLogada.nome_loja}</b><br/>NUIT: ${lojaLogada.nuit} | Tel: +${lojaLogada.username}<br/>${lojaLogada.endereco||'Maputo'} - ${lojaLogada.cidade||''}</div></div><div>Cliente: ${nomeClienteFatura}<br/>Tel: ${telFat}<br/>NUIT: ${nuitFat||'-'}<br/>Data: ${new Date().toLocaleDateString('pt-MZ')}<br/>Fatura No: ${numeroFatura}<br/>Turno: ${caixaTurno==='Manha'?'TM - Manha':caixaTurno==='Tarde'?'TT - Tarde':'TN - Noite'}<br/>Status: ${isDivida?'DIVIDA':'PAGO'}<br/>Vendido por: Dono</div></div><div class="amarelo">Factura No: ${numeroFatura}</div><table><thead><tr><th>DESCRICAO</th><th>QTD</th><th>PRECO</th><th>DESC%</th><th>SUBTOTAL</th></tr></thead><tbody>${produtosFat.map(p=>`<tr><td>${p.nome}${p.codigo?` - ${p.codigo}`:''}</td><td>${p.qtd}</td><td>${p.preco}MT</td><td>${p.desc}%</td><td>${(p.preco*p.qtd*(1-p.desc/100)).toFixed(0)}MT</td></tr>`).join('')}</tbody></table><div class="tot">Subtotal: ${subtotalLiquido.toFixed(0)}MT<br/>Desconto: -${descontoItens.toFixed(0)}MT<br/>Subtotal liq.: ${subtotalLiquido.toFixed(0)}MT<br/>IVA (${ivaPerc}%): ${ivaValor.toFixed(0)}MT<br/><b>TOTAL: ${total.toFixed(0)}MT</b></div></body></html>`;
    // V27 - 1 problema: fatura em PDF REAL, partilhavel direto para o numero do cliente.
    // COM numero -> baixa o PDF + abre a partilha do ficheiro (escolhes WhatsApp e o cliente).
    // SEM numero -> apenas baixa o PDF, nao abre WhatsApp nem partilha.
    const nomeFicheiro = `Fatura ${numeroFatura} - ${nomeClienteFatura} - ${isDivida?'DIVIDA':'PAGO'}`;
    // V29 - LOGO + DADOS ATUALIZADOS: converte o logo atual (perfil) para JPEG e usa os dados atuais da loja
    const logoAtual = perfilEdit.logoData || lojaLogada.logoData || '';
    let logoJpeg = '', logoW = 120, logoH = 120;
    if(logoAtual){
      try{
        const imgLogo = new Image();
        await Promise.race([new Promise((res, rej)=>{ imgLogo.onload=res; imgLogo.onerror=rej; imgLogo.src=logoAtual; }), new Promise(res=>setTimeout(res, 3000))]);
        const cv = document.createElement('canvas'); const lado = Math.min(imgLogo.naturalWidth||120, imgLogo.naturalHeight||120, 300);
        cv.width=lado; cv.height=lado; const ctx=cv.getContext('2d'); if(ctx){ ctx.drawImage(imgLogo, 0, 0, lado, lado); const dj = cv.toDataURL('image/jpeg', 0.85); logoJpeg = dj.split(',')[1]||''; logoW=lado; logoH=lado; }
      }catch(e){}
    }
    const pdfBlob = gerarPdfFatura({ logoJpeg, logoW, logoH, loja: lojaLogada.nome_loja, nuit: lojaLogada.nuit||'', telLoja: lojaLogada.username||'', endereco: (lojaLogada.endereco||'Maputo') + ' - ' + (lojaLogada.cidade||''), cliente: nomeClienteFatura, telCliente: telFat, nuitCliente: nuitFat||'-', numero: numeroFatura, turno: caixaTurno==='Manha'?'TM - Manha':caixaTurno==='Tarde'?'TT - Tarde':'TN - Noite', status: isDivida?'DIVIDA':'PAGO', data: new Date().toLocaleDateString('pt-MZ'), itens: produtosFat.map((p:any)=>({ nome: p.nome, codigo: p.codigo||'', qtd: p.qtd, preco: p.preco, desc: p.desc, sub: p.preco*p.qtd*(1-p.desc/100) })), subtotal: subtotalLiquido, desconto: descontoItens, subtotalLiq: subtotalLiquido, ivaPerc, ivaValor, total });
    const urlPdf = URL.createObjectURL(pdfBlob);
    const aPdf = document.createElement('a'); aPdf.href=urlPdf; aPdf.download=`${nomeFicheiro}.pdf`; document.body.appendChild(aPdf); aPdf.click(); document.body.removeChild(aPdf);
    setTimeout(()=>URL.revokeObjectURL(urlPdf), 10000);
    // V49 - TALAO vai DIRETO como mensagem do WhatsApp (e pequeno, cabe no texto). So o A4 baixa como PDF.
    const linhasTalao = [
      lojaLogada.nome_loja,
      `NUIT: ${lojaLogada.nuit||'-'} | Tel: +${lojaLogada.username||''}`,
      `FATURA No: ${numeroFatura}`,
      `Data: ${new Date().toLocaleDateString('pt-MZ')} | ${caixaTurno==='Manha'?'TM - Manha':caixaTurno==='Tarde'?'TT - Tarde':'TN - Noite'}`,
      `Cliente: ${nomeClienteFatura} | Tel: ${telFat}`,
      `Status: ${isDivida?'DIVIDA':'PAGO'}`,
      '------------------------------',
      ...produtosFat.map((p:any)=> `${p.nome}${p.codigo?` - ${p.codigo}`:''} x${p.qtd} = ${(p.preco*p.qtd*(1-p.desc/100)).toFixed(0)}MT`),
      '------------------------------',
      `Subtotal: ${subtotalLiquido.toFixed(0)}MT`,
      `Desconto: -${descontoItens.toFixed(0)}MT`,
      `IVA (${ivaPerc}%): ${ivaValor.toFixed(0)}MT`,
      `TOTAL: ${total.toFixed(0)}MT`,
      'Obrigado pela preferencia!',
    ];
    const textoTalao = linhasTalao.join('\n');
    // Numero do cliente: so digitos; 9 digitos (84...) -> 258 na frente; ja com 258 fica como esta.
    const numBruto = telFat.replace(/\D/g,'');
    const num = numBruto.length===9 ? '258'+numBruto : numBruto;
    if(num){
      // V49 - O talao vai ESCRITO na conversa (ja vem pronto, e so carregar enviar). O A4 baixa como PDF.
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(textoTalao)}`, '_blank');
    }
    alert(`✅ Fatura ${numeroFatura} - ${nomeClienteFatura} - ${isDivida?'DIVIDA':'PAGO'} - Total ${total.toFixed(0)} MT - Recibo A4 baixado${num ? ' + Talao enviado no WhatsApp' : ''}`); setProdutosFat([]); setTelFat(''); setNomeFat(''); setNuitFat(''); carregarTudo(lojaLogada.conta_id);
    }catch(e:any){ alert('Erro a gerar fatura: '+(e?.message||e)); } finally { setSalvando(false); }
  };

  const salvarPerfilLoja = async () => {
    const update:any = { nome_loja: perfilEdit.nomeLoja, nuit: perfilEdit.nuit, provincia: perfilEdit.provincia, cidade: perfilEdit.distrito, ramo: perfilEdit.ramo, endereco: (perfilEdit as any).endereco||lojaLogada?.endereco||'' }; // V30 - dados gravam sempre; logo vai separado abaixo para nao travar se a coluna ainda nao existir
    if(perfilEdit.novaPassword){
      if(perfilEdit.novaPassword.length<6){ alert('A nova palavra-passe deve ter pelo menos 6 caracteres.'); return; }
      if(!profile?.email || !perfilEdit.password){ alert('Escreve a palavra-passe atual da conta Supabase.'); return; }
      const {error:verifyError}=await supabase.auth.signInWithPassword({email:profile.email,password:perfilEdit.password});
      if(verifyError){ alert('Palavra-passe atual inválida: '+verifyError.message); return; }
      const {error:passwordError}=await supabase.auth.updateUser({password:perfilEdit.novaPassword});
      if(passwordError){ alert('Não foi possível atualizar a palavra-passe do Supabase: '+passwordError.message); return; }
    }
    const { error } = await supabase.from('lojas').update(update).eq('conta_id', lojaLogada.conta_id);
    // V30 - tenta gravar o logo no Supabase; se a coluna 'logoData' ainda nao existir, ignora sem erro (o logo fica guardado na sessao e sai na fatura na mesma)
    try{ const r:any = await supabase.from('lojas').update({ logoData: perfilEdit.logoData }).eq('conta_id', lojaLogada.conta_id); if(r?.error) console.log('logoData ainda sem coluna no Supabase - corre o SQL do V30'); }catch(e){}
    if(error) alert(error.message); else { const novaSessao = {...lojaLogada, ...update, logoData: perfilEdit.logoData, funcionarios: perfilEdit.funcionarios}; setLojaLogada(novaSessao); setPerfilEdit(p=>({...p,password:'',novaPassword:''})); alert('Perfil atualizado'); }
  };

  if(!authUser){
    return (
      <div className="min-h-[55vh] bg-[#1e2f4a] flex items-center justify-center p-4">
        <div className="w-full max-w-[520px] rounded-2xl border-2 border-[#2a3f5f] bg-[#1e2f4a] p-6 text-center shadow-2xl">
          <h2 className="text-white font-black text-xl">VENDER</h2>
          <p className="mt-2 text-sm text-white/80">Podes continuar a navegar nos módulos públicos. Para criar ou gerir uma loja, entra na tua conta Supabase.</p>
          <button onClick={()=>requireAuth?.()} className="mt-5 w-full rounded-full bg-[#facc15] py-3 font-black text-gray-900">ENTRAR / REGISTAR-SE PARA CRIAR LOJA</button>
        </div>
      </div>
    );
  }


  if(aProcurarLoja && authUser){
    return (<div className="min-h-[55vh] bg-[#1e2f4a] flex items-center justify-center p-4"><div className="text-center"><div className="text-white font-black text-[15px]">A abrir a tua loja...</div><div className="text-white/70 text-[11px] mt-1">Ja estas dentro da conta geral, nao precisas de meter credenciais outra vez.</div></div></div>);
  }
  if(!lojaLogada){
    return (
      <div className="min-h-screen bg-[#1e2f4a] flex items-center justify-center p-4">
        <div className="w-full max-w-[600px] bg-[#1e2f4a] border-2 border-[#2a3f5f] rounded-[16px] p-6 shadow-2xl">
          <div className="text-center">
            <div onClick={tocarLogoDono} title="" className="w-12 h-12 bg-[#8b5cf6] rounded-[12px] flex items-center justify-center mx-auto text-white font-black text-[18px] cursor-pointer select-none">N</div>
            <h1 className="mt-3 text-white font-black text-[18px]">Minha Loja - Porta de Entrada Negocio</h1>
            <p className="text-[8px] text-[#94a3b8] mt-1">Cadastre sua loja em 10 segundos - Depois preencha mais dados da sua loja e incorpore logotipo que vai aparecer em facturas e tudo que fizer na sua loja</p>
            <div className="hidden">
              <button onClick={()=>setMostrarLogin('cadastro')} className={mostrarLogin==='cadastro' ? 'px-5 py-1.5 rounded-full bg-[#facc15] text-black font-black text-[10px]' : 'px-5 py-1.5 rounded-full bg-white/10 text-white text-[10px]'}>CADASTRO SIMPLES</button>
              <button onClick={()=>setMostrarLogin('login')} className={mostrarLogin==='login' ? 'px-5 py-1.5 rounded-full bg-[#facc15] text-black font-black text-[10px]' : 'px-5 py-1.5 rounded-full bg-white/10 text-white text-[10px]'}>LOGIN</button>
            </div>
            {/* V56: acesso do Dono ESCONDIDO — sem texto visivel para clientes. Dono: 3 cliques no logotipo N em cima. */}
            <div className="mt-3 text-center text-[10px] text-white/70">Dúvidas? Fala connosco: <b className="text-white">vendas@wezha-totshe.com</b></div>
          </div>
          {activacao ? (
            <div className="mt-6 space-y-3">
              <div className="text-center"><div className="text-[13px] font-black text-white">Activa a tua conta — só com LINK</div><div className="text-[11px] text-white/80 mt-1">Enviámos um LINK para<br/><b>{activacao.email || 'o teu email'}</b><br/>Abre o email e carrega no LINK para activar.<br/><b>Já não há código de 6 números.</b><br/><span className="text-white/70">Dúvidas? vendas@wezha-totshe.com</span></div></div>
              <div className="bg-white/10 rounded-[12px] p-3 text-center"><div className="text-[10px] text-white/80">O teu link de activação (também serve no WhatsApp):</div><div className="text-[10px] text-white font-bold break-all mt-1">{(typeof window!=='undefined' ? window.location.origin : 'https://wezha-totshe.com') + '/?ativar=' + activacao.conta_id}</div></div>
              <button onClick={()=>{ const link=(typeof window!=='undefined' ? window.location.origin : 'https://wezha-totshe.com') + '/?ativar=' + activacao.conta_id; const tel=String(activacao.tel||activacao.username||'').replace(/[^0-9]/g,''); const msg='Olá! Registei a minha loja ' + (activacao.nome||'') + ' no WEZHA TOTSHE. Aqui está o meu LINK de activação: ' + link + ' — carrega nele para activar a conta.'; if(!tel){ alert('Sem número de WhatsApp registado.'); return; } window.open('https://wa.me/' + tel + '?text=' + encodeURIComponent(msg), '_blank'); }} className="w-full mt-2 bg-[#25D366] text-black py-3 rounded-full text-[11px] font-black">💬 Receber o LINK no WhatsApp registado</button>
              <button onClick={reenviarCodigo} className="w-full mt-2 bg-white/10 text-white py-2 rounded-full text-[10px]">Não recebi — Reenviar LINK por Email</button>
              <button onClick={()=>setActivacao(null)} className="w-full mt-2 bg-white/10 text-white py-2 rounded-full text-[10px]">Voltar</button>
            </div>
          ) : true ? (
            <div className="mt-4 space-y-2">
              <div><label className="block text-[10px] font-bold text-white">NOME DA LOJA / EMPRESA *</label><input value={formLojaLogin.nomeLoja} onChange={e=>setFormLojaLogin({...formLojaLogin, nomeLoja:e.target.value})} placeholder="Ex: Ferragem Central Matola" className="w-full mt-0.5 h-10 border rounded px-3 text-[12px] bg-white" /></div>
              <div><label className="block text-[10px] font-bold text-white">TELEFONE / WHATSAPP</label><input value={profile?.telefone||''} readOnly className="w-full mt-0.5 h-10 border rounded px-3 text-[12px] bg-gray-100" /></div>
              <div><label className="block text-[10px] font-bold text-white">EMAIL</label><input value={profile?.email||''} readOnly className="w-full mt-0.5 h-10 border rounded px-3 text-[12px] bg-gray-100" /></div>
              <div><label className="block text-[10px] font-bold text-white">NUIT</label><input value={formLojaLogin.nuit} onChange={e=>setFormLojaLogin({...formLojaLogin, nuit:e.target.value})} placeholder="NUIT da loja" className="w-full mt-0.5 h-10 border rounded px-3 text-[12px] bg-white" /></div>
              <div><label className="block text-[10px] font-bold text-white">ENDERECO COMPLETO</label><input value={formLojaLogin.endereco} onChange={e=>setFormLojaLogin({...formLojaLogin, endereco:e.target.value})} placeholder="Av. Guerra Popular, Matola" className="w-full mt-0.5 h-10 border rounded px-3 text-[12px] bg-white" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block text-[10px] font-bold text-white">PROVINCIA</label><select value={formLojaLogin.provincia} onChange={e=>setFormLojaLogin({...formLojaLogin, provincia:e.target.value})} className="w-full mt-0.5 h-10 border rounded px-2 text-[12px] bg-white"><option>Maputo Cidade</option><option>Maputo Provincia</option><option>Gaza</option><option>Inhambane</option><option>Sofala</option><option>Manica</option><option>Tete</option><option>Zambezia</option><option>Nampula</option><option>Niassa</option><option>Cabo Delgado</option></select></div>
                <div><label className="block text-[10px] font-bold text-white">DISTRITO</label><input value={formLojaLogin.distrito} onChange={e=>setFormLojaLogin({...formLojaLogin, distrito:e.target.value})} placeholder="Distrito" className="w-full mt-0.5 h-10 border rounded px-3 text-[12px] bg-white" /></div>
              </div>
              <div><label className="block text-[10px] font-bold text-white">RAMO DE ACTIVIDADE</label><select value={formLojaLogin.ramo} onChange={e=>setFormLojaLogin({...formLojaLogin, ramo:e.target.value})} className="w-full mt-0.5 h-10 border rounded px-2 text-[12px] bg-white">{RAMOS_ATIVIDADE.map((r:string)=>(<option key={r}>{r}</option>))}</select></div>
              <div><label className="block text-[10px] font-bold text-white">LOGOTIPO - Vai aparecer em facturas</label><input type="file" accept="image/*" onChange={e=>{ const file=e.target.files?.[0]; if(!file) return; const reader=new FileReader(); reader.onload=()=>setFormLojaLogin({...formLojaLogin, logoData: reader.result as any}); reader.readAsDataURL(file); }} className="w-full mt-0.5 border rounded px-3 py-1.5 text-[10px] bg-[#2a3f5f] text-white" />{formLojaLogin.logoData && <img src={formLojaLogin.logoData} className="w-12 h-12 mt-2 rounded border" />}</div>
              <button onClick={criarContaLoja} className="w-full mt-3 bg-[#16a34a] text-white py-3 rounded-full text-[11px] font-black">Criar conta - 10 segundos - Entrar no negocio e Faturacao</button>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              <div><label className="text-[8px] font-bold text-white">TELEFONE OU EMAIL *</label><input value={formLojaLogin.tel} onChange={e=>setFormLojaLogin({...formLojaLogin, tel:e.target.value})} className="w-full mt-1 h-10 border rounded px-3 text-[12px] bg-white" placeholder="+258 ... ou exemplo@gmail.com" /></div>
              <div><label className="text-[8px] font-bold text-white">PASSWORD *</label><input type="password" value={formLojaLogin.password} onChange={e=>setFormLojaLogin({...formLojaLogin, password:e.target.value})} className="w-full mt-1 h-10 border rounded px-3 text-[12px] bg-white" placeholder="****" /></div>
              <button onClick={fazerLoginLoja} className="w-full mt-4 bg-[#facc15] text-black py-3 rounded-full text-[11px] font-black">Entrar - Login</button>
              <button onClick={()=>setMostrarLogin('cadastro')} className="w-full mt-2 bg-white/10 text-white py-2 rounded-full text-[10px]">Ainda não tem conta? Criar conta</button>
            </div>
          )}
          <div className="mt-4 text-center text-[9px] text-white/60">Dúvidas? vendas@wezha-totshe.com</div>
          {mostrarAdmin && (<div className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4"><div className="bg-white rounded-xl w-full max-w-2xl max-h-[92vh] overflow-auto p-4"><div className="flex justify-between items-center"><h3 className="font-black text-[14px]">🔐 DONO DA APLICAÇÃO - Todas as lojas</h3><button onClick={()=>setMostrarAdmin(false)} className="px-3 py-1 border rounded-full text-[11px] font-bold">✕ Fechar</button></div>{!adminOk ? (<div className="mt-4"><div className="text-[11px] text-gray-600">Só o dono da aplicação entra aqui. Mete a <b>password de admin</b> (não é a password da tua loja).</div><input type="password" value={senhaAdmin} onChange={e=>setSenhaAdmin(e.target.value)} placeholder="Password de admin" className="w-full mt-3 border rounded px-3 py-2 text-[13px]" /><button onClick={verificarSenhaAdmin} className="w-full mt-3 bg-black text-white py-2.5 rounded-full text-[12px] font-black">Entrar - Sou o dono da aplicação</button><div className="text-[9px] text-gray-400 mt-2">1ª vez: password = wezha-admin-2026. Corre o SQL da V37 no Supabase e muda a password aqui dentro.</div></div>) : (<div className="mt-3"><div className="flex gap-2 flex-wrap items-center"><div className="text-[11px] font-bold">Lojas: {lojasAdmin.length} | Bloqueadas: {lojasAdmin.filter((l:any)=>l.bloqueada).length}</div><button onClick={carregarLojasAdmin} className="ml-auto px-3 py-1.5 bg-black text-white rounded-full text-[10px] font-bold">🔄 Atualizar lista</button></div><div className="mt-3 border rounded-[10px] p-2 bg-gray-50"><div className="text-[9px] font-bold text-gray-500">MUDAR A MINHA PASSWORD DE ADMIN</div><div className="flex gap-1 mt-1"><input type="password" value={novaSenhaAdmin} onChange={e=>setNovaSenhaAdmin(e.target.value)} placeholder="Password nova (min. 6)" className="flex-1 h-8 border rounded px-2 text-[11px] bg-white" /><button onClick={mudarSenhaAdmin} className="px-3 h-8 bg-black text-white rounded-full text-[10px] font-bold">Guardar</button></div></div><div className="mt-3 border-2 border-purple-300 rounded-[10px] p-3 bg-purple-50"><div className="flex justify-between items-center flex-wrap gap-2"><div className="font-black text-[12px]">👥 COLABORADORES - Quem regista lojas para ti</div><button onClick={carregarColaboradores} className="px-3 py-1 bg-black text-white rounded-full text-[10px] font-bold">🔄 Atualizar</button></div><div className="text-[9px] text-gray-500 mt-1">Crias a conta aqui. O colaborador entra com Telefone + Palavra-passe e so ve o botao Registar Loja. A loja que ele registar fica ligada a ele, e a comissao dele e a percentagem que meteres aqui.</div><div className="mt-2 grid grid-cols-2 gap-2"><div><div className="text-[8px] font-bold">NOME DO COLABORADOR *</div><input value={formColab.nome} onChange={e=>setFormColab({...formColab, nome:e.target.value})} placeholder="Ex: Joao" className="w-full mt-1 h-8 border rounded px-2 text-[11px] bg-white" /></div><div><div className="text-[8px] font-bold">TELEFONE (login dele) *</div><input value={formColab.tel} onChange={e=>setFormColab({...formColab, tel:e.target.value})} placeholder="84 123 4567" className="w-full mt-1 h-8 border rounded px-2 text-[11px] bg-white" /></div><div><div className="text-[8px] font-bold">PALAVRA-PASSE DELE *</div><input type="password" value={formColab.senha} onChange={e=>setFormColab({...formColab, senha:e.target.value})} placeholder="***" className="w-full mt-1 h-8 border rounded px-2 text-[11px] bg-white" /></div><div><div className="text-[8px] font-bold">PERCENTAGEM DELE (%) *</div><input type="number" min="0" max="100" value={formColab.percentagem} onChange={e=>setFormColab({...formColab, percentagem:e.target.value})} placeholder="10" className="w-full mt-1 h-8 border rounded px-2 text-[11px] bg-white" /></div></div><button onClick={criarColaborador} className="w-full mt-2 bg-purple-700 text-white py-2.5 rounded-full text-[11px] font-black">➕ Criar conta de colaborador</button><div className="mt-3 space-y-2">{colaboradores.length===0 ? (<div className="text-[10px] text-gray-500 text-center py-2">Nenhum colaborador ainda. Corre o SQL das 3 tabelas no Supabase e cria o primeiro aqui.</div>) : colaboradores.map((c:any)=>{ const lojasC = registosColab.filter((r:any)=>String(r.colaborador_id)===String(c.id)); const comsC = comissoesColab.filter((x:any)=>String(x.colaborador_id)===String(c.id)); const totCom = comsC.reduce((s:any,x:any)=>s+Number(x.comissao||0),0); const porPagar = comsC.filter((x:any)=>!x.paga).reduce((s:any,x:any)=>s+Number(x.comissao||0),0); return (<div key={c.id} className={`border rounded-[10px] p-2 bg-white ${c.ativo?'':'opacity-60'}`}><div className="flex justify-between gap-2 flex-wrap"><div><div className="font-bold text-[12px]">{c.nome} {!c.ativo && <span className="text-[9px] bg-gray-600 text-white px-2 py-0.5 rounded-full">INATIVO</span>}</div><div className="text-[9px] text-gray-500">Tel: {c.tel} | Percentagem: {c.percentagem}%</div><div className="text-[9px] mt-0.5">Lojas registadas: <b>{lojasC.length}</b> | Comissoes: <b>{totCom} MT</b> | Por pagar a ele: <b className="text-red-600">{porPagar} MT</b></div></div><button onClick={()=>alternarColaborador(c)} className={`px-3 h-8 rounded-full text-[10px] font-bold ${c.ativo?'bg-yellow-400 text-black border border-black':'bg-green-600 text-white'}`}>{c.ativo?'Desativar':'Ativar'}</button></div></div>); })}</div></div><div className="mt-3 relative"><span className="absolute left-2 top-2 text-[10px]">🔍</span><input value={buscaAdmin} onChange={e=>setBuscaAdmin(e.target.value)} placeholder="Procurar loja... nome ou telefone" className="w-full h-9 border rounded-full pl-7 pr-3 text-[11px] bg-[#f8fafc]" /></div><div className="mt-3 space-y-2">{lojasAdmin.filter((l:any)=>!buscaAdmin || String(l.nome_loja||'').toLowerCase().includes(buscaAdmin.toLowerCase()) || String(l.username||'').includes(buscaAdmin)).map((l:any)=>(<div key={l.conta_id} className={`border rounded-[10px] p-2 ${l.bloqueada?'bg-red-50 border-red-300':''}`}><div className="flex justify-between gap-2 flex-wrap"><div><div className="font-bold text-[12px]">{l.nome_loja||'(sem nome)'} {l.bloqueada && <span className="text-[9px] bg-red-600 text-white px-2 py-0.5 rounded-full">BLOQUEADA</span>}</div><div className="text-[9px] text-gray-500">Tel: {l.username||'-'} | NUIT: {l.nuit||'-'} | {l.cidade||''} - {l.provincia||''} | {l.conta_id}</div></div><div className="flex gap-1 items-center">{l.bloqueada ? (<button onClick={()=>desbloquearLojaAdmin(l)} className="px-3 h-8 bg-green-600 text-white rounded-full text-[10px] font-bold">Desbloquear</button>) : (<button onClick={()=>bloquearLojaAdmin(l)} className="px-3 h-8 bg-yellow-400 text-black border border-black rounded-full text-[10px] font-bold">Bloquear</button>)}<button onClick={()=>apagarLojaAdmin(l)} className="px-3 h-8 bg-red-600 text-white rounded-full text-[10px] font-bold">🗑️ Apagar</button></div></div></div>))}{lojasAdmin.length===0 && <div className="text-[11px] text-gray-500 text-center py-4">Nenhuma loja encontrada. Corre o SQL da V37 no Supabase e carrega em Atualizar lista.</div>}</div></div>)}</div></div>)}

        </div>
      </div>
    );
  }


  const filtrados = stockProdutos.filter(p=>{ if(filtroRapidoStock && !(`${p.codigo} ${p.nome}`.toLowerCase().includes(filtroRapidoStock.toLowerCase()))) return false; if(armazemAtivo!=='Todos' && p.armazem!==armazemAtivo) return false; if(filtroEstadoStock==='Vermelho' && !(Number(p.stockFinalLoja||0)<10)) return false; if(filtroEstadoStock==='Amarelo' && !(Number(p.stockFinalLoja||0)>=10 && Number(p.stockFinalLoja||0)<50)) return false; if(filtroEstadoStock==='Verde' && !(Number(p.stockFinalLoja||0)>=50)) return false; return true; });

  const subtotalFat = produtosFat.reduce((s,p)=>s+p.preco*p.qtd,0);
  const descFat = produtosFat.reduce((s,p)=>s+p.preco*p.qtd*p.desc/100,0);
  const liqFat = subtotalFat - descFat;
  const ivaPerc = ivaTipo==='16'?16: ivaTipo==='5'?5:0;
  const ivaVal = liqFat * ivaPerc / 100;
  const totalFat = liqFat + ivaVal;

  return (
    <div className="min-h-screen bg-[#f0f2f5] p-2 font-sans vender-root"><style>{`@media (min-width: 1024px){ .vender-root{ zoom: 1.28; } } @media (min-width: 1600px){ .vender-root{ zoom: 1.4; } }`}</style>
      <div className="max-w-[1600px] mx-auto">
        <div className="bg-white rounded-[10px] border p-3 mb-3 flex items-center justify-between">
          <div className="flex items-center gap-3"><button onClick={()=>setMostrarMenu(true)} className="bg-[#1e2f4a] text-white px-3 py-2 rounded-full text-[11px] font-black whitespace-nowrap">☰ Menu</button><div className="w-8 h-8 bg-black rounded flex items-center justify-center text-white font-black text-[11px]">M1</div><div><div className="font-black text-[11px]">CONTA INTERNA - {lojaLogada.provincia} - {lojaLogada.nome_loja}</div><div className="text-[7px] text-gray-500">{lojaLogada.nome_loja} - NUIT {lojaLogada.nuit} - Cidade: {lojaLogada.cidade} - {lojaLogada.ramo} - Stock: {stockProdutos.length} produtos - IVA {ivaTipo}% funcional</div></div></div>
          <div className="flex items-center gap-2">{onSignOut && <button onClick={onSignOut} className="bg-red-500 text-white px-3 py-1 rounded-full text-[8px] font-bold">{isMobile?'Sair':'Sair da Conta'}</button>}<div className="text-[7px] border px-2 py-1 rounded-full">{dataStockDiario} - {filtrados.length} itens</div></div>
        </div>
        {mostrarMenu && (<div className="fixed inset-0 z-[300] flex"><div className="absolute inset-0 bg-black/50" onClick={()=>setMostrarMenu(false)}></div><div className="relative bg-white w-[260px] max-w-[85vw] h-full overflow-auto p-3 shadow-2xl"><div className="flex justify-between items-center"><div className="font-black text-[13px]">☰ Menu da Loja</div><button onClick={()=>setMostrarMenu(false)} className="px-3 py-1 border rounded-full text-[11px] font-bold">✕</button></div><div className="text-[9px] text-gray-500 mt-1">{lojaLogada.nome_loja}</div><div className="mt-3 space-y-1">{((ramoViaturas?['painel','faturar','stock','registadas']:['painel','faturar','vender','vendas','stock','clientes','fornecedores','caixa','fechar','relatorios']) as any[]).map((t:any)=>(<button key={t} onClick={()=>{ setNegocioTab(t); setMostrarMenu(false); }} className={`w-full text-left px-3 py-2.5 rounded-[10px] text-[11px] font-bold ${negocioTab===t?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>{t==='painel'?'📊 Painel':t==='faturar'?'🧾 Faturar':t==='vender'?'🛒 Vender':t==='vendas'?'🛒 Vendas Offline':t==='stock'?(ramoViaturas?'🚗 Registo de Viaturas':'📦 Stock'):t==='registadas'?'🚗 Viaturas Registadas':t==='clientes'?'👥 Clientes':t==='fornecedores'?'🚚 Fornecedores':t==='caixa'?'💰 Caixa & Turnos':t==='fechar'?'🔒 Fechar':'📈 Relatórios'}</button>))}</div><button onClick={()=>{ setMostrarMenu(false); setAssociarAberto(true); }} className="w-full mt-2 text-left px-3 py-2.5 rounded-[10px] text-[11px] font-black bg-[#facc15] text-black border border-black">🔗 Associar a Encontrar</button><div className="text-[8px] text-gray-400 mt-4">Todos os botões da loja estão aqui, no lado esquerdo.</div></div></div>)}
        {associarAberto && (<div className="fixed inset-0 bg-black/60 z-[320] flex items-center justify-center p-3"><div className="bg-white rounded-xl w-full max-w-3xl max-h-[92vh] overflow-auto p-4"><div className="flex justify-between items-center"><h3 className="font-black text-[14px]">🔗 Associar a Encontrar — Produtos em Encontrar</h3><button onClick={()=>setAssociarAberto(false)} className="px-3 py-1 border rounded-full text-[11px] font-bold">✕ Fechar</button></div><div className="text-[10px] text-gray-600 mt-1">Só o que associares aqui fica visível em <b>Encontrar &gt; Produtos</b>. O cliente vê: loja, valor, stock, formas de entrega e formas de pagamento. Nada mais da tua loja fica exposto.</div><div className="mt-3 flex gap-1 flex-wrap"><button onClick={()=>setAssociarModo('produto')} className={`px-4 py-2 rounded-full text-[11px] font-black ${associarModo==='produto'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>Por cada produto</button><button onClick={()=>setAssociarModo('categoria')} className={`px-4 py-2 rounded-full text-[11px] font-black ${associarModo==='categoria'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>Por categoria</button></div><div className="mt-3 grid grid-cols-3 gap-2"><input value={associarBusca} onChange={e=>setAssociarBusca(e.target.value)} placeholder="🔍 Pesquisar produto..." className="border rounded-full px-3 h-9 text-[11px]" /><select value={associarFiltroCat} onChange={e=>setAssociarFiltroCat(e.target.value)} className="border rounded-full px-2 h-9 text-[11px] bg-white"><option>Todas</option>{[...new Set((stockProdutos||[]).map((x:any)=>x.cat||x.categoria||'Outro'))].map((c:any)=>(<option key={c}>{c}</option>))}</select><select value={associarFiltroPag} onChange={e=>setAssociarFiltroPag(e.target.value)} className="border rounded-full px-2 h-9 text-[11px] bg-white"><option>Todos</option>{PAGAMENTOS_OPS.map((c:any)=>(<option key={c}>{c}</option>))}</select></div>{associarModo==='produto' ? (<div className="mt-3 space-y-2">{(stockProdutos||[]).filter((prod:any)=>(!associarBusca || (prod.nome||'').toLowerCase().includes(associarBusca.toLowerCase())) && (associarFiltroCat==='Todas' || (prod.cat||prod.categoria||'Outro')===associarFiltroCat) && (associarFiltroPag==='Todos' || assocDe(prod).pagamento.includes(associarFiltroPag))).map((prod:any)=>{ const a:any = assocDe(prod); return (<div key={prod.id} className={`border rounded-[10px] p-3 ${a.assoc?'border-green-500 bg-green-50':''}`}><div className="flex justify-between items-center gap-2"><label className="flex items-center gap-2 font-bold text-[11px]"><input type="checkbox" checked={!!a.assoc} onChange={e=>setAssocProdutos({...assocProdutos, [prod.id]: {...a, assoc: e.target.checked}})} /> Associar — {prod.nome}</label><span className="text-[9px] text-gray-500">{prod.cat||prod.categoria||''} • Stock loja: {prod.stockFinalLoja ?? prod.stock_loja ?? ''}</span></div>{a.assoc && (<button type="button" onClick={()=>desassociarProduto(prod)} className="mt-2 px-3 py-1.5 bg-red-600 text-white rounded-full text-[9px] font-black">✕ DESASSOCIAR - RETIRAR DO ENCONTRAR</button>)}{a.assoc && (<div className="mt-2 grid grid-cols-2 gap-2"><div><div className="text-[8px] font-bold">VALOR (MT) *</div><input value={a.valor} onChange={e=>setAssocProdutos({...assocProdutos, [prod.id]: {...a, valor: e.target.value}})} inputMode="decimal" className="w-full h-8 border rounded px-2 text-[11px]" /></div><div><div className="text-[8px] font-bold">STOCK A MOSTRAR *</div><input value={a.stock} onChange={e=>setAssocProdutos({...assocProdutos, [prod.id]: {...a, stock: e.target.value}})} inputMode="numeric" className="w-full h-8 border rounded px-2 text-[11px]" /></div><div><div className="text-[8px] font-bold">FORMAS DE ENTREGA</div>{ENTREGAS_OPS.map((op:any)=>(<label key={op} className="flex items-center gap-1 text-[10px] mt-1"><input type="checkbox" checked={a.entrega.includes(op)} onChange={()=>setAssocProdutos({...assocProdutos, [prod.id]: {...a, entrega: toggleLista(a.entrega, op)}})} /> {op}</label>))}</div><div><div className="text-[8px] font-bold">FORMAS DE PAGAMENTO</div>{PAGAMENTOS_OPS.map((op:any)=>(<label key={op} className="flex items-center gap-1 text-[10px] mt-1"><input type="checkbox" checked={a.pagamento.includes(op)} onChange={()=>setAssocProdutos({...assocProdutos, [prod.id]: {...a, pagamento: toggleLista(a.pagamento, op)}})} /> {op}</label>))}</div><label className="col-span-2 flex items-center gap-2 text-[10px] font-bold"><input type="checkbox" checked={!!a.visivel} onChange={e=>setAssocProdutos({...assocProdutos, [prod.id]: {...a, visivel: e.target.checked}})} /> Visível em Encontrar &gt; Produtos</label></div>)}</div>); })}{(stockProdutos||[]).length===0 && (<div className="text-[11px] text-gray-500 text-center py-4">Ainda não há produtos. Cria produtos primeiro e depois associa.</div>)}</div>) : (<div className="mt-3 space-y-2">{[...new Set((stockProdutos||[]).map((x:any)=>x.cat||x.categoria||'Outro'))].filter((c:any)=>associarFiltroCat==='Todas' || c===associarFiltroCat).map((cat:any)=>{ const c:any = assocCat[cat] || {assoc:false, entrega:['Levantamento na loja'], pagamento:['M-Pesa','Dinheiro'], visivel:true}; const qtd = (stockProdutos||[]).filter((x:any)=>(x.cat||x.categoria||'Outro')===cat).length; return (<div key={cat} className={`border rounded-[10px] p-3 ${c.assoc?'border-green-500 bg-green-50':''}`}><div className="flex justify-between items-center"><label className="flex items-center gap-2 font-bold text-[11px]"><input type="checkbox" checked={!!c.assoc} onChange={e=>{ const nv = {...assocCat, [cat]: {...c, assoc: e.target.checked}}; setAssocCat(nv); if(e.target.checked){ const np:any = {...assocProdutos}; (stockProdutos||[]).filter((x:any)=>(x.cat||x.categoria||'Outro')===cat).forEach((prod:any)=>{ const a:any = assocDe(prod); np[prod.id] = {...a, assoc:true, entrega:c.entrega, pagamento:c.pagamento, visivel:c.visivel}; }); setAssocProdutos(np); } }} /> Associar categoria — {cat}</label><span className="text-[9px] text-gray-500">{qtd} produto(s)</span></div>{c.assoc && (<div className="mt-2 grid grid-cols-2 gap-2"><div><div className="text-[8px] font-bold">FORMAS DE ENTREGA (categoria)</div>{ENTREGAS_OPS.map((op:any)=>(<label key={op} className="flex items-center gap-1 text-[10px] mt-1"><input type="checkbox" checked={c.entrega.includes(op)} onChange={()=>setAssocCat({...assocCat, [cat]: {...c, entrega: toggleLista(c.entrega, op)}})} /> {op}</label>))}</div><div><div className="text-[8px] font-bold">FORMAS DE PAGAMENTO (categoria)</div>{PAGAMENTOS_OPS.map((op:any)=>(<label key={op} className="flex items-center gap-1 text-[10px] mt-1"><input type="checkbox" checked={c.pagamento.includes(op)} onChange={()=>setAssocCat({...assocCat, [cat]: {...c, pagamento: toggleLista(c.pagamento, op)}})} /> {op}</label>))}</div><div className="text-[9px] text-gray-500 col-span-2">O valor e o stock de cada produto ficam os do produto — aqui defines só entrega, pagamento e visibilidade para toda a categoria.</div></div>)}</div>); })}</div>)}<div className="mt-4 flex gap-2"><button onClick={()=>{ guardarAssociacao(); setAssociarAberto(false); }} className="flex-1 bg-[#16a34a] text-white py-3 rounded-full text-[11px] font-black">✅ Guardar associação</button><button onClick={()=>setAssociarAberto(false)} className="px-5 py-3 border rounded-full text-[11px] font-bold">Cancelar</button></div></div></div>)}

        <div className="bg-white rounded-[10px] border p-2 mb-3 flex gap-1 flex-wrap">
          <button onClick={()=>setNegocioTab('painel')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='painel'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>📊 Painel</button>
          <button onClick={()=>setNegocioTab('faturar')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='faturar'?'bg-yellow-400 text-black border border-black':'bg-gray-100'}`}>🧾 Faturar</button>
          {ramoViaturas && (<>
            <button onClick={()=>abrirDocViatura('COTAÇÃO')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${tipoDocViatura==='COTAÇÃO'&&negocioTab==='faturar'?'bg-[#1e3a8a] text-white':'bg-blue-100 text-[#1e3a8a]'}`}>📄 Cotação</button>
            <button onClick={()=>abrirDocViatura('FACTURA')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${tipoDocViatura==='FACTURA'&&negocioTab==='faturar'?'bg-[#16a34a] text-white':'bg-green-100 text-green-800'}`}>🧾 Factura</button>
            <button onClick={()=>abrirDocViatura('GUIA DE ENTREGA')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${tipoDocViatura==='GUIA DE ENTREGA'&&negocioTab==='faturar'?'bg-[#facc15] text-black border border-black':'bg-yellow-100 text-black'}`}>🚚 Guia de Entrega</button>
            <button onClick={()=>abrirDocViatura('RECIBO')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${tipoDocViatura==='RECIBO'&&negocioTab==='faturar'?'bg-black text-white':'bg-gray-200 text-black'}`}>💵 Recibo</button>
          </>)}
          {!ramoViaturas && <button onClick={()=>setNegocioTab('vender')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='vender'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>🛒 Vender</button>}
          {!ramoViaturas && <button onClick={()=>setNegocioTab('vendas')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='vendas'?'bg-green-600 text-white':'bg-gray-100'}`}>🛒 Vendas Offline</button>}
          <button onClick={()=>setNegocioTab('stock')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='stock'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>{ramoViaturas?'🚗 Registo de Viaturas':'📦 Stock'}</button>
          {ramoViaturas && <button onClick={()=>{ setNegocioTab('registadas'); carregarViaturasLoja(); }} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='registadas'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>🚗 Viaturas Registadas ({viaturasLoja.length})</button>}
          {!ramoViaturas && <button onClick={()=>setNegocioTab('clientes')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='clientes'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>👥 Clientes</button>}
          {!ramoViaturas && <button onClick={()=>setNegocioTab('fornecedores')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='fornecedores'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>🚚 Fornecedores</button>}
          {!ramoViaturas && <button onClick={()=>setNegocioTab('caixa')} className={`px-3 py-1.5 rounded-full text-[8px] font-bold ${negocioTab==='caixa'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>💰 Caixa & Turnos</button>}
        </div>  {/* V73 FIX - fecha a barra de botoes AQUI: o conteudo de Vendas Offline ja nao fica dentro do flex, por isso os botoes deixam de esticar em barras */}
        {negocioTab==='vendas' && (
          <div className="mt-3 space-y-3">
            <div className="bg-white border rounded-[12px] p-4">
              <div className="font-black text-[12px]">🛒 VENDAS OFFLINE - 2 Caixas - Opção B</div>
              <div className="text-[8px] text-[#64748b] mt-1">Sem internet: vende aqui, a venda fica guardada no telefone. No fim do dia o dono junta as vendas dos 2 caixas. O PDF baixa sem internet. O WhatsApp envia sozinho quando a internet voltar.</div>
              <div className="mt-3 flex gap-1 flex-wrap items-center">
                <span className="text-[10px] font-bold">Tu és:</span>
                {(['Caixa 1','Caixa 2'] as any[]).map((c:any)=>(<button key={c} onClick={()=>setCaixaVendas(c)} className={`px-4 py-2 rounded-full text-[11px] font-black ${caixaVendas===c?'bg-green-600 text-white':'bg-gray-100'}`}>{c}</button>))}
                <button onClick={()=>setMostrarMudarPreco(true)} className="ml-auto px-3 py-2 bg-black text-white rounded-full text-[10px] font-bold">🔒 Actualizar Preços</button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><div className="text-[8px] font-bold">NOME DO CLIENTE (opcional)</div><input value={clienteVendas.nome} onChange={e=>setClienteVendas({...clienteVendas, nome:e.target.value})} placeholder="Nome do cliente" className="w-full mt-1 h-8 border rounded px-2 text-[10px]" /></div>
                <div><div className="text-[8px] font-bold">TELEFONE P/ WHATSAPP (opcional)</div><input value={clienteVendas.tel} onChange={e=>setClienteVendas({...clienteVendas, tel:e.target.value})} placeholder="84 123 4567" className="w-full mt-1 h-8 border rounded px-2 text-[10px]" /></div>
              </div>
              <div className="mt-2"><div className="text-[8px] font-bold">FORMA DE PAGAMENTO</div><select value={formaVendas} onChange={e=>setFormaVendas(e.target.value)} className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white"><option>Dinheiro</option><option>M-Pesa</option><option>e-Mola</option><option>Dívida</option></select></div>
              <div className="mt-3 flex gap-1">
                <div className="flex-1 relative"><span className="absolute left-2 top-2 text-[10px]">🔍</span><input value={buscaVendas} onChange={e=>setBuscaVendas(e.target.value)} placeholder="Procurar produto... ex: arroz" className="w-full h-8 border rounded-full pl-7 pr-3 text-[10px] bg-[#f8fafc]" /></div>
                <button onClick={()=>{ setDestinoProdutos('vendas'); setDestinoProdutos('faturar'); setBuscaFat(''); setMostrarProdutosCheio(true); }} className="bg-[#facc15] text-black text-[10px] font-black px-4 h-8 rounded-full border border-black whitespace-nowrap">📦 Produtos</button>
              </div>
              <div className="mt-2 flex gap-1 flex-wrap">{stockProdutos.filter((p:any)=>!buscaVendas || p.nome.toLowerCase().includes(buscaVendas.toLowerCase())).slice(0,8).map((p:any)=>(<button key={p.id} onClick={()=>adicionarAVendas(p)} className="text-[7px] bg-[#1e3a8a] text-white px-2 py-1 rounded-full border border-[#1e3a8a]">{p.nome} - {p.precoUnit}MT - Stock:{stockMostradoV35(p)}</button>))}</div>
              <div className="mt-3 border rounded-[10px] p-3">
                <div className="flex justify-between"><div className="font-black text-[10px]">CESTO - {caixaVendas} - {cestoVendas.length} itens</div><button onClick={()=>setCestoVendas([])} className="text-[7px] bg-red-500 text-white px-3 py-0.5 rounded-full">Limpar</button></div>
                <div className="mt-2 space-y-1">{cestoVendas.map((x:any)=>(<div key={x.id} className="flex justify-between items-center border-b pb-1 text-[10px]"><span>{x.nome}</span><span className="flex gap-1 items-center"><button onClick={()=>setCestoVendas(cestoVendas.map((y:any)=>String(y.id)===String(x.id)?{...y,qtd:Math.max(1,y.qtd-1)}:y))} className="px-2 border rounded-full">-</button>{x.qtd}<button onClick={()=>adicionarAVendas(x)} className="px-2 border rounded-full">+</button><b>{(x.preco*x.qtd).toFixed(0)} MT</b><button onClick={()=>setCestoVendas(cestoVendas.filter((y:any)=>String(y.id)!==String(x.id)))} className="text-[10px]">🗑️</button></span></div>))}{cestoVendas.length===0 && <div className="text-[10px] text-gray-400 py-2">Carrega em Produtos e escolhe. Igual ao Faturar.</div>}</div>
                <div className="font-black text-[14px] mt-3">TOTAL: {totalCestoVendas.toFixed(0)} MT</div>
              </div>
              <button onClick={confirmarVendaOffline} className="w-full mt-3 bg-[#16a34a] text-white py-3 rounded-[8px] text-[11px] font-black">✅ Confirmar venda - Guardar SEM INTERNET</button>
              <div className="flex gap-1 mt-2">
                <button onClick={baixarPdfVendaOffline} className="flex-1 bg-[#1e2f4a] text-white py-2.5 rounded-full text-[10px] font-bold">📄 Baixar PDF da venda (sem internet)</button>
                <button onClick={enviarWhatsAppPendente} className="flex-1 bg-[#25D366] text-white py-2.5 rounded-full text-[10px] font-bold">📲 WhatsApp pendente ({vendasOffline.filter((v:any)=>v.whatsapp==='pendente' && v.estado!=='cancelada').length})</button>
              </div>
            </div>
            <div className="bg-white border rounded-[12px] p-4">
              <div className="font-black text-[12px]">🌙 Fim do dia - Juntar vendas dos 2 caixas</div>
              <div className="text-[9px] text-gray-500 mt-1">Cada caixa carrega em Sincronizar (com internet) ou Exportar (sem internet) e o dono junta aqui. Vendas guardadas mas nao juntas nao contam no fecho.</div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="border rounded-[10px] p-2"><div className="text-[8px] text-gray-500">CAIXA 1</div><div className="font-black text-[13px]">{vendasOffline.filter((v:any)=>v.caixa==='Caixa 1' && v.estado!=='cancelada').reduce((s:number,v:any)=>s+v.total,0).toFixed(0)} MT</div><div className="text-[8px] text-gray-500">{vendasOffline.filter((v:any)=>v.caixa==='Caixa 1' && v.estado!=='cancelada').length} vendas</div></div>
                <div className="border rounded-[10px] p-2"><div className="text-[8px] text-gray-500">CAIXA 2</div><div className="font-black text-[13px]">{vendasOffline.filter((v:any)=>v.caixa==='Caixa 2' && v.estado!=='cancelada').reduce((s:number,v:any)=>s+v.total,0).toFixed(0)} MT</div><div className="text-[8px] text-gray-500">{vendasOffline.filter((v:any)=>v.caixa==='Caixa 2' && v.estado!=='cancelada').length} vendas</div></div>
                <div className="border rounded-[10px] p-2 bg-green-50"><div className="text-[8px] text-gray-500">TOTAL DO DIA</div><div className="font-black text-[13px]">{vendasOffline.filter((v:any)=>v.estado!=='cancelada').reduce((s:number,v:any)=>s+v.total,0).toFixed(0)} MT</div><div className="text-[8px] text-gray-500">{vendasOffline.filter((v:any)=>v.estado==='guardada').length} por juntar</div></div>
              </div>
              {calcularConflitosV35().length>0 && (<div className="mt-3 border-2 border-red-500 rounded-[10px] p-3 bg-red-50"><div className="font-black text-[11px] text-red-700">⚠️ CONFLITO - Produto vendido 2x (os 2 caixas venderam o último)</div>{calcularConflitosV35().map((c:any)=>(<div key={c.produto.id} className="mt-2 text-[10px]"><div><b>{c.produto.nome}</b> - Stock era {c.stock}, vendido {c.vendido} - falta {c.falta}</div><div className="flex gap-1 mt-1"><button onClick={()=>resolverConflitoManter(c.produto.id)} className="px-3 py-1.5 bg-red-600 text-white rounded-full text-[9px] font-bold">Manter as 2 vendas (stock fica negativo)</button><button onClick={()=>resolverConflitoCancelar2a(c.produto.id)} className="px-3 py-1.5 bg-black text-white rounded-full text-[9px] font-bold">Cancelar a 2ª venda</button></div></div>))}</div>)}
              <div className="mt-3 flex gap-1 flex-wrap">
                <button onClick={juntarVendasDia} className="flex-1 bg-[#1e2f4a] text-white py-2.5 rounded-full text-[10px] font-bold">📊 Juntar vendas do dia</button>
                <button onClick={exportarExcelVendas} className="flex-1 bg-[#16a34a] text-white py-2.5 rounded-full text-[10px] font-bold">📗 Exportar Excel (CSV)</button>
                <label className="flex-1 bg-[#facc15] text-black py-2.5 rounded-full text-[10px] font-bold text-center cursor-pointer border border-black">📥 Importar Excel<input type="file" accept=".csv,.txt" className="hidden" onChange={e=>{ importarVendasExcel(e.target.files?.[0]); e.target.value=''; }} /></label>
              </div>
              <div className="mt-3 space-y-1">{vendasOffline.length===0 ? (<div className="text-[10px] text-gray-500 text-center py-2">Nenhuma venda offline ainda.</div>) : vendasOffline.slice(0,20).map((v:any)=>(<div key={v.id} className={`flex justify-between border rounded px-2 py-1.5 text-[10px] ${v.estado==='cancelada'?'bg-red-50 opacity-60':''}`}><div><b>{v.caixa}</b> - {v.data} {v.hora} - {v.cliente} - {v.total.toFixed(0)} MT - {v.forma}</div><div className="flex gap-1"><span className={`px-2 py-0.5 rounded-full text-[8px] font-bold ${v.estado==='juntada'?'bg-green-100 text-green-700':v.estado==='cancelada'?'bg-red-100 text-red-700':'bg-yellow-100 text-yellow-700'}`}>{v.estado==='guardada'?'POR JUNTAR':v.estado.toUpperCase()}</span><span className="px-2 py-0.5 rounded-full bg-gray-100 text-[8px] font-bold">WA: {v.whatsapp}</span></div></div>))}</div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-[10px] border p-2 mt-3 flex gap-1 flex-wrap">
          {!ramoViaturas && <button onClick={()=>setNegocioTab('fechar')} className={`px-3 py-1.5 self-start shrink-0 rounded-full text-[8px] font-bold ${negocioTab==='fechar'?'bg-[#facc15] text-black border-2 border-black':'bg-[#facc15] text-black'}`}>🔒 Fechar</button>}
          {!ramoViaturas && <button onClick={()=>setNegocioTab('relatorios')} className={`px-3 py-1.5 self-start shrink-0 rounded-full text-[8px] font-bold ${negocioTab==='relatorios'?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>📈 Relatórios</button>}
        </div>

        
        {negocioTab==='faturar' && (
          <div className="mt-3">
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-12 bg-white border rounded-[12px] p-4 shadow-sm">
                {(!isMobile || mostrarClienteFat) && (<>
                <div className="flex justify-between items-center">
                  <div className="font-black text-[11px] flex items-center gap-2"><span className="w-2 h-2 bg-[#facc15] rounded-full"></span> FATURAR - com logotipo</div>
                  <div className="mt-2 flex items-center gap-2 flex-wrap"><span className="bg-[#facc15] px-3 py-1 rounded-full text-[10px] font-black">Fatura Nº: {gerarNumeroFatura(caixaTurno)} (próxima)</span><span className="text-[9px] font-bold">Turno:</span>{['Manha','Tarde','Noite'].map((t:any)=>(<button key={t} onClick={()=>setCaixaTurno(t)} className={`px-2 py-1 rounded-full text-[9px] font-bold ${caixaTurno===t?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>{t==='Manha'?'TM - Manhã':t==='Tarde'?'TT - Tarde':'TN - Noite'}</button>))}<span className="text-[9px] text-gray-500">01 = nº do dia+turno • TM/TT/TN = turno • Data de hoje - reinicia amanhã</span></div>
                  <div className="flex gap-1">
                    <span className="text-[7px] border px-2 py-1 rounded-full bg-white">Formato A5</span>
                    <span className="text-[7px] bg-[#dbeafe] border border-blue-200 px-2 py-1 rounded-full">NUIT na fatura</span>
                    <span className="text-[7px] bg-[#facc15] border px-2 py-1 rounded-full text-black">58/80 - Recibo</span>
                  </div>
                </div>
                {!ramoViaturas && (<>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="bg-[#fffbeb] border border-[#fde68a] rounded-[10px] p-3">
                    <div className="text-[8px] font-black text-[#92400e] uppercase">CLIENTE - TELEFONE DINAMICO WHATSAPP</div>
                    <select value={nomeFat} onChange={e=>{ const val=e.target.value; setNomeFat(val.split(' - ')[0]||''); const telMatch=val.match(/\d{9,}/); if(telMatch) setTelFat(telMatch[0]); }} className="mt-2 w-full h-8 border rounded-[6px] px-2 text-[10px] bg-white font-bold">
                      <option value="">-- Escolher cliente real ou digitar em baixo --</option>
                      {[...new Map((faturas||[]).filter((f:any)=>f.status!=='ANULADA').map((f:any)=>[`${f.cliente} - ${f.tel}`, f])).values()].map((f:any)=>(<option key={f.id} value={`${f.cliente} - ${f.tel}`}>{f.cliente} - {f.tel}</option>))}
                    </select>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[8px]">
                      <div className="bg-white border rounded-[6px] px-2 py-1.5 flex justify-between"><span className="text-gray-500">Tel dinamico:</span><b>{telFat||'+258 84 123 4567'}</b></div>
                      <div className="bg-white border rounded-[6px] px-2 py-1.5 flex justify-between"><span className="text-gray-500">NUIT:</span><b>{nuitFat||'--'}</b> <span className="ml-2 bg-[#f8fafc] border px-1 rounded">+ Detalhes</span></div>
                    </div>
                  </div>
                  <div className="bg-[#fffbeb] border-2 border-[#fde68a] rounded-[10px] p-3 flex gap-3">
                    <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center text-white font-black text-[10px] overflow-hidden">{perfilEdit.logoData ? <img src={perfilEdit.logoData} className="w-full h-full object-cover" /> : (lojaLogada?.nome_loja?.charAt(0)||'A')}</div>
                    <div className="flex-1">
                      <div className="text-[7px] font-bold text-[#64748b] uppercase">LOJA EMISSORA - CONTA DONO - {lojaLogada?.ramo||perfilEdit.ramo||''}</div>
                      <div className="font-black text-[12px] mt-1">{lojaLogada?.nome_loja||perfilEdit.nomeLoja||''} <span className="text-[8px] bg-black text-white px-1 rounded ml-1">LOGO</span></div>
                      <div className="text-[8px] text-[#334155] mt-1">NUIT {lojaLogada?.nuit||perfilEdit.nuit||''} + Tel {lojaLogada?.username||perfilEdit.tel||''} + {lojaLogada?.cidade||perfilEdit.distrito||''}</div>
                      <div className="text-[6px] text-[#94a3b8]">{lojaLogada?.provincia||''} - {lojaLogada?.cidade||''} - Logo OK</div>
                    </div>
                  </div>
                </div>
                <div className="mt-3 bg-[#f8fafc] border rounded-[10px] p-3">
                  <div className="flex justify-between"><div className="font-black text-[9px]">Dados do comprador - ultra rapido</div><span className="text-[7px] bg-[#dcfce7] text-green-700 border border-green-200 px-2 py-0.5 rounded-full">Rapido e ativo</span></div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div><div className="text-[7px] font-bold text-[#64748b]">TELEFONE / WHATSAPP *</div><input value={telFat} onChange={e=>setTelFat(e.target.value)} placeholder="+258 84 123 4567" className="mt-1 w-full h-8 border rounded-[6px] px-2 text-[10px] bg-white" /></div>
                    <div><div className="text-[7px] font-bold text-[#64748b]">NOME / EMPRESA (opcional)</div><input value={nomeFat} onChange={e=>setNomeFat(e.target.value)} placeholder="Micheque Mungoi" className="mt-1 w-full h-8 border rounded-[6px] px-2 text-[10px] bg-white" /></div>
                    <div><div className="text-[7px] font-bold text-[#64748b]">NUIT (opcional)</div><input value={nuitFat} onChange={e=>setNuitFat(e.target.value)} placeholder="NUIT da loja" className="mt-1 w-full h-8 border rounded-[6px] px-2 text-[10px] bg-white" /></div>
                  </div>
                </div>
                </>)}
                </>)}
                {ramoViaturas && (
                <div className="mt-3 bg-white border-2 border-[#1e3a8a] rounded-[10px] p-3">
                  <div className="flex justify-between items-center gap-2"><div className="font-black text-[10px] text-[#1e3a8a]">VIATURA - seleciona a tua viatura e preenche tudo automatico</div><span className="text-[7px] bg-[#f8fafc] border px-2 py-0.5 rounded-full">{viaturasLoja.length} viaturas</span></div>
                  <div className="mt-2 flex gap-2">
                    <div className="flex-1 relative"><span className="absolute left-2 top-2 text-[10px]">🔍</span><input value={buscaFat} onChange={e=>setBuscaFat(e.target.value)} placeholder="Buscar viatura: marca, modelo ou matricula" className="w-full h-8 border rounded-full pl-7 pr-3 text-[10px] bg-[#f8fafc]" /></div>
                    <button onClick={()=>{ setBuscaFat(''); setMostrarMinhasViaturas(!mostrarMinhasViaturas); carregarViaturasLoja(); }} className="bg-[#facc15] text-black text-[10px] font-black px-4 h-8 rounded-full border border-black whitespace-nowrap">🚗 VIATURA</button>
                  </div>
                  {viaturaSelecionada && <div className="mt-2 bg-green-50 border border-green-300 rounded px-3 py-2 text-[10px] font-black text-green-800">Selecionada: {[viaturaSelecionada.tipo,viaturaSelecionada.marca,viaturaSelecionada.modelo,viaturaSelecionada.ano,viaturaSelecionada.matricula].filter(Boolean).join(' ')} - {Number(viaturaSelecionada.preco||0).toLocaleString('pt-MZ')} MT</div>}
                  {mostrarMinhasViaturas && (<div className="mt-2 border-2 border-[#1e3a8a] rounded-[10px] p-2 bg-blue-50">
                    <div className="font-black text-[11px] text-[#1e3a8a]">MINHAS VIATURAS ({viaturasLoja.length}) - clica numa para selecionar</div>
                    {viaturasLoja.length===0 ? <div className="text-[10px] mt-2">Nenhuma viatura registada ainda. Vai a Registo de Viaturas e regista a primeira.</div> : <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">{viaturasLoja.filter((v:any)=>!buscaFat || [v.tipo,v.marca,v.modelo,v.ano,v.matricula].filter(Boolean).join(' ').toLowerCase().includes(buscaFat.toLowerCase())).map((v:any)=>(<button key={v.id} type="button" onClick={()=>selecionarViaturaDoc(v)} className="text-left bg-white border rounded-[10px] p-2 flex gap-2">{(Array.isArray(v.fotos)&&v.fotos[0]) ? <img src={v.fotos[0]} className="w-20 h-16 object-cover rounded" /> : <div className="w-20 h-16 bg-gray-100 rounded flex items-center justify-center text-[18px]">🚗</div>}<div className="flex-1 min-w-0"><div className="font-black text-[11px]">{[v.tipo,v.marca,v.modelo,v.ano].filter(Boolean).join(' ')}</div><div className="text-[9px] text-gray-600">{v.matricula||'sem matricula'} - {Number(v.preco||0).toLocaleString('pt-MZ')} MT</div><div className="text-[9px] text-gray-600">{[v.bairro,v.distrito,v.provincia].filter(Boolean).join(', ')}</div><div className="text-[9px] font-black text-[#1e3a8a] mt-1">SELECIONAR ESTA VIATURA</div></div></button>))}</div>}
                  </div>)}
                </div>
                )}
                {!ramoViaturas && (<>
                <div className="mt-3 bg-white border rounded-[10px] p-3">
                  <div className="flex justify-between"><div className="font-black text-[9px]">Produtos e Servicos - do Stock - IVA no fim - Clique para adicionar ao ITENS</div><span className="text-[7px] bg-[#f8fafc] border px-2 py-0.5 rounded-full">{stockProdutos.length} produtos</span></div>
                  <div className="mt-2 flex gap-2">
                    <div className="flex-1 relative"><span className="absolute left-2 top-2 text-[10px]">🔍</span><input value={buscaFat} onChange={e=>setBuscaFat(e.target.value)} placeholder="Digite 'Cimento' - busca no stock" className="w-full h-8 border rounded-full pl-7 pr-3 text-[10px] bg-[#f8fafc]" /></div><button onClick={()=>{ setBuscaFat(''); setMostrarProdutosCheio(true); }} className="bg-[#facc15] text-black text-[10px] font-black px-4 h-8 rounded-full border border-black whitespace-nowrap">🛒 PRODUTOS</button><button onClick={()=>setMostrarClienteFat(!mostrarClienteFat)} className="bg-red-600 text-white text-[10px] font-black px-4 h-8 rounded-full whitespace-nowrap">👤 CLIENTE {mostrarClienteFat?'▲':'▼'}</button><button onClick={irParaFaturas} className="bg-[#1e2f4a] text-white text-[10px] font-black px-4 h-8 rounded-full whitespace-nowrap">🧾 FATURAS ↓</button>
                  </div>
                  <div className="mt-2 flex gap-1 flex-wrap">{stockProdutos.filter(p=>!buscaFat || p.nome.toLowerCase().includes(buscaFat.toLowerCase())).slice(0,8).map(p=><button key={p.id} onClick={()=>adicionarAoFaturar(p)} className="text-[7px] bg-[#1e3a8a] text-white px-2 py-1 rounded-full border border-[#1e3a8a]"> {p.nome} - {p.precoUnit}MT - Stock:{p.stockFinalLoja} </button>)}</div>
                </div>
                </>)}
                <div className="mt-3 bg-[#f0fdf4] border border-green-200 rounded-[10px] p-3">
                  {!ramoViaturas && (<>
                  <div className="flex justify-between"><div className="font-black text-[10px]">ITENS - {produtosFat.length} produtos no carrinho</div><button onClick={()=>setProdutosFat([])} className="text-[7px] bg-red-500 text-white px-3 py-0.5 rounded-full">Limpar</button></div>
                  <div className="mt-2 space-y-1.5">
                    {produtosFat.map((p,i)=><div key={p.id} className="grid grid-cols-12 gap-1.5 items-center bg-white border rounded-[6px] px-2 py-1.5">
                      <div className="col-span-5"><div className="font-bold text-[9px]">{p.nome}</div><div className="text-[6px] text-gray-500">{p.codigo||p.id} - Stock:{p.stockFinalLoja||'--'}</div></div>
                      <div className="col-span-2"><input type="number" value={p.qtd} onChange={e=>{ const f=(stockProdutos||[]).find((s:any)=>String(s.id)===String(p.id)); const disp = f ? Number(f.stockFinalLoja||0) : Number(p.stockFinalLoja||0); let v=Number(e.target.value); if(v>disp){ alert(`SEM STOCK - ${p.nome} - só tem ${disp} na loja. Não dá para vender.`); v=Math.max(0,disp); } if(v<0) v=0; const n=[...produtosFat]; n[i].qtd=v; setProdutosFat(n); }} className="w-full h-6 border rounded-[4px] px-1 text-[9px] text-center" /></div>
                      <div className="col-span-2"><input type="number" value={p.preco} readOnly title="Preco trancado - so o dono muda no Stock" className="w-full h-6 border rounded-[4px] px-1 text-[9px] text-center bg-gray-100" /></div>
                      <div className="col-span-2"><input type="number" value={p.desc} onChange={e=>{ const n=[...produtosFat]; n[i].desc=Number(e.target.value); setProdutosFat(n); }} placeholder="Desc%" className="w-full h-6 border rounded-[4px] px-1 text-[9px] text-center" /></div>
                      <div className="col-span-1 flex justify-center"><button onClick={()=>setProdutosFat(produtosFat.filter(x=>x.id!==p.id))} className="text-[10px]">🗑️</button></div>
                    </div>)}
                    {produtosFat.length===0 && <div className="text-center text-[9px] text-gray-400 py-3">Nenhum produto - clique nos produtos acima</div>}
                  </div>
                  <div className="mt-3 text-right text-[9px] space-y-0.5 border-t pt-2">
                    <div>Subtotal bruto: {subtotalFat.toFixed(0)} MT</div>
                    <div>Descontos: -{descFat.toFixed(0)} MT</div>
                    <div>Subtotal liquido: {liqFat.toFixed(0)} MT</div>
                    <div className="font-bold">IVA ({ivaTipo}%): {ivaVal.toFixed(0)} MT</div>
                    <div className="font-black text-[12px]">TOTAL: {totalFat.toFixed(0)} MT</div>
                  </div>
                  <div className="mt-2 flex gap-1">
                    <button onClick={()=>setIvaTipo('0')} className={`text-[7px] px-3 py-1 rounded-full border ${ivaTipo==='0'?'bg-black text-white':'bg-white'}`}>Sem IVA</button>
                    <button onClick={()=>setIvaTipo('16')} className={`text-[7px] px-3 py-1 rounded-full border ${ivaTipo==='16'?'bg-green-600 text-white':'bg-white'}`}>Com IVA 16%</button>
                    <button onClick={()=>setIvaTipo('5')} className={`text-[7px] px-3 py-1 rounded-full border ${ivaTipo==='5'?'bg-blue-600 text-white':'bg-white'}`}>Com IVA 5%</button>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button disabled={salvandoPago} onClick={()=>salvarFaturaDuplaFuncao(false)} className="flex-1 h-10 bg-[#16a34a] text-white rounded-[8px] text-[9px] font-black disabled:opacity-60">{salvandoPago?'A gerar fatura... espera':(isMobile?`WhatsApp - PAGO - TOTAL ${totalFat.toFixed(0)} MT`:`Enviar via WhatsApp para ${telFat||'+258 84 123 4567'} - ${produtosFat.length} itens - Baixa Stock Auto - PAGO - TOTAL ${totalFat.toFixed(0)} MT IVA ${ivaTipo}%`)}</button>
                    <button disabled={salvandoDivida} onClick={()=>salvarFaturaDuplaFuncao(true)} className="px-4 h-10 bg-[#facc15] border-2 border-black text-black rounded-[8px] text-[8px] font-black disabled:opacity-60">{salvandoDivida?'A gerar...':'DIVIDAS - FIADO - '+produtosFat.length+' itens'}</button>
                  </div>
                  </>)}
                  {ramoViaturas && tipoDocViatura && (
                    <div id="formulario-doc-viatura" className="mt-3 border-2 border-[#1e3a8a] rounded-[10px] p-3 bg-blue-50">
                      <div className="flex items-center gap-3">{(perfilEdit.logoData||lojaLogada?.logoData) ? <img src={perfilEdit.logoData||lojaLogada.logoData} className="w-12 h-12 rounded-full object-cover border" /> : <div className="w-12 h-12 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center font-black">{String(lojaLogada?.nome_loja||'L').charAt(0)}</div>}<div><div className="font-black text-[12px]">{lojaLogada?.nome_loja}</div><div className="text-[9px] text-gray-600">NUIT: {lojaLogada?.nuit||'-'} - {lojaLogada?.endereco||''} - {lojaLogada?.cidade||''}</div><div className="font-black text-[11px] text-[#1e3a8a]">{'FORMULARIO - '+tipoDocViatura+' DE VIATURA'}</div></div></div>
                      <div className="mt-2 font-bold text-[10px]">CLIENTE</div>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        <input value={docVCliente.nome} onChange={e=>{ setDocVCliente({...docVCliente, nome:e.target.value}); setNomeFat(e.target.value); }} placeholder="Nome do cliente" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVCliente.nuit} onChange={e=>{ setDocVCliente({...docVCliente, nuit:e.target.value}); setNuitFat(e.target.value); }} placeholder="NUIT do cliente" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVCliente.morada} onChange={e=>setDocVCliente({...docVCliente, morada:e.target.value})} placeholder="Morada" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVCliente.tel} onChange={e=>{ setDocVCliente({...docVCliente, tel:e.target.value}); setTelFat(e.target.value); }} placeholder="Tel." className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVCliente.email} onChange={e=>setDocVCliente({...docVCliente, email:e.target.value})} placeholder="E-mail" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVCliente.fax} onChange={e=>setDocVCliente({...docVCliente, fax:e.target.value})} placeholder="Fax" className="border rounded px-2 py-1 text-[10px] bg-white" />
                      </div>
                      <div className="mt-3 font-bold text-[10px]">VIATURA</div>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        <input value={docVViatura.marca} onChange={e=>setDocVViatura({...docVViatura, marca:e.target.value})} placeholder="Marca" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.chacim} onChange={e=>setDocVViatura({...docVViatura, chacim:e.target.value})} placeholder="Chacim" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.motor} onChange={e=>setDocVViatura({...docVViatura, motor:e.target.value})} placeholder="N do Motor" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.modelo} onChange={e=>setDocVViatura({...docVViatura, modelo:e.target.value})} placeholder="Modelo" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.cor} onChange={e=>setDocVViatura({...docVViatura, cor:e.target.value})} placeholder="Cor" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.combustivel} onChange={e=>setDocVViatura({...docVViatura, combustivel:e.target.value})} placeholder="Combustivel" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.cilindrada} onChange={e=>setDocVViatura({...docVViatura, cilindrada:e.target.value})} placeholder="Cilindrada" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.capacidade} onChange={e=>setDocVViatura({...docVViatura, capacidade:e.target.value})} placeholder="Capacidade" className="border rounded px-2 py-1 text-[10px] bg-white" />
                        <input value={docVViatura.origem} onChange={e=>setDocVViatura({...docVViatura, origem:e.target.value})} placeholder="Origem" className="border rounded px-2 py-1 text-[10px] bg-white" />
                      </div>
                      <button onClick={()=>buscarPreencherViaturaCompleta(produtosFat[produtosFat.length-1], true)} className="mt-2 w-full bg-white border border-[#1e3a8a] text-[#1e3a8a] rounded-full py-1 text-[9px] font-bold">Preenchimento automatico: viatura e cliente vem do registo e do Faturar</button>
                      <div className="mt-3 font-bold text-[10px]">PREÇO / PAGAMENTO</div>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        <input type="number" value={produtosFat[0]?.preco||''} onChange={e=>{ const v=Number(e.target.value)||0; if(produtosFat[0]){ const n=[...produtosFat]; n[0]={...n[0], preco:v, precoUnit:v}; setProdutosFat(n); } }} placeholder="Preco da viatura (MT)" className="border-2 border-[#16a34a] rounded px-2 py-1 text-[11px] font-black bg-white" />
                        {tipoDocViatura==='COTAÇÃO' && <input value={docVExtra.validadeDias} onChange={e=>setDocVExtra({...docVExtra, validadeDias:e.target.value})} placeholder="Validade da Cotacao (dias)" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {(tipoDocViatura==='COTAÇÃO'||tipoDocViatura==='GUIA DE ENTREGA') && <input value={docVExtra.prazoEntrega} onChange={e=>setDocVExtra({...docVExtra, prazoEntrega:e.target.value})} placeholder="Prazo de Entrega" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {(tipoDocViatura==='COTAÇÃO'||tipoDocViatura==='FACTURA') && <input value={docVExtra.condPagamento} onChange={e=>setDocVExtra({...docVExtra, condPagamento:e.target.value})} placeholder="Condicoes de pagamento %" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {tipoDocViatura!=='GUIA DE ENTREGA' && <input value={docVExtra.extenso} onChange={e=>setDocVExtra({...docVExtra, extenso:e.target.value})} placeholder="Valor por extenso" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {(tipoDocViatura==='FACTURA'||tipoDocViatura==='GUIA DE ENTREGA') && <input value={docVExtra.guiaRemessa} onChange={e=>setDocVExtra({...docVExtra, guiaRemessa:e.target.value})} placeholder="Guia de Remessa No" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {(tipoDocViatura==='FACTURA'||tipoDocViatura==='GUIA DE ENTREGA') && <input value={docVExtra.requisicao} onChange={e=>setDocVExtra({...docVExtra, requisicao:e.target.value})} placeholder="Requisicao No" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {tipoDocViatura==='RECIBO' && <input value={docVExtra.proveniente} onChange={e=>setDocVExtra({...docVExtra, proveniente:e.target.value})} placeholder="Recibo - Proveniente de" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {tipoDocViatura==='RECIBO' && <select value={docVExtra.formaPagamento} onChange={e=>setDocVExtra({...docVExtra, formaPagamento:e.target.value})} className="border rounded px-2 py-1 text-[10px] bg-white"><option>Em numerario</option><option>Cheque</option><option>Banco</option></select>}
                        {tipoDocViatura==='RECIBO' && <input value={docVExtra.chequeNum} onChange={e=>setDocVExtra({...docVExtra, chequeNum:e.target.value})} placeholder="Cheque n." className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {tipoDocViatura==='RECIBO' && <input value={docVExtra.contaBanco} onChange={e=>setDocVExtra({...docVExtra, contaBanco:e.target.value})} placeholder="Conta Bancaria" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                        {tipoDocViatura==='RECIBO' && <input value={docVExtra.nib} onChange={e=>setDocVExtra({...docVExtra, nib:e.target.value})} placeholder="NIB" className="border rounded px-2 py-1 text-[10px] bg-white" />}
                      </div>
                      <div className="mt-2 text-[9px] font-bold">Sub-Total: {subtotalFat.toFixed(0)} MT - IVA: {ivaVal.toFixed(0)} MT - Total: {totalFat.toFixed(0)} MT (preco da viatura selecionada)</div>
                    </div>
                  )}
                  <div className="mt-2 flex gap-2">
                    {ramoViaturas ? (<>
                      <div className="grid grid-cols-2 gap-2 w-full">
                        <button type="button" onClick={()=>abrirDocViatura('COTAÇÃO')} className="h-10 bg-[#1e3a8a] text-white rounded-[8px] text-[9px] font-black">📄 FORMULARIO COTACAO</button>
                        <button type="button" onClick={()=>abrirDocViatura('FACTURA')} className="h-10 bg-[#16a34a] text-white rounded-[8px] text-[9px] font-black">🧾 FORMULARIO FACTURA</button>
                        <button type="button" onClick={()=>abrirDocViatura('GUIA DE ENTREGA')} className="h-10 bg-[#facc15] border-2 border-black text-black rounded-[8px] text-[9px] font-black">🚚 FORMULARIO GUIA DE ENTREGA</button>
                        <button type="button" onClick={()=>abrirDocViatura('RECIBO')} className="h-10 bg-white border-2 border-black text-black rounded-[8px] text-[9px] font-black">💵 FORMULARIO RECIBO</button>
                      </div>
                      {tipoDocViatura && <button type="button" onClick={()=>gerarDocViatura(tipoDocViatura)} className="w-full mt-2 h-12 bg-[#16a34a] text-white rounded-[8px] text-[11px] font-black">GERAR {tipoDocViatura} - PDF / WhatsApp</button>}
                    </>) : (<>
                      <button onClick={()=>gerarDocCotacaoRecibo('COTAÇÃO')} className="flex-1 h-10 bg-[#1e3a8a] text-white rounded-[8px] text-[9px] font-black">COTAÇÃO - PDF - {produtosFat.length} itens - TOTAL {totalFat.toFixed(0)} MT</button>
                      <button onClick={()=>gerarDocCotacaoRecibo('RECIBO')} className="flex-1 h-10 bg-white border-2 border-black text-black rounded-[8px] text-[9px] font-black">RECIBO - PDF - {produtosFat.length} itens - TOTAL {totalFat.toFixed(0)} MT</button>
                    </>)}
                  </div>
                  <div className="mt-2 text-[6px] text-gray-500">{isMobile?'PDF baixa automatico + WhatsApp direto':'Dupla funcao: PDF baixa automatico com nome Fatura DD-MM-AAAA - Nome - PAGO/DIVIDA + WhatsApp direto - Numero fatura por data dia de hoje'}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {(negocioTab==='stock' || negocioTab==='registadas') && (
          <div className="bg-white rounded-[10px] border p-4">
            {ramoViaturas && (
              <div className="mb-4 border-2 border-[#1e3a8a] rounded-[12px] p-4 bg-blue-50">
                <div className="flex items-center gap-3">{(perfilEdit.logoData||lojaLogada?.logoData) ? <img src={perfilEdit.logoData||lojaLogada.logoData} className="w-12 h-12 rounded-full object-cover border" /> : <div className="w-12 h-12 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center font-black">{String(lojaLogada?.nome_loja||'L').charAt(0)}</div>}<div><div className="font-black text-[13px] text-[#1e3a8a]">{negocioTab==='registadas'?'Viaturas Registadas':'Registo de Viaturas'}</div><div className="text-[9px] text-gray-600">{lojaLogada?.nome_loja} - Venda de Viaturas e Acessorios - Stock 1 unidade unica, sem stock de armazem</div></div></div>
                {negocioTab==='stock' && (<div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" onClick={()=>{ if(mostrarFormViatura){ setMostrarFormViatura(false); } else { limparFormViatura(); setMostrarFormViatura(true); } }} className="flex-1 min-w-[180px] bg-[#1e3a8a] text-white py-3 rounded-full text-[11px] font-black">{mostrarFormViatura?'FECHAR FORMULARIO DA VIATURA':'ABRIR FORMULARIO - REGISTAR VIATURA'}</button>
                  <button type="button" onClick={()=>{ setMostrarFormViatura(false); setNegocioTab('registadas'); carregarViaturasLoja(); }} className="flex-1 min-w-[180px] bg-white border-2 border-[#1e3a8a] text-[#1e3a8a] py-3 rounded-full text-[11px] font-black">VER VIATURAS REGISTADAS ({viaturasLoja.length})</button>
                </div>)}
                {viaturaEditandoId && mostrarFormViatura && <div className="mt-2 bg-yellow-100 border border-yellow-500 rounded px-3 py-2 text-[10px] font-black flex items-center justify-between gap-2"><span>A EDITAR viatura registada - guardar nao cria outra, so actualiza esta.</span><button type="button" onClick={()=>{ limparFormViatura(); setMostrarFormViatura(false); }} className="bg-white border border-black rounded-full px-3 py-1 text-[9px] font-black">CANCELAR EDICAO</button></div>}
                {mostrarFormViatura && negocioTab==='stock' && (<>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                  {([['tipo','Tipo','select',['Carro','Motor','Motorizada','Camiao','Autocarro','Acessorio']],['marca','Marca'],['modelo','Modelo'],['ano','Ano'],['matricula','Matricula'],['chacim','Chassi / Chacim'],['motor','N do Motor'],['cor','Cor'],['combustivel','Combustivel','select',['Gasolina','Diesel','Hibrido','Electrico']],['caixa','Caixa','select',['Manual','Automatica']],['quilometragem','Quilometragem'],['cilindrada','Cilindrada'],['capacidade','Capacidade / Lugares'],['origem','Origem'],['estado','Estado','select',['Novo','Usado','Importado','Acidentado','Para pecas']],['preco','Preco de venda (MT)'],['negociavel','Negociavel','select',['Sim','Nao']],['contacto','Contacto para ver a viatura']] as any[]).map((c:any)=>(<div key={c[0]}><label className="text-[9px] font-black">{c[1]}</label>{c[2]==='select' ? <select value={(formViatura as any)[c[0]]} onChange={e=>setFormViatura({...formViatura,[c[0]]:e.target.value})} className="w-full border rounded px-2 py-2 text-[11px] bg-white">{c[3].map((o:string)=>(<option key={o}>{o}</option>))}</select> : <input value={(formViatura as any)[c[0]]} onChange={e=>setFormViatura({...formViatura,[c[0]]:e.target.value})} placeholder={c[1]} className="w-full border rounded px-2 py-2 text-[11px] bg-white" />}</div>))}
                </div>
                <div className="mt-3 font-black text-[11px] text-[#1e3a8a]">LOCALIZACAO DA VIATURA</div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-1">
                  {([['provincia','Provincia'],['distrito','Distrito / Cidade'],['bairro','Bairro'],['parque','Parque / Stand'],['referencia','Ponto de referencia']] as any[]).map((c:any)=>(<div key={c[0]}><label className="text-[9px] font-black">{c[1]}</label><input value={(formViatura as any)[c[0]]} onChange={e=>setFormViatura({...formViatura,[c[0]]:e.target.value})} placeholder={c[1]} className="w-full border rounded px-2 py-2 text-[11px] bg-white" /></div>))}
                </div>
                <textarea value={formViatura.descricao} onChange={e=>setFormViatura({...formViatura,descricao:e.target.value})} placeholder="Descricao e defeitos, se tiver" className="w-full border rounded px-2 py-2 text-[11px] bg-white mt-2" />
                <div className="mt-3 font-black text-[11px] text-[#1e3a8a]">6 FOTOS DA VIATURA</div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-1">
                  {FOTOS_VIATURA.map((nomeFoto:string,idx:number)=>(<label key={nomeFoto} className="border-2 border-dashed border-[#1e3a8a] rounded-[10px] bg-white p-2 text-center cursor-pointer">{fotosViatura[idx] ? <img src={fotosViatura[idx]} className="w-full h-24 object-cover rounded" /> : <div className="h-24 flex items-center justify-center text-[22px]">📷</div>}<div className="text-[9px] font-black mt-1">{idx+1}. {nomeFoto}</div><input type="file" accept="image/*" className="hidden" onChange={e=>lerFotoViatura(idx,e.target.files?.[0])} /></label>))}
                </div>
                <button disabled={salvandoViatura} onClick={guardarViaturaProduto} className="w-full mt-3 bg-[#16a34a] text-white py-3 rounded-full text-[11px] font-black disabled:opacity-60">{salvandoViatura?'A guardar...':(viaturaEditandoId?'GUARDAR ALTERACOES DA VIATURA':'GUARDAR VIATURA NA LOJA - STOCK 1')}</button>
                </>)}
                {negocioTab==='registadas' && (<>
                <div className="mt-4 font-black text-[11px] text-[#1e3a8a]">VIATURAS REGISTADAS ({viaturasLoja.length}) - clica VER para a ficha toda, EDITAR para corrigir</div>
                {viaturasLoja.length===0 ? <div className="text-[9px] text-gray-600 mt-1">Nenhuma viatura registada ainda. Clica ABRIR FORMULARIO - REGISTAR VIATURA.</div> : <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">{viaturasLoja.map((v:any)=>(<div key={v.id} className="bg-white border rounded-[10px] p-2 flex gap-2">{(Array.isArray(v.fotos)&&v.fotos[0]) ? <img src={v.fotos[0]} className="w-20 h-16 object-cover rounded" /> : <div className="w-20 h-16 bg-gray-100 rounded flex items-center justify-center text-[18px]">🚗</div>}<div className="flex-1 min-w-0"><div className="font-black text-[11px]">{[v.tipo,v.marca,v.modelo,v.ano].filter(Boolean).join(' ')}</div><div className="text-[9px] text-gray-600">{v.matricula||'sem matricula'} - {Number(v.preco||0).toLocaleString('pt-MZ')} MT - {v.estado_venda||'disponivel'}</div><div className="text-[9px] text-gray-600">{[v.bairro,v.distrito,v.provincia].filter(Boolean).join(', ')}</div><div className="flex gap-2 mt-1"><button type="button" onClick={()=>setViaturaVer(v)} className="bg-[#1e3a8a] text-white rounded-full px-4 py-1 text-[9px] font-black">VER</button><button type="button" onClick={()=>editarViaturaRegistada(v)} className="bg-[#facc15] border border-black text-black rounded-full px-4 py-1 text-[9px] font-black">EDITAR</button></div></div></div>))}</div>}
                {viaturaVer && (<div className="mt-3 bg-white border-2 border-[#1e3a8a] rounded-[12px] p-3">
                  <div className="flex items-center justify-between gap-2"><div className="font-black text-[13px] text-[#1e3a8a]">{[viaturaVer.tipo,viaturaVer.marca,viaturaVer.modelo,viaturaVer.ano].filter(Boolean).join(' ')} - {Number(viaturaVer.preco||0).toLocaleString('pt-MZ')} MT</div><button type="button" onClick={()=>setViaturaVer(null)} className="bg-black text-white rounded-full px-4 py-1 text-[9px] font-black">FECHAR</button></div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">{(Array.isArray(viaturaVer.fotos)?viaturaVer.fotos:[]).filter(Boolean).map((f:string,idx:number)=>(<img key={idx} src={f} className="w-full h-28 object-cover rounded" />))}</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 text-[10px]">{([['Matricula',viaturaVer.matricula],['Chassi / Chacim',viaturaVer.chacim],['N do Motor',viaturaVer.motor],['Cor',viaturaVer.cor],['Combustivel',viaturaVer.combustivel],['Caixa',viaturaVer.caixa],['Quilometragem',viaturaVer.quilometragem],['Cilindrada',viaturaVer.cilindrada],['Capacidade / Lugares',viaturaVer.capacidade],['Origem',viaturaVer.origem],['Estado',viaturaVer.estado],['Negociavel',viaturaVer.negociavel],['Contacto',viaturaVer.contacto],['Localizacao',viaturaVer.localizacao||[viaturaVer.parque,viaturaVer.bairro,viaturaVer.distrito,viaturaVer.provincia,viaturaVer.referencia].filter(Boolean).join(' - ')],['Estado de venda',viaturaVer.estado_venda],['Codigo',viaturaVer.codigo]] as any[]).map((c:any)=>(<div key={c[0]} className="bg-blue-50 rounded px-2 py-1"><div className="font-black text-[8px] text-[#1e3a8a]">{c[0]}</div><div>{c[1]||'-'}</div></div>))}</div>
                  {viaturaVer.descricao && <div className="mt-2 text-[10px] bg-gray-50 rounded px-2 py-2">{viaturaVer.descricao}</div>}
                  <button type="button" onClick={()=>editarViaturaRegistada(viaturaVer)} className="w-full mt-3 bg-[#facc15] border-2 border-black text-black py-2 rounded-full text-[11px] font-black">EDITAR ESTA VIATURA</button>
                </div>)}
                <div className="text-[8px] text-gray-600 mt-1">Depois de guardar, a viatura entra nos produtos da loja. Usa Associar a Encontrar para aparecer no ENCONTRAR. Cotacao, Factura, Guia de Entrega e Recibo estao no Faturar, com o logotipo da loja.</div>
                </>)}
              </div>
            )}
            {!ramoViaturas && (<>
            <div className="font-black text-[11px]">TABELA COMPLETA 11 COLUNAS 06:10 FORCA DIFF - {filtrados.length} itens - Vermelho abaixo de 10 - Amarelo abaixo de 50 - STOCK DIARIO - FIFO - NEGOCIO - FIX</div>
            <div className="flex flex-wrap gap-2 mt-3 items-center"><input type="date" value={dataStockDiario} onChange={e=>setDataStockDiario(e.target.value)} className="border rounded-full px-3 py-1 text-[10px]" /><input value={filtroRapidoStock} onChange={e=>setFiltroRapidoStock(e.target.value)} placeholder="Filtro rápido" className="border rounded-full px-3 py-1 text-[9px] w-56" /><select value={armazemAtivo} onChange={e=>setArmazemAtivo(e.target.value)} className="border rounded-full px-2 py-1 text-[8px]"><option>Todos</option><option>Matola - Principal</option></select><button onClick={()=>setFiltroEstadoStock('Todos')} className={`px-3 py-1 rounded-full text-[8px] font-bold border ${filtroEstadoStock==='Todos'?'bg-black text-white':'bg-white'}`}>Todos</button><button onClick={()=>setFiltroEstadoStock('Vermelho')} className={`px-3 py-1 rounded-full text-[8px] font-bold border ${filtroEstadoStock==='Vermelho'?'bg-red-600 text-white':'bg-red-100 text-red-800'}`}>🔴 Abaixo de 10</button><button onClick={()=>setFiltroEstadoStock('Amarelo')} className={`px-3 py-1 rounded-full text-[8px] font-bold border ${filtroEstadoStock==='Amarelo'?'bg-yellow-400 text-black':'bg-yellow-100 text-yellow-900'}`}>🟡 10 a 49</button><button onClick={()=>setFiltroEstadoStock('Verde')} className={`px-3 py-1 rounded-full text-[8px] font-bold border ${filtroEstadoStock==='Verde'?'bg-green-600 text-white':'bg-green-100 text-green-800'}`}>🟢 50 ou mais</button></div>
            <div className="grid grid-cols-12 gap-3 mt-4">
              <div className="col-span-2"><div className="border rounded-[10px] p-3"><button onClick={()=>setMostrarNovoItem(true)} className="w-full border rounded-full py-2 text-[10px] font-bold">+ Novo Item</button><button onClick={()=>setAssociarAberto(true)} className="w-full mt-2 bg-[#facc15] text-black border border-black rounded-full py-2 text-[10px] font-black">🔗 Associar a Encontrar</button><button onClick={()=>{ setMostrarIaProdutos(true); setIaLista([]); setIaRamo(lojaLogada?.ramo||'Mercearia e Mini Mercado'); }} className="w-full mt-2 bg-[#1e3a8a] text-white border rounded-full py-2 text-[10px] font-bold">⚡ Criar Produtos - Forma Automática</button><button onClick={()=>{ setProdutoSelecionado(null); setQtdEntrada(''); setMostrarEntrada(true); }} className="w-full mt-2 bg-yellow-100 border rounded-full py-2 text-[10px] font-bold">Entrada [F5]</button><button onClick={()=>{ setTipoSaida('saida_usa'); setProdutoSelecionado(null); setQtdSaida(''); setMostrarSaida(true); }} className="w-full mt-2 bg-red-50 border rounded-full py-2 text-[10px] font-bold">Saída [F6]</button><button onClick={()=>{ setTipoSaida('transferencia'); setProdutoSelecionado(null); setQtdSaida(''); setMostrarSaida(true); }} className="w-full mt-2 bg-blue-50 border rounded-full py-2 text-[10px] font-bold">Transferir Armazém → Loja</button><button onClick={()=>{ setMostrarMudarPreco(true); setPrecoDonoOk(false); setSenhaDono(''); }} className="w-full mt-2 bg-black text-white border rounded-full py-2 text-[10px] font-bold">🔒 Mudar Preço</button></div></div>
              <div className="col-span-10"><div className="overflow-x-auto border rounded-[10px]"><table className="w-full text-[8px] min-w-[1100px]"><thead><tr className="bg-[#1e2f4a] text-white"><th className="p-2 text-left">ITEM/CÓDIGO</th><th className="p-2">DATA</th><th className="p-2 bg-blue-500">STOCK INICIAL ARM</th><th className="p-2 bg-blue-500">ENTRADA</th><th className="p-2 bg-blue-500">SAÍDA - Só formulário</th><th className="p-2 bg-yellow-300 text-black">STOCK FINAL ARM</th><th className="p-2 bg-green-500">STOCK INICIAL LOJA</th><th className="p-2 bg-green-500">RECEPÇÃO - Automático</th><th className="p-2 bg-green-500">VENDA - Só faturar</th><th className="p-2 bg-green-300 text-black">STOCK FINAL LOJA</th><th className="p-2 bg-yellow-300 text-black">ST FINAL ARMAZÉM + LOJA</th><th className="p-2">AÇÃO</th></tr></thead><tbody>{filtrados.length===0?<tr><td colSpan={12} className="p-4 text-center">Nenhum produto - Clica + Novo Item - Stock: {stockProdutos.length} total - Filtro: {filtroRapidoStock}</td></tr>:filtrados.map(p=><tr key={p.id} className="border-b"><td className="p-2"><div className="font-bold">{p.codigo}</div><div className="text-[6px]">{p.nome}</div></td><td className="p-2 text-center">{p.dataEntrada}</td><td className="p-2 text-center bg-blue-50">{p.stockInicialArmazem}</td><td className="p-2 text-center bg-blue-50">{p.entrada}</td><td className="p-2 text-center bg-blue-100 font-bold">{p.saida>0?`> ${p.saida}`:0}</td><td className="p-2 text-center font-black bg-yellow-100">{p.stockFinalArmazem}</td><td className="p-2 text-center bg-green-50">{p.stockInicialLoja}</td><td className="p-2 text-center bg-purple-100">{p.recepcao}</td><td className="p-2 text-center bg-orange-100">{p.vendaHoje}</td><td className={p.stockFinalLoja<10 ? "p-2 text-center font-black bg-red-300 text-red-900" : p.stockFinalLoja<50 ? "p-2 text-center font-black bg-yellow-300 text-black" : "p-2 text-center font-black bg-green-100"}>{p.stockFinalLoja}</td><td className={p.stockTotal<10 ? "p-2 text-center font-black bg-red-300 text-red-900" : p.stockTotal<50 ? "p-2 text-center font-black bg-yellow-300 text-black" : "p-2 text-center font-black bg-yellow-100"}>{p.stockTotal}</td><td className="p-2"><button onClick={()=>{ setProdutoSelecionado(p); setMostrarEntrada(true); }} className="bg-black text-white px-2 py-1 rounded-full text-[7px]">+ Reforçar</button></td></tr>)}</tbody></table></div></div>
            </div>
            </>)}
          </div>
        )}

        {negocioTab==='painel' && (
          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-black text-[13px]">PAINEL DA LOJA - Perfil do proprietário - Alterar password, logo, funcionários - Mesmo stock</h3>
            <div className="grid md:grid-cols-2 gap-4 mt-4">
              <div className="space-y-3">
                <div><label className="text-[10px] font-bold">NOME DA LOJA</label><input value={perfilEdit.nomeLoja} onChange={e=>setPerfilEdit({...perfilEdit, nomeLoja:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div>
                <div className="grid grid-cols-2 gap-2"><div><label className="text-[10px] font-bold">NUIT</label><input value={perfilEdit.nuit} onChange={e=>setPerfilEdit({...perfilEdit, nuit:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div><div><label className="text-[10px] font-bold">PROVINCIA</label><input value={perfilEdit.provincia} onChange={e=>setPerfilEdit({...perfilEdit, provincia:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div></div>
                <div className="grid grid-cols-2 gap-2"><div><label className="text-[10px] font-bold">DISTRITO</label><input value={perfilEdit.distrito} onChange={e=>setPerfilEdit({...perfilEdit, distrito:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div><div><label className="text-[10px] font-bold">RAMO DE ACTIVIDADE</label><select value={perfilEdit.ramo} onChange={e=>setPerfilEdit({...perfilEdit, ramo:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px] bg-white"><option value="">Seleccionar ramo</option>{RAMOS_ATIVIDADE.map((r:string)=>(<option key={r} value={r}>{r}</option>))}</select>{String(perfilEdit.ramo||'').toLowerCase().includes('viatura') && <div className="mt-2 border-2 border-[#1e3a8a] bg-blue-50 rounded-[10px] p-3 text-[10px] font-bold text-[#1e3a8a]">Venda de Viaturas e Acessorios seleccionado. O menu de cima ja mudou para viaturas. Salva o perfil e clica Registo de Viaturas para registar cada viatura com nome, numero, 6 fotos e localizacao. Sem stock.<button onClick={()=>setNegocioTab('stock')} className="mt-2 w-full bg-[#facc15] text-black border border-black rounded-full py-2 text-[10px] font-black">IR PARA REGISTO DE VIATURAS</button></div>}</div></div>
                <div className="grid grid-cols-2 gap-2"><div><label className="text-[10px] font-bold">PASSWORD ATUAL</label><input type="password" value={perfilEdit.password} onChange={e=>setPerfilEdit({...perfilEdit, password:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="••••" /></div><div><label className="text-[10px] font-bold">NOVA PASSWORD</label><input type="password" value={perfilEdit.novaPassword} onChange={e=>setPerfilEdit({...perfilEdit, novaPassword:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nova" /></div></div>
                <div><label className="text-[10px] font-bold">LOGOTIPO - Vai aparecer em facturas</label><input type="file" accept="image/*" onChange={e=>{ const file=e.target.files?.[0]; if(!file) return; const reader=new FileReader(); reader.onload=()=>setPerfilEdit({...perfilEdit, logoData: reader.result as any}); reader.readAsDataURL(file); }} className="w-full border rounded px-3 py-2 text-[11px] mt-1" />{perfilEdit.logoData && <img src={perfilEdit.logoData} className="w-16 h-16 mt-2 rounded border" />}</div>
                <button onClick={salvarPerfilLoja} className="w-full bg-[#1e2f4a] text-white py-2.5 rounded-full text-[12px] font-bold">Salvar Perfil - 100% Supabase</button>
              </div>
              <div className="border rounded-xl p-4"><h4 className="font-bold text-[12px]">Funcionários - 2 funcionários que vendem no caixa mas tiram do mesmo stock</h4><div className="mt-3 space-y-2"><input value={novoFunc.nome} onChange={e=>setNovoFunc({...novoFunc, nome:e.target.value})} placeholder="Nome funcionário" className="w-full border rounded px-3 py-2 text-[11px]" /><div className="grid grid-cols-2 gap-2"><input value={novoFunc.tel} onChange={e=>setNovoFunc({...novoFunc, tel:e.target.value})} placeholder="Telefone" className="border rounded px-3 py-2 text-[11px]" /><input value={novoFunc.password} onChange={e=>setNovoFunc({...novoFunc, password:e.target.value})} placeholder="Password" type="password" className="border rounded px-3 py-2 text-[11px]" /></div><select value={novoFunc.cargo} onChange={e=>setNovoFunc({...novoFunc, cargo:e.target.value})} className="w-full border rounded px-3 py-2 text-[11px]"><option>Vendedor Caixa</option><option>Gerente</option><option>Armazém</option></select><button onClick={()=>{ if(!novoFunc.nome||!novoFunc.tel) return; const lista=[...perfilEdit.funcionarios, {...novoFunc, id:Date.now()}]; setPerfilEdit({...perfilEdit, funcionarios: lista}); setNovoFunc({nome:'', tel:'', password:'', cargo:'Vendedor Caixa'}); }} className="w-full bg-[#facc15] text-black py-2 rounded-full text-[11px] font-bold">+ Adicionar Funcionário</button></div><div className="mt-4 space-y-1">{perfilEdit.funcionarios.map((f:any)=><div key={f.id} className="flex justify-between text-[11px] border-b py-1"><span>{f.nome} - {f.cargo}</span><span>{f.tel}</span></div>)}</div></div>
            </div>
          </div>
        )}

        
        {negocioTab==='faturar' && (
          <div id="faturas-recentes" className="mt-3 bg-white border rounded-[12px] p-4 scroll-mt-3">
            <div className="font-black text-[12px]">Faturas Recentes - Anular</div>
            <div className="text-[9px] text-gray-500 mt-1">Se o cliente mudar de ideia, clica ANULAR - o stock volta e a fatura sai do Caixa, Clientes e Relatorios.</div>
            <div className="mt-2 space-y-1">
              {(faturas||[]).length===0 ? (<div className="text-[10px] text-gray-500 p-2 text-center">Nenhuma fatura ainda.</div>) : (faturas||[]).slice(0,10).map((fat:any)=>(
                <div key={fat.id} className={fat.status==='ANULADA' ? 'flex items-center justify-between border rounded px-2 py-1.5 text-[10px] bg-red-50 opacity-60' : 'flex items-center justify-between border rounded px-2 py-1.5 text-[10px]'}>
                  <div><b>{fat.numero_fatura || fat.data}</b> - {fat.cliente} - {fat.total}MT - {fat.status} - {String(fat.data).slice(0,10)}</div>
                  <div className="flex gap-1">
                    {fat.status!=='ANULADA' ? (<button onClick={()=>anularFatura(fat)} className="px-2 py-1 bg-red-600 text-white rounded-full text-[9px] font-bold">ANULAR - Voltar Stock</button>) : (<span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-[9px] font-bold">ANULADA</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {negocioTab==='vender' && (
          <div className="mt-3">
            <div className="bg-white border rounded-[12px] p-4">
              <div className="font-black text-[12px]">VENDER - Venda Rapida - Ligado ao Stock e Faturar</div>
              <div className="text-[8px] text-[#64748b] mt-1">Mesmo carrinho que Faturar - Quando vender aqui, baixa stock automatico - VERCEL EXACTO</div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="border rounded-[10px] p-3">
                  <div className="font-bold text-[10px]">Carrinho atual - {produtosFat.length} itens</div>
                  <div className="mt-2 space-y-1.5">
                    {produtosFat.map((p:any)=><div key={p.id} className="flex justify-between border-b pb-1 text-[10px]"><span>{p.nome} - CIMPOR v3</span><span className="font-bold">{(p.preco*p.qtd).toFixed(0)} MT</span></div>)}
                    {produtosFat.length===0 && <div className="text-[10px] text-gray-400 py-2">Saco de Cimento 50kg - CIMPOR v3 - 2550 MT<br/>Bloco 15cm - 40x20 x20 - 840 MT<br/><span className="text-[8px]">Adiciona no Faturar ou no Stock para aparecer aqui - mesmo carrinho</span></div>}
                  </div>
                  <div className="mt-3 flex gap-1 flex-wrap">{stockProdutos.slice(0,4).map(p=><button key={p.id} onClick={()=>adicionarAoFaturar(p)} className="text-[8px] bg-[#1e3a8a] text-white px-2 py-1 rounded-full">{p.nome} - {p.precoUnit}MT</button>)}</div>
                </div>
                <div className="bg-[#f0fdf4] border border-green-200 rounded-[10px] p-4">
                  <div className="font-bold text-[10px]">Finalizar venda</div>
                  <div className="text-[8px] text-gray-500 mt-1">Cliente Balcao - tel: +258 84 123 4567</div>
                  <div className="mt-2"><div className="text-[8px] font-bold">TELEFONE / CLIENTE</div><input value={telFat} onChange={e=>setTelFat(e.target.value)} placeholder="+258 84 123 4567" className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white" /></div>
                  <div className="mt-2"><div className="text-[8px] font-bold">NOME / EMPRESA</div><input value={nomeFat} onChange={e=>setNomeFat(e.target.value)} placeholder="Nome do cliente" className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white" /></div>
                  <div className="font-black text-[14px] mt-3">TOTAL: {totalFat.toFixed(0)} MT</div>
                  <div className="text-[8px] text-gray-500">IVA {ivaTipo}% incluido - Subtotal {liqFat.toFixed(0)} + IVA {ivaVal.toFixed(0)}</div>
                  <button disabled={salvandoPago} onClick={()=>salvarFaturaDuplaFuncao(false)} className="w-full mt-3 bg-[#16a34a] text-white py-2.5 rounded-[8px] text-[10px] font-black disabled:opacity-60">{salvandoPago?'A gerar fatura...':(isMobile?'Confirmar venda':'Confirmar venda - Baixar stock')}</button>
                  <button disabled={salvandoDivida} onClick={()=>salvarFaturaDuplaFuncao(true)} className="w-full mt-2 bg-[#facc15] border-2 border-black text-black py-2 rounded-[8px] text-[9px] font-black disabled:opacity-60">{salvandoDivida?'A gerar...':'DIVIDA - FIADO - Baixar stock'}</button>
                </div>
              </div>
            </div>
          </div>
        )}
                {negocioTab==='relatorios' && (() => {
          // RELATORIO REAL - construído de Faturas + Stock (não mock)
          // Cada linha = 1 produto dentro de 1 fatura
          const linhas: any[] = []; const faturasValidas = (faturas||[]).filter((f:any)=> f.status!=='ANULADA');
          faturasValidas.forEach((fat:any)=>{
            const prods = Array.isArray(fat.produtos) ? fat.produtos : [];
            const dataFat = fat.data ? String(fat.data).slice(0,10) : (fat.created_at ? String(fat.created_at).slice(0,10) : dataStockDiario);
            prods.forEach((it:any)=>{
              const nomeProd = it.nome || it.nome_produto || 'Produto';
              const prodStock = (stockProdutos||[]).find((s:any)=> s.nome===nomeProd || s.codigo===it.codigo);
              const qtd = Number(it.qtd || it.quantidade || 1);
              const preco = Number(it.preco || it.precoUnit || prodStock?.precoUnit || 0);
              const valor = qtd * preco;
              const stIni = prodStock ? Number(prodStock.stockInicialLoja||0) : 0;
              const recep = prodStock ? Number(prodStock.recepcao||0) : 0;
              const stFinLoja = stIni + recep - qtd;
              const stFinArmLoja = stFinLoja + Number(prodStock?.stockFinalArmazem||0);
              linhas.push({
                data: dataFat,
                fatId: fat.id,
                nome: nomeProd,
                grupo: prodStock?.cat || it.cat || 'Geral',
                stInicial: stIni,
                recepcao: recep,
                vendas: qtd,
                cliente: fat.cliente || fat.tel || '-',
                stFinalLoja: stFinLoja,
                stFinalArmLoja: stFinArmLoja,
                valor,
                valorDivida: fat.is_divida ? valor : 0,
                total: valor,
              });
            });
          });
          // V44 CORRIDO POR PERIODO - o relatorio puxa da tabela do Stock.
          // Cada Fecho guarda o stock inicial/final do produto (stockSnap). Faturas de um fecho fechado encadeiam DENTRO desse fecho, da abertura dele ate ao final dele.
          // Faturas do periodo aberto (sem fecho) encadeiam da abertura atual do Stock. Assim o final mais recente bate com a tabela do Stock e nao mistura periodos.
          const ordemRel = (d:any) => { const s = String(d||''); const m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if(m) return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'); return s.slice(0,10); };
          linhas.sort((a:any,b:any)=> ordemRel(a.data) < ordemRel(b.data) ? -1 : ordemRel(a.data) > ordemRel(b.data) ? 1 : 0);
          const fechoDaFaturaRel = (fid:any) => (fechos||[]).find((f:any)=> (f.faturaIds||[]).includes(fid));
          const snapFechoRel = (f:any, nomeProd:string) => (f?.stock||[]).find((s:any)=> s.nome===nomeProd);
          const gruposRel: any = {};
          linhas.forEach((r:any)=>{
            const f = fechoDaFaturaRel(r.fatId);
            const chave = f ? `fecho-${f.id}-${r.nome}` : `aberto-${r.nome}`;
            if(!gruposRel[chave]) gruposRel[chave] = [];
            gruposRel[chave].push(r);
          });
          Object.values(gruposRel).forEach((grupo:any)=>{
            const f = fechoDaFaturaRel(grupo[0].fatId);
            const snap = f ? snapFechoRel(f, grupo[0].nome) : null;
            const prodStockRel = (stockProdutos||[]).find((s:any)=> s.nome===grupo[0].nome);
            const armFecho = snap ? Number(snap.finalArm||0) : Number(prodStockRel?.stockFinalArmazem||0);
            let recepcaoPeriodo = 0;
            if(snap){
              const vendasGrupo = grupo.reduce((s:number, r:any)=> s + Number(r.vendas||0), 0);
              recepcaoPeriodo = Number(snap.finalLoja||0) - Number(snap.inicialLoja||0) + vendasGrupo;
            } else {
              recepcaoPeriodo = Number(prodStockRel?.recepcao||0);
            }
            let corrido = 0;
            grupo.forEach((r:any, idx:number)=>{
              if(idx===0){
                if(snap) r.stInicial = Number(snap.inicialLoja||0);
                r.recepcao = recepcaoPeriodo;
                r.stFinalLoja = r.stInicial + r.recepcao - r.vendas;
              } else {
                r.stInicial = corrido;
                r.recepcao = 0;
                r.stFinalLoja = r.stInicial - r.vendas;
              }
              r.stFinalArmLoja = r.stFinalLoja + armFecho;
              corrido = r.stFinalLoja;
            });
          });
          linhas.sort((a:any,b:any)=> ordemRel(a.data) > ordemRel(b.data) ? -1 : ordemRel(a.data) < ordemRel(b.data) ? 1 : 0);
          // Se não há faturas, mostra 1 linha por produto do Stock (sem vendas) para não ficar vazio com mock
          // FIX RELATORIO - faturas guardam data como 11/11/2026, o filtro <input type="date"> da 2026-11-11. Sem normalizar, a comparacao de texto exclui tudo.
          const normalizarDataRel = (d:any) => { const str = String(d||''); if(/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0,10); const m = str.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if(m) return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'); return str.slice(0,10); };
          const linhasFiltradas = linhas.filter((r:any)=>{
            if(relFiltroProduto!=='Todos' && r.nome!==relFiltroProduto) return false;
            if(relFiltroGrupo!=='Todos' && r.grupo!==relFiltroGrupo) return false;
            if(relDataInicio && normalizarDataRel(r.data) < relDataInicio) return false;
            if(relDataFim && normalizarDataRel(r.data) > relDataFim) return false;
            if(relFiltroFechoId){ const f = (fechos||[]).find((x:any)=> String(x.id)===String(relFiltroFechoId)); if(f && !(f.faturaIds||[]).includes(r.fatId)) return false; }
            return true;
          });
          const totSt = linhasFiltradas.reduce((s:any,r:any)=>s+r.stInicial,0);
          const totRec = linhasFiltradas.reduce((s:any,r:any)=>s+r.recepcao,0);
          const totVendas = linhasFiltradas.reduce((s:any,r:any)=>s+r.vendas,0);
          const totStFinalLoja = linhasFiltradas.reduce((s:any,r:any)=>s+r.stFinalLoja,0);
          const totStFinalArmLoja = linhasFiltradas.reduce((s:any,r:any)=>s+r.stFinalArmLoja,0);
          const totDivida = linhasFiltradas.reduce((s:any,r:any)=>s+r.valorDivida,0);
          const totTotal = linhasFiltradas.reduce((s:any,r:any)=>s+r.total,0);
          const produtosUnicos = [...new Set((stockProdutos||[]).map((p:any)=>p.nome))];
          const gruposUnicos = [...new Set((stockProdutos||[]).map((p:any)=>p.cat || 'Geral'))];
          // V45 - numero do dono = telefone da conta da loja (username). 9 digitos -> 258 na frente, senao a conversa abria no numero errado.
          const numDonoRel = (()=>{ const d = String(lojaLogada?.username||'').replace(/\D/g,''); return d.length===9 ? '258'+d : d; })();
          // V46 - baixa o PEQUENINO (resumo: total vendido, divida, pago). Os 2 botoes do relatorio usam esta.
          const baixarPequenino = () => {
            const pagoRel = totTotal - totDivida;
            const blobPeq = criarPdfPequenino(`RESUMO - ${lojaLogada?.nome_loja||''}`, [`PERIODO: ${relDataInicio||'...'} a ${relDataFim||'...'}`, `TOTAL VENDIDO: ${totTotal}MT`, `DIVIDA: ${totDivida}MT`, `PAGO: ${pagoRel}MT`]);
            const urlPeq = URL.createObjectURL(blobPeq);
            const aPeq = document.createElement('a'); aPeq.href=urlPeq; aPeq.download=`Resumo-${relDataInicio||'inicio'}-a-${relDataFim||'fim'}.pdf`; document.body.appendChild(aPeq); aPeq.click(); document.body.removeChild(aPeq);
            setTimeout(()=>URL.revokeObjectURL(urlPeq), 10000);
          };
          const gerarPDF = () => {
            const nomeRel = `Relatorio-${relDataInicio||'inicio'}-a-${relDataFim||'fim'}`;
            const logoRel = perfilEdit.logoData || (lojaLogada as any)?.logoData || '';
            const cabecalhoRel = `<div style="display:flex;gap:12px;align-items:center;border-bottom:3px solid #1e2f4a;padding-bottom:10px;margin-bottom:10px">${logoRel?`<img src="${logoRel}" style="width:64px;height:64px;object-fit:cover;border-radius:50%;border:2px solid #1e2f4a" />`:''}<div><h2 style="margin:0;font-size:18px">${lojaLogada?.nome_loja||'WEZHA TOTSHE'}</h2><div style="font-size:11px;color:#444">NUIT: ${lojaLogada?.nuit||'-'} | Tel: ${lojaLogada?.username||'-'} | ${lojaLogada?.endereco||''} ${lojaLogada?.cidade||''} - ${lojaLogada?.provincia||''}</div><div style="font-size:11px;color:#444">Ramo: ${lojaLogada?.ramo||''}</div></div></div>`;
            // FIX RELATORIO - antes a tabela htmlRel era construida mas nunca usada; o PDF saia do criarPdfBlob (so texto). Agora o PDF E a tabela com logo.
            const htmlRel = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${nomeRel}</title><style>body{font-family:Arial;padding:20px;font-size:11px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px;font-size:10px}th{background:#1e2f4a;color:#fff}</style></head><body>${cabecalhoRel}<h3 style="margin:6px 0">RELATORIO - ${lojaLogada?.nome_loja||''}</h3><p>DATA: ${relDataInicio||'...'} a ${relDataFim||'...'} | PRODUTO: ${relFiltroProduto} | GRUPO: ${relFiltroGrupo}</p><table><thead><tr><th>DATA</th><th>PRODUTO</th><th>ST INICIAL</th><th>RECEPCAO</th><th>VENDAS</th><th>CLIENTE</th><th>ST FINAL LOJA</th><th>ST FINAL ARMAZÉM + LOJA</th><th>VALOR</th><th>DIVIDA</th><th>TOTAL</th></tr></thead><tbody>${linhasFiltradas.map((r:any)=>`<tr><td>${r.data}</td><td>${r.nome}</td><td>${r.stInicial}</td><td>${r.recepcao}</td><td>${r.vendas}</td><td>${r.cliente}</td><td style="background:${r.stFinalLoja<10?'#fca5a5':r.stFinalLoja<50?'#fde047':'#ffffff'};font-weight:bold">${r.stFinalLoja}</td><td style="background:${r.stFinalArmLoja<10?'#fca5a5':r.stFinalArmLoja<50?'#fde047':'#ffffff'};font-weight:bold">${r.stFinalArmLoja}</td><td>${r.valor}MT</td><td>${r.valorDivida}MT</td><td>${r.total}MT</td></tr>`).join('')}</tbody></table><h3>TOTAIS: ST ${totSt} REC ${totRec} VENDAS ${totVendas} ST FINAL LOJA ${totStFinalLoja} ST FINAL ARMAZÉM + LOJA ${totStFinalArmLoja} DIVIDA ${totDivida}MT TOTAL ${totTotal}MT</h3><p style="font-size:10px;color:#888">Gerado em ${new Date().toLocaleString('pt-MZ')} - ${lojaLogada?.nome_loja||''}</p><script>window.onload=function(){window.print()}</script></body></html>`;
            const wRel:any = window.open('', '_blank');
            if(!wRel){ alert('O navegador bloqueou. Permite popups para baixar o PDF.'); return; }
            wRel.document.write(htmlRel); wRel.document.close();
            // V46 - DOIS DOCUMENTOS: o PDF grande (janela em cima) + o PEQUENINO (baixa sozinho aqui).
            baixarPequenino();
            const textoW = `Segue o relatorio em PDF - ${lojaLogada?.nome_loja||''}. O resumo e o relatorio ja baixaram, vou anexar aqui.`;
            window.open(`https://wa.me/${numDonoRel}?text=${encodeURIComponent(textoW)}`, '_blank');
          };
          const enviarWhats = () => {
            // V46 - tambem baixa o PEQUENINO; o texto nao leva numeros.
            baixarPequenino();
            const texto = `Segue o relatorio em PDF - ${lojaLogada?.nome_loja||''}. O resumo ja baixou, vou anexar aqui.`;
            window.open(`https://wa.me/${numDonoRel}?text=${encodeURIComponent(texto)}`, '_blank');
          };
          return (
          <div className="mt-3 space-y-3">
            <div className="bg-white border rounded-[12px] p-4">
              <div className="flex items-center gap-2 mb-1"><span className="text-[14px]">📊</span><span className="font-black text-[12px]">RELATORIO SIMPLES - Por Produto / Dia - REAL (Stock + Faturas)</span></div>
              <div className="text-[8px] text-[#64748b] mb-3">Tabela REAL: cada linha = 1 produto de 1 fatura. ST INICIAL e RECEPCAO vêm do Stock. CLIENTE, VENDAS, VALOR, DIVIDA vêm das Faturas. ST FINAL LOJA = ST INICIAL + RECEPCAO - VENDAS. ST FINAL ARMAZÉM + LOJA = ST FINAL LOJA + armazém. Sem mock.</div>
              <div className="grid grid-cols-4 gap-3">
                <div><div className="text-[8px] font-bold">PRODUTO</div><select value={relFiltroProduto} onChange={e=>setRelFiltroProduto(e.target.value)} className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white"><option>Todos</option>{produtosUnicos.map((n:any)=><option key={n}>{n}</option>)}</select></div>
                <div><div className="text-[8px] font-bold">GRUPO</div><select value={relFiltroGrupo} onChange={e=>setRelFiltroGrupo(e.target.value)} className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white"><option>Todos</option>{gruposUnicos.map((g:any)=><option key={g}>{g}</option>)}</select></div>
                <div><div className="text-[8px] font-bold">DATA INICIO</div><input type="date" value={relDataInicio} onChange={e=>setRelDataInicio(e.target.value)} className="w-full mt-1 h-8 border rounded px-2 text-[10px]" /></div>
                <div><div className="text-[8px] font-bold">DATA FIM</div><input type="date" value={relDataFim} onChange={e=>setRelDataFim(e.target.value)} className="w-full mt-1 h-8 border rounded px-2 text-[10px]" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div><div className="text-[8px] font-bold">FILTRAR POR FECHO</div><select value={relFiltroFecho} onChange={e=>{ setRelFiltroFecho(e.target.value); setRelFiltroFechoId(''); }} className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white"><option>Todos</option><option>Turno</option><option>Caixa do Turno</option><option>Dia</option></select></div>
                <div><div className="text-[8px] font-bold">QUAL FECHO</div><select value={relFiltroFechoId} onChange={e=>setRelFiltroFechoId(e.target.value)} className="w-full mt-1 h-8 border rounded px-2 text-[10px] bg-white"><option value="">-- Todos os fechos --</option>{(fechos||[]).filter((f:any)=> relFiltroFecho==='Todos' || f.tipo===relFiltroFecho).map((f:any)=><option key={f.id} value={f.id}>{f.tipo} - {f.turno} - {f.dataPT} {f.hora} - {f.total}MT</option>)}</select></div>
              </div>
              <div className="mt-3 flex gap-2 flex-wrap">
                <button onClick={()=>{ setRelAplicado(true); carregarTudo(lojaLogada.conta_id); }} className="px-4 h-8 bg-[#facc15] text-black border-2 border-black rounded-full text-[9px] font-black">🔍 SEARCH / REFRESH - FILTRAR TABELA POR DATA</button>
                <button onClick={()=>{ setRelFiltroProduto('Todos'); setRelFiltroGrupo('Todos'); setRelDataInicio(''); setRelDataFim(''); setRelAplicado(false); setRelFiltroFecho('Todos'); setRelFiltroFechoId(''); }} className="px-4 h-8 bg-white border-2 border-black text-black rounded-full text-[9px] font-black">LIMPAR FILTRO</button>
                <button onClick={gerarPDF} className="px-4 h-8 bg-[#1e2f4a] text-white rounded-full text-[9px] font-black">GERAR RELATORIO - PDF COM DIVIDAS + FILTRO DATA</button>
                <button onClick={enviarWhats} className="px-4 h-8 bg-[#16a34a] text-white rounded-full text-[9px] font-black">ENVIAR WHATSAPP</button>
              </div>
              <div className="text-[9px] text-gray-500 mt-2">Stock: {stockProdutos.length} produtos reais | Faturas: {faturas.length} reais | Linhas: {linhasFiltradas.length} {relAplicado ? '(filtro aplicado)' : ''}</div>
            </div>
            <div className="bg-white border rounded-[12px] p-4">
              <div className="font-black text-[11px] mb-3">TABELA - DATA | PRODUTO | ST INICIAL | RECEPCAO | VENDAS | CLIENTE | ST FINAL LOJA | ST FINAL ARMAZÉM + LOJA | VALOR | TOTAL - REAL</div>
              <div className="overflow-x-auto border rounded-[8px]">
                <table className="w-full text-[9px] min-w-[1100px]">
                  <thead><tr className="bg-[#1e2f4a] text-white"><th className="p-2 text-left">DATA</th><th className="p-2 text-left">NOME PRODUTO</th><th className="p-2 text-center">ST INICIAL</th><th className="p-2 text-center">RECEPCAO</th><th className="p-2 text-center">VENDAS</th><th className="p-2 text-left">CLIENTE</th><th className="p-2 text-center">ST FINAL LOJA</th><th className="p-2 text-center">ST FINAL ARMAZÉM + LOJA</th><th className="p-2 text-center">VALOR</th><th className="p-2 text-center bg-blue-600">VALOR DIVIDA</th><th className="p-2 text-center bg-yellow-400 text-black">TOTAL C/DIVIDAS</th></tr></thead>
                  <tbody>
                    {linhasFiltradas.length===0 ? (
                      <tr><td colSpan={11} className="p-4 text-center">Nenhuma venda com este filtro - Faturas: {faturas.length} - Limpa o filtro para ver tudo.</td></tr>
                    ) : linhasFiltradas.map((r:any,idx:number)=>(
                      <tr key={idx} className="border-b"><td className="p-2">{r.data}</td><td className="p-2 font-bold">{r.nome}</td><td className="p-2 text-center bg-blue-50">{r.stInicial}</td><td className="p-2 text-center">{r.recepcao}</td><td className="p-2 text-center font-bold">{r.vendas}</td><td className="p-2">{r.cliente}</td><td className={r.stFinalLoja<10 ? "p-2 text-center font-black bg-red-300 text-red-900" : r.stFinalLoja<50 ? "p-2 text-center font-black bg-yellow-300 text-black" : "p-2 text-center font-bold"}>{r.stFinalLoja}</td><td className={r.stFinalArmLoja<10 ? "p-2 text-center font-black bg-red-300 text-red-900" : r.stFinalArmLoja<50 ? "p-2 text-center font-black bg-yellow-300 text-black" : "p-2 text-center font-bold"}>{r.stFinalArmLoja}</td><td className="p-2 text-center">{r.valor}MT</td><td className="p-2 text-center bg-blue-100">{r.valorDivida}MT</td><td className="p-2 text-center bg-yellow-100 font-bold">{r.total}MT</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr className="bg-[#facc15] font-black text-[9px]"><td className="p-2" colSpan={2}>TOTAIS GERAIS REAIS: ST {totSt} REC {totRec} VENDAS {totVendas}</td><td className="p-2 text-center">{totSt}</td><td className="p-2 text-center">{totRec}</td><td className="p-2 text-center">{totVendas}</td><td className="p-2"></td><td className="p-2 text-center">{totStFinalLoja}</td><td className="p-2 text-center">{totStFinalArmLoja}</td><td className="p-2"></td><td className="p-2 text-center bg-blue-200">{totDivida}MT</td><td className="p-2 text-center bg-yellow-300">{totTotal}MT</td></tr></tfoot>
                </table>
              </div>
            </div>
          </div>
          );
        })()}
        {negocioTab==='fechar' && (() => {
          const fatsHoje = faturasDeHojeSemFecho();
          const totHoje = fatsHoje.reduce((s:any,f:any)=> s + Number(f.total||0), 0);
          const pagoHoje = fatsHoje.filter((f:any)=>!f.is_divida).reduce((s:any,f:any)=> s + Number(f.total||0), 0);
          const divHoje = fatsHoje.filter((f:any)=>f.is_divida).reduce((s:any,f:any)=> s + Number(f.total||0), 0);
          return (
          <div className="mt-3 space-y-3">
            <div className="bg-white border rounded-[12px] p-4">
              <div className="font-black text-[13px]">🔒 FECHAR - Turno / Caixa do Turno / Dia</div>
              <div className="text-[9px] text-gray-500 mt-1">Turno atual: {caixaTurno} - Hoje: {hojePT} - Regra: o Stock Final deste fecho vira o Stock Inicial do proximo periodo.</div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="bg-green-50 border border-green-200 rounded p-3 text-center"><div className="text-[9px] font-bold text-green-700">POR FECHAR - PAGO</div><div className="font-black text-[16px] text-green-700 mt-1">{pagoHoje}MT</div></div>
                <div className="bg-blue-50 border border-blue-200 rounded p-3 text-center"><div className="text-[9px] font-bold text-blue-700">POR FECHAR - DIVIDA</div><div className="font-black text-[16px] text-blue-700 mt-1">{divHoje}MT</div></div>
                <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-center"><div className="text-[9px] font-bold">POR FECHAR - TOTAL</div><div className="font-black text-[16px] mt-1">{totHoje}MT ({fatsHoje.length} faturas)</div></div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button onClick={()=>fazerFecho('Turno')} className="bg-[#1e2f4a] text-white py-3 rounded-full text-[10px] font-black">🔒 FECHAR TURNO {caixaTurno}</button>
                <button onClick={()=>fazerFecho('Caixa do Turno')} className="bg-[#facc15] text-black border-2 border-black py-3 rounded-full text-[10px] font-black">💰 CAIXA DO TURNO</button>
                <button onClick={()=>fazerFecho('Dia')} className="bg-red-600 text-white py-3 rounded-full text-[10px] font-black">🌙 FECHAR DIA</button>
              </div>
              <div className="text-[8px] text-gray-500 mt-2">Fechar Turno e Fechar Dia: o Stock Final de agora vira o Stock Inicial do proximo turno/dia. Caixa do Turno: fecha so o dinheiro, o Stock continua.</div>
            </div>
            <div className="bg-white border rounded-[12px] p-4">
              <div className="font-black text-[11px]">HISTORICO DE FECHOS - {(fechos||[]).length}</div>
              {(fechos||[]).length===0 ? (<div className="text-[10px] text-gray-500 mt-2">Nenhum fecho ainda. Quando fechares um turno, caixa ou dia, ele aparece aqui e podes filtrar por ele no Relatorio.</div>) : (fechos||[]).map((f:any)=>(
                <div key={f.id} className="mt-2 border rounded-[8px] p-3">
                  <div className="flex justify-between items-center flex-wrap gap-2"><div className="font-bold text-[11px]">{f.tipo} - Turno {f.turno} - {f.dataPT} {f.hora}</div><div className="flex gap-1"><button onClick={()=>setFechoAberto(fechoAberto?.id===f.id?null:f)} className="px-3 py-1 bg-gray-100 rounded-full text-[9px] font-bold">{fechoAberto?.id===f.id?'Fechar':'Ver Stock'}</button><button onClick={()=>pdfFecho(f)} className="px-3 py-1 bg-[#1e2f4a] text-white rounded-full text-[9px] font-bold">PDF do Fecho</button></div></div>
                  <div className="text-[9px] text-gray-600 mt-1">{f.qtdFaturas} fatura(s) - Total {f.total}MT - Pago {f.pago}MT - Divida {f.divida}MT</div>
                  {fechoAberto?.id===f.id && (<div className="mt-2 overflow-x-auto border rounded-[6px]"><table className="w-full text-[9px] min-w-[500px]"><thead><tr className="bg-[#1e2f4a] text-white"><th className="p-2 text-left">PRODUTO</th><th className="p-2 text-center">INICIAL LOJA</th><th className="p-2 text-center">FINAL LOJA</th><th className="p-2 text-center">INICIAL ARMAZEM</th><th className="p-2 text-center">FINAL ARMAZEM</th></tr></thead><tbody>{(f.stock||[]).map((s:any,i:number)=>(<tr key={i} className="border-b"><td className="p-2 font-bold">{s.nome}</td><td className="p-2 text-center">{s.inicialLoja}</td><td className="p-2 text-center bg-yellow-100 font-bold">{s.finalLoja}</td><td className="p-2 text-center">{s.inicialArm}</td><td className="p-2 text-center bg-yellow-100 font-bold">{s.finalArm}</td></tr>))}</tbody></table><div className="text-[8px] text-gray-500 p-2">O proximo periodo comecou com Inicial = Final deste fecho.</div></div>)}
                </div>
              ))}
            </div>
          </div>
          );
        })()}
        {(negocioTab==='clientes' || negocioTab==='fornecedores' || negocioTab==='caixa') && (() => {
 const clientesMap:any={}; (faturas||[]).filter((f:any)=>f.status!=='ANULADA').forEach((fat:any)=>{ const chave=(fat.cliente||fat.tel||'Sem nome')+'|'+(fat.tel||''); if(!clientesMap[chave]) clientesMap[chave]={nome:fat.cliente||'Sem nome',tel:fat.tel||'-',nuit:fat.nuit||'-',qtdFaturas:0,totalCompras:0,totalDivida:0,ultimaData:fat.data||fat.created_at||''}; clientesMap[chave].qtdFaturas+=1; clientesMap[chave].totalCompras+=Number(fat.total||0); if(fat.is_divida) clientesMap[chave].totalDivida+=Number(fat.total||0); }); const clientes=Object.values(clientesMap); const totalDividaClientes=(clientes as any[]).reduce((s:any,c:any)=>s+Number(c.totalDivida||0),0); const hoje=new Date().toISOString().slice(0,10); const faturasHoje=(faturas||[]).filter((f:any)=>f.status!=='ANULADA').filter((f:any)=>String(f.data||f.created_at||'').slice(0,10)===hoje); const caixaHojePago=faturasHoje.filter((f:any)=>!f.is_divida).reduce((s:any,f:any)=>s+Number(f.total||0),0); const caixaHojeDivida=faturasHoje.filter((f:any)=>f.is_divida).reduce((s:any,f:any)=>s+Number(f.total||0),0); const caixaTotalPago=(faturas||[]).filter((f:any)=>f.status!=='ANULADA').filter((f:any)=>!f.is_divida).reduce((s:any,f:any)=>s+Number(f.total||0),0); const caixaTotalDivida=(faturas||[]).filter((f:any)=>f.status!=='ANULADA').filter((f:any)=>f.is_divida).reduce((s:any,f:any)=>s+Number(f.total||0),0); const caixaTotal=caixaTotalPago+caixaTotalDivida;
 const salvarForn=()=>{ if(!formForn.nome||!formForn.tel){ alert('Nome e Telefone'); return; } const novo={...formForn,id:Date.now()}; const lista=[...fornecedores,novo]; setFornecedores(lista); localStorage.setItem(`loja_fornecedores_${lojaLogada?.conta_id||'geral'}`,JSON.stringify(lista)); setFormForn({nome:'',tel:'',produto:'',nota:''}); };
 return (<div className="mt-3 space-y-3 vender-pc"><style>{`@media (min-width: 1024px){ .vender-pc{ zoom: 1.18; } .vender-pc table{ font-size: 12px !important; } .vender-pc table td, .vender-pc table th{ font-size: 12px !important; padding: 8px 6px !important; } }`}</style>{negocioTab==='clientes' && (<div className="bg-white border rounded-[12px] p-4"><div className="font-black text-[13px]">CLIENTES - Reais das Faturas</div><div className="text-[9px] text-gray-500 mt-1">{clientes.length} cliente(s) - {faturas.length} fatura(s) - Divida total {totalDividaClientes}MT</div><div className="mt-3 overflow-x-auto border rounded-[8px]"><table className="w-full text-[10px] min-w-[700px]"><thead><tr className="bg-[#1e2f4a] text-white"><th className="p-2 text-left">CLIENTE</th><th className="p-2 text-left">TELEFONE</th><th className="p-2 text-left">NUIT</th><th className="p-2 text-center">FATURAS</th><th className="p-2 text-center">TOTAL COMPRAS</th><th className="p-2 text-center bg-blue-600">DIVIDA</th><th className="p-2 text-center">ULTIMA COMPRA</th><th className="p-2 text-center">ACAO</th></tr></thead><tbody>{clientes.length===0 ? (<tr><td colSpan={8} className="p-4 text-center">Nenhum cliente ainda - Faz a primeira venda em Faturar / Vender e o cliente aparece aqui automaticamente.</td></tr>) : (clientes as any[]).map((c:any,i:number)=>(<tr key={i} className="border-b"><td className="p-2 font-bold">{c.nome}</td><td className="p-2">{c.tel}</td><td className="p-2">{c.nuit}</td><td className="p-2 text-center">{c.qtdFaturas}</td><td className="p-2 text-center font-bold">{c.totalCompras}MT</td><td className="p-2 text-center bg-blue-50 font-bold">{c.totalDivida}MT</td><td className="p-2 text-center">{String(c.ultimaData).slice(0,10)}</td><td className="p-2 text-center"><button onClick={()=>window.open(`https://wa.me/${String(c.tel||'').replace(/[^0-9]/g,'')}?text=${encodeURIComponent(`Ola ${c.nome}, a sua divida e ${c.totalDivida}MT.`)}`,'_blank')} className="px-2 py-1 bg-[#16a34a] text-white rounded-full text-[9px] font-bold">WhatsApp</button></td></tr>))}</tbody></table></div></div>)}{negocioTab==='fornecedores' && (<div className="bg-white border rounded-[12px] p-4"><div className="font-black text-[13px]">FORNECEDORES - Quem fornece o teu Stock</div><div className="text-[9px] text-gray-500 mt-1">{fornecedores.length} fornecedor(es) - Stock tem {stockProdutos.length} produto(s)</div><div className="mt-3 grid grid-cols-4 gap-2"><input value={formForn.nome} onChange={e=>setFormForn({...formForn,nome:e.target.value})} placeholder="Nome fornecedor *" className="border rounded px-3 py-2 text-[11px]" /><input value={formForn.tel} onChange={e=>setFormForn({...formForn,tel:e.target.value})} placeholder="Telefone *" className="border rounded px-3 py-2 text-[11px]" /><input value={formForn.produto} onChange={e=>setFormForn({...formForn,produto:e.target.value})} placeholder="Produto - ex: Cimento" className="border rounded px-3 py-2 text-[11px]" /><button onClick={salvarForn} className="bg-[#1e2f4a] text-white rounded px-3 py-2 text-[11px] font-bold">+ Adicionar</button></div><div className="mt-3 overflow-x-auto border rounded-[8px]"><table className="w-full text-[10px] min-w-[700px]"><thead><tr className="bg-[#1e2f4a] text-white"><th className="p-2 text-left">FORNECEDOR</th><th className="p-2 text-left">TELEFONE</th><th className="p-2 text-left">PRODUTO</th><th className="p-2 text-center">ACAO</th></tr></thead><tbody>{fornecedores.length===0 ? (<tr><td colSpan={4} className="p-4 text-center">Nenhum fornecedor ainda - Adiciona em cima. Produtos no Stock: {(stockProdutos||[]).map((p:any)=>p.nome).join(', ') || 'nenhum'}.</td></tr>) : fornecedores.map((f:any)=>(<tr key={f.id} className="border-b"><td className="p-2 font-bold">{f.nome}</td><td className="p-2">{f.tel}</td><td className="p-2">{f.produto}</td><td className="p-2 text-center"><button onClick={()=>window.open(`https://wa.me/${String(f.tel||'').replace(/[^0-9]/g,'')}?text=${encodeURIComponent(`Ola ${f.nome}, preciso de ${f.produto}.`)}`,'_blank')} className="px-2 py-1 bg-[#16a34a] text-white rounded-full text-[9px] font-bold">WhatsApp</button></td></tr>))}</tbody></table></div></div>)}{negocioTab==='caixa' && (<div className="bg-white border rounded-[12px] p-4"><div className="flex items-center justify-between"><div><div className="font-black text-[13px]">CAIXA & TURNOS - Dinheiro Real das Faturas</div><div className="text-[9px] text-gray-500 mt-1">Turno: {caixaTurno} - Hoje: {hoje}</div></div><div className="flex gap-1">{['Manha','Tarde','Noite'].map((t:any)=>(<button key={t} onClick={()=>setCaixaTurno(t)} className={`px-3 py-1 rounded-full text-[10px] font-bold ${caixaTurno===t?'bg-[#1e2f4a] text-white':'bg-gray-100'}`}>{t}</button>))}</div></div><div className="mt-3 grid grid-cols-4 gap-2"><div className="bg-green-50 border border-green-200 rounded p-3 text-center"><div className="text-[9px] font-bold text-green-700">CAIXA HOJE - PAGO</div><div className="font-black text-[16px] text-green-700 mt-1">{caixaHojePago}MT</div></div><div className="bg-blue-50 border border-blue-200 rounded p-3 text-center"><div className="text-[9px] font-bold text-blue-700">HOJE - FIADO</div><div className="font-black text-[16px] text-blue-700 mt-1">{caixaHojeDivida}MT</div></div><div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-center"><div className="text-[9px] font-bold">TOTAL GERAL - PAGO</div><div className="font-black text-[16px] mt-1">{caixaTotalPago}MT</div></div><div className="bg-red-50 border border-red-200 rounded p-3 text-center"><div className="text-[9px] font-bold text-red-700">TOTAL DIVIDA A RECEBER</div><div className="font-black text-[16px] text-red-700 mt-1">{caixaTotalDivida}MT</div></div></div><div className="mt-3 border rounded-[8px] p-3"><div className="font-bold text-[11px]">Fecho de Caixa - Turno {caixaTurno}</div><div className="text-[10px] text-gray-600 mt-1">Caixa total = {caixaTotal}MT - Stock {stockProdutos.length} produto(s) - Faturas {faturas.length}</div><button onClick={()=>setNegocioTab('fechar')} className="mt-2 px-4 py-2 bg-[#1e2f4a] text-white rounded-full text-[10px] font-bold">Ir para Fechar 🔒</button></div></div>)}</div>); })()}
        {mostrarProdutosCheio && (<div className="fixed inset-0 bg-[#f0f2f5] z-[100] flex flex-col"><div className="bg-[#1e3a8a] text-white p-2"><div className="flex items-center justify-between gap-2"><button onClick={()=>setMostrarProdutosCheio(false)} className="bg-white/15 px-2 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap">{destinoProdutos==='vendas'?'Voltar a Vendas':'Voltar a fatura'}</button><div className="flex-1 min-w-0 text-center"><div className="font-black text-[13px] leading-tight">Escolhe os produtos</div><div className="text-[9px] opacity-80">{destinoProdutos==='vendas'?'Os produtos entram no cesto de Vendas offline':'Os produtos ja estao a entrar na fatura'}</div></div><div className="bg-[#facc15] text-black px-2 py-1 rounded-full text-[10px] font-black whitespace-nowrap">CESTO: {destinoProdutos==='vendas'?cestoVendas.length:produtosFat.length} itens</div></div><div className="mt-2 relative"><span className="absolute left-2 top-1.5 text-[11px]">🔍</span><input autoFocus value={buscaFat} onChange={e=>setBuscaFat(e.target.value)} placeholder="Procurar produto... ex: arroz" className="w-full h-8 border rounded-full pl-7 pr-3 text-[11px] bg-white text-black" /></div><div className="flex gap-1 mt-2 overflow-x-auto pb-1">{['Todos',...Array.from(new Set(stockProdutos.map((p:any)=>(p.cat||p.categoria||'Outros'))))].map(c=>(<button key={c} onClick={()=>setCatProdutos(c)} className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${catProdutos===c?'bg-[#facc15] text-black':'bg-white/15 text-white'}`}>{c}</button>))}</div></div><div className="p-2 flex gap-1 bg-white border-b"><button onClick={()=>setVistaProdutos('lista')} className={`flex-1 py-1.5 rounded-full text-[11px] font-bold border ${vistaProdutos==='lista'?'bg-black text-white border-black':'bg-white'}`}>Lista</button><button onClick={()=>setVistaProdutos('grelha')} className={`flex-1 py-1.5 rounded-full text-[11px] font-bold border ${vistaProdutos==='grelha'?'bg-black text-white border-black':'bg-white'}`}>Grelha</button><span className="self-center text-[10px] text-gray-500 px-1">{stockProdutos.filter((p:any)=>(!buscaFat || p.nome.toLowerCase().includes(buscaFat.toLowerCase())) && (catProdutos==='Todos' || (p.cat||p.categoria||'Outros')===catProdutos)).length} produtos</span></div>{vistaProdutos==='lista' ? (<div className="flex-1 overflow-y-auto p-2 space-y-1">{stockProdutos.filter((p:any)=>(!buscaFat || p.nome.toLowerCase().includes(buscaFat.toLowerCase())) && (catProdutos==='Todos' || (p.cat||p.categoria||'Outros')===catProdutos)).map((p:any)=>(<button key={p.id} onClick={()=>{ destinoProdutos==='vendas'?adicionarAVendas(p):adicionarAoFaturar(p); }} className="w-full flex items-center gap-2 bg-white border rounded-[8px] p-1.5 text-left"><span className="shrink-0">{(p.imagem||p.foto||p.image) ? <img src={p.imagem||p.foto||p.image} className="w-9 h-9 rounded object-cover" /> : <span className="w-9 h-9 rounded bg-[#eef2f7] flex items-center justify-center font-black text-[11px]">{(p.nome||'P').charAt(0)}</span>}</span><span className="flex-1 min-w-0"><span className="block font-bold text-[11px] truncate">{p.nome}</span><span className="block text-[9px] text-gray-500">{p.codigo||''} - {p.cat||p.categoria||''} - Stock: {p.stockFinalLoja}</span></span><span className="shrink-0 text-right"><span className="block font-black text-[11px]">{p.precoUnit} MT</span><span className="block bg-[#16a34a] text-white text-[9px] font-bold px-2 py-0.5 rounded-full mt-0.5">+ Adicionar</span></span></button>))}</div>) : (<div className="flex-1 overflow-y-auto p-1 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-1 items-start">{stockProdutos.filter((p:any)=>(!buscaFat || p.nome.toLowerCase().includes(buscaFat.toLowerCase())) && (catProdutos==='Todos' || (p.cat||p.categoria||'Outros')===catProdutos)).map((p:any)=>(<div key={p.id} className="bg-white border rounded-[6px] overflow-hidden flex flex-col">{(p.imagem||p.foto||p.image) ? <img src={p.imagem||p.foto||p.image} className="w-full h-auto object-cover" /> : <div className="w-full h-32 bg-[#eef2f7] flex items-center justify-center font-black text-[20px] text-[#64748b]">{(p.nome||'P').charAt(0)}</div>}<div className="p-1"><div className="font-bold text-[8px] leading-none">{p.nome}</div><div className="text-[7px] text-gray-500 leading-none mt-0.5">{p.precoUnit} MT - Stk: {p.stockFinalLoja}</div></div><button onClick={()=>{ destinoProdutos==='vendas'?adicionarAVendas(p):adicionarAoFaturar(p); }} className="mx-1 mb-1 bg-[#16a34a] text-white text-[7px] font-bold py-0.5 rounded-full">+ ADICIONAR</button></div>))}</div>)}<div className="p-2 border-t bg-white"><div className="flex justify-between text-[10px] mb-2"><span className="font-black">CESTO: {destinoProdutos==='vendas'?cestoVendas.length:produtosFat.length} itens - {totalFat.toFixed(0)} MT</span><span className="text-gray-500">{destinoProdutos==='vendas' ? ('Cesto Vendas: ' + totalCestoVendas.toFixed(0) + ' MT') : ('Fatura: TOTAL ' + totalFat.toFixed(0) + ' MT - IVA ' + ivaTipo + '%')}</span></div><div className="flex gap-1"><button onClick={()=>{ setMostrarProdutosCheio(false); setNegocioTab('stock'); setMostrarNovoItem(true); }} className="flex-1 border py-2.5 rounded-full text-[11px] font-bold">+ Novo produto</button><button onClick={()=>setMostrarProdutosCheio(false)} className="flex-[2] bg-[#16a34a] text-white py-2.5 rounded-full text-[11px] font-black">{destinoProdutos==='vendas'?'OK - Voltar a Vendas':'OK - Voltar a Fatura'}</button></div></div></div>)}
        {mostrarMudarPreco && (<div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"><div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-auto p-4"><div className="flex justify-between items-center"><h3 className="font-black text-[14px]">🔒 Mudar Preço</h3><button onClick={()=>setMostrarMudarPreco(false)} className="px-3 py-1 border rounded-full text-[11px] font-bold">✕ Fechar</button></div>{!precoDonoOk ? (<div className="mt-4"><div className="text-[11px] text-gray-600">Os preços sobem e descem. Só o dono muda preço. Mete a <b>mesma password com que entraste na tua loja</b>. Se a tua conta e de telefone (sem email), o botao amarelo desbloqueia pela tua sessao de dono.</div><input type="password" value={senhaDono} onChange={e=>setSenhaDono(e.target.value)} placeholder="Password do dono" className="w-full mt-3 border rounded px-3 py-2 text-[13px]" /><button onClick={verificarSenhaDono} className="w-full mt-3 bg-black text-white py-2.5 rounded-full text-[12px] font-black">Entrar - Sou o dono</button><button onClick={desbloquearComoDono} className="w-full mt-2 bg-[#facc15] text-black border border-black py-2.5 rounded-full text-[12px] font-black">📱 A minha conta e de telefone — desbloquear como dono da loja</button></div>) : (<div className="mt-3"><div className="text-[11px] text-green-700 font-bold">✅ Dono confirmado - podes mudar preço, nome, foto e apagar produto. Passa logo para Faturar, Vender e Stock.</div><div className="mt-3 relative"><span className="absolute left-2 top-2 text-[10px]">🔍</span><input value={buscaPreco} onChange={e=>setBuscaPreco(e.target.value)} placeholder="Procurar produto... ex: arroz" className="w-full h-9 border rounded-full pl-7 pr-3 text-[11px] bg-[#f8fafc]" /></div><div className="mt-3 space-y-2">{stockProdutos.filter((p:any)=>!buscaPreco || p.nome.toLowerCase().includes(buscaPreco.toLowerCase()) || String(p.codigo||'').toLowerCase().includes(buscaPreco.toLowerCase())).map((p:any)=>(<div key={p.id} className="border rounded-[10px] p-2"><div className="flex justify-between"><div><div className="font-bold text-[12px]">{p.nome}</div><div className="text-[9px] text-gray-500">{p.codigo||''} - Preço atual: <b>{p.precoUnit} MT</b></div></div><div className="flex gap-1 items-center"><input type="number" value={novoPrecoPorId[p.id]||''} onChange={e=>setNovoPrecoPorId({...novoPrecoPorId, [p.id]: e.target.value})} placeholder="Novo preço" className="w-24 h-8 border rounded px-2 text-[12px]" /><button onClick={()=>salvarNovoPreco(p)} className="px-3 h-8 bg-[#16a34a] text-white rounded-full text-[10px] font-bold">Guardar</button></div></div><div className="border rounded-[10px] p-2 bg-gray-50 mt-1"><div className="text-[9px] font-bold text-gray-500">✏️ DONO - Nome / Foto / Apagar</div><div className="flex gap-1 mt-1 flex-wrap items-center"><input value={novoNomePorId[p.id]??p.nome} onChange={e=>setNovoNomePorId({...novoNomePorId, [p.id]: e.target.value})} placeholder="Nome novo" className="flex-1 min-w-[120px] h-8 border rounded px-2 text-[11px] bg-white" /><button onClick={()=>salvarNomeProduto(p)} className="px-3 h-8 bg-black text-white rounded-full text-[10px] font-bold">Guardar nome</button><label className="px-3 h-8 bg-blue-600 text-white rounded-full text-[10px] font-bold flex items-center cursor-pointer">📷 Foto<input type="file" accept="image/*" className="hidden" onChange={e=>{ const f=e.target.files?.[0]; if(f) salvarFotoProduto(p,f); e.target.value=''; }} /></label><button onClick={()=>apagarProdutoDono(p)} className="px-3 h-8 bg-red-600 text-white rounded-full text-[10px] font-bold">🗑️ Apagar</button></div></div></div>))}</div>{historicoPrecos.length>0 && (<div className="mt-4"><div className="font-black text-[11px]">Histórico - quem mudou e quando</div>{historicoPrecos.slice(0,10).map((h:any,i:number)=>(<div key={i} className="text-[10px] text-gray-600 border-b py-1">{h.produto} {h.codigo} - {h.antigo}MT → {h.novo}MT - Dono - {h.data}</div>))}</div>)}</div>)}</div></div>)}
        {mostrarIaProdutos && (<div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"><div className="bg-white rounded-xl w-full max-w-3xl max-h-[92vh] overflow-auto p-4"><div className="flex justify-between items-center"><h3 className="font-black text-[14px]">⚡ Criar Produtos - Forma Automática</h3><button onClick={()=>setMostrarIaProdutos(false)} className="px-3 py-1 border rounded-full text-[11px] font-bold">✕ Fechar</button></div><div className="text-[11px] text-gray-600 mt-1">A forma automática sugere os NOMES. Os numeros sao teus: preenche o preco e o stock de CADA produto, um por um, antes de guardar. Nada entra com stock inventado.</div><div className="grid grid-cols-3 gap-2 mt-3"><div><label className="text-[10px] font-bold">RAMO DE ACTIVIDADE</label><select value={iaRamo} onChange={e=>setIaRamo(e.target.value)} className="w-full border rounded px-2 py-2 text-[12px] mt-1 bg-white">{RAMOS_ATIVIDADE.map((r:string)=>(<option key={r}>{r}</option>))}</select></div><div><label className="text-[10px] font-bold">QUANTOS PRODUTOS?</label><select value={iaQtd} onChange={e=>setIaQtd(Number(e.target.value))} className="w-full border rounded px-2 py-2 text-[12px] mt-1 bg-white"><option value={10}>10 produtos</option><option value={20}>20 produtos</option><option value={30}>30 produtos</option><option value={50}>50 produtos</option><option value={100}>100 produtos</option></select></div><div className="flex items-end"><button onClick={gerarIaLista} className="w-full bg-[#facc15] border border-black py-2 rounded-full text-[11px] font-black">Gerar lista para rever</button></div></div>{iaLista.length>0 && (<div className="mt-4"><div className="font-black text-[11px] mb-2">Reve e preenche: {iaLista.length} produtos - {iaRamo}</div><div className="border rounded-[10px] overflow-x-auto"><table className="w-full text-[10px] min-w-[640px]"><thead><tr className="bg-[#1e2f4a] text-white"><th className="p-2 text-left">#</th><th className="p-2 text-left">PRODUTO (podes mudar o nome)</th><th className="p-2">PRECO MT *</th><th className="p-2">STOCK ARMAZEM</th><th className="p-2">STOCK LOJA</th><th className="p-2"></th></tr></thead><tbody>{iaLista.map((r:any,i:number)=>(<tr key={i} className="border-b"><td className="p-1 text-center">{i+1}</td><td className="p-1"><input value={r.nome} onChange={e=>{ const n=[...iaLista]; n[i].nome=e.target.value; setIaLista(n); }} className="w-full border rounded px-2 py-1 text-[11px]" /></td><td className="p-1"><input type="number" value={r.preco} onChange={e=>{ const n=[...iaLista]; n[i].preco=e.target.value; setIaLista(n); }} placeholder="0" className="w-full border rounded px-2 py-1 text-[11px] text-center" /></td><td className="p-1"><input type="number" value={r.stockArm} onChange={e=>{ const n=[...iaLista]; n[i].stockArm=e.target.value; setIaLista(n); }} placeholder="0" className="w-full border rounded px-2 py-1 text-[11px] text-center" /></td><td className="p-1"><input type="number" value={r.stockLoja} onChange={e=>{ const n=[...iaLista]; n[i].stockLoja=e.target.value; setIaLista(n); }} placeholder="0" className="w-full border rounded px-2 py-1 text-[11px] text-center" /></td><td className="p-1 text-center"><button onClick={()=>setIaLista(iaLista.filter((_:any,j:number)=>j!==i))} className="text-red-600 font-bold text-[12px]">✕</button></td></tr>))}</tbody></table></div><button onClick={salvarIaLista} className="w-full mt-3 bg-[#16a34a] text-white py-3 rounded-full text-[12px] font-black">Guardar {iaLista.length} produtos no Stock com os MEUS numeros</button></div>)}</div></div>)}
{mostrarNovoItem && (<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"><div className="bg-white rounded-xl w-full max-w-md p-5"><h3 className="font-bold text-[13px]">+ Novo Item - Só iniciais</h3><div className="grid grid-cols-2 gap-2 mt-3"><input value={formNovoItem.codigo} onChange={e=>setFormNovoItem({...formNovoItem, codigo:e.target.value})} placeholder="COD" className="border rounded px-2 py-2 text-[11px]" /><input value={formNovoItem.nome} onChange={e=>setFormNovoItem({...formNovoItem, nome:e.target.value})} placeholder="Nome" className="border rounded px-2 py-2 text-[11px]" /><input value={formNovoItem.preco} onChange={e=>setFormNovoItem({...formNovoItem, preco:e.target.value})} placeholder="Preço" className="border rounded px-2 py-2 text-[11px]" /><input value={formNovoItem.stockInicialArmazem} onChange={e=>setFormNovoItem({...formNovoItem, stockInicialArmazem:e.target.value})} placeholder="Stock Inicial Arm" className="border rounded px-2 py-2 text-[11px]" /><input value={formNovoItem.stockInicialLoja} onChange={e=>setFormNovoItem({...formNovoItem, stockInicialLoja:e.target.value})} placeholder="Stock Inicial Loja" className="border rounded px-2 py-2 text-[11px]" /></div><div className="flex gap-2 mt-4"><button onClick={()=>setMostrarNovoItem(false)} className="flex-1 border py-2 rounded-full text-[11px]">Cancelar</button><button onClick={salvarNovoItemReal} className="flex-1 bg-[#1e2f4a] text-white py-2 rounded-full text-[11px] font-bold">Criar</button></div></div></div>)}
        {mostrarEntrada && (<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"><div className="bg-white rounded-xl w-full max-w-sm p-5"><h3 className="font-bold text-[13px]">Entrada [F5]</h3><div className="text-[10px] font-bold mt-3">Produto - escolhe aqui</div><select value={produtoSelecionado?.id||''} onChange={e=>{ const p=stockProdutos.find((x:any)=>String(x.id)===e.target.value); setProdutoSelecionado(p||null); }} className="w-full border rounded px-3 py-2 text-[12px] mt-1 bg-white"><option value="">-- Escolher produto do Stock --</option>{stockProdutos.map((p:any)=><option key={p.id} value={p.id}>{p.nome} - Arm:{p.stockFinalArmazem} Loja:{p.stockFinalLoja}</option>)}</select>{produtoSelecionado && <div className="text-[10px] mt-1 text-gray-500">Selecionado: <b className="text-black">{produtoSelecionado.nome}</b> - Stock Arm atual: {produtoSelecionado.stockFinalArmazem}</div>}<input value={qtdEntrada} onChange={e=>setQtdEntrada(e.target.value)} placeholder="Quantidade" className="w-full border rounded px-3 py-2 text-[13px] mt-3" type="number" /><div className="flex gap-2 mt-4"><button onClick={()=>{ setMostrarEntrada(false); setProdutoSelecionado(null); setQtdEntrada(''); }} className="flex-1 border py-2 rounded-full text-[11px]">Cancelar</button><button onClick={fazerEntradaReal} className="flex-1 bg-yellow-400 text-black py-2 rounded-full text-[11px] font-bold">Confirmar</button></div></div></div>)}
        {mostrarSaida && (<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"><div className="bg-white rounded-xl w-full max-w-sm p-5"><h3 className="font-bold text-[13px]">Saída - {tipoSaida==='transferencia'?'Transferir Armazém → Loja':'Saída USA'}</h3><div className="text-[10px] font-bold mt-3">Produto - escolhe aqui</div><select value={produtoSelecionado?.id||''} onChange={e=>{ const p=stockProdutos.find((x:any)=>String(x.id)===e.target.value); setProdutoSelecionado(p||null); }} className="w-full border rounded px-3 py-2 text-[12px] mt-1 bg-white"><option value="">-- Escolher produto do Stock --</option>{stockProdutos.map((p:any)=><option key={p.id} value={p.id}>{p.nome} - Arm:{p.stockFinalArmazem} Loja:{p.stockFinalLoja}</option>)}</select>{produtoSelecionado && <div className="text-[10px] mt-1 text-gray-500">Selecionado: <b className="text-black">{produtoSelecionado.nome}</b> - Stock Arm atual: {produtoSelecionado.stockFinalArmazem}</div>}<div className="flex gap-1 mt-2"><button onClick={()=>setTipoSaida('saida_usa')} className={`flex-1 py-1.5 rounded-full text-[9px] ${tipoSaida==='saida_usa'?'bg-red-500 text-white':'bg-gray-100'}`}>Saída USA</button><button onClick={()=>setTipoSaida('transferencia')} className={`flex-1 py-1.5 rounded-full text-[9px] ${tipoSaida==='transferencia'?'bg-blue-500 text-white':'bg-gray-100'}`}>Transferência Armazém→Loja</button></div><input value={qtdSaida} onChange={e=>setQtdSaida(e.target.value)} placeholder="Quantidade" className="w-full border rounded px-3 py-2 text-[13px] mt-3" type="number" /><div className="flex gap-2 mt-4"><button onClick={()=>{ setMostrarSaida(false); setProdutoSelecionado(null); setQtdSaida(''); }} className="flex-1 border py-2 rounded-full text-[11px]">Cancelar</button><button onClick={fazerSaidaReal} className="flex-1 bg-[#1e2f4a] text-white py-2 rounded-full text-[11px] font-bold">Confirmar</button></div></div></div>)}
      </div>
    </div>
  )
}
