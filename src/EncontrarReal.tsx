// V81-CORRIGIDO = V80 + PROTOTIPO 1 no Adicionar Produtos: fundo branco nitido, grelha 2x2 compacta, fotos por Camera/Galeria (link so opcional), Pais de Origem editavel ate ficar vazio, botao verde Guardar Produto fecha o form e mostra o produto na tela de Produtos / Vitrine.: produto + formas de pagamento + numero do dono da loja + forma de entrega com campo preco de entrega, total muda ao escolher entrega. Pagamento e entrega sao POR CESTO / POR LOJA, sem misturar lojas. | TAMANHO NORMAL: Encontrar tem ~72KB porque e um modulo mais pequeno que o Vender (~184KB) - nao falta codigo-CORRIGIDO - Minha Loja sem duplicar perfilAberto

import React, { useState, useEffect } from 'react';
import { supabase, type UserProfile } from './supabase';

// Schema REAL que você mostrou no print
type TecnicoRealDB = {
  id: string;
  nome: string;
  profissao: string;
  telefone: string;
  email: string;
  zona: string | null;
  provincia: string | null;
  avaliacao: number | null;
  trabalhos: number | null;
  descricao: string | null;
  conta_id: string | null;
  created_at: string | null;
  password: string | null;
  nuit: string | null;
  whatsapp: string | null;
  distrito: string | null;
  pais: string | null;
  username: string | null;
  empresa: string | null;
  arquivos: string[] | string | null; // pode ser array ou null
  tipo: string | null; // PROFISSIONAL ou EMPRESA
};


// ===== V74-MINHA-LOJA - filtro simples, sem tierSel, sem ?.() | V69 mantido =====
// ===== V64 - CADA TELA SOZINHA IGUAL AO PROTOTIPO | V62 mantida =====
// ===== V62 - SEM MOCKS, SÓ SUPABASE | V61 mantida =====
// ===== V61 - 3 TELAS IGUAL AO PROTOTIPO APROVADO | V60 mantido + Encomendas com +10 MT/km =====
// ===== V60 ADICAO - PRODUTOS (sem apagar nada do original) =====
type ProdutoItemV60 = { nomeProduto: string; marca: string; modelo: string; preco: string; stock: string; contactoProduto: string; formasPagamento: string[]; localEntrega: string; descricao: string; foto: string; paisOrigem?: string; fotos?: string[]; };
type LojaV60 = { id: string; nomeLoja: string; tipoLoja: 'online'|'virtual'|'fisica'; endereco: string; provincia: string; distrito: string; contactoLoja: string; emailLoja: string; produtos: ProdutoItemV60[]; associar: string[]; donoNome: string; donoTelefone: string; criadoEm: string; };
type EncomendaV61 = { id: string; lojaId: string; lojaNome: string; clienteNome: string; clienteTelefone: string; produtoNome: string; quantidade: number; precoUnitario: number; tipoEntrega: 'levantamento'|'domicilio'; distanciaKm: number; taxaEntrega: number; total: number; status: 'Paga'|'NaoPaga'|'Reserva'; data: string; };
const FORMAS_V60 = ['M-Pesa','e-Mola','mKesh','Dinheiro','Transferência','Cartão'];
const produtoVazioV60 = (c: string): ProdutoItemV60 => ({ nomeProduto:'', marca:'', modelo:'', preco:'', stock:'', contactoProduto:c, formasPagamento:[], localEntrega:'', descricao:'', foto:'', paisOrigem: undefined, fotos: [] }); // V81: paisOrigem undefined = mostra Moçambique como sugestao, mas deixa apagar ate ficar vazio

