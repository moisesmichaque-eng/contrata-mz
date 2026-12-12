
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


// ===== V64 - CADA TELA SOZINHA IGUAL AO PROTOTIPO | V62 mantida =====
// ===== V62 - SEM MOCKS, SÓ SUPABASE | V61 mantida =====
// ===== V61 - 3 TELAS IGUAL AO PROTOTIPO APROVADO | V60 mantido + Encomendas com +10 MT/km =====
// ===== V60 ADICAO - PRODUTOS (sem apagar nada do original) =====
type ProdutoItemV60 = { nomeProduto: string; marca: string; modelo: string; preco: string; stock: string; contactoProduto: string; formasPagamento: string[]; localEntrega: string; descricao: string; foto: string; };
type LojaV60 = { id: string; nomeLoja: string; tipoLoja: 'online'|'virtual'|'fisica'; endereco: string; provincia: string; distrito: string; contactoLoja: string; emailLoja: string; produtos: ProdutoItemV60[]; associar: string[]; donoNome: string; donoTelefone: string; criadoEm: string; };
type EncomendaV61 = { id: string; lojaId: string; lojaNome: string; clienteNome: string; clienteTelefone: string; produtoNome: string; quantidade: number; precoUnitario: number; tipoEntrega: 'levantamento'|'domicilio'; distanciaKm: number; taxaEntrega: number; total: number; status: 'Paga'|'NaoPaga'|'Reserva'; data: string; };
const FORMAS_V60 = ['M-Pesa','e-Mola','mKesh','Dinheiro','Transferência','Cartão'];
const produtoVazioV60 = (c: string): ProdutoItemV60 => ({ nomeProduto:'', marca:'', modelo:'', preco:'', stock:'', contactoProduto:c, formasPagamento:[], localEntrega:'', descricao:'', foto:'' });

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
  const [lojasV60, setLojasV60] = useState<LojaV60[]>(()=>{ try{ return JSON.parse(localStorage.getItem('wezha_produtos')||'[]'); }catch(e){ return []; } });
  const [mostrarFormProdutos, setMostrarFormProdutos] = useState(false);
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
  const carregarViaturasEncontrar = async () => {
    try{
      const { data } = await supabase.from('viagens_viaturas').select('*').eq('mostrar_encontrar', true).order('created_at', { ascending: false });
      setViaturasEncontrar((data||[]).filter((v:any)=> String(v.status||v.estado||'').toUpperCase().indexOf('APROV')!==-1));
    }catch(e){ setViaturasEncontrar([]); }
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
            lj.produtos = prodsDB.filter((pr:any)=> pr.loja_id===lj.id || (pr.nome_loja && pr.nome_loja===lj.nomeLoja)).map((pr:any)=>({ nomeProduto: pr.nome_produto, marca: pr.marca||'', modelo: pr.modelo||'', preco: String(pr.preco||''), stock: String(pr.stock||''), contactoProduto: pr.contacto_produto||'', formasPagamento: pr.formas_pagamento ? String(pr.formas_pagamento).split(',').map((s:string)=>s.trim()).filter(Boolean) : [], localEntrega: pr.local_entrega||'', descricao: pr.descricao||'', foto: pr.foto||'' }));
          }
          // V67: Produtos órfãos (sem loja_id) - não esconder, juntar à loja com mesmo nome ou criar cartão
          const orfaosV67 = prodsDB.filter((pr:any)=> !pr.loja_id && !lojasMapeadas.some((lj:any)=> lj.nomeLoja===pr.nome_loja));
          if(orfaosV67.length){
            lojasMapeadas.push({ id: 'orfaos', nomeLoja: 'Produtos publicados', tipoLoja: 'online', endereco:'', provincia:'', distrito:'', contactoLoja:'', emailLoja:'', produtos: orfaosV67.map((pr:any)=>({ nomeProduto: pr.nome_produto, marca: pr.marca||'', modelo: pr.modelo||'', preco: String(pr.preco||''), stock: String(pr.stock||''), contactoProduto: pr.contacto_produto||'', formasPagamento: pr.formas_pagamento ? String(pr.formas_pagamento).split(',').map((s:string)=>s.trim()).filter(Boolean) : [], localEntrega: pr.local_entrega||'', descricao: pr.descricao||'', foto: pr.foto||'' })), associar: [], donoNome:'', donoTelefone:'', criadoEm: new Date().toISOString() });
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
        await supabase.from('produtos_loja').insert([{
          loja_id: lojaId, nome_loja: formLoja.nomeLoja, tipo_loja: formLoja.tipoLoja, endereco: formLoja.endereco, provincia: formLoja.provincia, distrito: formLoja.distrito, contacto_loja: formLoja.contactoLoja||donoTelV60,
          nome_produto: p.nomeProduto, marca: p.marca, modelo: p.modelo, preco: Number(p.preco||0), stock: Number(p.stock||0), contacto_produto: p.contactoProduto, formas_pagamento: p.formasPagamento.join(', '), local_entrega: p.localEntrega, descricao: p.descricao, dono_nome: donoNomeV60, dono_telefone: donoTelV60
        }]);
      }
      const nova: LojaV60 = { id: lojaId, nomeLoja: formLoja.nomeLoja, tipoLoja: formLoja.tipoLoja, endereco: formLoja.endereco, provincia: formLoja.provincia, distrito: formLoja.distrito, contactoLoja: formLoja.contactoLoja||donoTelV60, emailLoja: formLoja.emailLoja||(profile as any)?.email||'', produtos: produtosForm, associar: formLoja.associar, donoNome: donoNomeV60, donoTelefone: donoTelV60, criadoEm: new Date().toISOString() };
      setLojasV60((prev:any)=> [nova, ...prev]);
      setMsgProdutos(formLoja.associar.length ? 'Loja + '+produtosForm.length+' produto(s) guardados no Supabase! Pedido para associar a '+formLoja.associar.join(' + ')+' submetido.' : 'Loja + '+produtosForm.length+' produto(s) guardados no Supabase! Agora estás na Tela 2.');
      setPassoProdutos(2); setMostrarFormProdutos(true); setPassoProdutos(1);
      setProdutosForm([produtoVazioV60(formLoja.contactoLoja||donoTelV60)]);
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

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-black p-2 sm:p-4 font-sans overflow-x-hidden w-full">
      <div className="max-w-6xl mx-auto">
        {/* V60 - Abas ENCONTRAR: Todos / Produtos - NAO altera os botoes de baixo */}
        <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:12}}>
          <button onClick={()=>setAba('todos')} style={{padding:'10px 16px', borderRadius:999, border:'1px solid #ccc', background: aba==='todos'?'#0B3D91':'#fff', color: aba==='todos'?'#fff':'#111', fontWeight:800, cursor:'pointer'}}>👤🏢 Técnicos / Profissionais / Empresas</button>
          <button onClick={()=>setAba('produtos')} style={{padding:'10px 16px', borderRadius:999, border:'2px solid #0a7a2f', background: aba==='produtos'?'#0a7a2f':'#eafff0', color: aba==='produtos'?'#fff':'#0a7a2f', fontWeight:800, cursor:'pointer'}}>🛍️ Produtos</button>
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

        {carregando ? <div className="text-center py-20">Carregando reais...</div> : listaFiltrada.length === 0 ? (
          <div className="bg-white rounded-xl border p-6 sm:p-12 text-center">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="font-bold">Nenhum profissional real</h3>
            <p className="text-[12px] text-gray-500 mt-2">ZERO MOCK confirmado - Clica REGISTAR-ME para criar primeiro perfil real</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 w-full min-w-0">
            {listaFiltrada.map(p => (
              <div key={p.id} className="bg-white rounded-xl border p-3 sm:p-5 hover:shadow-md w-full min-w-0 overflow-hidden">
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
                  <button onClick={() => setPerfilAberto(p)} className="flex-1 bg-black text-white py-2 rounded-full text-[12px] font-bold">VER PERFIL</button>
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
            <button onClick={()=>{ if(!authUser){ requireAuth?.(); return; } setMostrarFormProdutos(true); setPassoProdutos(1); setMsgProdutos(''); }} style={{padding:'10px 14px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, cursor:'pointer'}}>+ Registar a minha loja / produto</button>
          </div>
          <p style={{color:'#555', fontSize:13}}>Conta principal: <b>{profile?.nome||''}</b> • <b>{profile?.telefone||''}</b> — ja transportados.</p>
          {msgProdutos && <p style={{background:'#eafff0', padding:10, borderRadius:8}}>{msgProdutos}</p>}
          {!authUser && <p style={{color:'#666'}}>Faz ENTRAR com a tua conta principal para registares a tua loja.</p>}
          {passoProdutos===2 && lojasV60.length===0 && <p style={{color:'#666'}}>Ainda nao ha produtos. Clica em Registar a minha loja / produto.</p>}
          {/* ===== V61 - 3 TELAS - mesmo layout do prototipo aprovado ===== */}
          <div style={{display:'flex', gap:8, marginBottom:12}}>
            <button type="button" onClick={()=>{setPassoProdutos(0); setMostrarFormProdutos(false);}} style={{flex:1, padding:'10px 6px', borderRadius:8, border:'none', background: passoProdutos===0 ? '#0a7a2f' : '#fff', color: passoProdutos===0 ? '#fff' : '#222', fontWeight:800, fontSize:13}}>🛍️ Vitrine</button><button type="button" onClick={()=>{setPassoProdutos(1); setMostrarFormProdutos(true);}} style={{flex:1, padding:'12px 8px', borderRadius:10, border: passoProdutos===1?'2px solid #0a7a2f':'1px solid #ddd', background: passoProdutos===1?'#0a7a2f':'#fff', color: passoProdutos===1?'#fff':'#000', fontWeight:800}}>1 • Criar Loja</button>
            <button type="button" onClick={()=>{setPassoProdutos(2); setMostrarFormProdutos(true);}} style={{flex:1, padding:'12px 8px', borderRadius:10, border: passoProdutos===2?'2px solid #0a7a2f':'1px solid #ddd', background: passoProdutos===2?'#0a7a2f':'#fff', color: passoProdutos===2?'#fff':'#000', fontWeight:800}}>2 • Adicionar Produtos</button>
            <button type="button" onClick={()=>{setPassoProdutos(3); setMostrarFormProdutos(false);}} style={{flex:1, padding:'12px 8px', borderRadius:10, border: passoProdutos===3?'2px solid #0a7a2f':'1px solid #ddd', background: passoProdutos===3?'#0a7a2f':'#fff', color: passoProdutos===3?'#fff':'#000', fontWeight:800}}>3 • Encomendas</button>
          </div>
          <div style={{fontSize:13, color:'#555', marginBottom:12}}>{passoProdutos===1?'Tela 1 — Mesmo formulário da loja do VENDER. Preenche e guarda.':passoProdutos===2?'Tela 2 — Cada produto com o seu Stock e Contacto próprios.':'Tela 3 — Painel do dono da loja. Vês quem encomendou / reservou. Entrega ao domicílio = +10 MT por km.'}</div>
          {passoProdutos===3 && (<div style={{border:'1px solid #ddd', borderRadius:12, padding:12, background:'#fff'}}>
            <h3 style={{margin:'0 0 8px'}}>📦 Encomendas — Painel do Dono da Loja</h3>
            <p style={{fontSize:13, color:'#555', margin:'0 0 12px'}}>É o que o dono vê quando entra na sua loja. Se o cliente escolheu entrega ao domicílio, o valor aumenta 10 MT por km. Se escolheu levantamento, taxa = 0 MT.</p>
            <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:12}}>
              <span style={{background:'#e8f8ee', padding:'8px 12px', borderRadius:8}}><b>Vendas pagas:</b> {totalPagoV61} MT</span>
              <span style={{background:'#fff8d6', padding:'8px 12px', borderRadius:8}}><b>A receber:</b> {totalReceberV61} MT</span>
              <span style={{background:'#f0f0f0', padding:'8px 12px', borderRadius:8}}><b>Total encomendas:</b> {encomendasV61.length}</span>
            </div>
            <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:12}}>
              {(['Todas','Paga','NaoPaga','Reserva'] as const).map((f:any)=>(<button key={f} type="button" onClick={()=>setFiltroEncomenda(f)} style={{padding:'8px 12px', borderRadius:20, border:'1px solid #ddd', background: filtroEncomenda===f?'#0a7a2f':'#fff', color: filtroEncomenda===f?'#fff':'#000', fontWeight:700}}>{f==='Todas'?'Todas':f==='Paga'?'Pagas':f==='NaoPaga'?'Não Pagas':'Reservas'}</button>))}
            </div>
            {encomendasFiltradasV61.length===0 && <p style={{fontSize:13}}>Ainda não há encomendas neste filtro.</p>}
            {encomendasFiltradasV61.map((e:any)=>(
              <div key={e.id} style={{border:'1px solid #eee', borderRadius:10, padding:12, marginBottom:10, background: e.status==='Paga'?'#f6fff8':'#fff'}}>
                <b>{e.clienteNome}</b> • {e.clienteTelefone} • Loja: {e.lojaNome}<br />
                <span style={{fontSize:13}}>{e.produtoNome} × {e.quantidade} • Preço base: {e.precoUnitario*e.quantidade} MT</span><br />
                <label style={{fontSize:13}}>Entrega: <select value={e.tipoEntrega} onChange={e2=>recalcularEncomendaV61(e.id,'tipoEntrega',e2.target.value)} style={{padding:6, borderRadius:6}}><option value="levantamento">Levantamento na loja — taxa 0 MT</option><option value="domicilio">Entrega ao domicílio — +10 MT por km</option></select></label>
                {e.tipoEntrega==='domicilio' && (<label style={{fontSize:13, marginLeft:8}}>Km: <input type="number" min={0} value={e.distanciaKm} onChange={e2=>recalcularEncomendaV61(e.id,'distanciaKm', Number(e2.target.value))} style={{width:70, padding:6, borderRadius:6}} /> • Taxa: {e.taxaEntrega} MT (10 MT × {e.distanciaKm} km)</label>)}
                <div style={{marginTop:6}}><b>Total: {e.total} MT</b> • <span style={{background: e.status==='Paga'?'#d4edda':e.status==='Reserva'?'#fff3cd':'#f8d7da', padding:'2px 8px', borderRadius:12, fontSize:12}}>{e.status==='Paga'?'Paga':e.status==='Reserva'?'Reserva / Não Paga':'Não Paga'}</span> <button type="button" onClick={()=>marcarPagaV61(e.id)} style={{marginLeft:8, padding:'6px 10px', borderRadius:8, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:700}}>{e.status==='Paga'?'Marcar como Não Paga':'Marcar como Paga'}</button></div>
              </div>
            ))}
            <p style={{fontSize:12, color:'#777'}}>No perfil do cliente, ao escolher Entrega ao domicílio, ele vê logo: “Entrega: +10 MT por km” e o total a subir.</p>
          </div>)}
          {passoProdutos===0 && (
          <div style={{display:'grid', gap:12, marginTop:12}}>
            {/* BARRA PESQUISAR - estilo Alibaba */}
            <div style={{display:'flex', gap:8}}>
              <input value={pesquisaV66} onChange={e=>setPesquisaV66(e.target.value)} placeholder="Pesquisar produto... ex: Arroz, Cimento, Telefone" style={{flex:1, padding:'13px 14px', borderRadius:999, border:'2px solid #0a7a2f', fontSize:15}} />
              <button type="button" onClick={()=>{}} style={{padding:'13px 18px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800}}>🔍 Pesquisar</button>
            </div>
            {/* FILTROS RAPIDOS */}
            <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
              <button type="button" onClick={()=>setFiltroLocalV66('tudo')} style={{padding:'8px 14px', borderRadius:999, border:'none', background: filtroLocalV66==='tudo' ? '#0a7a2f' : '#eee', color: filtroLocalV66==='tudo' ? '#fff' : '#222', fontWeight:700}}>✨ Todos</button>
              <button type="button" onClick={()=>setFiltroLocalV66('mais_pesquisados')} style={{padding:'8px 14px', borderRadius:999, border:'none', background: filtroLocalV66==='mais_pesquisados' ? '#0a7a2f' : '#eee', color: filtroLocalV66==='mais_pesquisados' ? '#fff' : '#222', fontWeight:700}}>🔥 Mais pesquisados</button>
              <button type="button" onClick={()=>setFiltroLocalV66('perto')} style={{padding:'8px 14px', borderRadius:999, border:'none', background: filtroLocalV66==='perto' ? '#0a7a2f' : '#eee', color: filtroLocalV66==='perto' ? '#fff' : '#222', fontWeight:700}}>📍 Lojas próximas</button>
            </div>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <b style={{fontSize:16}}>{filtroLocalV66==='mais_pesquisados' ? '🔥 Mais pesquisados agora' : filtroLocalV66==='perto' ? '📍 Lojas próximas de ti' : '🛍️ Produtos em destaque'}</b>
              <span style={{fontSize:12, color:'#666'}}>{lojasV60.reduce((a:any,l:any)=>a+(l.produtos?.length||0),0)} produtos • {lojasV60.length} lojas</span>
            </div>
            {/* V68 - VIATURAS ASSOCIADAS AO ENCONTRAR (do VIAJAR) - so APROVADAS, em grelha */}
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:4}}>
              <b style={{fontSize:16}}>🚐 Viaturas no ENCONTRAR</b>
              <button type="button" onClick={carregarViaturasEncontrar} style={{padding:'6px 12px', borderRadius:999, background:'#eee', border:'none', fontWeight:700, fontSize:11}}>Recarregar</button>
            </div>
            {viaturasEncontrar.length===0 ? (<p style={{fontSize:12, color:'#777'}}>Nenhuma viatura associada ainda. O transportador associa em VIAJAR → 2. Minhas Viaturas → 🔗 Associar ao ENCONTRAR.</p>) : (
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))', gap:10}}>
              {viaturasEncontrar.map((v:any, i:number)=>(
                <div key={v.id||v.matricula||i} style={{border:'1px solid #eee', borderRadius:14, padding:10, background:'#fff', display:'grid', gap:4}}>
                  {v.foto||v.foto_frente ? (<img src={v.foto||v.foto_frente} alt={v.matricula} style={{width:'100%', height:150, objectFit:'cover', borderRadius:10}} />) : (<div style={{height:150, background:'#f2f7f2', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:32}}>🚐</div>)}
                  <b style={{fontSize:13, lineHeight:1.2}}>{v.marca||''} {v.modelo||''} - {v.matricula||''}</b>
                  <span style={{fontSize:11, color:'#666'}}>{v.ramo==='privada' ? '🚗 Viatura Privada' : v.ramo==='carga' ? '📦 Transporte de cargas' : '🚌 Transporte de passageiros'} • {v.cor||''} • {v.lugares||''} lugares</span>
                  <b style={{color:'#0a7a2f', fontSize:15}}>{v.preco_servico ? v.preco_servico+' MT '+(v.preco_servico_modo||'') : 'Preço a combinar'}</b>
                  <span style={{fontSize:11, color:'#0a7a2f'}}>✅ APROVADA</span>
                  <button type="button" onClick={()=>{ const num=String(v.tel_dono||v.telDono||v.tel||'').replace(/[^0-9]/g,''); const wa=num ? 'https://wa.me/'+(num.startsWith('258')?num:'258'+num)+'?text='+encodeURIComponent('Olá, vi a tua viatura '+(v.marca||'')+' '+(v.modelo||'')+' - '+(v.matricula||'')+' na montra do ENCONTRAR e quero reservar.') : null; if(wa) window.open(wa,'_blank'); else alert('Transportador sem telefone.'); }} style={{padding:'8px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, fontSize:12}}>Reservar no WhatsApp</button>
                </div>
              ))}
            </div>)}
            {/* GRELHA DE PRODUTOS - cartões curtos, cabem no telefone */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))', gap:10}}>
              {lojasV60.flatMap((l:any)=> (l.produtos||[]).map((p:any)=>({ ...p, loja: l }))).filter((p:any)=>{
                const q = pesquisaV66.trim().toLowerCase();
                if(!q) return true;
                return (p.nomeProduto||'').toLowerCase().includes(q) || (p.marca||'').toLowerCase().includes(q) || (p.loja?.nomeLoja||'').toLowerCase().includes(q);
              }).slice(0, filtroLocalV66==='mais_pesquisados' ? 12 : 24).map((p:any, i:number)=>(
                <div key={i} style={{border:'1px solid #eee', borderRadius:14, padding:10, background:'#fff', display:'grid', gap:4}}>
                  <div style={{height:80, background:'#f2f7f2', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:32}}>🛒</div>
                  <b style={{fontSize:13, lineHeight:1.2}}>{p.nomeProduto}</b>
                  <span style={{fontSize:11, color:'#666'}}>{p.loja?.nomeLoja} • {p.loja?.provincia || p.loja?.distrito || ''}</span>
                  <b style={{color:'#0a7a2f', fontSize:15}}>{p.preco} MT</b>
                  <span style={{fontSize:11, color: Number(p.stock)>0 ? '#0a7a2f' : '#c00'}}>{Number(p.stock)>0 ? '✅ Stock: '+p.stock : '❌ Esgotado'}</span>
                  <button type="button" onClick={()=>criarEncomendaTesteV61(p.loja, p)} style={{padding:'8px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800, fontSize:12}}>Encomendar</button>
                  <button type="button" onClick={()=>{ setPesquisaV66(p.nomeProduto); }} style={{padding:'6px', borderRadius:999, background:'#fff', border:'1px solid #0a7a2f', color:'#0a7a2f', fontWeight:700, fontSize:11}}>Ver loja</button>
                </div>
              ))}
            </div>
            {lojasV60.length===0 && (<div style={{background:'#fff8d6', padding:14, borderRadius:12, textAlign:'center'}}><b>Ainda não há produtos publicados.</b><br /><span style={{fontSize:13}}>Sê o primeiro a criar a tua loja e publicar aqui.</span><br /><button type="button" onClick={()=>{setPassoProdutos(1); setMostrarFormProdutos(true);}} style={{marginTop:8, padding:'10px 16px', borderRadius:999, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:800}}>＋ Criar a minha loja</button></div>)}
            {lojasV60.length>0 && lojasV60.flatMap((l:any)=>l.produtos||[]).filter((p:any)=>{ const q=pesquisaV66.trim().toLowerCase(); return !q || (p.nomeProduto||'').toLowerCase().includes(q); }).length===0 && (<p style={{textAlign:'center', color:'#666'}}>Nenhum produto com “{pesquisaV66}”. Tenta outra palavra.</p>)}
          </div>)}
          {passoProdutos!==3 && passoProdutos!==0 && (
          <form onSubmit={guardarLojaProdutos} style={{marginTop:12, border:'1px solid #ddd', borderRadius:14, padding:8, display:'grid', gap:6}}>
            {passoProdutos===1 && (<><h3 style={{margin:0, fontSize:15}}>1 — Criar Loja — Mesmo formulário da loja do VENDER</h3><p style={{margin:0, fontSize:13, color:'#555'}}>Preenche uma vez e segue para os produtos. Nome e telefone já vêm da tua conta principal.</p>
            <label>Nome da Loja *<input value={formLoja.nomeLoja} onChange={e=>setFormLoja({...formLoja, nomeLoja:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: Loja Esperanca" /></label>
            <div><b>Tipo de Loja *</b><br />{(['online','virtual','fisica'] as const).map((t:any)=>(<label key={t} style={{marginRight:12}}><input type="radio" checked={formLoja.tipoLoja===t} onChange={()=>setFormLoja({...formLoja, tipoLoja:t})} /> {t==='online'?'Online':t==='virtual'?'Virtual':'Fisica'}</label>))}</div>
            <label>Endereco da Loja<input value={formLoja.endereco} onChange={e=>setFormLoja({...formLoja, endereco:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Bairro, rua, nr" /></label>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label>Provincia<input value={formLoja.provincia} onChange={e=>setFormLoja({...formLoja, provincia:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Distrito<input value={formLoja.distrito} onChange={e=>setFormLoja({...formLoja, distrito:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
            </div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <label>Contacto Geral da Loja<input value={formLoja.contactoLoja} onChange={e=>setFormLoja({...formLoja, contactoLoja:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Email da Loja<input value={formLoja.emailLoja} onChange={e=>setFormLoja({...formLoja, emailLoja:e.target.value})} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
            </div>
            </>)}
            {passoProdutos===2 && (<><hr /><h4 style={{margin:0}}>Produtos da Loja — cada produto tem o seu Contacto e o seu Stock</h4>
            <p style={{margin:0, fontSize:13, color:'#555'}}>Se o contacto do produto for igual ao da loja, deixa como esta. Se for diferente, muda so nesse produto.</p>
            {produtosForm.map((p:any,i:number)=>(
            <div key={i} style={{border:'1px solid #0a7a2f', borderRadius:12, padding:8, display:'grid', gap:6, background:'#f6fff8'}}>
              <div style={{display:'flex', justifyContent:'space-between'}}><b>Produto {i+1}</b>{produtosForm.length>1 && <button type="button" onClick={()=>setProdutosForm((ps:any)=>ps.filter((_:any,idx:number)=>idx!==i))} style={{color:'red', background:'none', border:'none'}}>Remover</button>}</div>
              <label>Nome do Produto *<input value={p.nomeProduto} onChange={e=>updProdutoV60(i,'nomeProduto',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: Arroz 25kg" /></label>
              <details style={{fontSize:12}}><summary style={{cursor:'pointer', color:'#0a7a2f', fontWeight:700}}>＋ Mais detalhes (opcional)</summary><div style={{display:'grid', gap:6, marginTop:6}}><div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                <label>Marca<input value={p.marca} onChange={e=>updProdutoV60(i,'marca',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
                <label>Modelo<input value={p.modelo} onChange={e=>updProdutoV60(i,'modelo',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              </div>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                <label>Preco (MT) *<input value={p.preco} onChange={e=>updProdutoV60(i,'preco',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: 1500" /></label>
                <label>Stock deste produto *<input value={p.stock} onChange={e=>updProdutoV60(i,'stock',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: 20 unidades" /></label>
              </div>
              <label>Contacto deste produto *<input value={p.contactoProduto} onChange={e=>updProdutoV60(i,'contactoProduto',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} placeholder="Ex: 85 815 4005 - quem atende este produto" /></label>
              <div><b>Formas de Pagamento deste produto</b><br />{FORMAS_V60.map((f:string)=>(<label key={f} style={{marginRight:10}}><input type="checkbox" checked={p.formasPagamento.includes(f)} onChange={()=>updProdutoV60(i,'formasPagamento',toggleV60(p.formasPagamento,f))} /> {f}</label>))}</div>
              <label>Local / Entrega deste produto<input value={p.localEntrega} onChange={e=>updProdutoV60(i,'localEntrega',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label>
              <label>Descricao / Tudo sobre este produto<textarea value={p.descricao} onChange={e=>updProdutoV60(i,'descricao',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} rows={2} /></label>
              <label>Foto deste produto (link)<input value={p.foto} onChange={e=>updProdutoV60(i,'foto',e.target.value)} style={{width:'100%', padding:'7px 8px', fontSize:13}} /></label></div></details>
            </div>))}
            <button type="button" onClick={()=>setProdutosForm((ps:any)=>[...ps, produtoVazioV60(formLoja.contactoLoja||profile?.telefone||'')])} style={{padding:10, borderRadius:8, border:'1px dashed #0a7a2f', background:'#fff', fontWeight:700}}>+ Adicionar outro produto a esta loja</button>
            </>)}
            {passoProdutos===1 && (<div style={{background:'#fff8d6', padding:12, borderRadius:10}}>
              <b>Queres associar-te a qual modulo?</b><br /><span style={{fontSize:13, color:'#555'}}>Ao associar, ficas tambem la, com acesso a tudo. Mesma conta, sem criar outra.</span><br />
              <label style={{display:'block', marginTop:8}}><input type="checkbox" checked={formLoja.associar.includes('VENDER')} onChange={()=>setFormLoja({...formLoja, associar: toggleV60(formLoja.associar,'VENDER')})} /> Associar ao <b>VENDER</b> — se for uma loja</label>
              <label style={{display:'block'}}><input type="checkbox" checked={formLoja.associar.includes('VIAJAR')} onChange={()=>setFormLoja({...formLoja, associar: toggleV60(formLoja.associar,'VIAJAR')})} /> Associar ao <b>VIAJAR / Transportador</b> — se for empresa de transporte</label>
            </div>)}
            <div style={{display:'flex', gap:8}}>
              <button type="submit" style={{padding:'12px 16px', background:'#0a7a2f', color:'#fff', border:'none', borderRadius:8, fontWeight:800}}>{passoProdutos===1 ? 'Guardar Loja e Ir para Produtos →' : 'Guardar Produtos →'}</button>
              <button type="button" onClick={()=>setMostrarFormProdutos(false)} style={{padding:'12px 16px', borderRadius:8}}>Cancelar</button>
            </div>
          </form>)}
          {passoProdutos===2 && lojasV60.map((l:any)=>(
          <div key={l.id} style={{border:'1px solid #ddd', borderRadius:12, padding:12, marginTop:10}}>
            <b>{l.nomeLoja}</b> • {l.tipoLoja} • Contacto geral: {l.contactoLoja} • {l.provincia} / {l.distrito}<br />
            {l.produtos.map((p:any,idx:number)=>(
            <div key={idx} style={{marginTop:8, padding:10, background:'#f6fff8', borderRadius:8}}>
              <b>{p.nomeProduto}</b> — {p.preco} MT<br />
              <span style={{fontSize:13}}>Marca: {p.marca} • Modelo: {p.modelo}</span><br />
              <span style={{fontSize:13, fontWeight:700}}>Stock deste produto: {p.stock} • Contacto deste produto: {p.contactoProduto}</span><br />
              <span style={{fontSize:13}}>Pagamento: {p.formasPagamento.join(', ')} • Local: {p.localEntrega}</span><br />
              <span style={{fontSize:13}}>{p.descricao}</span><br /><button type="button" onClick={()=>criarEncomendaTesteV61(l,p)} style={{marginTop:6, padding:'8px 12px', borderRadius:8, background:'#0a7a2f', color:'#fff', border:'none', fontWeight:700}}>🛒 Encomendar / Reservar este produto</button> <span style={{fontSize:12, color:'#555'}}>Cliente escolhe: Levantamento (0 MT) ou Domicílio (+10 MT/km)</span>
            </div>))}
            {l.associar.length>0 && <span style={{fontSize:13, background:'#fff8d6', padding:'2px 6px', borderRadius:6}}>Associado a: {l.associar.join(' + ')}</span>}
          </div>))}
        </div>)}
      </div>
    </div>
  );
}