export default function EncontrarReal({ authUser, profile, requireAuth }: { authUser?: any; profile?: UserProfile | null; requireAuth?: () => boolean } = {}) {
  const [lista, setLista] = useState<TecnicoRealDB[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'TODOS'|'PROFISSIONAL'|'EMPRESA'>('TODOS');
  const [filtroPais, setFiltroPais] = useState('');
  const [filtroProvincia, setFiltroProvincia] = useState('');
  const [filtroDistrito, setFiltroDistrito] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [tipoForm, setTipoForm] = useState<'PROFISSIONAL' | 'EMPRESA'>('PROFISSIONAL');
  const [perfilAberto, setPerfilAberto] = useState<TecnicoRealDB | null>(null);
  // ===== V60 - Estado Produtos =====
  const [aba, setAba] = useState<'todos'|'produtos'>('todos');
  const [produtoZoom, setProdutoZoom] = useState<any>(null);
  const [viaturaZoom, setViaturaZoom] = useState<any>(null);
  const [lojasV60, setLojasV60] = useState<LojaV60[]>(()=>{ try{ return JSON.parse(localStorage.getItem('wezha_produtos')||'[]'); }catch(e){ return []; } });
  const [mostrarFormProdutos, setMostrarFormProdutos] = useState(false);
  // V78-CORRIGIDO - PRODUTOS ASSOCIADOS DO VENDER (chave partilhada wezha_encontrar_produtos).
  // O Vender so expoe: loja, produto, valor, stock, entrega, pagamento. Nada mais.
  const [produtosVender, setProdutosVender] = useState<any[]>([]);
  const lerProdutosVender = () => { try{ const raw = localStorage.getItem('wezha_encontrar_produtos')||'[]'; const arr = JSON.parse(raw); setProdutosVender(Array.isArray(arr) ? arr.filter((x:any)=>x && x.visivel!==false) : []); }catch(e){ setProdutosVender([]); } };
  useEffect(()=>{ if(aba==='produtos') lerProdutosVender(); }, [aba]);
  useEffect(()=>{ const h = ()=>lerProdutosVender(); window.addEventListener('storage', h); window.addEventListener('focus', h); return ()=>{ window.removeEventListener('storage', h); window.removeEventListener('focus', h); }; },[]);
  // ===== V64 - CADA TELA SOZINHA IGUAL AO PROTOTIPO | V62 mantida =====
// ===== V62 - SEM MOCKS, SÓ SUPABASE | V61 mantida =====
// ===== V61 - 3 TELAS: 1 Criar Loja | 2 Adicionar Produtos | 3 Encomendas - mesmo layout do prototipo aprovado =====
  const [passoProdutos, setPassoProdutos] = useState<0|1|2|3>(0); // V66: 0=Vitrine Alibaba, 1=Criar Loja, 2=Produtos, 3=Encomendas
  const [pesquisaV66, setPesquisaV66] = useState('');
  const [filtroLocalV66, setFiltroLocalV66] = useState('tudo');
  const [categoriaV66, setCategoriaV66] = useState('tudo');
  const [filtroEncomenda, setFiltroEncomenda] = useState<'Todas'|'Paga'|'NaoPaga'|'Reserva'>('Todas');
  const [encomendasV61, setEncomendasV61] = useState<EncomendaV61[]>([]);
  // V68 - VIATURAS ASSOCIADAS AO ENCONTRAR: o transportador associa em VIAJAR > Minhas Viaturas.
  // So aparecem aqui as APROVADAS com mostrar_encontrar=true.
  const [viaturasEncontrar, setViaturasEncontrar] = useState<any[]>([]);
  // ===== V79 - VIATURAS EM EMPRESAS: normalizar ramo, NAO exigir status APROV nem loja/categoria =====
  const normTextoV79 = (s:any)=> String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const ramoViaturaV79 = (v:any)=>{ const r = normTextoV79(v.ramo||v.tipo_viatura||v.tipo||v.categoria||v.ramo_viatura||''); if(r.includes('passageiro')||r.includes('passageiros')) return 'passageiros'; if(r.includes('carga')||r.includes('cargas')||r.includes('camiao')||r.includes('caminhao')) return 'carga'; if(r.includes('privad')||r.includes('aluguer')||r.includes('aluguel')) return 'privada'; return ''; };
  const viaturaVisivelEmpresasV79 = (v:any)=>{ if(!v) return false; if(v.mostrar_encontrar===false) return false; const st = normTextoV79(v.status||v.estado||v.situacao||''); if(st.includes('remov')||st.includes('rejeit')||st.includes('recus')||st.includes('inativ')||st.includes('bloque')||st.includes('suspens')) return false; const ramo = ramoViaturaV79(v); if(ramo==='passageiros') return false; if(ramo==='privada'||ramo==='carga') return true; const assoc = v.mostrar_encontrar===true || v.associado_encontrar===true || v.encontrar===true || v.associar_encontrar===true; if(assoc) return true; return false; };
  const carregarViaturasEncontrar = async () => {
    try{
      let data:any = null; let err:any = null;
      const q1 = await supabase.from('viagens_viaturas').select('*').order('created_at', { ascending: false });
      data = q1.data; err = q1.error;
      if(err) throw err;
      setViaturasEncontrar((data||[]).filter((v:any)=> viaturaVisivelEmpresasV79(v)));
    }catch(e){ try{ const q2 = await supabase.from('viagens_viaturas').select('*').eq('mostrar_encontrar', true); setViaturasEncontrar(((q2.data)||[]).filter((v:any)=> viaturaVisivelEmpresasV79(v))); }catch(e2){ setViaturasEncontrar([]); } }
  };
  // ===== V64 - CADA TELA SOZINHA IGUAL AO PROTOTIPO | V62 mantida =====
// ===== V62 - SEM MOCKS - Só Supabase real =====
  const [carregandoEncomendas, setCarregandoEncomendas] = useState(false);
  const carregarReaisV62 = async () => {
    try {
      setCarregandoEncomendas(true);
      // Lojas reais
      const { data: lojasDB } = await supabase.from('lojas').select('*').order('created_at', { ascending: false });
      if (lojasDB && lojasDB.length) {
        const lojasMapeadas: any[] = lojasDB.map((l:any)=>({
          id: l.id, nomeLoja: l.nome_loja, tipoLoja: l.tipo_loja, endereco: l.endereco||'', provincia: l.provincia||'', distrito: l.distrito||'', contactoLoja: l.contacto_loja||'', emailLoja: l.email_loja||'', produtos: [], associar: l.associar||[], donoNome: l.dono_nome||'', donoTelefone: l.dono_telefone||'', criadoEm: l.created_at
        }));
        // Produtos reais por loja
        const { data: prodsDB } = await supabase.from('produtos_loja').select('*').order('created_at', { ascending: false });
        if (prodsDB) {
          for (const lj of lojasMapeadas) {
            lj.produtos = prodsDB.filter((pr:any)=> pr.loja_id===lj.id || (pr.nome_loja && pr.nome_loja===lj.nomeLoja)).map((pr:any)=>({ nomeProduto: pr.nome_produto, marca: pr.marca||'', modelo: pr.modelo||'', preco: String(pr.preco||''), stock: String(pr.stock||''), contactoProduto: pr.contacto_produto||'', formasPagamento: pr.formas_pagamento ? String(pr.formas_pagamento).split(',').map((s:string)=>s.trim()).filter(Boolean) : [], localEntrega: pr.local_entrega||'', descricao: pr.descricao||'', foto: pr.foto||'', fotos: pr.fotos ? (Array.isArray(pr.fotos)?pr.fotos:String(pr.fotos).split('|').filter(Boolean)) : (pr.foto?[pr.foto]:[]), paisOrigem: pr.pais_origem||pr.pais||'Moçambique' }));
          }
          // V67: Produtos órfãos (sem loja_id) - não esconder, juntar à loja com mesmo nome ou criar cartão
          const orfaosV67 = prodsDB.filter((pr:any)=> !pr.loja_id && !lojasMapeadas.some((lj:any)=> lj.nomeLoja===pr.nome_loja));
          if(orfaosV67.length){
            lojasMapeadas.push({ id: 'orfaos', nomeLoja: 'Produtos publicados', tipoLoja: 'online', endereco:'', provincia:'', distrito:'', contactoLoja:'', emailLoja:'', produtos: orfaosV67.map((pr:any)=>({ nomeProduto: pr.nome_produto, marca: pr.marca||'', modelo: pr.modelo||'', preco: String(pr.preco||''), stock: String(pr.stock||''), contactoProduto: pr.contacto_produto||'', formasPagamento: pr.formas_pagamento ? String(pr.formas_pagamento).split(',').map((s:string)=>s.trim()).filter(Boolean) : [], localEntrega: pr.local_entrega||'', descricao: pr.descricao||'', foto: pr.foto||'', fotos: pr.foto?[pr.foto]:[], paisOrigem: pr.pais_origem||'Moçambique' })), associar: [], donoNome:'', donoTelefone:'', criadoEm: new Date().toISOString() });
          }
          // Produtos órfãos (sem loja_id antigo) - mostrar na mesma
          const orfaos = prodsDB.filter((pr:any)=> !pr.loja_id);
          if (orfaos.length && lojasMapeadas.length===0) {
            // sem lojas mas com produtos antigos - não esconder
          }
        }
        setLojasV60(lojasMapeadas as any);
      }
      // Encomendas reais
      const { data: encDB } = await supabase.from('encomendas').select('*').order('created_at', { ascending: false });
      if (encDB) {
        setEncomendasV61(encDB.map((e:any)=>({ id: e.id, lojaId: e.loja_id||'', lojaNome: e.loja_nome||'', clienteNome: e.cliente_nome||'', clienteTelefone: e.cliente_telefone||'', produtoNome: e.produto_nome||'', quantidade: Number(e.quantidade||1), precoUnitario: Number(e.preco_unitario||0), tipoEntrega: e.tipo_entrega||'levantamento', distanciaKm: Number(e.distancia_km||0), taxaEntrega: Number(e.taxa_entrega||0), total: Number(e.total||0), status: e.status||'NaoPaga', data: e.created_at })));
      }
    } catch(e){ console.log('V62 carregar', e); } finally { setCarregandoEncomendas(false); }
  };
  // Carregar reais quando abre Produtos
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(()=>{ if(aba==='produtos'){ carregarReaisV62(); carregarViaturasEncontrar(); } }, [aba]);
  const guardarEncomendasV61 = (lista: EncomendaV61[]) => { setEncomendasV61(lista); }; // V62: não usa localStorage, só Supabase
  const recalcularEncomendaV61 = async (id: string, campo: 'distanciaKm'|'tipoEntrega', valor: any) => {
    const atual = encomendasV61.find((e:any)=>e.id===id); if(!atual) return;
    const nova: any = {...atual, [campo]: valor};
    if(nova.tipoEntrega==='levantamento'){ nova.distanciaKm=0; nova.taxaEntrega=0; } else { nova.taxaEntrega = Number(nova.distanciaKm||0)*10; }
    nova.total = (nova.precoUnitario*nova.quantidade)+nova.taxaEntrega;
    setEncomendasV61((prev:any)=> prev.map((e:any)=> e.id===id ? nova : e));
    try{ await supabase.from('encomendas').update({ tipo_entrega: nova.tipoEntrega, distancia_km: nova.distanciaKm, taxa_entrega: nova.taxaEntrega, total: nova.total, preco_base: nova.precoUnitario*nova.quantidade }).eq('id', id); }catch(e){}
  };
  const marcarPagaV61 = async (id: string) => {
    const atual = encomendasV61.find((e:any)=>e.id===id); if(!atual) return;
    const novoStatus = atual.status==='Paga' ? 'NaoPaga' : 'Paga';
    setEncomendasV61((prev:any)=> prev.map((e:any)=> e.id===id ? {...e, status: novoStatus} : e));
    try{ await supabase.from('encomendas').update({ status: novoStatus }).eq('id', id); }catch(e){}
  };
  const totalPagoV61 = encomendasV61.filter((e:any)=>e.status==='Paga').reduce((s:number,e:any)=>s+e.total,0);
  const totalReceberV61 = encomendasV61.filter((e:any)=>e.status!=='Paga').reduce((s:number,e:any)=>s+e.total,0);
  const encomendasFiltradasV61 = filtroEncomenda==='Todas' ? encomendasV61 : encomendasV61.filter((e:any)=> e.status=== (filtroEncomenda==='NaoPaga' ? 'NaoPaga' : filtroEncomenda));
  const criarEncomendaTesteV61 = async (loja: any, produto: any) => {
    // V62 REAL: cliente real = conta principal. Se não houver auth, pede login.
    if(!authUser && !(profile as any)?.telefone){ setMsgProdutos('Faz ENTRAR com a tua conta principal para encomendares.'); return; }
    const clienteNome = (profile as any)?.nome || 'Cliente';
    const clienteTel = (profile as any)?.telefone || '';
    const preco = Number(produto.preco||0);
    const distancia = 5; const taxa = distancia*10; const total = preco + taxa;
    try{
      const { data, error } = await supabase.from('encomendas').insert([{
        loja_id: loja.id, loja_nome: loja.nomeLoja, cliente_nome: clienteNome, cliente_telefone: clienteTel, cliente_email: (profile as any)?.email||'',
        produto_nome: produto.nomeProduto, quantidade: 1, preco_unitario: preco, preco_base: preco, tipo_entrega: 'domicilio', distancia_km: distancia, taxa_entrega: taxa, total: total, status: 'NaoPaga', dono_nome: loja.donoNome||'', dono_telefone: loja.donoTelefone||''
      }]).select().single();
      if(error) throw error;
      if(data) setEncomendasV61((prev:any)=> [{ id: data.id, lojaId: data.loja_id, lojaNome: data.loja_nome, clienteNome: data.cliente_nome, clienteTelefone: data.cliente_telefone, produtoNome: data.produto_nome, quantidade: 1, precoUnitario: preco, tipoEntrega: 'domicilio', distanciaKm: distancia, taxaEntrega: taxa, total: total, status: 'NaoPaga', data: data.created_at }, ...prev]);
      setPassoProdutos(3); setMsgProdutos('Encomenda real guardada no Supabase! Vai à Tela 3 e muda os km — total muda +10 MT por km.');
    }catch(err:any){ setMsgProdutos('Erro ao guardar encomenda: '+(err?.message||'verifica as tabelas no Supabase')); }
  };
  const [msgProdutos, setMsgProdutos] = useState('');
  // ===== V69 - PRODUTOS: cesto POR LOJA, perfil da loja como Transportador =====
  const [filtroProdTexto, setFiltroProdTexto] = useState('');
  const [filtroProdZona, setFiltroProdZona] = useState('');
  const [filtroProdProvincia, setFiltroProdProvincia] = useState('');
  const [filtroProdDistrito, setFiltroProdDistrito] = useState('');
  const [filtroProdLocalidade, setFiltroProdLocalidade] = useState('');
  const [filtroProdPais, setFiltroProdPais] = useState('');
  const [cestos, setCestos] = useState<Record<string, any[]>>(()=>{ try{ return JSON.parse(localStorage.getItem('wezha_cestos_por_loja')||'{}'); }catch(e){ return {}; } });
  const [cestoAberto, setCestoAberto] = useState<string | null>(null);
  // ===== V80 - OPCAO POR CESTO (por loja): forma de pagamento + forma de entrega + preco de entrega =====
  // Guardada em localStorage para nao perder ao mudar de tela. Chave = lojaId.
  const [cestoOpcoes, setCestoOpcoes] = useState<Record<string, any>>(()=>{ try{ return JSON.parse(localStorage.getItem('wezha_cesto_opcoes')||'{}'); }catch(e){ return {}; } });
  const guardarCestoOpcoes = (n:any)=>{ setCestoOpcoes(n); try{ localStorage.setItem('wezha_cesto_opcoes', JSON.stringify(n)); }catch(e){} };
  const opcaoCesto = (chave:string)=> cestoOpcoes[String(chave)] || { formaPagamento:'', formaEntrega:'levantamento', precoEntrega: 0 };
  const mudarOpcaoCesto = (chave:string, campo:string, valor:any)=>{ const k=String(chave); const atual = opcaoCesto(k); const next = { ...atual, [campo]: valor }; if(campo==='formaEntrega' && valor==='levantamento') next.precoEntrega = 0; guardarCestoOpcoes({ ...cestoOpcoes, [k]: next }); };
  const subtotalCesto = (chave:string)=> (cestos[chave]||[]).reduce((s:any,x:any)=> s + Number(x.preco||0)*Number(x.qtd||0), 0);
  const precoEntregaCesto = (chave:string)=>{ const o = opcaoCesto(chave); if(o.formaEntrega!=='domicilio') return 0; const v = Number(o.precoEntrega||0); return isNaN(v)||v<0 ? 0 : v; };
  const [vistaLoja, setVistaLoja] = useState<'vitrine'|'perfil'>('vitrine');
  const [telaProdutos, setTelaProdutos] = useState<'vitrine'|'minhaLoja'>('vitrine'); // V74 - vitrine limpa | Minha Loja e pagina propria
  const [fotosNovoProduto, setFotosNovoProduto] = useState<string[]>(['']);
  const [precosNovoProduto, setPrecosNovoProduto] = useState<any[]>([{ unidade:'Unidade', preco:'' }]);
  const guardarCestos = (n:any)=>{ setCestos(n); try{ localStorage.setItem('wezha_cestos_por_loja', JSON.stringify(n)); }catch(e){} };
  const minhaLojaV69 = lojasV60.find((l:any)=> String(l.donoTelefone||'')===String((profile as any)?.telefone||'') && (profile as any)?.telefone) || lojasV60.find((l:any)=> String(l.donoNome||'')===String((profile as any)?.nome||'') && (profile as any)?.nome) || null;
  const todosProdutosV69: any[] = [];
  lojasV60.forEach((l:any)=>{ (l.produtos||[]).forEach((p:any, idx:number)=>{ todosProdutosV69.push({ lojaId: l.id, lojaNome: l.nomeLoja, lojaTipo: l.tipoLoja, lojaProvincia: l.provincia, lojaDistrito: l.distrito, lojaEndereco: l.endereco, lojaContacto: l.contactoLoja, donoTelefone: (l as any).donoTelefone||l.contactoLoja||'', donoNome: (l as any).donoNome||'', idx: idx, nomeProduto: p.nomeProduto, marca: p.marca, modelo: p.modelo, preco: p.preco, stock: p.stock, contactoProduto: p.contactoProduto, formasPagamento: p.formasPagamento, localEntrega: p.localEntrega, descricao: p.descricao, foto: p.foto, fotos: p.fotos, precos: p.precos, paisOrigem: (p as any).paisOrigem||'Moçambique' }); }); });
  // V78-CORRIGIDO - junta os associados do Vender, sem duplicar o que ja vem do Supabase (mesma loja + mesmo produto)
  produtosVender.forEach((v:any, vi:number)=>{ const ja = todosProdutosV69.some((p:any)=> String(p.lojaNome||'').toLowerCase()===String(v.loja||'').toLowerCase() && String(p.nomeProduto||'').toLowerCase()===String(v.nome||'').toLowerCase()); if(ja) return; todosProdutosV69.push({ lojaId: 'vender-'+String(v.loja_id||v.loja||vi), lojaNome: v.loja, lojaTipo: 'online', lojaProvincia: v.provincia||'', lojaDistrito: '', lojaEndereco: v.cidade||'', lojaContacto: v.telefone||'', donoTelefone: v.telefone||'', donoNome: '', idx: 1000+vi, nomeProduto: v.nome, marca: '', modelo: '', preco: String(v.valor ?? ''), stock: String(v.stock ?? ''), contactoProduto: v.telefone||'', formasPagamento: Array.isArray(v.pagamento)?v.pagamento:[], localEntrega: Array.isArray(v.entrega)?v.entrega.join(' • '):(v.entrega||''), descricao: '', foto: '', fotos: [], precos: [{ unidade:'Unidade', preco: String(v.valor ?? '') }], paisOrigem: 'Moçambique', origem: 'vender', categoria: v.categoria||'' }); });
  const produtosFiltradosV69 = todosProdutosV69.filter((p:any)=>{
    // V71 - COM LOJA: na tua conta só vês os produtos DA TUA LOJA. SEM LOJA: vês todas as lojas.
    if(telaProdutos==='minhaLoja' && minhaLojaV69 && String(p.lojaId)!==String(minhaLojaV69.id)) return false;
    const txt = String(filtroProdTexto||'').toLowerCase().trim();
    const hay = String((p.nomeProduto||'')+' '+(p.marca||'')+' '+(p.modelo||'')+' '+(p.descricao||'')).toLowerCase();
    if(txt && !hay.includes(txt)) return false;
    if(filtroProdZona && !String((p.lojaEndereco||'')+' '+(p.localEntrega||'')).toLowerCase().includes(String(filtroProdZona).toLowerCase())) return false;
    if(filtroProdProvincia && String(p.lojaProvincia||'')!==String(filtroProdProvincia)) return false;
    if(filtroProdDistrito && !String(p.lojaDistrito||'').toLowerCase().includes(String(filtroProdDistrito).toLowerCase())) return false;
    if(filtroProdLocalidade && !String((p.lojaEndereco||'')+' '+(p.localEntrega||'')).toLowerCase().includes(String(filtroProdLocalidade).toLowerCase())) return false;
    if(filtroProdPais && String(p.paisOrigem||'Moçambique')!==String(filtroProdPais)) return false;
    return true;
  });
  const precoDoProduto = (p:any)=>{ const arr = p.precos && p.precos.length ? p.precos : [{ unidade:'Unidade', preco: p.preco }]; return arr; };
  const adicionarAoCesto = (p:any, tier:any, qtd:number)=>{
    if(!authUser){ requireAuth?.(); return; }
    const chave = String(p.lojaId); const item = { lojaId: p.lojaId, lojaNome: p.lojaNome, lojaContacto: p.lojaContacto||p.contactoProduto||'', donoTelefone: (p as any).donoTelefone||p.lojaContacto||p.contactoProduto||'', donoNome: (p as any).donoNome||'', formasPagamento: Array.isArray(p.formasPagamento)?p.formasPagamento:[], localEntrega: p.localEntrega||'', nomeProduto: p.nomeProduto, unidade: tier.unidade, preco: Number(tier.preco||0), qtd, foto: (p.fotos && p.fotos[0]) || p.foto || '' };
    const atual = [...(cestos[chave]||[])]; const i = atual.findIndex((x:any)=> x.nomeProduto===item.nomeProduto && x.unidade===item.unidade);
    if(i>=0) atual[i] = { ...atual[i], qtd: atual[i].qtd + qtd }; else atual.push(item);
    guardarCestos({ ...cestos, [chave]: atual }); setCestoAberto(chave); setMsgProdutos('Adicionado ao cesto da loja '+p.lojaNome+' — cada loja tem o seu cesto e o seu pagamento separado.');
  };
  const totalCesto = (chave:string)=> subtotalCesto(chave) + precoEntregaCesto(chave);
  const totalCestosGeral = Object.keys(cestos).reduce((s:number,k:string)=> s + totalCesto(k), 0);
  const qtdCestosGeral = Object.keys(cestos).reduce((s:number,k:string)=> s + (cestos[k]||[]).reduce((a:any,x:any)=> a+Number(x.qtd||0),0), 0);
  const pagarCestoLoja = async (lojaId:string)=>{
    const itens = cestos[lojaId]||[]; if(!itens.length) return;
    const loja = lojasV60.find((l:any)=> String(l.id)===String(lojaId)) || { nomeLoja: itens[0]?.lojaNome||'', donoNome: '', donoTelefone: itens[0]?.lojaContacto||'' };
    if(!authUser){ requireAuth?.(); return; }
    const opc = opcaoCesto(lojaId); const taxaEntrega = precoEntregaCesto(lojaId); const subtotal = subtotalCesto(lojaId); const total = totalCesto(lojaId);
    const numeroDono = (loja as any)?.donoTelefone || (loja as any)?.contactoLoja || itens[0]?.donoTelefone || itens[0]?.lojaContacto || '';
    const formaPag = opc.formaPagamento || (itens[0]?.formasPagamento && itens[0].formasPagamento[0]) || '';
    if(!confirm('Confirmar cesto da loja '+(loja?.nomeLoja||'')+'?\n\nProdutos: '+subtotal+' MT\nEntrega ('+(opc.formaEntrega==='domicilio' ? 'Entrega ao domicilio' : 'Levantamento na loja')+'): '+taxaEntrega+' MT\nTOTAL: '+total+' MT\n\nPagamento: '+(formaPag||'a combinar')+'\nNumero do dono da loja para pagares: '+(numeroDono||'ver no produto')+'\n\nEste pagamento e SO desta loja, nao mistura com outras lojas.')) return;
    try{
      for(let ii=0; ii<itens.length; ii++){ const it = itens[ii];
        await supabase.from('encomendas').insert([{ loja_id: lojaId, loja_nome: loja?.nomeLoja||it.lojaNome, cliente_nome: (profile as any)?.nome||'Cliente', cliente_telefone: (profile as any)?.telefone||'', cliente_email: (profile as any)?.email||'', produto_nome: it.nomeProduto+' ('+it.unidade+')', quantidade: it.qtd, preco_unitario: it.preco, preco_base: it.preco, tipo_entrega: opc.formaEntrega==='domicilio' ? 'domicilio' : 'levantamento', distancia_km: 0, taxa_entrega: taxaEntrega, total: (Number(it.preco||0)*Number(it.qtd||0)) + (ii===0 ? taxaEntrega : 0), status: 'NaoPaga', dono_nome: loja?.donoNome||it.donoNome||'', dono_telefone: numeroDono }]);
      }
      // V80: taxa de entrega soma UMA VEZ, so no primeiro item, para o total das Encomendas bater com o total do cesto.
      const nc = { ...cestos }; delete nc[lojaId]; guardarCestos(nc); const no = { ...cestoOpcoes }; delete no[String(lojaId)]; guardarCestoOpcoes(no); setCestoAberto(null); setPassoProdutos(3); try{ await carregarReaisV62(); }catch(e){} setMsgProdutos('Cesto da loja '+(loja?.nomeLoja||'')+' enviado como encomenda! Total '+total+' MT (produtos '+subtotal+' MT + entrega '+taxaEntrega+' MT). Paga '+total+' MT via '+(formaPag||'forma de pagamento escolhida')+' para o numero do dono: '+(numeroDono||''));
    }catch(err:any){ setMsgProdutos('Erro ao enviar cesto: '+(err?.message||'')); }
  };

  const [formLoja, setFormLoja] = useState({ nomeLoja:'', tipoLoja:'online' as 'online'|'virtual'|'fisica', endereco:'', provincia:'', distrito:'', contactoLoja:'', emailLoja:'', associar: [] as string[] });
  const [produtosForm, setProdutosForm] = useState<ProdutoItemV60[]>([produtoVazioV60('')]);
  const toggleV60 = (lista: string[], v: string) => lista.includes(v) ? lista.filter(x=>x!==v) : [...lista, v];
  const updProdutoV60 = (i:number, campo:keyof ProdutoItemV60, valor:any)=>{ setProdutosForm((ps:any)=>ps.map((p:any,idx:number)=>idx===i?{...p,[campo]:valor}:p)); };
  const guardarLojaProdutos = async (e:any)=>{
    e.preventDefault();
    const donoNomeV60 = (profile as any)?.nome || '';
    const donoTelV60 = (profile as any)?.telefone || '';
    if(!formLoja.nomeLoja){ setMsgProdutos('Preenche o Nome da Loja.'); return; }
    for(let i=0;i<produtosForm.length;i++){ const p=produtosForm[i]; if(!p.nomeProduto||!p.preco){ setMsgProdutos('Produto '+(i+1)+': preenche Nome e Preço.'); return; } if(!p.stock){ setMsgProdutos('Produto '+(i+1)+' ('+p.nomeProduto+'): preenche o Stock DESSE produto.'); return; } if(!p.contactoProduto){ setMsgProdutos('Produto '+(i+1)+' ('+p.nomeProduto+'): preenche o Contacto DESSE produto.'); return; } }
    // V62 REAL - 1) Criar loja em Supabase > lojas, 2) Criar produtos com loja_id
    try{
      const { data: lojaDB, error: errLoja } = await supabase.from('lojas').insert([{
        nome_loja: formLoja.nomeLoja, tipo_loja: formLoja.tipoLoja, endereco: formLoja.endereco, provincia: formLoja.provincia, distrito: formLoja.distrito,
        contacto_loja: formLoja.contactoLoja||donoTelV60, email_loja: formLoja.emailLoja||(profile as any)?.email||'', dono_nome: donoNomeV60, dono_telefone: donoTelV60, associar: formLoja.associar
      }]).select().single();
      if(errLoja) throw errLoja;
      const lojaId = lojaDB.id;
      for(const p of produtosForm){
        const paisFinal = String((p as any).paisOrigem||'').trim() || 'Moçambique';
        const fotoFinal = (p as any).fotos?.[0] || p.foto || '';
        const baseProduto: any = { loja_id: lojaId, nome_loja: formLoja.nomeLoja, tipo_loja: formLoja.tipoLoja, endereco: formLoja.endereco, provincia: formLoja.provincia, distrito: formLoja.distrito, contacto_loja: formLoja.contactoLoja||donoTelV60,
          nome_produto: p.nomeProduto, marca: p.marca, modelo: p.modelo, preco: Number(p.preco||0), stock: Number(p.stock||0), contacto_produto: p.contactoProduto, formas_pagamento: p.formasPagamento.join(', '), local_entrega: p.localEntrega, descricao: p.descricao, dono_nome: donoNomeV60, dono_telefone: donoTelV60, foto: fotoFinal };
        // V81: tenta guardar foto + pais_origem; se a tabela ainda nao tiver a coluna pais_origem, guarda sem ela (nao parte o guardar).
        const { error: errComPais } = await supabase.from('produtos_loja').insert([{ ...baseProduto, pais_origem: paisFinal }]);
        if(errComPais){ const { error: errSemPais } = await supabase.from('produtos_loja').insert([baseProduto]); if(errSemPais) throw errSemPais; }
        (p as any).paisOrigem = paisFinal; (p as any).foto = fotoFinal; (p as any).fotos = (p as any).fotos?.length ? (p as any).fotos : (fotoFinal?[fotoFinal]:[]);
      }
      const nova: LojaV60 = { id: lojaId, nomeLoja: formLoja.nomeLoja, tipoLoja: formLoja.tipoLoja, endereco: formLoja.endereco, provincia: formLoja.provincia, distrito: formLoja.distrito, contactoLoja: formLoja.contactoLoja||donoTelV60, emailLoja: formLoja.emailLoja||(profile as any)?.email||'', produtos: produtosForm, associar: formLoja.associar, donoNome: donoNomeV60, donoTelefone: donoTelV60, criadoEm: new Date().toISOString() };
      setLojasV60((prev:any)=> [nova, ...prev]);
      setMsgProdutos('✅ '+produtosForm.length+' produto(s) guardados! Já aparecem na tela de Produtos / Vitrine.'+(formLoja.associar.length ? ' Pedido para associar a '+formLoja.associar.join(' + ')+' submetido.' : ''));
      // V81: o botao verde GUARDAR fecha o formulario e mostra logo a Vitrine / tela de Produtos com o produto novo.
      setMostrarFormProdutos(false); setTelaProdutos('vitrine'); setPassoProdutos(0);
      setProdutosForm([produtoVazioV60(formLoja.contactoLoja||donoTelV60)]); setFotosNovoProduto(['']);
    }catch(err:any){ setMsgProdutos('Erro ao guardar no Supabase: '+(err?.message||'verifica as tabelas')); }
  };
    

  const [form, setForm] = useState({
    nome: '',
    email: '',
    telefone: '',
    whatsapp: '',
    pais: 'Moçambique',
    provincia: 'Maputo Cidade',
    distrito: '',
    zona: '',
    profissao: '',
    empresa: '',
    descricao: '',
    nuit: '',
  });
  const [anexos, setAnexos] = useState<File[]>([]);

  useEffect(()=>{
    if(!profile) return;
    setForm(current=>({
      ...current,
      nome:profile.nome,
      email:profile.email||'',
      telefone:profile.telefone||'',
      whatsapp:current.whatsapp || profile.telefone||''
    }));
  },[profile?.id]);

  useEffect(()=>{ if(!profile) return; setFormLoja((c:any)=>({ ...c, contactoLoja: c.contactoLoja || profile.telefone || '', emailLoja: c.emailLoja || profile.email || '' })); setProdutosForm((ps:any)=>ps.map((p:any)=>({ ...p, contactoProduto: p.contactoProduto || profile.telefone || '' }))); },[profile?.id]);

  const carregarReais = async () => {
    setCarregando(true);
    const { data, error } = await supabase
      .from('tecnicos')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error(error);
      setLista([]);
    } else {
      let filtrada = (data as TecnicoRealDB[]) || [];
      if (busca.trim()) {
        const b = busca.toLowerCase();
        filtrada = filtrada.filter(t =>
          (t.nome?.toLowerCase().includes(b)) ||
          (t.profissao?.toLowerCase().includes(b)) ||
          (t.zona?.toLowerCase().includes(b)) ||
          (t.provincia?.toLowerCase().includes(b)) ||
          (t.empresa?.toLowerCase().includes(b))
        );
      }
      setLista(filtrada);
    }
    setCarregando(false);
  };

  useEffect(() => { carregarReais(); }, []);

  const handleCadastro = async () => {
    if(!authUser){
      requireAuth?.();
      return;
    }
    if(!profile){
      alert('O perfil Supabase ainda não está disponível. Fecha e volta a entrar antes de criar o perfil profissional.');
      return;
    }
    if (!form.nome || !form.telefone || !form.email) {
      alert('Nome, Email e Telefone são obrigatórios no perfil Supabase.');
      return;
    }

    setCarregando(true);
    try {
      const nomesAnexos = anexos.map(f => f.name);
      
      // INSERT COMPATIVEL COM TUA TABELA REAL
      const novo: any = {
        nome: form.nome,
        email: form.email,
        username: authUser.id,
        password: null,
        telefone: form.telefone,
        whatsapp: form.whatsapp || form.telefone,
        pais: form.pais,
        provincia: form.provincia,
        distrito: form.distrito,
        zona: form.zona || form.provincia,
        profissao: tipoForm === 'PROFISSIONAL' ? (form.profissao || 'Profissional') : 'Empresa',
        empresa: tipoForm === 'EMPRESA' ? (form.empresa || form.nome) : null,
        descricao: form.descricao,
        nuit: form.nuit || null,
        tipo: tipoForm, // PROFISSIONAL ou EMPRESA - tua coluna
        conta_id: authUser.id,
        avaliacao: 5,
        trabalhos: 0,
        arquivos: nomesAnexos, // tua coluna arquivos
      };

      const { data, error } = await supabase.from('tecnicos').insert([novo]).select();
      if (error) {
        alert('Erro Supabase: ' + error.message);
        console.error(error);
      } else {
        alert('✅ PERFIL REAL CRIADO! Agora aparece na lista.');
        setMostrarForm(false);
        setForm({ nome: profile.nome, email: profile.email||'', telefone: profile.telefone||'', whatsapp: profile.telefone||'', pais: 'Moçambique', provincia: 'Maputo Cidade', distrito: '', zona: '', profissao: '', empresa: '', descricao: '', nuit: '' });
        setAnexos([]);
        carregarReais();
      }
    } catch (e: any) {
      alert('Erro: ' + e.message);
    }
    setCarregando(false);
  };

  // V79 - Empresas = tecnicos/empresas + viaturas privadas/carga associadas (sem duplicar, sem exigir loja/categoria)
  const viaturasComoEmpresasV79 = (viaturasEncontrar||[]).map((v:any)=>({ id: 'viatura-'+String(v.id||v.matricula||Math.random()), __viatura: true, nome: String(v.nome_transportador||v.transportador||v.dono_nome||v.empresa||v.nome||'Transportador'), profissao: ramoViaturaV79(v)==='carga' ? 'Carga' : 'Privada / Aluguer', empresa: String(v.nome_transportador||v.transportador||v.empresa||v.dono_nome||''), telefone: String(v.telefone||v.contacto||v.dono_telefone||v.whatsapp||''), whatsapp: String(v.whatsapp||v.telefone||v.contacto||''), email: String(v.email||''), zona: String(v.zona||v.localidade||v.endereco||''), provincia: String(v.provincia||''), distrito: String(v.distrito||''), pais: String(v.pais||'Moçambique'), tipo: 'EMPRESA', descricao: String(v.descricao||((v.marca||'')+' '+(v.modelo||'')+' • '+(v.matricula||''))).trim(), avaliacao: 5, trabalhos: 0, arquivos: [], fotoViatura: v.foto||v.imagem||v.foto_viatura||(Array.isArray(v.fotos)?v.fotos[0]:'')||'', matricula: v.matricula||'', marca: v.marca||'', modelo: v.modelo||'', _orig: v }));
  const listaFiltrada = lista.filter((p:any)=> {
    // Tipo: Profissional / Empresa / Todos
    if(filtroTipo!=='TODOS'){
      const tipo = String(p.tipo||p.tipo_perfil||p.profissao||'').toUpperCase();
      if(filtroTipo==='EMPRESA' && !(tipo.includes('EMPRESA') || String(p.empresa||'').length>0)) return false;
      if(filtroTipo==='PROFISSIONAL' && (tipo.includes('EMPRESA') || String(p.empresa||'').length>0)) return false;
    }
    // Perto de ti: Pais / Provincia / Distrito - tudo real do Supabase
    if(filtroPais && String(p.pais||'').toLowerCase() !== filtroPais.toLowerCase()) return false;
    if(filtroProvincia && String(p.provincia||'').toLowerCase() !== filtroProvincia.toLowerCase()) return false;
    if(filtroDistrito && !String(p.distrito||p.zona||'').toLowerCase().includes(filtroDistrito.toLowerCase())) return false;
    return true;
  });
  const listaEmpresasV79 = (()=>{ const base = [...listaFiltrada]; const b = String(busca||'').toLowerCase().trim(); for(const v of viaturasComoEmpresasV79){ if(base.some((x:any)=> String(x.id)===String(v.id))) continue; if(filtroTipo==='PROFISSIONAL') continue; if(b && !(String(v.nome+' '+v.profissao+' '+v.zona+' '+v.provincia+' '+v.empresa).toLowerCase().includes(b))) continue; if(filtroPais && String(v.pais||'').toLowerCase()!==filtroPais.toLowerCase()) continue; if(filtroProvincia && String(v.provincia||'').toLowerCase()!==filtroProvincia.toLowerCase()) continue; if(filtroDistrito && !String(v.distrito||v.zona||'').toLowerCase().includes(filtroDistrito.toLowerCase())) continue; base.push(v); } return base; })();

  // ===== V70 - FILTROS EM LISTA (select) =====
  const opcoesUnicas = (campoLoja:string, campoProd?:string) => { const s = new Set<string>(); (lojasV60||[]).forEach((l:any)=>{ if(l && l[campoLoja]) s.add(String(l[campoLoja])); }); (todosProdutosV69||[]).forEach((p:any)=>{ if(campoProd && p && p[campoProd]) s.add(String(p[campoProd])); }); return Array.from(s).sort(); };
  const opcoesZona = opcoesUnicas('endereco');
  const opcoesDistrito = opcoesUnicas('distrito');
  const opcoesLocalidade = opcoesUnicas('endereco');
  const opcoesPais = opcoesUnicas('paisOrigem','paisOrigem');
  const opcoesProvincia = ['Maputo Cidade','Maputo','Gaza','Inhambane','Sofala','Manica','Tete','Zambézia','Nampula','Niassa','Cabo Delgado'];

        
  // ===== V72 - DONO: EDITAR + PRE-VISUALIZAR COMO O CLIENTE VAI VER =====
  const [modoDono, setModoDono] = useState<'editar'|'previsualizar'>('previsualizar');
  const [perfilLojaAberto, setPerfilLojaAberto] = useState(false); // V78-CORRIGIDO - perfil da LOJA, nome diferente do perfil do tecnico
  const atualizarProdutoDono = (idx:number, campo:string, valor:any)=>{ if(!minhaLojaV69) return; setLojasV60((prev:any)=>{ const next = prev.map((l:any)=>{ if(String(l.id)!==String(minhaLojaV69.id)) return l; const prods = (l.produtos||[]).map((pr:any, i:number)=> i===idx ? {...pr, [campo]: valor} : pr); return {...l, produtos: prods}; }); try{ localStorage.setItem('wezha_produtos', JSON.stringify(next)); }catch(e){} return next; }); };
  const atualizarLojaDono = (campo:string, valor:any)=>{ if(!minhaLojaV69) return; setLojasV60((prev:any)=>{ const next = prev.map((l:any)=>{ if(String(l.id)!==String(minhaLojaV69.id)) return l; return {...l, [campo]: valor}; }); try{ localStorage.setItem('wezha_produtos', JSON.stringify(next)); }catch(e){} return next; }); };
  const removerProdutoDono = (idx:number)=>{ if(!minhaLojaV69 || !confirm('Remover este produto da tua loja?')) return; setLojasV60((prev:any)=>{ const next = prev.map((l:any)=>{ if(String(l.id)!==String(minhaLojaV69.id)) return l; return {...l, produtos: (l.produtos||[]).filter((_:any, i:number)=> i!==idx)}; }); try{ localStorage.setItem('wezha_produtos', JSON.stringify(next)); }catch(e){} return next; }); };

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-black p-2 sm:p-4 font-sans overflow-x-hidden w-full">
      <style>{`
        .enc-vitrine *{box-sizing:border-box;max-width:100%}
        .enc-filtros{display:grid;grid-template-columns:1fr 1fr;gap:8px}
        .enc-filtros input,.enc-filtros select{min-width:0;width:100%}
        .enc-prod-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
        .enc-prod-card{border:1px solid #ddd;border-radius:12px;padding:10px;background:#fff;min-width:0;overflow:hidden}
        .enc-prod-img{width:100%;aspect-ratio:4/3;background:#f4f4f4;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:zoom-in}
        .enc-prod-img img{width:100%;height:100%;object-fit:contain;display:block}
        .enc-prod-nome{display:block;margin-top:8px;font-weight:800;overflow-wrap:anywhere}
        .enc-emp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
        .enc-emp-img{width:100%;aspect-ratio:4/3;background:#f4f4f4;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:zoom-in}
        .enc-emp-img img{width:100%;height:100%;object-fit:contain;display:block}
        @media (max-width:639px){
          .enc-filtros{grid-template-columns:1fr 1fr;gap:6px}
          .enc-filtros input,.enc-filtros select{padding:9px 10px!important;font-size:12px!important}
          .enc-prod-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}
          .enc-prod-card{padding:8px!important;border-radius:10px}
          .enc-prod-nome{font-size:13px!important;line-height:1.25}
          .enc-prod-meta{font-size:11px!important}
          .enc-prod-preco{font-size:14px!important}
          .enc-prod-btn{height:36px!important;font-size:12px!important;padding:6px 8px!important}
          .enc-prod-nota{font-size:10px!important}
          .enc-emp-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}
        }
        @media (min-width:640px) and (max-width:1023px){ .enc-prod-grid{grid-template-columns:repeat(3,minmax(0,1fr))} }
      `}</style>
      <div className="max-w-6xl mx-auto">
        {/* V60 - Abas ENCONTRAR: Todos / Produtos - NAO altera os botoes de baixo */}
        <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:12}}>
          <button onClick={()=>setAba('todos')} style={{padding:'10px 16px', borderRadius:999, border:'1px solid #ccc', background: aba==='todos'?'#0B3D91':'#fff', color: aba==='todos'?'#fff':'#111', fontWeight:800, cursor:'pointer'}}>👤🏢 Técnicos / Profissionais / Empresas</button>
          <button onClick={()=>{setAba('produtos'); setTelaProdutos('vitrine'); setPassoProdutos(0); }} style={{padding:'10px 16px', borderRadius:999, border:'2px solid #0a7a2f', background: aba==='produtos'?'#0a7a2f':'#eafff0', color: aba==='produtos'?'#fff':'#0a7a2f', fontWeight:800, cursor:'pointer'}}>🛍️ Produtos</button>
        </div>
        {aba!=='produtos' && (<>
        <div className="bg-white rounded-xl shadow-sm border p-3 sm:p-6 mb-4 sm:mb-6 w-full min-w-0">
          {/* CAIXA AZUL REMOVIDA - era a circulada na foto */}
          <div className="flex gap-2 sm:gap-3 mt-4 flex-wrap flex-col sm:flex-row">
            <button onClick={() => { setTipoForm('PROFISSIONAL'); setMostrarForm(true); if(!authUser) requireAuth?.(); }} className="bg-[#0a66c2] text-white px-4 sm:px-5 py-2.5 rounded-full text-[12px] sm:text-[13px] font-bold w-full sm:w-auto text-center">REGISTAR-ME - PROFISSIONAL</button>
            <button onClick={() => { setTipoForm('EMPRESA'); setMostrarForm(true); if(!authUser) requireAuth?.(); }} className="bg-white text-[#0a66c2] border-2 border-[#0a66c2] px-4 sm:px-5 py-2.5 rounded-full text-[12px] sm:text-[13px] font-bold w-full sm:w-auto text-center">CADASTRAR-ME - EMPRESA</button>
            <button onClick={carregarReais} className="bg-gray-100 px-4 py-2.5 rounded-full text-[12px] w-full sm:w-auto sm:ml-auto text-center">🔄 Atualizar</button>
          </div>

          <div style={{background:'#FFF7E6', borderRadius:14, padding:12, marginTop:18, maxWidth:'100%', overflow:'hidden'}}>
            <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center'}}>
              <div style={{flex:'1 1 100%', minWidth:0, maxWidth:'100%'}}>
                <label style={{fontSize:11, fontWeight:800}}>O que precisas? - Estás à procura de...?</label>
                <input value={busca} onChange={e => setBusca(e.target.value)} onKeyDown={e => e.key === 'Enter' && carregarReais()} placeholder="Ex: Serralheiro, Pedreiro, Eletricista..." style={{width:'100%', maxWidth:'100%', boxSizing:'border-box', border:'1px solid #ddd', borderRadius:999, padding:'10px 12px', fontSize:'clamp(11px,3.5vw,13px)', marginTop:4}} />
              </div>
              <div>
                <label style={{fontSize:11, fontWeight:800}}>Mostrar só:</label>
                <div style={{display:'flex', gap:6, marginTop:4}}>
                  {(['TODOS','PROFISSIONAL','EMPRESA'] as const).map((f:any)=> <button key={f} onClick={()=> setFiltroTipo(f)} style={{padding:'8px 14px', borderRadius:999, border:'none', cursor:'pointer', fontWeight:800, fontSize:12, background: filtroTipo===f ? '#0B3D91' : '#fff', color: filtroTipo===f ? 'white' : '#333', boxShadow:'0 1px 3px rgba(0,0,0,.1)'}}>{f==='TODOS' ? 'Todos' : f==='PROFISSIONAL' ? '👤 Profissional' : '🏢 Empresa'}</button>)}
                </div>
              </div>
              <button onClick={carregarReais} style={{background:'black', color:'white', padding:'11px 16px', borderRadius:999, fontWeight:800, fontSize:'clamp(11px,3.5vw,13px)', border:'none', cursor:'pointer', marginTop:12, width:'100%', maxWidth:220}}>PESQUISAR</button>
            </div>
            <div style={{display:'flex', gap:8, flexWrap:'wrap', marginTop:12, alignItems:'end'}}>
              <div style={{flex:1, minWidth:130}}>
                <label style={{fontSize:11, fontWeight:800}}>📍 País - Onde estás?</label>
                <select value={filtroPais} onChange={e=> setFiltroPais(e.target.value)} style={{width:'100%', border:'1px solid #ddd', borderRadius:999, padding:'9px 10px', fontSize:'clamp(11px,3.5vw,12px)', marginTop:4, background:'white'}}>
                  <option value="">Todos os países</option>
                  <option value="Moçambique">Moçambique</option>
                  <option value="África do Sul">África do Sul</option>
                  <option value="Zimbabwe">Zimbabwe</option>
                  <option value="Malawi">Malawi</option>
                  <option value="Tanzânia">Tanzânia</option>
                </select>
              </div>
              <div style={{flex:1, minWidth:150}}>
                <label style={{fontSize:11, fontWeight:800}}>🏠 Província</label>
                <select value={filtroProvincia} onChange={e=> setFiltroProvincia(e.target.value)} style={{width:'100%', border:'1px solid #ddd', borderRadius:999, padding:'9px 10px', fontSize:12, marginTop:4, background:'white'}}>
                  <option value="">Todas as províncias</option>
                  <option value="Maputo Cidade">Maputo Cidade</option>
                  <option value="Maputo Província">Maputo Província</option>
                  <option value="Gaza">Gaza</option>
                  <option value="Inhambane">Inhambane</option>
                  <option value="Sofala">Sofala</option>
                  <option value="Manica">Manica</option>
                  <option value="Tete">Tete</option>
                  <option value="Zambézia">Zambézia</option>
                  <option value="Nampula">Nampula</option>
                  <option value="Niassa">Niassa</option>
                  <option value="Cabo Delgado">Cabo Delgado</option>
                </select>
              </div>
              <div style={{flex:1, minWidth:140}}>
                <label style={{fontSize:11, fontWeight:800}}>📌 Distrito / Zona - Perto de ti!</label>
                <input value={filtroDistrito} onChange={e=> setFiltroDistrito(e.target.value)} placeholder="Ex: Matola, KaMpfumo, etc..." style={{width:'100%', border:'1px solid #ddd', borderRadius:999, padding:'9px 12px', fontSize:12, marginTop:4}} />
              </div>
              <button onClick={()=>{ setFiltroPais(''); setFiltroProvincia(''); setFiltroDistrito(''); }} style={{background:'white', border:'1px solid #ddd', padding:'9px 14px', borderRadius:999, fontSize:11, fontWeight:800, cursor:'pointer'}}>Limpar perto de mim</button>
            </div>
            <div style={{display:'flex', gap:6, flexWrap:'wrap', marginTop:10, alignItems:'center'}}>
              <span style={{fontSize:11, fontWeight:800}}>Tags Populares:</span>
              {['Pedreiro','Carpinteiro','Eletricista','Canalizador','Pintor','Serralheiro','Doméstica','Motorista'].map((tag:any)=> <button key={tag} onClick={()=>{ setBusca(tag); carregarReais(); }} style={{background:'white', border:'1px solid #eee', padding:'4px 10px', borderRadius:999, fontSize:11, cursor:'pointer'}}>{tag}</button>)}
            </div>
          </div>
        </div>

        {carregando ? <div className="text-center py-20">Carregando reais...</div> : listaEmpresasV79.length === 0 ? (
          <div className="bg-white rounded-xl border p-6 sm:p-12 text-center">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="font-bold">Nenhum profissional real</h3>
            <p className="text-[12px] text-gray-500 mt-2">ZERO MOCK confirmado - Clica REGISTAR-ME para criar primeiro perfil real</p>
          </div>
        ) : (
          <div className="enc-emp-grid w-full min-w-0">
            {listaEmpresasV79.map(p => (
              <div key={p.id} className="bg-white rounded-xl border p-3 sm:p-5 hover:shadow-md w-full min-w-0 overflow-hidden">
                {p.__viatura && ((p as any).fotoViatura ? <div className="enc-emp-img" style={{marginBottom:8}} onClick={()=>setViaturaZoom(p)}><img src={(p as any).fotoViatura} alt={p.nome} /></div> : <div className="enc-emp-img" style={{marginBottom:8,fontSize:40}} onClick={()=>setViaturaZoom(p)}>🚐</div>)}
                <div className="flex gap-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-full bg-[#0a66c2] text-white flex items-center justify-center font-bold text-[14px] sm:text-base">{p.nome?.charAt(0)?.toUpperCase()}</div>
                  <div className="flex-1">
                    <h4 className="font-bold text-[13px] sm:text-[14px] break-words leading-tight">{p.nome && p.nome.length>28 ? p.nome.slice(0,28)+'…' : p.nome}</h4>
                    <p className="text-[12px] text-[#0a66c2]">{p.profissao} {p.empresa ? `- ${p.empresa}` : ''}</p>
                    <p className="text-[11px] text-gray-500 truncate" title={`${p.zona} - ${p.provincia}`}>{(p.zona||'').length>20 ? (p.zona||'').slice(0,20)+'... etc' : p.zona} - {p.provincia}</p>
                  </div>
                </div>
                <p className="text-[12px] text-gray-600 mt-3 line-clamp-2 break-words">{p.descricao || 'Sem descrição'}</p>
                <div className="flex items-center gap-2 mt-3 text-[11px] text-gray-500">
                  <span>📧 {p.email}</span>
                  <span>• {p.tipo}</span>
                  <span>• ⭐ {p.avaliacao || 5}</span>
                  {p.arquivos && Array.isArray(p.arquivos) && p.arquivos.length > 0 && <span>• 📎 {p.arquivos.length}</span>}
                </div>
                <div className="flex gap-2 mt-4">
                  <button onClick={() => (p as any).__viatura ? setViaturaZoom(p) : setPerfilAberto(p)} className="flex-1 bg-black text-white py-2 rounded-full text-[12px] font-bold">VER PERFIL</button>
                  <button className="flex-1 border py-2 rounded-full text-[12px]">💬 {p.whatsapp || p.telefone}</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {mostrarForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-auto">
            <div className="bg-white rounded-2xl w-full max-w-2xl my-8">
              <div className="p-6 border-b flex justify-between">
                <div>
                  <h2 className="font-bold">{tipoForm === 'PROFISSIONAL' ? 'REGISTAR-ME - Profissional' : 'CADASTRAR-ME - Empresa'}</h2>
                  <p className="text-[11px] text-gray-500">Cria o teu perfil com o teu telefone - rápido e fácil!</p>
                </div>
                <button onClick={() => setMostrarForm(false)} className="text-2xl px-2">×</button>
              </div>

              <div className="p-3 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 max-h-[75vh] overflow-auto w-full">
                <div className="md:col-span-2">
                  <span style={{display:'inline-block', background: tipoForm==='EMPRESA' ? '#0B3D91' : '#0E7A5A', color:'white', padding:'6px 14px', borderRadius:999, fontSize:12, fontWeight:800}}>{tipoForm==='EMPRESA' ? '🏢 A criar como EMPRESA' : '👤 A criar como PROFISSIONAL'}</span>
                  <span style={{fontSize:11, color:'#666', marginLeft:8}}>Escolheste fora, já ficou travado aqui!</span>
                </div>

                <div><label className="text-[11px] font-bold">Nome *</label><input value={form.nome} readOnly className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1 bg-gray-100" /></div>
                <div><label className="text-[11px] font-bold">Email *</label><input value={form.email} readOnly type="email" className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1 bg-gray-100" /></div>
                <div><label className="text-[11px] font-bold">Telefone *</label><input value={form.telefone} readOnly className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1 bg-gray-100" /></div>
                <div><label className="text-[11px] font-bold">País</label><input value={form.pais} onChange={e=>setForm({...form, pais:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" /></div>
                <div><label className="text-[11px] font-bold">Província</label><input value={form.provincia} onChange={e=>setForm({...form, provincia:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" placeholder="Gaza - Xai-Xai" /></div>
                <div><label className="text-[11px] font-bold">Distrito</label><input value={form.distrito} onChange={e=>setForm({...form, distrito:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" placeholder="KaMpfumo" /></div>
                <div><label className="text-[11px] font-bold">Zona / Bairro</label><input value={form.zona} onChange={e=>setForm({...form, zona:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" placeholder="Xai-Xai" /></div>
                <div><label className="text-[11px] font-bold">Profissão</label><input value={form.profissao} onChange={e=>setForm({...form, profissao:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" placeholder="Pedreiro" /></div>
                <div><label className="text-[11px] font-bold">Empresa (se Empresa)</label><input value={form.empresa} onChange={e=>setForm({...form, empresa:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" placeholder="Nagi Invest" /></div>
                <div><label className="text-[11px] font-bold">NUIT</label><input value={form.nuit} onChange={e=>setForm({...form, nuit:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" /></div>
                <div><label className="text-[11px] font-bold">Anexos Múltiplos</label><input type="file" multiple onChange={e=>setAnexos(Array.from(e.target.files || []))} className="w-full border rounded-lg px-3 py-2.5 text-[11px] mt-1" />{anexos.length>0 && <div className="text-[10px] mt-1">{anexos.length} ficheiros: {anexos.map(f=>f.name).join(', ')}</div>}</div>
                <div className="md:col-span-2"><label className="text-[11px] font-bold">Descrição</label><textarea value={form.descricao} onChange={e=>setForm({...form, descricao:e.target.value})} className="w-full border rounded-lg px-3 py-2.5 text-[13px] mt-1" rows={3} /></div>
              </div>

              <div className="p-6 border-t flex gap-3">
                <button onClick={()=>setMostrarForm(false)} className="flex-1 border py-3 rounded-full text-[13px]">Cancelar</button>
                <button onClick={handleCadastro} disabled={carregando} className="flex-1 bg-[#0a66c2] text-white py-3 rounded-full text-[13px] font-bold">{carregando ? 'A criar...' : 'CRIAR PERFIL'}</button>
              </div>
            </div>
          </div>
        )}

        {perfilAberto && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-auto">
              <div className="p-6 border-b flex justify-between"><h3 className="font-bold">{perfilAberto.nome} - {perfilAberto.tipo}</h3><button onClick={()=>setPerfilAberto(null)} className="text-2xl">×</button></div>
              <div className="p-6 text-[13px] space-y-2">
                <p>{perfilAberto.email ? `Email: ${perfilAberto.email}` : ''}</p>
                <p><b>Telefone:</b> {perfilAberto.telefone} - WhatsApp: {perfilAberto.whatsapp}</p>
                <p><b>Zona:</b> {perfilAberto.zona}, {perfilAberto.distrito}, {perfilAberto.provincia}</p>
                <p><b>Profissão:</b> {perfilAberto.profissao}</p>
                <p><b>Descrição:</b> {perfilAberto.descricao}</p>
                <p><b>NUIT:</b> {perfilAberto.nuit}</p>
                <p><b>Avaliação:</b> ⭐ {perfilAberto.avaliacao} - {perfilAberto.trabalhos} trabalhos</p>
                <div><b>Arquivos ({Array.isArray(perfilAberto.arquivos) ? perfilAberto.arquivos.length : 0}):</b>
                  {perfilAberto.arquivos && Array.isArray(perfilAberto.arquivos) && perfilAberto.arquivos.length >0 ? <ul className="list-disc ml-5 mt-1 text-[12px]">{perfilAberto.arquivos.map((a,i)=><li key={i}>📎 {a}</li>)}</ul> : <p className="text-[11px] text-gray-500">Sem anexos - este perfil foi criado antes dos múltiplos anexos</p>}
                </div>
              </div>
              <div className="p-6 border-t flex gap-2"><button className="flex-1 bg-green-600 text-white py-2.5 rounded-full text-[13px] font-bold">💬 WhatsApp</button><button onClick={()=>setPerfilAberto(null)} className="flex-1 border py-2.5 rounded-full text-[13px]">Fechar</button></div>
            </div>
          </div>
        )}

        </>)}
        
{aba==='produtos' && (
        <div style={{background:'#fff', borderRadius:14, padding:14, border:'1px solid #eee'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:8}}>
            <h3 style={{margin:0}}>🛍️ Produtos</h3>
            <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
              {!minhaLojaV69 ? (<button onClick={()=>{ if(!authUser){ requireAuth?.(); return; } setTelaProdutos('minhaLoja'); setMostrarFormProdutos(true); setPassoProdutos(1); setMsgProdutos(''); }} style={{padding:'10px 14px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>+ Criar Perfil da Minha Loja</button>) : (<button onClick={()=>{ setTelaProdutos('minhaLoja'); setPassoProdutos(0); }} style={{padding:'10px 14px', borderRadius:999, background:'#0a66c2', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>🏪 Minha Loja</button>)}
            </div>
          </div>
          <p style={{color:'#555', fontSize:13}}>Vitrine: só produtos + pesquisa + cestos. Para gerir a tua loja, carrega em 🏪 Minha Loja, ao lado de Produtos.</p>
          {telaProdutos==='minhaLoja' && !minhaLojaV69 && !mostrarFormProdutos && (<div style={{border:'1px dashed #0a66c2', borderRadius:12, padding:14, background:'#eaf2ff'}}><b>🏪 Minha Loja</b><p style={{fontSize:13, margin:'6px 0'}}>Ainda não tens loja. Cria o teu perfil para começares a vender.</p><div style={{display:'flex', gap:8, flexWrap:'wrap'}}><button onClick={()=>{ if(!authUser){ requireAuth?.(); return; } setMostrarFormProdutos(true); setPassoProdutos(1); }} style={{padding:'10px 14px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800}}>+ Criar Perfil da Minha Loja</button><button onClick={()=>{ setTelaProdutos('vitrine'); setPassoProdutos(0); }} style={{padding:'10px 14px', borderRadius:999, background:'#fff', border:'1px solid #ddd', fontWeight:800}}>← Voltar à vitrine</button></div></div>)}
          {msgProdutos && <p style={{background:'#eafff0', padding:10, borderRadius:8}}>{msgProdutos}</p>}
          {!authUser && <p style={{color:'#666'}}>Faz ENTRAR com a tua conta principal para comprares ou registares a tua loja.</p>}

          {/* ===== V80 - CESTO COMPLETO POR LOJA: produto + pagamento + numero do dono + entrega com preco ===== */}
          {Object.keys(cestos).length>0 && (<div style={{border:'2px solid #0a7a2f', borderRadius:12, padding:12, background:'#f6fff8', marginBottom:12}}>
            <b>🧺 Os Teus Cestos — {Object.keys(cestos).length} loja(s) • Total geral: {totalCestosGeral} MT</b><p style={{fontSize:12, color:'#555', margin:'4px 0'}}>Cada cesto paga separado, na sua loja. Não há mistura de pagamentos. Escolhe a forma de pagamento e a forma de entrega em CADA cesto — o total muda logo.</p>
            {Object.keys(cestos).map((chave:string)=>{ const loja = lojasV60.find((l:any)=> String(l.id)===String(chave)); const itens = cestos[chave]||[]; const opc = opcaoCesto(chave); const numeroDono = (loja as any)?.donoTelefone || (loja as any)?.contactoLoja || itens[0]?.donoTelefone || itens[0]?.lojaContacto || ''; const nomeDono = (loja as any)?.donoNome || itens[0]?.donoNome || ''; const formasLoja: string[] = (()=>{ const s = new Set<string>(); itens.forEach((it:any)=> (it.formasPagamento||[]).forEach((f:any)=>{ if(String(f||'').trim()) s.add(String(f)); })); if((loja as any)?.formasPagamentoLoja) (loja as any).formasPagamentoLoja.forEach((f:any)=>{ if(String(f||'').trim()) s.add(String(f)); }); return Array.from(s); })(); return (<div key={chave} style={{border:'1px solid #ddd', borderRadius:10, padding:10, marginTop:8, background:'#fff'}}>
              <div style={{display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:6}}><b>🧺 Cesto — {loja?.nomeLoja||itens[0]?.lojaNome||chave}</b><b>Total: {totalCesto(chave)} MT</b></div>
              {nomeDono ? <p style={{fontSize:12, color:'#555', margin:'4px 0 0'}}>Dono da loja: {nomeDono}</p> : null}
              {(itens||[]).map((it:any, i:number)=>(<div key={i} style={{fontSize:13, display:'flex', justifyContent:'space-between', alignItems:'center', gap:8, borderBottom:'1px solid #f0f0f0', padding:'6px 0'}}><span style={{minWidth:0, overflowWrap:'anywhere'}}>{it.nomeProduto} — {it.unidade} • {Number(it.preco)} MT</span><span style={{display:'flex', alignItems:'center', gap:4, flexShrink:0}}><button type="button" onClick={()=>{ const nc={...cestos}; const arr=[...(nc[chave]||[])]; if(arr[i].qtd>1) arr[i]={...arr[i], qtd: arr[i].qtd-1}; guardarCestos(nc); }} style={{width:26, height:26, borderRadius:999, border:'1px solid #ddd', background:'#fff', cursor:'pointer', fontWeight:800}}>−</button><b>{it.qtd}</b><button type="button" onClick={()=>{ const nc={...cestos}; const arr=[...(nc[chave]||[])]; arr[i]={...arr[i], qtd: arr[i].qtd+1}; guardarCestos(nc); }} style={{width:26, height:26, borderRadius:999, border:'1px solid #ddd', background:'#fff', cursor:'pointer', fontWeight:800}}>+</button><span style={{minWidth:64, textAlign:'right'}}><b>{Number(it.preco)*Number(it.qtd)} MT</b></span><button type="button" onClick={()=>{ const nc={...cestos}; nc[chave]=(nc[chave]||[]).filter((_:any,idx:number)=> idx!==i); if(!nc[chave].length) delete nc[chave]; guardarCestos(nc); }} style={{color:'red', background:'none', border:'none', cursor:'pointer', fontSize:16}}>✕</button></span></div>))}
              <div style={{fontSize:13, marginTop:8, display:'grid', gap:4}}><span>Produtos: <b>{subtotalCesto(chave)} MT</b></span><span>Entrega: <b>{precoEntregaCesto(chave)} MT</b></span><span style={{fontSize:14}}>Total a pagar: <b>{totalCesto(chave)} MT</b></span></div>
              <div style={{marginTop:10, borderTop:'1px solid #eee', paddingTop:10, display:'grid', gap:10}}>
                <div><b style={{fontSize:13}}>💳 Forma de pagamento</b><p style={{fontSize:12, color:'#555', margin:'2px 0 6px'}}>Escolhe como vais pagar. Depois pagas para o número do dono da loja abaixo.</p>{formasLoja.length ? (<div style={{display:'flex', gap:6, flexWrap:'wrap'}}>{formasLoja.map((f:string)=>(<button key={f} type="button" onClick={()=>mudarOpcaoCesto(chave,'formaPagamento',f)} style={{padding:'8px 12px', borderRadius:999, border: opc.formaPagamento===f ? '2px solid #0a7a2f' : '1px solid #ddd', background: opc.formaPagamento===f ? '#eafff0' : '#fff', fontWeight: opc.formaPagamento===f ? 800 : 400, cursor:'pointer'}}>{f}</button>))}</div>) : (<p style={{fontSize:12, color:'#777', margin:0}}>Esta loja ainda não indicou formas de pagamento — combina com o dono pelo número abaixo.</p>)}<div style={{marginTop:8, background:'#fff8d6', borderRadius:8, padding:10}}><b style={{fontSize:13}}>📱 Número do dono da loja — para pagares</b><div style={{fontSize:16, fontWeight:800, overflowWrap:'anywhere'}}>{numeroDono || 'Sem número registado — vê o contacto no produto'}</div><span style={{fontSize:11, color:'#555'}}>Usa este número para M-Pesa / e-Mola / mKesh / transferência, conforme a forma de pagamento que escolheste. Confirma sempre o nome antes de enviares o dinheiro.</span></div></div>
                <div><b style={{fontSize:13}}>🚚 Forma de entrega</b><div style={{display:'flex', gap:6, flexWrap:'wrap', marginTop:6}}><button type="button" onClick={()=>mudarOpcaoCesto(chave,'formaEntrega','levantamento')} style={{padding:'8px 12px', borderRadius:999, border: opc.formaEntrega==='levantamento' ? '2px solid #0a7a2f' : '1px solid #ddd', background: opc.formaEntrega==='levantamento' ? '#eafff0' : '#fff', fontWeight: opc.formaEntrega==='levantamento' ? 800 : 400, cursor:'pointer'}}>🏪 Levantamento na loja — 0 MT</button><button type="button" onClick={()=>mudarOpcaoCesto(chave,'formaEntrega','domicilio')} style={{padding:'8px 12px', borderRadius:999, border: opc.formaEntrega==='domicilio' ? '2px solid #0a7a2f' : '1px solid #ddd', background: opc.formaEntrega==='domicilio' ? '#eafff0' : '#fff', fontWeight: opc.formaEntrega==='domicilio' ? 800 : 400, cursor:'pointer'}}>🚚 Entrega ao domicílio</button></div>{opc.formaEntrega==='domicilio' && (<label style={{display:'block', marginTop:8, fontSize:13, fontWeight:700}}>Preço de entrega (MT)<input type="number" min={0} inputMode="numeric" value={opc.precoEntrega ?? 0} onChange={e=>mudarOpcaoCesto(chave,'precoEntrega', e.target.value===''?0:Number(e.target.value))} placeholder="Ex: 150" style={{display:'block', width:'100%', maxWidth:200, padding:'10px 12px', borderRadius:10, border:'2px solid #0a7a2f', fontSize:15, marginTop:4, boxSizing:'border-box'}} /><span style={{fontSize:11, color:'#555', fontWeight:400}}>Escreve aqui o preço combinado da entrega. O total muda logo: produtos {subtotalCesto(chave)} MT + entrega {precoEntregaCesto(chave)} MT = <b>{totalCesto(chave)} MT</b>.</span></label>)}<p style={{fontSize:12, color:'#555', margin:'6px 0 0'}}>{loja?.localEntrega || itens[0]?.localEntrega ? <>Zona de entrega da loja: {loja?.localEntrega || itens[0]?.localEntrega}</> : null}</p></div>
              </div>
              <div style={{display:'flex', gap:8, marginTop:10, flexWrap:'wrap'}}><button onClick={()=>pagarCestoLoja(chave)} style={{padding:'10px 14px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800}}>💳 Confirmar este cesto — {totalCesto(chave)} MT (só esta loja)</button><button onClick={()=>{ const nc={...cestos}; delete nc[chave]; guardarCestos(nc); const no={...cestoOpcoes}; delete no[String(chave)]; guardarCestoOpcoes(no); }} style={{padding:'10px 14px', borderRadius:999, border:'1px solid #ddd', background:'#fff'}}>Esvaziar este cesto</button></div>
            </div>); })}
          </div>)}


          {/* ===== V69 - PERFIL DA LOJA (dono) ===== */}
          {minhaLojaV69 && telaProdutos==='minhaLoja' && passoProdutos!==3 && passoProdutos!==1 && (<div style={{border:'1px solid #0a66c2', borderRadius:12, padding:10, background:'#eaf2ff', marginBottom:10}}>
            <div style={{display:'flex', gap:6, flexWrap:'wrap'}}>
              <button onClick={()=>{ setMostrarFormProdutos(true); setPassoProdutos(2); }} style={{padding:'9px 12px', borderRadius:999, background:'#f5b81d', color:'#000', border:'none', fontWeight:800, cursor:'pointer'}}>+ Adicionar Produtos</button>
              <button onClick={()=>{ setPassoProdutos(3); }} style={{padding:'9px 12px', borderRadius:999, background:'#fff', border:'1px solid #ddd', fontWeight:800, cursor:'pointer'}}>📦 Encomendas</button>
              <button onClick={()=>setPerfilLojaAberto(!perfilLojaAberto)} style={{padding:'9px 12px', borderRadius:999, background:'#0a66c2', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>👤 Meu Perfil {perfilLojaAberto ? '▴' : '▾'}</button>
              <button onClick={()=>{ setTelaProdutos('vitrine'); setPassoProdutos(0); setMostrarFormProdutos(false); setPerfilLojaAberto(false); }} style={{padding:'9px 12px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>🛍️ Vitrine</button>
            </div>
            {perfilLojaAberto && (<div style={{background:'#fff', border:'1px solid #ddd', borderRadius:10, padding:10, marginTop:8, display:'grid', gap:6}}>
              <b>🏪 O Meu Perfil — {minhaLojaV69.nomeLoja}</b>
              <p style={{fontSize:12, margin:0, color:'#555'}}>{minhaLojaV69.tipoLoja} • {minhaLojaV69.provincia} / {minhaLojaV69.distrito} • {minhaLojaV69.endereco} • Contacto: {minhaLojaV69.contactoLoja}</p>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:6}}><label style={{fontSize:12}}>Nome da loja<input value={minhaLojaV69.nomeLoja} onChange={e=>atualizarLojaDono('nomeLoja', e.target.value)} style={{width:'100%', padding:'6px 8px'}} /></label><label style={{fontSize:12}}>Contacto<input value={minhaLojaV69.contactoLoja} onChange={e=>atualizarLojaDono('contactoLoja', e.target.value)} style={{width:'100%', padding:'6px 8px'}} /></label><label style={{fontSize:12}}>Província<input value={minhaLojaV69.provincia} onChange={e=>atualizarLojaDono('provincia', e.target.value)} style={{width:'100%', padding:'6px 8px'}} /></label><label style={{fontSize:12}}>Distrito<input value={minhaLojaV69.distrito} onChange={e=>atualizarLojaDono('distrito', e.target.value)} style={{width:'100%', padding:'6px 8px'}} /></label></div>
              <label style={{fontSize:12}}>Endereço<input value={minhaLojaV69.endereco} onChange={e=>atualizarLojaDono('endereco', e.target.value)} style={{width:'100%', padding:'6px 8px'}} /></label>
              <button onClick={()=>setPerfilLojaAberto(false)} style={{padding:'8px 10px', borderRadius:8, border:'1px solid #ddd', background:'#fff', fontWeight:700, justifySelf:'start'}}>← Fechar perfil</button>
            </div>)}
            <div style={{marginTop:10}}><b style={{fontSize:13}}>Os teus produtos — edita aqui, sem encher:</b>
              {produtosFiltradosV69.map((pr:any)=>{ const idx = pr.idx; return (<div key={'edit-'+idx} style={{background:'#fff', border:'1px solid #ddd', borderRadius:10, padding:8, marginTop:6, display:'grid', gridTemplateColumns:'1fr 90px 70px auto', gap:6, alignItems:'center'}}><input value={pr.nomeProduto} onChange={e=>atualizarProdutoDono(idx,'nomeProduto',e.target.value)} style={{padding:'6px 8px', fontWeight:700}} /><input value={pr.preco} onChange={e=>atualizarProdutoDono(idx,'preco',e.target.value)} style={{padding:'6px 8px'}} /><input value={pr.stock} onChange={e=>atualizarProdutoDono(idx,'stock',e.target.value)} style={{padding:'6px 8px'}} /><button onClick={()=>removerProdutoDono(idx)} style={{color:'red', background:'none', border:'none', cursor:'pointer'}}>Remover</button></div>); })}
              {produtosFiltradosV69.length===0 && <p style={{fontSize:13, margin:'6px 0 0'}}>Ainda não tens produtos. Carrega em “+ Adicionar Produtos”.</p>}
            </div>
          </div>)}
          
          {/* ===== V69 - VITRINE + PESQUISA ===== */}
          {passoProdutos===0 && telaProdutos==='vitrine' && (<div style={{display:'grid', gap:12}}>
            <div className="enc-filtros">
              <input value={filtroProdTexto} onChange={e=>setFiltroProdTexto(e.target.value)} placeholder="🔍 Pesquisar produto… ex: Arroz, Cimento" style={{padding:'12px 14px', borderRadius:999, border:'2px solid #0a7a2f', fontSize:14}} />
              <select value={filtroProdZona} onChange={e=>setFiltroProdZona (e.target.value)} style={{padding:'12px 14px', borderRadius:999, border:'1px solid #ddd', fontSize:14}}><option value="">Zona… — selecionar</option>{opcoesZona.map((o:string)=>(<option key={o} value={o}>{o}</option>))}</select>
              <select value={filtroProdProvincia} onChange={e=>setFiltroProdProvincia (e.target.value)} style={{padding:'12px 14px', borderRadius:999, border:'1px solid #ddd', fontSize:14}}><option value="">Província… — selecionar</option>{opcoesProvincia.map((o:string)=>(<option key={o} value={o}>{o}</option>))}</select>
              <select value={filtroProdDistrito} onChange={e=>setFiltroProdDistrito (e.target.value)} style={{padding:'12px 14px', borderRadius:999, border:'1px solid #ddd', fontSize:14}}><option value="">Distrito… — selecionar</option>{opcoesDistrito.map((o:string)=>(<option key={o} value={o}>{o}</option>))}</select>
              <select value={filtroProdLocalidade} onChange={e=>setFiltroProdLocalidade (e.target.value)} style={{padding:'12px 14px', borderRadius:999, border:'1px solid #ddd', fontSize:14}}><option value="">Localidade… — selecionar</option>{opcoesLocalidade.map((o:string)=>(<option key={o} value={o}>{o}</option>))}</select>
              <select value={filtroProdPais} onChange={e=>setFiltroProdPais (e.target.value)} style={{padding:'12px 14px', borderRadius:999, border:'1px solid #ddd', fontSize:14}}><option value="">País de origem… — selecionar</option>{opcoesPais.map((o:string)=>(<option key={o} value={o}>{o}</option>))}</select>
            </div>
            <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}><button onClick={()=>{ lerProdutosVender(); try{ carregarReaisV62(); }catch(e){} }} style={{padding:'9px 14px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>🔄 Atualizar produtos do Vender</button><span style={{fontSize:12, color:'#555'}}>Se associaste agora no Vender, carrega aqui.</span></div>
            <p style={{fontSize:13, color:'#555', margin:0}}>{minhaLojaV69 ? <>A mostrar {produtosFiltradosV69.length} produto(s) de todas as lojas, {produtosVender.length} associado(s) do Vender. Cada cartão diz a loja — o cesto é por loja.</> : <>A mostrar {produtosFiltradosV69.length} produto(s), {produtosVender.length} associado(s) do Vender. Cada cartão diz a loja — o cesto é por loja.</>}</p>
            {produtosFiltradosV69.length===0 && <p style={{color:'#666'}}>{minhaLojaV69 ? 'Ainda não há produtos na tua loja com estes filtros. Usa “+ Adicionar Produtos” para pôr os teus.' : 'Ainda não há produtos com estes filtros. Se és dono de loja, regista a tua loja e adiciona produtos.'}</p>}
            <div className="enc-prod-grid">
              {produtosFiltradosV69.map((p:any, i:number)=>{ const tiers = precoDoProduto(p); return (<div key={p.lojaId+'-'+i} className="enc-prod-card">
                {((p.fotos && p.fotos[0]) || p.foto) ? <div className="enc-prod-img" onClick={()=>setProdutoZoom(p)}><img src={(p.fotos && p.fotos[0]) || p.foto} alt={p.nomeProduto} /></div> : <div className="enc-prod-img" style={{fontSize:40}} onClick={()=>setProdutoZoom(p)}>🛍️</div>}
                <b className="enc-prod-nome">{p.nomeProduto}</b>{p.origem==='vender' && <span style={{fontSize:10, background:'#eafff0', border:'1px solid #0a7a2f', color:'#0a7a2f', padding:'2px 8px', borderRadius:999, fontWeight:800}}>🔗 Do Vender — Associado a Encontrar</span>}<span style={{fontSize:12, color:'#555', display:'block'}}>🏪 {p.lojaNome} • {p.lojaProvincia} / {p.lojaDistrito} • Origem: {p.paisOrigem||'Moçambique'}</span>{p.localEntrega ? <span style={{fontSize:12, display:'block', marginTop:4}}>🚚 Entrega: {p.localEntrega}</span> : null}{p.formasPagamento && p.formasPagamento.length ? <span style={{fontSize:12, display:'block'}}>💳 Pagamento: {p.formasPagamento.join(' • ')}</span> : null}
                <div className="enc-prod-preco" style={{fontSize:13, marginTop:6}}>{tiers.map((t:any, ti:number)=>(<div key={ti}><b>{t.preco} MT</b> / {t.unidade}</div>))}</div>
                <span className="enc-prod-meta" style={{fontSize:12, overflowWrap:'anywhere', display:'block'}}>Stock: {p.stock} • Contacto do produto: {p.contactoProduto||p.lojaContacto}</span>
                <div style={{display:'flex', gap:6, marginTop:8}}><button className="enc-prod-btn" onClick={(e)=>{ e.stopPropagation(); adicionarAoCesto(p, tiers[0], 1); }} style={{flex:1, padding:'10px 8px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800}}>🧺 + Cesto desta loja</button></div>
                <p className="enc-prod-nota" style={{fontSize:11, color:'#777', margin:'6px 0 0', overflowWrap:'anywhere'}}>Pagamento separado por loja — este produto não mistura com outras lojas.</p>
              </div>); })}
            </div>
          </div>)}

          {/* ===== V69 - ENCOMENDAS (igual a antes, tela 3) ===== */}
          {passoProdutos===3 && telaProdutos==='minhaLoja' && (<div style={{border:'1px solid #ddd', borderRadius:12, padding:12, background:'#fff'}}>
            <h3 style={{margin:'0 0 8px'}}>📦 Encomendas — {minhaLojaV69 ? 'da Minha Loja' : 'Painel'}</h3>
            <div style={{display:'flex', gap:8, flexWrap:'wrap', margin:'0 0 10px'}}><button onClick={()=>{ setTelaProdutos('minhaLoja'); setPassoProdutos(0); }} style={{padding:'10px 14px', borderRadius:999, background:'#fff', border:'1px solid #0a66c2', color:'#0a66c2', fontWeight:800, cursor:'pointer'}}>← Voltar à Minha Loja</button><button onClick={()=>{ setTelaProdutos('vitrine'); setPassoProdutos(0); }} style={{padding:'10px 14px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>🛍️ Voltar à vitrine</button></div>
            <p style={{fontSize:13, color:'#555', margin:'0 0 12px'}}>Entrega ao domicílio = +10 MT por km. Levantamento = 0 MT.</p>
            <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:12}}><span style={{background:'#e8f8ee', padding:'8px 12px', borderRadius:8}}><b>Vendas pagas:</b> {totalPagoV61} MT</span><span style={{background:'#fff8d6', padding:'8px 12px', borderRadius:8}}><b>A receber:</b> {totalReceberV61} MT</span><span style={{background:'#f0f0f0', padding:'8px 12px', borderRadius:8}}><b>Total:</b> {encomendasV61.length}</span></div>
            <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:12}}>{(['Todas','Paga','NaoPaga','Reserva'] as const).map((f:any)=>(<button key={f} type="button" onClick={()=>setFiltroEncomenda(f)} style={{padding:'8px 12px', borderRadius:20, border:'1px solid #ddd', background: filtroEncomenda===f?'#0a7a2f':'#fff', color: filtroEncomenda===f?'#fff':'#000', fontWeight:700}}>{f==='Todas'?'Todas':f==='Paga'?'Pagas':f==='NaoPaga'?'Não Pagas':'Reservas'}</button>))}</div>
            {encomendasFiltradasV61.length===0 && <p style={{fontSize:13}}>Ainda não há encomendas neste filtro.</p>}
            {encomendasFiltradasV61.map((e:any)=>(<div key={e.id} style={{border:'1px solid #eee', borderRadius:10, padding:12, marginBottom:10, background: e.status==='Paga'?'#f6fff8':'#fff'}}><b>{e.clienteNome}</b> • {e.clienteTelefone} • Loja: {e.lojaNome}<br /><span style={{fontSize:13}}>{e.produtoNome} × {e.quantidade} • Preço base: {e.precoUnitario*e.quantidade} MT</span><br /><label style={{fontSize:13}}>Entrega: <select value={e.tipoEntrega} onChange={e2=>recalcularEncomendaV61(e.id,'tipoEntrega',e2.target.value)} style={{padding:6, borderRadius:6}}><option value="levantamento">Levantamento na loja — taxa 0 MT</option><option value="domicilio">Entrega ao domicílio — +10 MT por km</option></select></label>{e.tipoEntrega==='domicilio' && (<label style={{fontSize:13, marginLeft:8}}>Km: <input type="number" min={0} value={e.distanciaKm} onChange={e2=>recalcularEncomendaV61(e.id,'distanciaKm', Number(e2.target.value))} style={{width:70, padding:6, borderRadius:6}} /> • Taxa: {e.taxaEntrega} MT</label>)}<div style={{marginTop:6}}><b>Total: {e.total} MT</b> • <span style={{background: e.status==='Paga'?'#d4edda':e.status==='Reserva'?'#fff3cd':'#f8d7da', padding:'2px 8px', borderRadius:12, fontSize:12}}>{e.status==='Paga'?'Paga':e.status==='Reserva'?'Reserva / Não Paga':'Não Paga'}</span> <button type="button" onClick={()=>marcarPagaV61(e.id)} style={{marginLeft:8, padding:'6px 10px', borderRadius:8, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:700}}>{e.status==='Paga'?'Marcar como Não Paga':'Marcar como Paga'}</button></div></div>))}
          </div>)}

          {/* ===== V69 - FORM LOJA (igual VENDER + acrescimos) / FORM PRODUTOS ===== */}
          {mostrarFormProdutos && telaProdutos==='minhaLoja' && (passoProdutos===1 || passoProdutos===2) && (<form onSubmit={guardarLojaProdutos} style={{border:'1px solid #e5e5e5', borderRadius:14, padding:12, background:'#fff', marginTop:12, display:'grid', gap:10}}>
            {passoProdutos===1 && (<><h3 style={{margin:0, fontSize:15}}>1 — Criar / Registar Minha Loja — mesmo formulário do VENDER + acrescimos</h3><p style={{margin:0, fontSize:13, color:'#555'}}>Nome, telefone e email já vêm da tua conta principal — só falta o resto da loja.</p>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label>Nome da Loja *<input value={formLoja.nomeLoja} onChange={e=>setFormLoja({...formLoja, nomeLoja:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: Loja do Aderito" /></label>
              <label>Tipo de Loja<select value={formLoja.tipoLoja} onChange={e=>setFormLoja({...formLoja, tipoLoja:e.target.value as any})} style={{width:'100%', padding:'7px 8px', fontSize:13}}><option value="online">Loja Online</option><option value="virtual">Loja Virtual</option><option value="fisica">Loja Física</option></select></label>
              <label>Província<input value={formLoja.provincia} onChange={e=>setFormLoja({...formLoja, provincia:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Distrito<input value={formLoja.distrito} onChange={e=>setFormLoja({...formLoja, distrito:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Endereço / Zona / Localidade<input value={formLoja.endereco} onChange={e=>setFormLoja({...formLoja, endereco:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: Xai-Xai, Patrice Lumumba" /></label>
              <label>Local de Entrega<input value={(formLoja as any).localEntregaLoja||''} onChange={e=>setFormLoja({...formLoja, localEntregaLoja:e.target.value} as any)} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: Entrego em Xai-Xai e Maputo" /></label>
              <label>Contacto Geral da Loja<input value={formLoja.contactoLoja} onChange={e=>setFormLoja({...formLoja, contactoLoja:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Email da Loja<input value={formLoja.emailLoja} onChange={e=>setFormLoja({...formLoja, emailLoja:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
            </div>
            <div><b>Formas de Pagamento da Loja</b><br />{FORMAS_V60.map((f:string)=>(<label key={f} style={{marginRight:10}}><input type="checkbox" checked={((formLoja as any).formasPagamentoLoja||[]).includes(f)} onChange={()=>setFormLoja({...formLoja, formasPagamentoLoja: toggleV60((formLoja as any).formasPagamentoLoja||[], f)} as any)} /> {f}</label>))}</div>
            <div style={{background:'#fff8d6', padding:12, borderRadius:10}}><b>Queres associar-te a qual módulo?</b><br /><span style={{fontSize:13, color:'#555'}}>Mesma conta, sem criar outra.</span><br /><label style={{display:'block', marginTop:8}}><input type="checkbox" checked={formLoja.associar.includes('VENDER')} onChange={()=>setFormLoja({...formLoja, associar: toggleV60(formLoja.associar,'VENDER')})} /> Associar ao <b>VENDER</b></label><label style={{display:'block'}}><input type="checkbox" checked={formLoja.associar.includes('VIAJAR')} onChange={()=>setFormLoja({...formLoja, associar: toggleV60(formLoja.associar,'VIAJAR')})} /> Associar ao <b>VIAJAR / Transportador</b></label></div>
            </>)}
            {passoProdutos===2 && (<><h4 style={{margin:0, fontSize:16}}>Adicionar Produto</h4><p style={{margin:0, fontSize:12, color:'#555'}}>Preenche os dados abaixo. Depois de carregares em Guardar Produto, o produto aparece logo na tela de Produtos.</p>
            {produtosForm.map((p:any,i:number)=>(<div key={i} style={{border:'1px solid #e5e5e5', borderRadius:12, padding:10, display:'grid', gap:8, background:'#fff'}}>
              <div style={{display:'flex', justifyContent:'space-between'}}><b>Produto {i+1}</b>{produtosForm.length>1 && <button type="button" onClick={()=>setProdutosForm((ps:any)=>ps.filter((_:any,idx:number)=>idx!==i))} style={{color:'red', background:'none', border:'none'}}>Remover</button>}</div>
              <label>Nome do Produto *<input value={p.nomeProduto} onChange={e=>updProdutoV60(i,'nomeProduto',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: Arroz 25kg" /></label>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}><label>Marca<input value={p.marca} onChange={e=>updProdutoV60(i,'marca',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label><label>Modelo<input value={p.modelo} onChange={e=>updProdutoV60(i,'modelo',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label></div>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}><label style={{fontSize:12, fontWeight:700}}>País de Origem<span style={{position:'relative', display:'block'}}><input value={(p as any).paisOrigem===undefined ? 'Moçambique' : (p as any).paisOrigem} onChange={e=>updProdutoV60(i,'paisOrigem' as any,e.target.value)} onFocus={e=>{ if((p as any).paisOrigem===undefined) updProdutoV60(i,'paisOrigem' as any,'Moçambique'); }} style={{width:'100%', padding:'8px 28px 8px 8px', fontSize:13, boxSizing:'border-box'}} placeholder="Escreve outro país" />{((p as any).paisOrigem||'') && (<button type="button" onClick={()=>updProdutoV60(i,'paisOrigem' as any,'')} title="Apagar e escrever outro país" style={{position:'absolute', right:6, top:'50%', transform:'translateY(-50%)', border:'none', background:'#eee', borderRadius:999, width:20, height:20, cursor:'pointer', fontSize:12}}>✕</button>)}</span><span style={{fontSize:11, color:'#555', fontWeight:400}}>Carrega no ✕ para apagar tudo e escrever outro país.</span></label><label style={{fontSize:12, fontWeight:700}}>Stock deste produto *<input value={p.stock} onChange={e=>updProdutoV60(i,'stock',e.target.value)} style={{width:'100%', padding:'8px', fontSize:13, boxSizing:'border-box'}} placeholder="Ex: 20" /></label></div>
              <div><b>Preços diferenciados — como o valor por km no VIAJAR</b>{precosNovoProduto.map((t:any, ti:number)=>(<div key={ti} style={{display:'flex', gap:6, marginTop:4}}><select value={t.unidade} onChange={e=>{ const n=[...precosNovoProduto]; n[ti].unidade=e.target.value; setPrecosNovoProduto(n); updProdutoV60(i,'preco', n[0]?.preco||p.preco); }} style={{padding:'7px 8px'}}><option>Unidade</option><option>Caixa</option><option>Kg</option><option>Saco</option><option>Pacote</option><option>Litro</option><option>Par</option></select><input value={t.preco} onChange={e=>{ const n=[...precosNovoProduto]; n[ti].preco=e.target.value; setPrecosNovoProduto(n); if(ti===0) updProdutoV60(i,'preco',e.target.value); }} placeholder="Preço MT" style={{flex:1, padding:'7px 8px'}} />{precosNovoProduto.length>1 && <button type="button" onClick={()=>setPrecosNovoProduto(precosNovoProduto.filter((_:any, x:number)=>x!==ti))}>✕</button>}</div>))}<button type="button" onClick={()=>setPrecosNovoProduto([...precosNovoProduto, { unidade:'Caixa', preco:'' }])} style={{marginTop:6, padding:'8px 10px', borderRadius:8}}>+ Outro preço (Caixa / Kg / etc.)</button></div>
              <label>Contacto deste produto *<input value={p.contactoProduto} onChange={e=>updProdutoV60(i,'contactoProduto',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <div><b>Formas de Pagamento deste produto</b><br />{FORMAS_V60.map((f:string)=>(<label key={f} style={{marginRight:10}}><input type="checkbox" checked={p.formasPagamento.includes(f)} onChange={()=>updProdutoV60(i,'formasPagamento',toggleV60(p.formasPagamento,f))} /> {f}</label>))}</div>
              <label>Local / Entrega deste produto<input value={p.localEntrega} onChange={e=>updProdutoV60(i,'localEntrega',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Descrição<textarea value={p.descricao} onChange={e=>updProdutoV60(i,'descricao',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} rows={2} /></label>
              <div><b style={{fontSize:13}}>Fotos do produto — máx. 4</b><p style={{fontSize:11, color:'#555', margin:'2px 0 6px'}}>Primeiro tira foto ou escolhe da galeria. O link é só opcional.</p><div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8}}>{[0,1,2,3].map((fi:number)=>{ const f = fotosNovoProduto[fi]||''; const isData = String(f).startsWith('data:image'); return (<div key={fi} style={{border:'1px dashed #bbb', borderRadius:10, padding:8, textAlign:'center', background:'#fff'}}>{isData ? <img src={f} alt={'Foto '+(fi+1)} style={{width:'100%', height:80, objectFit:'cover', borderRadius:8}} /> : <div style={{fontSize:28}}>📷</div>}<label style={{display:'block', marginTop:6, padding:'8px', borderRadius:999, background:'#0a7a2f', color:'#fff', fontSize:12, fontWeight:800, cursor:'pointer'}}>📷 Câmara / Galeria<input type="file" accept="image/*" capture="environment" style={{display:'none'}} onChange={e=>{ const file = e.target.files?.[0]; if(!file) return; const reader = new FileReader(); reader.onload = ()=>{ const url = String(reader.result||''); const n=[...fotosNovoProduto]; while(n.length<=fi) n.push(''); n[fi]=url; setFotosNovoProduto(n); const fotos = n.filter(Boolean); updProdutoV60(i,'fotos' as any, fotos); updProdutoV60(i,'foto', fotos[0]||''); }; reader.readAsDataURL(file); e.target.value=''; }} /></label><input value={isData ? '' : f} onChange={e=>{ const n=[...fotosNovoProduto]; while(n.length<=fi) n.push(''); n[fi]=e.target.value; setFotosNovoProduto(n); const fotos = n.filter(Boolean); updProdutoV60(i,'fotos' as any, fotos); updProdutoV60(i,'foto', fotos[0]||''); }} placeholder={'Foto '+(fi+1)+' por link (opcional)'} style={{width:'100%', padding:'6px 8px', fontSize:12, marginTop:6, boxSizing:'border-box'}} />{f && (<button type="button" onClick={()=>{ const n=[...fotosNovoProduto]; n[fi]=''; setFotosNovoProduto(n); const fotos = n.filter(Boolean); updProdutoV60(i,'fotos' as any, fotos); updProdutoV60(i,'foto', fotos[0]||''); }} style={{marginTop:4, border:'none', background:'none', color:'red', cursor:'pointer', fontSize:12}}>Remover foto {fi+1}</button>)}</div>); })}</div></div>
            </div>))}
            <button type="button" onClick={()=>setProdutosForm((ps:any)=>[...ps, produtoVazioV60(formLoja.contactoLoja||profile?.telefone||'')])} style={{padding:10, borderRadius:8, border:'1px dashed #0a7a2f', background:'#fff', fontWeight:700}}>+ Adicionar outro produto a esta loja</button>
            </>)}
            <div style={{display:'flex', gap:8, flexWrap:'wrap'}}><button type="button" onClick={()=>{ setMostrarFormProdutos(false); setPassoProdutos(minhaLojaV69?0:0); setTelaProdutos(minhaLojaV69?'minhaLoja':'vitrine'); }} style={{padding:'12px 16px', borderRadius:8, border:'1px solid #0a66c2', background:'#fff', color:'#0a66c2', fontWeight:800}}>← Voltar</button><button type="submit" style={{flex:1, padding:'14px 16px', background:'#0a7a2f', color:'#fff', border:'none', borderRadius:999, fontWeight:800, fontSize:15, cursor:'pointer'}}>{passoProdutos===1 ? 'Guardar Loja e Ir para Produtos →' : '✅ Guardar Produto'}</button><button type="button" onClick={()=>setMostrarFormProdutos(false)} style={{padding:'12px 16px', borderRadius:8}}>Cancelar</button></div>
          </form>)}
        </div>)}
        {/* ===== V79 - ZOOM do produto / da viatura: clicar na foto amplia, sem cortes ===== */}
        {produtoZoom && (<div onClick={()=>setProdutoZoom(null)} style={{position:'fixed', inset:0, background:'rgba(0,0,0,.85)', zIndex:9999, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:12}}><button onClick={()=>setProdutoZoom(null)} style={{alignSelf:'flex-end', background:'#fff', border:'none', borderRadius:999, width:40, height:40, fontSize:22, fontWeight:800, cursor:'pointer'}}>×</button><img src={(produtoZoom.fotos && produtoZoom.fotos[0]) || produtoZoom.foto} alt={produtoZoom.nomeProduto} style={{maxWidth:'100%', maxHeight:'70vh', objectFit:'contain', borderRadius:10, background:'#fff'}} /><div style={{background:'#fff', borderRadius:10, padding:12, marginTop:10, width:'100%', maxWidth:520, textAlign:'center'}}><b style={{overflowWrap:'anywhere'}}>{produtoZoom.nomeProduto}</b><div>{produtoZoom.preco} MT • Stock: {produtoZoom.stock} • {produtoZoom.lojaNome}</div><button onClick={(e)=>{ e.stopPropagation(); const tiers = precoDoProduto(produtoZoom); adicionarAoCesto(produtoZoom, tiers[0], 1); setProdutoZoom(null); }} style={{marginTop:8, padding:'10px 16px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>🧺 + Cesto desta loja</button></div></div>)}
        {viaturaZoom && (<div onClick={()=>setViaturaZoom(null)} style={{position:'fixed', inset:0, background:'rgba(0,0,0,.85)', zIndex:9999, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:12}}><button onClick={()=>setViaturaZoom(null)} style={{alignSelf:'flex-end', background:'#fff', border:'none', borderRadius:999, width:40, height:40, fontSize:22, fontWeight:800, cursor:'pointer'}}>×</button>{(viaturaZoom as any).fotoViatura ? <img src={(viaturaZoom as any).fotoViatura} alt={viaturaZoom.nome} style={{maxWidth:'100%', maxHeight:'70vh', objectFit:'contain', borderRadius:10, background:'#fff'}} /> : <div style={{fontSize:80}}>🚐</div>}<div style={{background:'#fff', borderRadius:10, padding:12, marginTop:10, width:'100%', maxWidth:520, textAlign:'center'}}><b>{viaturaZoom.nome}</b><div>{viaturaZoom.profissao} • {viaturaZoom.marca} {viaturaZoom.modelo} • {viaturaZoom.matricula}</div><div>{viaturaZoom.provincia} • {viaturaZoom.zona} • {viaturaZoom.telefone}</div></div></div>)}
      </div>
    </div>
  );
}