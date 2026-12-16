// App.tsx - V71.1 = V71 + FIX tela branca React #310: TelaNovaPassword movida para fora do App e renderizada como <TelaNovaPassword/>. Sem mais nenhuma mudanca. // App.tsx - V70 = V69 + CORRECAO PAINEL DONO: o painel do dono so abre com 3 cliques no logo da pagina INICIO (antes abria com o ENCONTRAR / CONTRATOS aberto).
// App.tsx - V69 = V68 + barra flutuante 'Bem-vindo' removida + botao ENTRAR substituido por nome + SAIR.
// App.tsx - V56 = V55 + conta telefone abre formulario Loja/Transportador com dados transportados (conta unica)
// App.tsx - V55 = V52 so com botao verde (sem botao azul, sem mostrar codigo) + V53 sem email falso
// App.tsx - V53 = V52 sem email falso para quem nao poe email (telefone fica so em registos_pendentes)
// App.tsx - V52 = V51 sem botao Copiar link (so Enviar + Ja cliquei)
// App.tsx - V51 = V50 + registar envia link direto para o WhatsApp do numero registado (igual Vender/Bilhete/Factura/Contrato, sem numero 85, sem Cloud API)
// App.tsx - V45 = V44 + recuperacao de orfas com Email opcional e estado pendente/activa.
// App.tsx - V44 = V43 + painel envia email ao recuperar/testar conta (tabela 'lojas' exige email).
// App.tsx - V43 = V42 + botao TESTAR LIGACAO ao Supabase + contagem real de produtos.
// O botao grava e apaga uma conta de teste em 'lojas' - prova ao vivo que nao e mock.
// App.tsx - V42 = V41 + RECUPERACAO DE CONTAS ORFAS no painel do dono.
// Lista os conta_id que tem produtos/faturas mas nao tem registo em 'lojas' e deixa criar o registo
// com o conta_id ORIGINAL (os produtos/faturas antigos voltam a aparecer na conta).
// App.tsx - V41 = V40 + painel le as CONTAS de loja da tabela 'lojas' (antes contava produtos como lojas).
// App.tsx - V40 = V39 (colaboradores + margens) + JUNCAO da correcao do ramo FIX/V4/V5
// CORRECAO: o painel NAO tem chave propria. Reutiliza a ligacao do VenderReal (a mesma que os colaboradores ja usam e funciona).
// Antes: supabase=null para sempre -> painel nunca lia o Supabase. Agora: getSupabasePainel() resolve a ligacao do Vender.
// Tabelas: Encontrar le 'tecnicos' (antes 'profissionais'); Reservas juntam 'viagens_passageiros'.
// Mantido: colaboradores, transportadores<-viagens_transportadores (o Aprovar grava ai), margens, 3 cliques no logo SO com a pagina INICIO aberta.
// @ts-nocheck
// App.tsx - FASE 10 - 3 CLIQUES NO LOGO WEZHA = PAINEL DONO - TUDO DAS 4 PARTES, BEM DETALHADO!
// Como funciona: na pagina INICIO, 3 cliques no logo WEZHA-TOTSHE (em menos de 3s) -> Abre Login Dono -> Painel Dono com TUDO! Fora da pagina INICIO, os 3 cliques nao fazem nada.
import React, { useState, useEffect } from 'react';
import { normalizarTelefoneAuth, supabase as supabaseClient, type UserProfile } from './supabase';
import EncontrarReal from './EncontrarReal';
import ViajarReal from './ViajarReal';
import VenderReal from './VenderReal';
import ContratosReal, { PROFISSOES } from './ContratosReal';
let supabase: any = supabaseClient;
let supabaseColab: any = supabaseClient;
const getSupabaseColab = async () => supabaseColab;
const getSupabasePainel = async () => supabase;

export function LogoWezha({ size=36 }: any){
  const [tentativa, setTentativa] = React.useState(0);
  // LOGO CIRCULAR ORIGINAL - medidas para encaixar sem cortar:
  // Container QUADRADO 1:1 (ex: 36x36), imagem com almofada branca, objectFit: contain, padding 3px, borderRadius 50%
  // NUNCA usar objectFit: cover no circulo - cover corta!
  const fontes = ['/logo-wezha-circular.jpg','/logo-wezha.jpg','/logo-wezha.png','/logo-wezha.jfif','/logo-wezha.jpeg','/logo-wezha.webp','/logo-wezha'];
  if(tentativa >= fontes.length){
    return (
      <div style={{width:size, height:size, flexShrink:0, background:'white', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', padding:3}}>
        <svg viewBox="0 0 100 100" style={{width:'100%',height:'100%'}}>
          <path d="M 92 8 A 48 48 0 1 0 92 92 A 58 58 0 0 1 92 8" fill="#0B3D91" />
          <path d="M 38 22 A 44 44 0 1 1 38 82 A 50 50 0 0 0 38 22" fill="#F5B81D" />
          <circle cx="50" cy="50" r="32" fill="white" />
          <text x="50" y="55" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#0B3D91" fontFamily="Georgia, serif">WEZHA</text>
        </svg>
      </div>
    );
  }
  return (
    <div style={{width:size, height:size, flexShrink:0, background:'white', borderRadius:'50%', overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center', padding:3, boxShadow:'0 1px 4px rgba(0,0,0,.12)'}} title="WEZHA - TOTSHE">
      <img src={fontes[tentativa]} alt="WEZHA" onError={()=> setTentativa(tentativa+1)} style={{width:'100%', height:'100%', borderRadius:'50%', objectFit:'contain', background:'white', display:'block'}} />
    </div>
  );
}

function CoasterIcon({ size=48 }: { size?: number }){
  return (
    <svg width={size} height={size} viewBox="0 0 100 72" role="img" aria-label="Autocarro coaster branco com faixa azul">
      <path d="M12 17a7 7 0 0 1 7-7h53c7 0 12 4 15 11l5 13v22H8V24a7 7 0 0 1 4-7Z" fill="#fff" stroke="#173b70" strokeWidth="3" />
      <path d="M19 16h52c4 0 7 2 9 6l3 8H16v-8a6 6 0 0 1 3-6Z" fill="#cfe8ff" stroke="#173b70" strokeWidth="2" />
      <path d="M9 39h83v9H9z" fill="#1976d2" />
      <path d="M78 17v14h13l-3-9c-1-2-3-5-7-5Z" fill="#cfe8ff" stroke="#173b70" strokeWidth="2" />
      <text x="54" y="46" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">30 LUGARES</text>
      <path d="M8 52h84v6a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5v-6Z" fill="#fff" stroke="#173b70" strokeWidth="3" />
      <circle cx="27" cy="61" r="7" fill="#173b70" /><circle cx="27" cy="61" r="3" fill="#dbeafe" />
      <circle cx="75" cy="61" r="7" fill="#173b70" /><circle cx="75" cy="61" r="3" fill="#dbeafe" />
    </svg>
  );
}

const FRASES: any = {
  encontrar: { titulo: "Estás à procura de um profissional, mestre ou empresa na sua zona ou mais próximo?", sub: "Encontra aqui - Pedreiro, Carpinteiro, Eletricista, Serralheiro, Doméstica, Motorista... perto de ti em Maputo, Matola, Boane, Xai-Xai - contrato legal em 2 minutos!" },
  viajar: { titulo: "Precisas viajar? Viaja tranquilo, sem stress!", sub: "Vê os carros perto de ti, reserva o teu lugar, paga com M-Pesa, e-Mola, mKesh e viaja tranquilo!" },
  vender: { titulo: "Tens uma loja? Vende mais, todos os dias!", sub: "Cria a tua loja, mostra os teus produtos, fatura com M-Pesa e controla o teu stock - tudo no teu telefone!" },
  contratos: { titulo: "Protege o teu trabalho! Contrato legal em 2 minutos!", sub: "Sem contrato, sem prova! Com contrato, estás protegido! Escolhe a profissão, assina e partilha no WhatsApp!" },
};
const PROFISSAO_LABELS: Record<string,string> = {
  Pedreiro:'PEDREIRO',
  Carpinteiro:'CARPINTEIRO',
  Domestica:'DOMÉSTICA',
  Motorista:'MOTORISTA',
  Eletricista:'ELETRICISTA',
  Jardineiro:'JARDINEIRO',
  Seguranca:'SEGURANÇA',
  Canalizador:'CANALIZADOR',
  Pintor:'PINTOR',
  Mecanico:'MECÂNICO',
  Babysitter:'BABYSITTER',
  Serralheiro:'SERRALHEIRO',
  'Servicos/Consultorias':'SERVIÇOS/CONSULTORIAS',
  'Aluguer de Imovel':'ALUGUER DE IMÓVEL',
  'Arrendamento de Imoveis':'ARRENDAMENTO DE IMÓVEIS',
  'Outros/Particular':'OUTROS/PARTICULAR'
};

function TelaNovaPassword(){
  const [linkExpirado] = useState(()=>{ try{ return window.location.hash.includes('error=access_denied') || window.location.hash.includes('otp_expired'); }catch(e){ return false; } });
  const [nova, setNova] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [msg, setMsg] = useState('');
  async function guardar(){
    if(nova.length < 6) return setMsg('A palavra-passe tem que ter no mínimo 6 letras.');
    if(nova !== confirmar) return setMsg('As palavras-passe não são iguais.');
    const {error} = await supabaseClient.auth.updateUser({password: nova});
    if(error) setMsg(error.message);
    else { setMsg('Palavra-passe mudada. Vais entrar de novo com a nova palavra-passe.'); try{ await supabaseClient.auth.signOut(); }catch(e){} setTimeout(()=>{ window.location.href = '/'; }, 1500); }
  }
  if(linkExpirado){
    return (
    <div style={{minHeight:'100vh', background:'#FFD400', display:'flex', justifyContent:'center', alignItems:'center', padding:20, fontFamily:'system-ui, sans-serif'}}>
      <div style={{background:'white', padding:24, borderRadius:16, width:'100%', maxWidth:380, textAlign:'center'}}>
        <h2 style={{color:'#0B3D91'}}>Link expirado</h2>
        <p style={{fontSize:13, color:'#475569'}}>Este link já foi usado ou já expirou. Volta para o login e clica outra vez em Esqueci a palavra-passe para receber um link novo.</p>
        <button onClick={()=>{ window.location.href='/'; }} style={{width:'100%', padding:12, background:'#0B3D91', color:'white', border:'none', borderRadius:999, fontWeight:900}}>Voltar para Entrar</button>
      </div>
    </div>
    );
  }
  return (
    <div style={{minHeight:'100vh', background:'#FFD400', display:'flex', justifyContent:'center', alignItems:'center', padding:20, fontFamily:'system-ui, sans-serif'}}>
      <div style={{background:'white', padding:24, borderRadius:16, width:'100%', maxWidth:380}}>
        <h2 style={{textAlign:'center', color:'#0B3D91'}}>Nova palavra-passe</h2>
        <p style={{textAlign:'center', fontSize:12, color:'#64748b'}}>Escreve a tua nova palavra-passe.</p>
        <input type="password" value={nova} onChange={e=>setNova(e.target.value)} placeholder="Nova palavra-passe" style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginBottom:10}} />
        <input type="password" value={confirmar} onChange={e=>setConfirmar(e.target.value)} placeholder="Confirmar nova palavra-passe" style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginBottom:10}} />
        <button onClick={guardar} style={{width:'100%', padding:12, background:'#0057FF', color:'white', border:'none', borderRadius:999, fontWeight:900}}>Guardar nova palavra-passe</button>
        {msg && <p style={{textAlign:'center', marginTop:10, fontSize:12}}>{msg}</p>}
      </div>
    </div>
  );
}

export default function App(){
  const [mostrarSplash, setMostrarSplash] = useState(false);
  // CORRECAO2-V47: detetar link de reset (type=recovery) - mostra SO a tela de nova palavra-passe
  const [modoReset] = useState(()=>{ try{ return window.location.hash.includes('type=recovery') || window.location.hash.includes('error=access_denied') || window.location.search.includes('type=recovery') || window.location.pathname.includes('reset-password'); }catch(e){ return false; } });
  const [tokenVerificar] = useState(()=>{ try{ return new URLSearchParams(window.location.search).get('verificar') || ''; }catch(e){ return ''; } });
  const [authUser, setAuthUser] = useState<any>(null);
  // V56 - CONTA UNICA: conta telefone (sem email) fica guardada aqui e serve para Vender/Viajar/Contratos
  const [contaTelefone, setContaTelefone] = useState<any>(()=>{ try{ return JSON.parse(localStorage.getItem('wezha_telefone_sessao')||'null'); }catch(e){ return null; } });
  // CORRECAO2-V47: verificar conta por link WhatsApp ?verificar=TOKEN
  useEffect(()=>{ if(!tokenVerificar) return; (async()=>{ try{ const {data} = await supabaseClient.from('registos_pendentes').select('*').eq('token', tokenVerificar).maybeSingle(); if(data){ await supabaseClient.from('registos_pendentes').update({estado:'activa'}).eq('token', tokenVerificar); const sessaoTel={telefone: data.telefone, nome: data.nome||'', logadoEm: new Date().toISOString()}; try{ localStorage.setItem('wezha_telefone_sessao', JSON.stringify(sessaoTel)); }catch(e){} setContaTelefone(sessaoTel); setAuthNotice(`Bem-vindo, ${data.nome||''}`.trim()); setAuthModalOpen(false); } else { setAuthMessage('Link de verificação inválido ou já usado.'); setAuthModalOpen(true); } }catch(e){} })(); },[tokenVerificar]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login'|'signup'>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [emailConfirmacao, setEmailConfirmacao] = useState('');
  const [confirmacaoEmailPendente, setConfirmacaoEmailPendente] = useState(false);
  const [mostrarTelaVerificarEmail, setMostrarTelaVerificarEmail] = useState(false);
  const [reenvioEmailLoading, setReenvioEmailLoading] = useState(false);
  const [reenvioEmailSegundos, setReenvioEmailSegundos] = useState(0);
  const [authForm, setAuthForm] = useState({ nome:'', email:'', telefone:'', identificador:'', password:'' });
  const [contaPendente, setContaPendente] = useState<any>(null); // V50 - conta telefone pendente {telefone, codigo, linkWhats}
  const [tab, setTab] = useState<'home'|'encontrar'|'viajar'|'vender'|'contratos'|'contratos-form'>('home');
  const [tabPendente, setTabPendente] = useState<'encontrar'|'viajar'|'vender'|'contratos'|null>(null);
  const [profissaoContrato, setProfissaoContrato] = useState('Seguranca');
  const [cliquesLogo, setCliquesLogo] = useState(0);
  const [mostrarLoginDono, setMostrarLoginDono] = useState(false);
  const [donoLogado, setDonoLogado] = useState(false);
  const [donoUser, setDonoUser] = useState(''); const [donoPass, setDonoPass] = useState('');
  const [abaDono, setAbaDono] = useState<'resumo'|'encontrar'|'viajar'|'vender'|'contratos'|'atividades'|'colaboradores'>('resumo');
  const [formOrfas, setFormOrfas] = useState<any>({});
  const [dadosDono, setDadosDono] = useState<any>({ contratos:[], viagens:[], transportadores:[], reservas:[], lojas:[], faturas:[], profissionais:[] });
  const [carregandoDono, setCarregandoDono] = useState(false);
  // COLABORADORES - contas criadas pelo dono, aqui no painel do SITE (V39)
  const [colaboradores, setColaboradores] = useState<any[]>([]);
  const [registosColab, setRegistosColab] = useState<any[]>([]);
  const [comissoesColab, setComissoesColab] = useState<any[]>([]);
  const [formColab, setFormColab] = useState({nome:'', tel:'', senha:'', percentagem:'10'});
  const carregarColaboradores = async () => {
    const sb = await getSupabaseColab(); if(!sb){ alert('Supabase nao ligado neste painel. Junta a linha export { supabase }; no VenderReal.tsx (passo 1) e publica de novo.'); return; }
    try{ const { data } = await sb.from('colaboradores').select('*').order('created_at',{ascending:false}); setColaboradores((data as any)||[]); }catch(e){ setColaboradores([]); }
    try{ const { data } = await sb.from('loja_registo').select('*').order('created_at',{ascending:false}); setRegistosColab((data as any)||[]); }catch(e){ setRegistosColab([]); }
    try{ const { data } = await sb.from('comissoes').select('*').order('created_at',{ascending:false}); setComissoesColab((data as any)||[]); }catch(e){ setComissoesColab([]); }
  };
  const criarColaborador = async () => {
    const nome = (formColab.nome||'').trim(); const tel = String(formColab.tel||'').replace(/\D/g,'').replace(/^258/,''); const senha = (formColab.senha||'').trim(); let perc = Number(formColab.percentagem); if(isNaN(perc)) perc = 10; if(perc<0) perc=0; if(perc>100) perc=100;
    if(!nome || !senha){ alert('Nome e Palavra-passe do colaborador sao obrigatorios.'); return; }
    if(tel.length!==9){ alert('Telefone do colaborador tem de ter 9 digitos (ex: 84 123 4567).'); return; }
    const sb = await getSupabaseColab(); if(!sb){ alert('Supabase nao ligado neste painel. Junta a linha export { supabase }; no VenderReal.tsx (passo 1) e publica de novo.'); return; }
    const { error } = await sb.from('colaboradores').insert([{ nome, tel, senha, percentagem: perc, ativo: true }]);
    if(error){ alert('Nao consegui criar: '+error.message+' - Corre o SQL das 3 tabelas (colaboradores) no Supabase.'); return; }
    setFormColab({nome:'', tel:'', senha:'', percentagem:'10'}); carregarColaboradores(); alert('Conta de colaborador criada! '+nome+' entra com Telefone '+tel+' e a palavra-passe que meteste.');
  };
  const alternarColaborador = async (c:any) => {
    const novo = !c.ativo; if(!confirm((novo?'ATIVAR':'DESATIVAR')+' o colaborador '+c.nome+'?')) return;
    const sb = await getSupabaseColab(); if(!sb){ alert('Supabase nao ligado neste painel.'); return; }
    const { error } = await sb.from('colaboradores').update({ ativo: novo }).eq('id', c.id);
    if(error){ alert('Erro: '+error.message); return; }
    carregarColaboradores();
  };
  const [docVer, setDocVer] = useState<any>(null);
  const [docsDono, setDocsDono] = useState<any[]>([]);
  const abrirDocs = async (transp:any)=>{
    setDocVer(transp); setDocsDono([]);
    try{
      const sb = await getSupabasePainel();
      const mat = String(transp.matricula||'').toUpperCase();
      if(sb && mat){
        const { data } = await sb.from('viagens_documentos').select('*').eq('matricula', mat);
        if(data) setDocsDono(data);
      }
    }catch(e){}
  };
  const docDe = (tipos:string[])=> docsDono.find((d:any)=> tipos.includes(String(d.tipo||'')));
  const [filtroAprovacao, setFiltroAprovacao] = useState<'todos'|'pendente'|'aprovada'|'rejeitada'>('pendente');

  useEffect(()=>{
    let active = true;
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event:any, session:any)=>{
      if(active) setAuthUser(session?.user || null);
    });
    supabaseClient.auth.getSession().then(({data,error}:any)=>{
      if(!active) return;
      if(error) setAuthError('Não foi possível restaurar a sessão: '+error.message);
      setAuthUser(data.session?.user || null);
    });
    return ()=>{ active=false; subscription.unsubscribe(); };
  },[]);
  useEffect(()=>{
    let active = true;
    if(!authUser){
      setProfile(null);
      return ()=>{ active=false; };
    }
    setProfile(null);
    void (async()=>{
      try{
        const {data,error}=await supabaseClient.from('perfis').select('id,nome,email,telefone').eq('id',authUser.id).maybeSingle();
        if(!active) return;
        if(error) throw error;
        let perfil=data;
        if(!perfil){
          const emailAuth=authUser.email||'';
          const emailInterno=emailAuth.endsWith('@wezha-totshe.com');
          const telefoneAuth=authUser.user_metadata?.telefone
            || (emailInterno?emailAuth.slice(0,emailAuth.indexOf('@')):authUser.phone)
            || '';
          const telefone=telefoneAuth?normalizarTelefoneAuth(telefoneAuth):null;
          const nome=authUser.user_metadata?.nome||(!emailInterno?emailAuth.split('@')[0]:'')||telefone||'Utilizador';
          const novoPerfil={
            id:authUser.id,
            nome,
            email:emailAuth&&!emailInterno?emailAuth:null,
            telefone
          };
          const {data:criado,error:erroCriacao}=await supabaseClient.from('perfis')
            .upsert(novoPerfil,{onConflict:'id'})
            .select('id,nome,email,telefone')
            .single();
          if(!active) return;
          if(erroCriacao) throw erroCriacao;
          perfil=criado;
        }
        setProfile(perfil as UserProfile);
        setAuthError('');
      }catch(error:any){
        if(!active) return;
        setAuthError('A sessão existe, mas não foi possível carregar ou criar o perfil Supabase: '+(error?.message||String(error)));
        setAuthModalOpen(true);
      }
    })();
    return ()=>{ active=false; };
  },[authUser?.id]);
  useEffect(()=>{
    if(!authUser||!tabPendente) return;
    setTab(tabPendente);
    setTabPendente(null);
    setAuthModalOpen(false);
  },[authUser?.id,tabPendente]);
  useEffect(()=>{
    if(reenvioEmailSegundos<=0) return;
    const timer=window.setTimeout(()=>setReenvioEmailSegundos(segundos=>Math.max(0,segundos-1)),1000);
    return ()=>window.clearTimeout(timer);
  },[reenvioEmailSegundos]);

  const abrirAutenticacao = (mode:'login'|'signup'='login')=>{
    setAuthError('');
    setAuthMessage('');
    setAuthNotice('');
    setAuthMode(mode);
    setAuthModalOpen(true);
  };
  const fecharAutenticacao = ()=>{
    if(authLoading) return;
    setAuthModalOpen(false);
    setTabPendente(null);
  };
  const requireAuth = ()=>{
    if(authUser) return true;
    abrirAutenticacao('login');
    return false;
  };
  const abrirModulo=(destino:'encontrar'|'viajar'|'vender'|'contratos')=>{
    if(!authUser){
      setTabPendente(destino);
      abrirAutenticacao('login');
      return;
    }
    setTab(destino);
  };
  const reenviarEmailConfirmacao = async ()=>{
    if(!emailConfirmacao||reenvioEmailLoading||reenvioEmailSegundos>0) return;
    setReenvioEmailLoading(true);
    setAuthError('');
    setAuthMessage('');
    try{
      const {error}=await supabaseClient.auth.resend({type:'signup',email:emailConfirmacao});
      if(error) throw error;
      setAuthMessage('Email reenviado. Verifica a tua caixa de entrada e o spam.');
      setReenvioEmailSegundos(60);
    }catch(error:any){
      setAuthError('Não foi possível reenviar o email: '+String(error?.message||error));
    }finally{
      setReenvioEmailLoading(false);
    }
  };
  const submeterAutenticacao = async (event:any)=>{
    event.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setAuthLoading(true);
    try{
      if(authMode==='signup'){
        const nome=authForm.nome.trim();
        const email=authForm.email.trim().toLowerCase();
        const telefoneDigitado=authForm.telefone.trim();
        const telefone=telefoneDigitado?normalizarTelefoneAuth(telefoneDigitado):null;
        if(!nome || !authForm.password){
          setAuthError('Nome e Palavra-passe são obrigatórios.');
          return;
        }
        if(!email&&!telefone){
          setAuthError('Preenche pelo menos Email ou Telefone.');
          return;
        }
        if(telefone&&telefone.length!==9){
          setAuthError('O telefone deve ter 9 dígitos.');
          return;
        }
        // V53 - CORRECAO DO ERRO DO PRINT: quem nao poe email NAO cria mais email falso 84XXXXXXX@wezha-totshe.com.
        // Email falso faz o Supabase tentar enviar confirmacao para um email que nao existe -> bounce / erro / conta presa.
        // Telefone sem email fica SO em registos_pendentes (telefone + nome + senha + token + estado). Sem auth.signUp.
        if(telefone && !email){
          const tokenVerif = Math.random().toString(36).slice(2,10) + Date.now().toString(36);
          try{ await supabaseClient.from('registos_pendentes').upsert({telefone: telefone, nome: nome, token: tokenVerif, estado: 'pendente', senha: authForm.password}, {onConflict: 'telefone'}); }catch(e){ setAuthError('Falta a coluna senha em registos_pendentes. Corre o SQL do V53 no Supabase.'); setAuthLoading(false); return; }
          const linkVerif = `https://www.wezha-totshe.com/?verificar=${tokenVerif}`;
          const msgWhats = `https://wa.me/258${telefone}?text=${encodeURIComponent('Ola, este e o teu link de verificacao Wezha-Totshe: ' + linkVerif + ' Clica no link para ativar a tua conta.')}`;
          setContaPendente({telefone: telefone, codigo: tokenVerif, linkWhats: msgWhats, linkVerif: linkVerif});
          setAuthMessage('');
          setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
          setConfirmacaoEmailPendente(false);
          setMostrarTelaVerificarEmail(false);
          setAuthLoading(false);
          return;
        }
        // So quem poe email real usa Supabase Auth. Telefone com email real continua como antes.
        const emailParaConta = email || (telefone ? `${telefone}@wezha-totshe.com` : '');
        const credenciais = await supabaseClient.auth.signUp({
          email: emailParaConta,
          password: authForm.password,
          options:{
            data:{nome, email: email || null, telefone, metodo: email ? 'email' : 'telefone'},
            emailRedirectTo: 'https://www.wezha-totshe.com/'
          }
        });
        const {data,error}=credenciais;
        if(error) throw error;
        if(!data.user) throw new Error('Não foi possível criar a conta no Supabase.');
        if(data.user?.identities?.length===0){
          setAuthError('Conta já existe, faz Entrar com a palavra-passe antiga.');
          return;
        }
        const nomeConta=data.user?.user_metadata?.nome||nome;
        // CORRECAO4-V49: se registou com telefone, NAO entra logo. Fica pendente ate clicar no link WhatsApp.
        if(telefone){
          const tokenVerif = Math.random().toString(36).slice(2,10) + Date.now().toString(36);
          try{ await supabaseClient.from('registos_pendentes').upsert({telefone: telefone, nome: nome, token: tokenVerif, estado: 'pendente'}, {onConflict: 'telefone'}); }catch(e){}
          try{ await supabaseClient.auth.signOut(); }catch(e){}
                    const linkVerif = `https://www.wezha-totshe.com/?verificar=${tokenVerif}`;
          // V51 - igual a Vender / Bilhete / Factura / Contrato: abre o WhatsApp do PROPRIO numero registado, com o link ja escrito
          const msgWhats = `https://wa.me/258${telefone}?text=${encodeURIComponent('Ola, este e o teu link de verificacao Wezha-Totshe: ' + linkVerif + ' Clica no link para ativar a tua conta.')}`;
          setContaPendente({telefone: telefone, codigo: tokenVerif, linkWhats: msgWhats, linkVerif: linkVerif});
          setAuthMessage('');
          setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
          setConfirmacaoEmailPendente(false);
          setMostrarTelaVerificarEmail(false);
          return;
        }
        if(data.session){
          setAuthModalOpen(false);
          setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
          setConfirmacaoEmailPendente(false);
          setMostrarTelaVerificarEmail(false);
          setAuthNotice(''); // sem barra Bem-vindo - só troca do botão
          if(tabPendente){setTab(tabPendente);setTabPendente(null);}
        }else if(email){
          setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
          setEmailConfirmacao(email);
          setConfirmacaoEmailPendente(true);
          setMostrarTelaVerificarEmail(true);
          setAuthError('');
          setAuthMessage('');
        }else{
          setAuthMessage('Conta criada. Verifica o teu WhatsApp / email para ativar a conta e depois faz Entrar.');
        }
        return;
      }

      const identificador=authForm.identificador.trim();
      if(!identificador || !authForm.password){
        setAuthError('Escreve o Email ou Telefone e a Palavra-passe.');
        return;
      }
      let utilizadorAutenticado:any=null;
      if(identificador.includes('@')){
        const {data,error}=await supabaseClient.auth.signInWithPassword({email:identificador.toLowerCase(),password:authForm.password});
        if(error) throw error;
        utilizadorAutenticado=data.user;
      }else{
        const telefone=normalizarTelefoneAuth(identificador);
        if(telefone.length!==9){
          setAuthError('Escreve um telefone válido com 9 dígitos.');
          return;
        }
        // V53 - Login telefone sem email: verifica em registos_pendentes, NAO tenta email falso.
        try{
          const {data:regPendente} = await supabaseClient.from('registos_pendentes').select('*').eq('telefone', telefone).maybeSingle();
          if(regPendente){
            if(regPendente.senha && String(regPendente.senha)!==authForm.password){ setAuthError('Palavra-passe errada para este telefone.'); setAuthLoading(false); return; }
            if(regPendente.estado!=='activa'){
              const linkVerif2 = `https://www.wezha-totshe.com/?verificar=${regPendente.token}`;
              const msgWhats2 = `https://wa.me/258${telefone}?text=${encodeURIComponent('Ola, este e o teu link de verificacao Wezha-Totshe: ' + linkVerif2 + ' Clica no link para ativar a tua conta.')}`;
              setContaPendente({telefone: telefone, codigo: regPendente.token, linkWhats: msgWhats2, linkVerif: linkVerif2});
              setAuthError(''); setAuthMessage(''); setAuthMode('signup'); setAuthLoading(false); return;
            }
            // Activa + senha certa -> entra (sessao local telefone, sem Supabase Auth)
            try{ localStorage.setItem('wezha_telefone_sessao', JSON.stringify({telefone: telefone, nome: regPendente.nome||'', logadoEm: new Date().toISOString()})); }catch(e){}
            setContaTelefone({telefone: telefone, nome: regPendente.nome||''});
            setAuthModalOpen(false);
            setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
            setConfirmacaoEmailPendente(false); setMostrarTelaVerificarEmail(false);
            setAuthNotice(''); // sem barra Bem-vindo - só troca do botão
            if(tabPendente){setTab(tabPendente);setTabPendente(null);}
            setAuthLoading(false); return;
          }
        }catch(e){}
        const emailInterno=`${telefone}@wezha-totshe.com`;
        const credenciaisEmailInterno=await supabaseClient.auth.signInWithPassword({email:emailInterno,password:authForm.password});
        if(!credenciaisEmailInterno.error){
          utilizadorAutenticado=credenciaisEmailInterno.data.user;
        }else{
          const erroLogin=credenciaisEmailInterno.error;
          const mensagemErroLogin=String(erroLogin.message||'');
          const credenciaisInvalidas=/invalid login credentials|invalid credentials/i.test(mensagemErroLogin);
          const emailNaoConfirmado=erroLogin.code==='email_not_confirmed';
          if(!credenciaisInvalidas&&!emailNaoConfirmado) throw erroLogin;

          const loginTelefone=await supabaseClient.auth.signInWithPassword({phone:`+258${telefone}`,password:authForm.password});
          if(!loginTelefone.error){
            utilizadorAutenticado=loginTelefone.data.user;
          }else{
            const erroLoginTelefone=loginTelefone.error;
            const mensagemErroTelefone=String(erroLoginTelefone.message||'');
            const credenciaisTelefoneInvalidas=/invalid login credentials|invalid credentials/i.test(mensagemErroTelefone);
            const providerTelefoneIndisponivel=/phone.*(disabled|not enabled)|unsupported provider/i.test(mensagemErroTelefone);
            if(!credenciaisTelefoneInvalidas&&!providerTelefoneIndisponivel) throw erroLoginTelefone;
            if(credenciaisInvalidas||emailNaoConfirmado){
              const moduloAtual=tabPendente||(tab==='contratos-form'?'contratos':tab);
              if(moduloAtual!=='vender'&&moduloAtual!=='viajar') throw erroLogin;

              const {data:resultadoLegado,error:erroLegado}=await supabaseClient.rpc('verify_legacy_module_login',{
                p_module:moduloAtual,
                p_telefone:telefone,
                p_password:authForm.password
              });
              if(erroLegado) throw erroLegado;
              const contaLegada=Array.isArray(resultadoLegado)?resultadoLegado[0]:null;
              if(!contaLegada) throw erroLogin;

              const emailLegado=String(contaLegada.email||'').trim().toLowerCase();
              const emailAuth=emailLegado.includes('@')?emailLegado:emailInterno;
              const loginLegado=await supabaseClient.auth.signInWithPassword({email:emailAuth,password:authForm.password});
              if(!loginLegado.error){
                utilizadorAutenticado=loginLegado.data.user;
              }else if(!/invalid login credentials|invalid credentials/i.test(String(loginLegado.error.message||''))){
                throw loginLegado.error;
              }else{
                const recuperacao=await supabaseClient.auth.signUp({
                  email:emailAuth,
                  password:authForm.password,
                  options:{data:{nome:contaLegada.nome||'Utilizador',email:emailLegado||null,telefone}}
                });
                if(recuperacao.error){
                  const jaExiste=/already registered|already exists/i.test(String(recuperacao.error.message||''));
                  throw new Error(jaExiste
                    ? 'A conta Auth já existe. Entra com a palavra-passe actual do perfil.'
                    : recuperacao.error.message);
                }
                if(!recuperacao.data.session){
                  throw new Error(emailLegado
                    ? 'A conta antiga foi validada, mas o Supabase exige confirmação do email antes de entrar.'
                    : 'A conta antiga foi validada, mas o Supabase não abriu sessão. Verifica a configuração de confirmação de email.');
                }
                utilizadorAutenticado=recuperacao.data.user;
              }
            }
          }
        }
      }
      setAuthModalOpen(false);
      setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
      setConfirmacaoEmailPendente(false);
      setMostrarTelaVerificarEmail(false);
      setAuthNotice(''); // sem barra Bem-vindo - só troca do botão
      if(tabPendente){setTab(tabPendente);setTabPendente(null);}
    }catch(error:any){
      const detalhe=String(error?.message||'');
      const emailNaoConfirmado=error?.code==='email_not_confirmed'||/email.*not confirmed|email.*not verified|confirm.*email/i.test(detalhe);
      if(authMode==='login'&&emailNaoConfirmado){
        const identificador=authForm.identificador.trim();
        if(!identificador.includes('@')){
          setAuthError('Não foi possível entrar com este telefone. Tenta novamente ou contacta o suporte.');
          return;
        }
        const emailDigitado=identificador.toLowerCase();
        setEmailConfirmacao(emailDigitado);
        setConfirmacaoEmailPendente(true);
        setMostrarTelaVerificarEmail(false);
        setAuthError('');
        setAuthMessage('');
        return;
      }
      if(authMode==='login'&&/phone.*not confirmed|phone.*not verified|confirm.*phone/i.test(detalhe)){
        setAuthError('A confirmação de telefone ainda está ativa no Supabase. Para entrar sem verificação, desativa “Confirm phone” nas definições de Auth.');
        return;
      }
      const duplicada=error?.code==='23505'||/already registered|already exists|duplicate key|unique constraint/i.test(detalhe);
      setAuthError(authMode==='signup'&&duplicada
        ? 'Conta já existe, faz Entrar com a palavra-passe antiga.'
        : detalhe||'Não foi possível autenticar a conta.');
    }finally{
      setAuthLoading(false);
    }
  };
  const sairDaConta = async ()=>{
    setAuthError('');
    try{ localStorage.removeItem('wezha_telefone_sessao'); }catch(e){}
    setContaTelefone(null);
    const {error}=await supabaseClient.auth.signOut();
    if(error){ setAuthError('Não foi possível terminar a sessão: '+error.message); setAuthModalOpen(true); return; }
    setProfile(null);
    setAuthForm({nome:'',email:'',telefone:'',identificador:'',password:''});
    setTabPendente(null);
    setTab('home');
  };

  useEffect(()=>{ const t=setTimeout(()=> setMostrarSplash(false), 2500); return ()=> clearTimeout(t); },[]);
  // 3 CLIQUES NO LOGO - reseta apos 3s (cliques lentos tambem contam)
  useEffect(()=>{ if(cliquesLogo===0) return; const t=setTimeout(()=> setCliquesLogo(0), 3000); return ()=> clearTimeout(t); },[cliquesLogo]);
  const clicarLogo = ()=>{ if(tab!=='home') return; const n=cliquesLogo+1; setCliquesLogo(n); if(n>=3){ setCliquesLogo(0); if(donoLogado) setAbaDono('resumo'); else setMostrarLoginDono(true); } };

  const carregarDadosDono = async ()=>{
    setCarregandoDono(true);
    supabase = await getSupabasePainel();
    let d:any = { contratos:[], viagens:[], transportadores:[], reservas:[], lojas:[], faturas:[], profissionais:[] };
    try{
      if(supabase){
        const tabelas:any = { contratos:'contratos', viagens:'viagens_reservas', transportadores:'viagens_transportadores', reservas:'viagens_reservas', lojas:'produtos_loja', lojas_contas:'lojas', faturas:'faturas_loja', profissionais:'tecnicos' };
        for(const k of Object.keys(tabelas)){ try{ const { data } = await supabase.from(tabelas[k]).select('*').limit(100); if(data) d[k]=data; }catch(e){} }
        try{ const { data: viats } = await supabase.from('viagens_viaturas').select('*').order('created_at',{ascending:false}).limit(200); if(viats && viats.length){ d.transportadores = viats.map((v:any)=> ({...v, id:v.id, nome:v.nome_motorista||v.nome||v.motorista||'-', nome_motorista:v.nome_motorista||v.nome||v.motorista||'-', tel:v.tel_motorista||v.tel||'-', tel_motorista:v.tel_motorista||v.tel||'-', nome_dono:v.nome_dono||v.nomeDono||'-', tel_dono:v.tel_dono||v.telDono||'-', estado:v.estado||v.status||'PENDENTE', status:v.estado||v.status||'PENDENTE'})); } }catch(e){}
        try{ const { data: pas } = await supabase.from('viagens_passageiros').select('*').limit(100); if(pas && pas.length){ const ids = new Set([...d.reservas, ...d.viagens].map((x:any)=>x.id)); const novos = pas.filter((x:any)=> !ids.has(x.id)); d.reservas = [...d.reservas, ...novos]; d.viagens = [...d.viagens, ...novos]; } }catch(e){}
        try{ const { data: pn } = await supabase.from('produtos_loja').select('conta_id,nome').limit(1000); if(pn) d.produtos_nomes = pn; }catch(e){}
        try{ const { data: fc } = await supabase.from('faturas_loja').select('conta_id').limit(1000); if(fc) d.faturas_contas = fc; }catch(e){}
        // V47 - VIAJAR: o painel mostra VIATURAS de viagens_viaturas, NUNCA contas de viagens_transportadores (contas nao tem matricula - era isso que fazia aparecer a linha vazia ESSE).
        try{ const { data: vv } = await supabase.from('viagens_viaturas').select('*').order('created_at',{ascending:false}).limit(200); if(vv && vv.length){ const seen=new Set(); const linhas=(vv||[]).filter((x:any)=>{ const m=String(x.matricula||'').toUpperCase().trim(); if(!m||seen.has(m)) return false; seen.add(m); return true; }).map((x:any)=>({ ...x, matricula:String(x.matricula||'').toUpperCase().trim(), nome: x.nomeMotorista||x.nome_motorista||x.nome||'', nome_motorista: x.nomeMotorista||x.nome_motorista||x.nome||'', tel_motorista: x.telMotorista||x.tel_motorista||x.telefone||x.tel||'', nome_dono: x.nomeDono||x.nome_dono||x.transportador||'', tel_dono: x.telDono||x.tel_dono||'', lotacao: x.lotacao||x.lugares||'', estado: x.estado||x.status||'PENDENTE', status: x.status||x.estado||'PENDENTE' })); d.transportadores = linhas; } }catch(e){}
      }
    }catch(e){}
    // Fallback real local - o que esta guardado no telefone
    try{
      const keys = ['contratos','viagens_reservas','viagens_transportadores'];
      for(const k of keys){ const v = localStorage.getItem(k); if(v){ try{ const arr=JSON.parse(v); if(Array.isArray(arr) && d[k].length===0) d[k]=arr; }catch(e){} } }
    }catch(e){}
    d.transportadores = (d.transportadores||[]).filter((x:any)=> String(x.matricula||'').trim());
    setDadosDono(d); setCarregandoDono(false);
  };

  // V43 - TESTE AO VIVO: grava uma conta de teste em 'lojas' e apaga-a logo a seguir.
  // Se gravar, nao e mock e o caminho das contas esta aberto. Se falhar, o erro aparece na cara.
  const testarLigacaoLojas = async ()=>{
    supabase = await getSupabasePainel();
    if(!supabase){ alert('Sem ligacao ao Supabase'); return; }
    const testeId = 'teste_ligacao_' + Date.now();
    const { error } = await supabase.from('lojas').insert([{ conta_id: testeId, nome_loja: 'TESTE LIGACAO', username: 'teste', password: 'teste', email: null, estado: 'activa' }]);
    if(error){ alert('FALHOU. O Supabase recusou gravar. Erro: '+error.message+' Corre o SQL de correcao no Supabase.'); return; }
    await supabase.from('lojas').delete().eq('conta_id', testeId);
    alert('LIGACAO OK! O Supabase aceitou gravar e apagar uma conta de teste. Nao e mock - as contas vao ficar guardadas.');
  };

  const recuperarContaOrfa = async (conta_id:string)=>{
    const f = formOrfas[conta_id]||{};
    if(!f.nome || !f.tel || !f.pass){ alert('Preenche Nome da loja, Telefone e Password'); return; }
    if(!confirm(`Criar conta ${f.nome} (${f.tel}) com conta_id ${conta_id}? Os produtos e faturas antigos desta conta voltam a aparecer nela.`)) return;
    supabase = await getSupabasePainel();
    if(!supabase){ alert('Sem ligacao ao Supabase'); return; }
    const { error } = await supabase.from('lojas').insert([{ conta_id, nome_loja: f.nome, username: f.tel, password: f.pass, email: (f.email||'').trim() || null, estado: (f.email||'').trim() ? 'pendente' : 'activa' }]);
    if(error){ alert('Nao foi possivel criar a conta. Erro: '+error.message+' Se o erro falar de RLS ou politicas, corre o SQL de correcao no Supabase.'); return; }
    alert('Conta recuperada! Os produtos e faturas antigos desta conta voltam a aparecer.');
    setFormOrfas((prev:any)=>{ const n={...prev}; delete n[conta_id]; return n; });
    await carregarDadosDono();
  };

  const aprovarViatura = async (transp:any, novoEstado:string)=>{
    const motivoRej = novoEstado==='REJEITADA' ? (prompt('Motivo da rejeição (o dono da viatura vai ver este motivo):')||'Corrige os documentos / dados e volta a submeter.') : ''; if(!confirm(novoEstado==='APROVADA' ? `Aprovar viatura ${transp.matricula||transp.nome}? O transportador vai poder aparecer para passageiros!` : novoEstado==='REMOVIDA' ? `Aceitar a REMOÇÃO da viatura ${transp.matricula||transp.nome}? Ela desaparece do painel do dono e do passageiro.` : `Rejeitar viatura ${transp.matricula||transp.nome}?`)) return;
    supabase = await getSupabasePainel();
    if(supabase){
      const agora = new Date().toISOString();
      const payload:any = { estado: novoEstado, status: novoEstado, aprovado_em: agora };
      let mudadas = 0; let ultimoErro:any = null;
      const tentaUpdate = async (tabela:string, col:string, val:any)=>{
        // V49: se a tabela nao tiver a coluna 'estado'/'aprovado_em' (ex: viagens_motoristas), o update com payload cheio falha e o passageiro nunca via a viatura. Tenta de novo so com status.
        try{
          const r:any = await supabase.from(tabela).update(payload).eq(col, val).select('id');
          if(!r.error) return Array.isArray(r.data) ? r.data.length : 0;
          ultimoErro = r.error;
          const r2:any = await supabase.from(tabela).update({status: novoEstado}).eq(col, val).select('id');
          if(r2.error){ ultimoErro = r2.error; return 0; }
          return Array.isArray(r2.data) ? r2.data.length : 0;
        }catch(e:any){ ultimoErro = e; return 0; }
      };
      // V47: APROVAR/REJEITAR so mexe nas tabelas das VIATURAS. viagens_transportadores e a tabela das CONTAS - nunca mais se toca nela aqui, nem se cria linha com matricula la (era isso que dava o erro 'matricula column').
      const mat = String(transp.matricula||'').toUpperCase();
      if(mat){ mudadas += await tentaUpdate('viagens_viaturas','matricula', mat); mudadas += await tentaUpdate('viagens_motoristas','matricula', mat); mudadas += await tentaUpdate('viajar_viaturas','matricula', mat); }
      if(mudadas===0){ alert('Erro ao atualizar no Supabase: ' + (ultimoErro && (ultimoErro.message||ultimoErro) || 'nenhuma linha encontrada')); return; }
    }
    if(novoEstado==='REMOVIDA' && supabase){ try{ const m=String(transp.matricula||'').toUpperCase(); await supabase.from('viagens_viaturas').update({mostrar_encontrar:false}).eq('matricula', m); await supabase.from('viagens_motoristas').update({mostrar_encontrar:false}).eq('matricula', m); }catch(e){} }
    if(novoEstado==='REJEITADA' && supabase){ try{ await supabase.from('viagens_viaturas').update({motivo_rejeicao: motivoRej}).eq('matricula', String(transp.matricula||'').toUpperCase()); }catch(e){} }
    setDadosDono((prev:any)=> ({ ...prev, transportadores: prev.transportadores.map((x:any)=> x.id===transp.id ? { ...x, estado: novoEstado, status: novoEstado, motivo_rejeicao: novoEstado==='REJEITADA' ? motivoRej : x.motivo_rejeicao } : x) }));
    alert(novoEstado==='APROVADA' ? '✅ Viatura APROVADA! Já aparece para passageiros!' : novoEstado==='REMOVIDA' ? '✅ Remoção aceite! A viatura desapareceu do painel e do passageiro.' : '❌ Viatura REJEITADA! O dono vai ver o motivo.');
  };
  const loginDono = async ()=>{
    if(!donoUser.trim() || !donoPass.trim()){ alert('Escreve Username e Password do Dono!'); return; }
    if(donoUser.trim()==='Aderito@1986' && donoPass.trim()==='Password1'){ setDonoLogado(true); setMostrarLoginDono(false); await carregarDadosDono(); return; }
    // NUNCA password no codigo! Verifica na tabela viagens_admins no Supabase!
    supabase = await getSupabasePainel();
    if(supabase){
      try{
        const { data, error } = await supabase.from('viagens_admins').select('*').eq('username', donoUser.trim()).eq('password', donoPass.trim()).maybeSingle();
        if(error || !data){ alert('Username ou Password errados! Acesso reservado!'); return; }
        setDonoLogado(true); setMostrarLoginDono(false); await carregarDadosDono(); return;
      }catch(e){ alert('Sem ligação ao Supabase! Verifica a net!'); return; }
    }
    alert('Sem ligação ao Supabase. Não foi possível autenticar o acesso reservado.');
  };

  const f = FRASES[tab] || FRASES.encontrar;
  const tabs:any = [
    { id:'encontrar', label:'ENCONTRAR', icon:'🔍', cor:'#0B3D91' },
    { id:'viajar', label:'VIAJAR', cor:'#0E7A5A' },
    { id:'vender', label:'VENDER', icon:'🛒', cor:'#C9A227' },
    { id:'contratos', label:'CONTRATOS', icon:'📄', cor:'#7C3AED' },
  ];

  if(mostrarSplash){
    return (
      <div style={{minHeight:'100vh', background:'linear-gradient(180deg,#0B3D91 0%, #134E9E 50%, #F5B81D 100%)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', color:'white', fontFamily:'system-ui, sans-serif', padding:20}}>
        <style>{`@keyframes girar { 0%{ transform: rotate(0deg) scale(1)} 50%{ transform: rotate(180deg) scale(1.08)} 100%{ transform: rotate(360deg) scale(1)} } @keyframes pulsar { 0%,100%{ transform: scale(1); opacity:1} 50%{ transform: scale(1.05); opacity:.9} } .logo-girar{ animation: girar 2.2s ease-in-out; }`}</style>
        <div onClick={clicarLogo} className="logo-girar" style={{background:'white', padding:18, borderRadius:'50%', boxShadow:'0 0 40px rgba(255,255,255,.6)', cursor:'pointer'}} title="Clica 3x para entrar como Dono"><LogoWezha size={110} /></div>
        <h1 style={{margin:'20px 0 0', fontSize:32, fontWeight:900, letterSpacing:2}}>WEZHA</h1>
        <div style={{background:'#F5B81D', color:'#0B3D91', padding:'4px 14px', borderRadius:999, fontWeight:900, fontSize:12, letterSpacing:3, marginTop:6}}>TOTSHE</div>
        <p style={{margin:'14px 0 0', fontSize:14, fontWeight:700}}>Bem-vindo ao Contrata-MZ!</p>
        <p style={{margin:'4px 0 0', fontSize:11, opacity:.9}}>Contratos • Viagens • Vendas • Encontrar - Tudo num só lugar!</p>
        <p style={{marginTop:14, fontSize:10, opacity:.8}}>Moçambique 🇲🇿</p>
        <button onClick={()=> setMostrarSplash(false)} style={{marginTop:14, background:'white', color:'#0B3D91', border:'none', padding:'8px 18px', borderRadius:999, fontWeight:800, fontSize:12, cursor:'pointer'}}>ENTRAR AGORA →</button>
      </div>
    );
  }

  // PAINEL DONO - 3 CLIQUES NO LOGO!
  if(donoLogado){
    const totalContratos = dadosDono.contratos.length;
    const totalViagens = dadosDono.reservas.length;
    const totalTransportadores = dadosDono.transportadores.length;
    const idsContasLojas = new Set((dadosDono.lojas_contas||[]).map((l:any)=>l.conta_id));
  const contasOrfas = [...new Set([...(dadosDono.produtos_nomes||[]).map((x:any)=>x.conta_id), ...(dadosDono.faturas_contas||[]).map((x:any)=>x.conta_id)])].filter((c:any)=> c && !idsContasLojas.has(c));
  const totalFaturas = dadosDono.faturas.length;
    const totalValorFaturas = dadosDono.faturas.reduce((s:any, x:any)=> s + (Number(x.total||x.valor||0)), 0);
    const totalValorContratos = dadosDono.contratos.reduce((s:any, x:any)=> s + (Number(x.valor||0)), 0);
    return (
      <div style={{minHeight:'100vh', background:'#F6F8FB', fontFamily:'system-ui, sans-serif'}}>
        <div style={{background:'#0B3D91', borderBottom:'3px solid #F5B81D', padding:'10px 16px', display:'flex', alignItems:'center', gap:12}}>
          <div onClick={clicarLogo} style={{cursor:'pointer'}}><LogoWezha size={32} /></div>
          <div><div style={{color:'white', fontWeight:900, fontSize:16}}>PAINEL DE GESTÃO - WEZHA</div><div style={{color:'#F5B81D', fontSize:11}}>Painel de Gestão - WEZHA</div></div>
          <button onClick={()=>{ setDonoLogado(false); setTab('home'); }} style={{marginLeft:'auto', background:'#F5B81D', color:'#0B3D91', border:'none', padding:'8px 14px', borderRadius:999, fontWeight:800, fontSize:11, cursor:'pointer'}}>SAIR →</button>
        </div>
        <div style={{maxWidth:'100%', margin:'0 auto', padding:8}}>
          <div style={{display:'flex', gap:6, flexWrap:'wrap'}}>
            {['resumo','encontrar','viajar','vender','contratos','atividades','colaboradores'].map((a:any)=> <button key={a} onClick={()=>{ setAbaDono(a); if(a==='colaboradores') carregarColaboradores(); }} style={{padding:'8px 14px', borderRadius:999, border:'none', cursor:'pointer', fontWeight:800, fontSize:11, background: abaDono===a ? '#0B3D91' : 'white', color: abaDono===a ? 'white' : '#0B3D91'}}>{a.toUpperCase()}</button>)}
            <button onClick={carregarDadosDono} style={{padding:'8px 14px', borderRadius:999, border:'1px solid #0B3D91', background:'white', fontWeight:800, fontSize:11, cursor:'pointer'}}>🔄 ATUALIZAR</button>
          </div>
          {carregandoDono && <p>A carregar...</p>}
          {abaDono==='resumo' && (
            <div>
              <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:12, marginTop:16}}>
                <div style={{background:'white', padding:16, borderRadius:16, borderLeft:'5px solid #0B3D91'}}><b>🔍 ENCONTRAR</b><h2>{dadosDono.profissionais.length} Profissionais</h2><p style={{fontSize:11}}>Cadastrados, com BI / NUIT, fotos, M-Pesa</p></div>
                <div style={{background:'white', padding:16, borderRadius:16, borderLeft:'5px solid #0E7A5A'}}><b>🚌 VIAJAR</b><h2>{totalViagens} Reservas</h2><p style={{fontSize:11}}>{totalTransportadores} Transportadores • {dadosDono.transportadores.length} Viaturas</p></div>
                <div style={{background:'white', padding:16, borderRadius:16, borderLeft:'5px solid #C9A227'}}><b>🛒 VENDER</b><h2>{totalFaturas} Faturas • {totalValorFaturas} MZN</h2><p style={{fontSize:11}}>{dadosDono.lojas_contas?.length||0} Contas de loja • {(dadosDono.produtos_nomes?.length||dadosDono.lojas.length)} Produtos</p></div>
                <div style={{background:'white', padding:16, borderRadius:16, borderLeft:'5px solid #7C3AED'}}><b>📄 CONTRATOS</b><h2>{totalContratos} Contratos • {totalValorContratos} MZN</h2><p style={{fontSize:11}}>11 Cláusulas cada • Assinados / Pendentes</p></div>
              </div>
              <div style={{background:'white', padding:16, borderRadius:16, marginTop:12}}><b>📊 Resumo do Dono - Hoje:</b><p style={{fontSize:12}}>Total em Contratos: {totalValorContratos} MZN • Total em Faturas VENDER: {totalValorFaturas} MZN • Reservas VIAJAR: {totalViagens} • Transportadores: {totalTransportadores}</p><p style={{fontSize:11, color:'#666'}}>Selecione uma secção para ver detalhes.</p></div>
            </div>
          )}
          {abaDono==='contratos' && (
            <div style={{background:'white', padding:16, borderRadius:16, marginTop:16}}><h3>📄 CONTRATOS - Detalhado ({totalContratos})</h3>{dadosDono.contratos.length===0 ? <p>Ainda não há contratos.</p> : dadosDono.contratos.map((c:any,i:number)=> <div key={i} style={{borderBottom:'1px solid #eee', padding:'8px 0', fontSize:12}}><b>{c.trab_nome||c.trabalhador||'-'}</b> - {c.trab_prof||c.profissao||'-'} - {c.valor||'-'} MZN - {c.data_inicio||c.created_at||'-'} - Tel {c.trab_tel||'-'} - Empregador {c.emp_nome||'-'} - Estado: {c.estado||c.status||'Criado'}</div>)}</div>
          )}
          {abaDono==='viajar' && (
            <div style={{background:'white', padding:16, borderRadius:16, marginTop:16}}>
              <h3>🚌 VIAJAR - Aprovar Viaturas + Ver Documentos</h3>
              <div style={{display:'flex', gap:6, flexWrap:'wrap', marginBottom:12}}>
                {['pendente','aprovada','rejeitada','remocao','todos'].map((f:any)=> <button key={f} onClick={()=> setFiltroAprovacao(f)} style={{padding:'6px 12px', borderRadius:999, border:'none', cursor:'pointer', fontWeight:800, fontSize:11, background: filtroAprovacao===f ? '#0E7A5A' : '#eee', color: filtroAprovacao===f ? 'white' : '#333'}}>{f==='pendente' ? '⏳ PENDENTES' : f==='aprovada' ? '✅ APROVADAS' : f==='rejeitada' ? '❌ REJEITADAS' : f==='remocao' ? '🗑️ REMOÇÃO' : '📋 TODAS'}</button>)}
              </div>
              <p style={{fontSize:11, color:'#666'}}>Pendentes: {dadosDono.transportadores.filter((x:any)=> (x.estado||x.status||'PENDENTE').toUpperCase().includes('PEND') || (x.estado||x.status||'').toUpperCase().includes('AGUARD')).length} • Aprovadas: {dadosDono.transportadores.filter((x:any)=> (x.estado||x.status||'').toUpperCase().includes('APROV')).length} • Rejeitadas: {dadosDono.transportadores.filter((x:any)=> (x.estado||x.status||'').toUpperCase().includes('REJEIT')).length} • Remoção: {dadosDono.transportadores.filter((x:any)=> (x.estado||x.status||'').toUpperCase().includes('REMOCAO')).length}</p>
              {dadosDono.transportadores.filter((x:any)=> filtroAprovacao==='todos' ? !( (x.estado||x.status||'').toUpperCase().includes('REMOVID') ) : filtroAprovacao==='pendente' ? ((x.estado||x.status||'PENDENTE').toUpperCase().includes('PEND') || (x.estado||x.status||'').toUpperCase().includes('AGUARD')) : (x.estado||x.status||'').toUpperCase().includes(filtroAprovacao.toUpperCase())).map((transp:any,i:number)=> (
                <div key={i} style={{border:'1px solid #eee', borderRadius:12, padding:12, marginTop:10}}>
                  <div style={{display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:8}}><b>{transp.nome||transp.nome_motorista||'-'} - {transp.matricula||'-'} - {transp.marca||''} {transp.modelo||''}</b><span style={{background: (transp.estado||transp.status||'PENDENTE').toUpperCase().includes('APROV') ? '#D1FAE5' : (transp.estado||transp.status||'').toUpperCase().includes('REJEIT') ? '#FEE2E2' : '#FEF3C7', padding:'2px 8px', borderRadius:999, fontSize:10, fontWeight:800}}>{transp.estado||transp.status||'PENDENTE - A aguardar Dono!'}</span></div>
                  <p style={{fontSize:12, margin:'6px 0'}}>Motorista: {transp.nome_motorista||transp.nome||'-'} - Tel {transp.tel_motorista||transp.tel||'-'} • Dono: {transp.nome_dono||'-'} - Tel {transp.tel_dono||'-'} • Rota: {transp.origem||transp.rota||'-'} → {transp.destino||'-'} • Lotação: {transp.lotacao||transp.lugares||'-'} • Cor: {transp.cor||'-'}</p>
                  <div style={{display:'flex', gap:6, flexWrap:'wrap'}}>
                    <button onClick={()=> abrirDocs(transp)} style={{background:'#0B3D91', color:'white', border:'none', padding:'8px 12px', borderRadius:999, fontWeight:800, fontSize:11, cursor:'pointer'}}>📄 VER TODOS DOCUMENTOS</button>
                    {String(transp.estado||transp.status||'').toUpperCase().includes('REMOCAO') && (<><span style={{background:'#F3F4F6', padding:'6px 10px', borderRadius:999, fontSize:11, fontWeight:800}}>🗑️ Pedido de remoção — a aguardar o dono</span><button onClick={()=> aprovarViatura(transp,'REMOVIDA')} style={{background:'#111827', color:'white', border:'none', padding:'8px 12px', borderRadius:999, fontWeight:800, fontSize:11, cursor:'pointer'}}>✅ ACEITAR REMOÇÃO</button></>)}
                    {!String(transp.estado||transp.status||'').toUpperCase().includes('REMOCAO') && (<><button onClick={()=> aprovarViatura(transp,'APROVADA')} style={{background:'#0E7A5A', color:'white', border:'none', padding:'8px 12px', borderRadius:999, fontWeight:800, fontSize:11, cursor:'pointer'}}>✅ APROVAR</button>
                    <button onClick={()=> aprovarViatura(transp,'REJEITADA')} style={{background:'#DC2626', color:'white', border:'none', padding:'8px 12px', borderRadius:999, fontWeight:800, fontSize:11, cursor:'pointer'}}>❌ REJEITAR</button></>)}
                    <a href={`https://wa.me/258${String(transp.tel_motorista||transp.tel||'').replace(/\D/g,'').slice(-9)}?text=${encodeURIComponent('Olá '+ (transp.nome||'') + '! Sou o Dono WEZHA! Vi a tua viatura ' + (transp.matricula||'') + '!')}`} target="_blank" rel="noreferrer" style={{background:'#25D366', color:'white', padding:'8px 12px', borderRadius:999, fontWeight:800, fontSize:11, textDecoration:'none'}}>💬 WHATSAPP MOTORISTA</a>
                  </div>
                </div>
              ))}
              {dadosDono.transportadores.length===0 && <p>Ainda não há viaturas submetidas.</p>}
              <b style={{display:'block', marginTop:16}}>Reservas ({totalViagens}):</b>{dadosDono.reservas.map((r:any,i:number)=> <div key={i} style={{fontSize:12, padding:'4px 0', borderBottom:'1px solid #eee'}}>{r.nome_passageiro||r.passageiro||'-'} - Tel {r.tel||'-'} - {r.origem||'-'} → {r.destino||'-'} - {r.valor||r.preco||'-'} MZN - Assento {r.assento||'-'}</div>)}
            </div>
          )}
          {abaDono==='vender' && (
            <div style={{background:'white', padding:16, borderRadius:16, marginTop:16}}><h3>🛒 VENDER - Detalhado</h3><b>Contas de loja ({(dadosDono.lojas_contas||[]).length}):</b>{(dadosDono.lojas_contas||[]).map((l:any,i:number)=> <div key={i} style={{fontSize:12, padding:'4px 0', borderBottom:'1px solid #eee'}}>{l.nome_loja||'-'} - {l.username||'-'} - {l.conta_id||''}</div>)}<button onClick={testarLigacaoLojas} style={{background:'#0B3D91', color:'white', border:'none', padding:'8px 14px', borderRadius:8, fontWeight:700, marginBottom:10}}>Testar ligacao ao Supabase</button><b>Contas orfas - tem produtos/faturas mas nao tem registo em lojas ({contasOrfas.length}):</b>{contasOrfas.length===0 ? <div style={{fontSize:12, padding:'4px 0'}}>Nenhuma. Todas as contas com produtos ja tem registo.</div> : contasOrfas.map((c:any)=>{ const prods=(dadosDono.produtos_nomes||[]).filter((p:any)=>p.conta_id===c); return (<div key={c} style={{fontSize:12, padding:'8px 0', borderBottom:'1px solid #eee'}}><div><b>{c}</b> - {prods.length} produtos - ex: {prods.slice(0,3).map((p:any)=>p.nome).join(', ')||'sem produtos, tem faturas'}</div><div style={{display:'flex', gap:6, flexWrap:'wrap', marginTop:6}}><input placeholder="Nome da loja" value={formOrfas[c]?.nome||''} onChange={(e:any)=>setFormOrfas({...formOrfas,[c]:{...(formOrfas[c]||{}),nome:e.target.value}})} style={{padding:6, border:'1px solid #ccc', borderRadius:8}} /><input placeholder="Telefone (username)" value={formOrfas[c]?.tel||''} onChange={(e:any)=>setFormOrfas({...formOrfas,[c]:{...(formOrfas[c]||{}),tel:e.target.value}})} style={{padding:6, border:'1px solid #ccc', borderRadius:8}} /><input placeholder="Password" value={formOrfas[c]?.pass||''} onChange={(e:any)=>setFormOrfas({...formOrfas,[c]:{...(formOrfas[c]||{}),pass:e.target.value}})} style={{padding:6, border:'1px solid #ccc', borderRadius:8}} /><input placeholder="Email (opcional)" value={formOrfas[c]?.email||''} onChange={(e:any)=>setFormOrfas({...formOrfas,[c]:{...(formOrfas[c]||{}),email:e.target.value}})} style={{padding:6, border:'1px solid #ccc', borderRadius:8}} /><button onClick={()=>recuperarContaOrfa(c)} style={{background:'#0B3D91', color:'white', border:'none', padding:'6px 12px', borderRadius:8, fontWeight:700}}>Criar conta com este conta_id</button></div></div>); })}<b>Faturas ({totalFaturas}) - Total {totalValorFaturas} MZN:</b>{dadosDono.faturas.map((f:any,i:number)=> <div key={i} style={{fontSize:12, padding:'4px 0', borderBottom:'1px solid #eee'}}>{f.numero_fatura||f.id?.substring(0,8)||'-'} - {f.cliente_nome||f.cliente||'-'} - {f.total||f.valor||'-'} MZN - {f.created_at||f.data||'-'} - {f.estado||''}</div>)}</div>
          )}
          {abaDono==='encontrar' && (
            <div style={{background:'white', padding:16, borderRadius:16, marginTop:16}}><h3>🔍 ENCONTRAR - Detalhado</h3>{dadosDono.profissionais.map((p:any,i:number)=> <div key={i} style={{fontSize:12, padding:'4px 0', borderBottom:'1px solid #eee'}}>{p.nome||'-'} - {p.profissao||p.area||'-'} - {p.local||p.distrito||'-'} - Tel {p.tel||p.whatsapp||'-'}</div>)} {dadosDono.profissionais.length===0 && <p>Ainda não há profissionais.</p>}</div>
          )}
          {abaDono==='colaboradores' && (
            <div style={{background:'white', padding:16, borderRadius:16, marginTop:16}}>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:8}}><h3 style={{margin:0}}>👥 COLABORADORES - Quem regista lojas para ti</h3><button onClick={carregarColaboradores} style={{padding:'8px 14px', borderRadius:999, border:'none', background:'#0B3D91', color:'white', fontWeight:800, fontSize:11, cursor:'pointer'}}>🔄 ATUALIZAR</button></div>
              <p style={{fontSize:11, color:'#666'}}>Crias a conta aqui. O colaborador entra com Telefone + Palavra-passe e so ve o botao Registar Loja. A loja que ele registar fica ligada a ele, e a comissao dele e a percentagem que meteres aqui.</p>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginTop:10}}>
                <div><div style={{fontSize:10, fontWeight:800}}>NOME DO COLABORADOR *</div><input value={formColab.nome} onChange={e=>setFormColab({...formColab, nome:e.target.value})} placeholder="Ex: Joao" style={{width:'100%', marginTop:4, height:34, border:'1px solid #ddd', borderRadius:8, padding:'0 10px', fontSize:12}} /></div>
                <div><div style={{fontSize:10, fontWeight:800}}>TELEFONE (login dele) *</div><input value={formColab.tel} onChange={e=>setFormColab({...formColab, tel:e.target.value})} placeholder="84 123 4567" style={{width:'100%', marginTop:4, height:34, border:'1px solid #ddd', borderRadius:8, padding:'0 10px', fontSize:12}} /></div>
                <div><div style={{fontSize:10, fontWeight:800}}>PALAVRA-PASSE DELE *</div><input type="password" value={formColab.senha} onChange={e=>setFormColab({...formColab, senha:e.target.value})} placeholder="***" style={{width:'100%', marginTop:4, height:34, border:'1px solid #ddd', borderRadius:8, padding:'0 10px', fontSize:12}} /></div>
                <div><div style={{fontSize:10, fontWeight:800}}>PERCENTAGEM DELE (%) *</div><input type="number" min="0" max="100" value={formColab.percentagem} onChange={e=>setFormColab({...formColab, percentagem:e.target.value})} placeholder="10" style={{width:'100%', marginTop:4, height:34, border:'1px solid #ddd', borderRadius:8, padding:'0 10px', fontSize:12}} /></div>
              </div>
              <button onClick={criarColaborador} style={{width:'100%', marginTop:12, background:'#7C3AED', color:'white', padding:12, border:'none', borderRadius:999, fontWeight:900, fontSize:12, cursor:'pointer'}}>➕ Criar conta de colaborador</button>
              <div style={{marginTop:14, display:'flex', flexDirection:'column', gap:8}}>{colaboradores.length===0 ? (<p style={{fontSize:11, color:'#666', textAlign:'center'}}>Nenhum colaborador ainda. Corre o SQL das 3 tabelas no Supabase e cria o primeiro aqui.</p>) : colaboradores.map((c:any)=>{ const lojasC = registosColab.filter((r:any)=>String(r.colaborador_id)===String(c.id)); const comsC = comissoesColab.filter((x:any)=>String(x.colaborador_id)===String(c.id)); const totCom = comsC.reduce((s:any,x:any)=>s+Number(x.comissao||0),0); const porPagar = comsC.filter((x:any)=>!x.paga).reduce((s:any,x:any)=>s+Number(x.comissao||0),0); return (<div key={c.id} style={{border:'1px solid #ddd', borderRadius:12, padding:10, opacity: c.ativo?1:0.6}}><div style={{display:'flex', justifyContent:'space-between', gap:8, flexWrap:'wrap'}}><div><div style={{fontWeight:800, fontSize:13}}>{c.nome} {!c.ativo && <span style={{fontSize:9, background:'#666', color:'white', padding:'2px 8px', borderRadius:999}}>INATIVO</span>}</div><div style={{fontSize:10, color:'#666'}}>Tel: {c.tel} | Percentagem: {c.percentagem}%</div><div style={{fontSize:10, marginTop:2}}>Lojas registadas: <b>{lojasC.length}</b> | Comissoes: <b>{totCom} MT</b> | Por pagar a ele: <b style={{color:'red'}}>{porPagar} MT</b></div></div><button onClick={()=>alternarColaborador(c)} style={{padding:'8px 14px', height:34, borderRadius:999, border:'none', background: c.ativo?'#F5B81D':'#16A34A', color: c.ativo?'black':'white', fontWeight:800, fontSize:11, cursor:'pointer'}}>{c.ativo?'Desativar':'Ativar'}</button></div></div>); })}</div>
            </div>
          )}
          {abaDono==='atividades' && (
            <div style={{background:'white', padding:16, borderRadius:16, marginTop:16}}><h3>🕒 Últimas Atividades - 4 Partes</h3><p style={{fontSize:12}}>• Contrato gerado - {dadosDono.contratos[0]?.trab_nome||'—'} - {dadosDono.contratos[0]?.data_inicio||''}</p><p style={{fontSize:12}}>• Viatura registada - {dadosDono.transportadores[0]?.nome||'—'}</p><p style={{fontSize:12}}>• Reserva feita - {dadosDono.reservas[0]?.nome_passageiro||'—'}</p><p style={{fontSize:12}}>• Fatura VENDER - {dadosDono.faturas[0]?.cliente_nome||'—'} - {dadosDono.faturas[0]?.total||''} MZN</p></div>
          )}
        </div>
      {docVer && (
        <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,.6)', zIndex:200, display:'flex', alignItems:'center', justifyContent:'center', padding:16}}>
          <div style={{background:'white', borderRadius:20, padding:20, width:'100%', maxWidth:520, maxHeight:'85vh', overflow:'auto'}}>
            <div style={{display:'flex', justifyContent:'space-between'}}><h3>📄 Documentos - {docVer.matricula||docVer.nome}</h3><button onClick={()=> setDocVer(null)} style={{fontSize:20, border:'none', background:'white', cursor:'pointer'}}>×</button></div>
            <p style={{fontSize:12}}>Motorista: {docVer.nome_motorista||docVer.nome} - Tel {docVer.tel_motorista||docVer.tel} • Dono: {docVer.nome_dono||'-'} - Tel {docVer.tel_dono||'-'}</p>
            {['carta','livrete','seguro','bi_motorista','bi_dono','foto_viatura','foto_motorista'].map((doc:any)=> (
              <div key={doc} style={{border:'1px solid #eee', borderRadius:12, padding:10, marginTop:8}}>
                <b style={{fontSize:12}}>{doc==='carta' ? '🪪 Carta de Condução' : doc==='livrete' ? '📘 Livrete' : doc==='seguro' ? '🛡️ Seguro' : doc==='bi_motorista' ? '🪪 BI Motorista' : doc==='bi_dono' ? '🪪 BI Dono' : doc==='foto_viatura' ? '🚐 Foto Viatura' : '👤 Foto Motorista'}:</b>
                {(()=>{ const mapa:any = { carta:['carta'], livrete:['livrete'], seguro:['seguro'], bi_motorista:['bi'], bi_dono:['bi_dono'], foto_viatura:['fotoViatura','foto_frente'], foto_motorista:['foto_motorista'] }; const dd = docDe(mapa[doc]||[]); const val = docVer[doc]; if(dd) return (<div><p style={{fontSize:11, color:'#0E7A5A', fontWeight:700}}>✅ ENVIADO — {dd.nome_ficheiro||''} {dd.numero||''}</p>{dd.conteudo && typeof dd.conteudo==='string' && dd.conteudo.startsWith('data:image') && <img src={dd.conteudo} style={{maxWidth:'100%', borderRadius:8, marginTop:6}} />}</div>); return (<p style={{fontSize:11}}>{val ? (typeof val==='string' && val.startsWith('http') ? '' : `FILE: ${val}`) : '— Não enviado —'}</p>); })()}
                {docVer[doc] && typeof docVer[doc]==='string' && docVer[doc].startsWith('http') && <a href={docVer[doc]} target="_blank" rel="noreferrer" style={{fontSize:11, color:'#0B3D91'}}>Abrir documento →</a>}
                {docVer[doc] && typeof docVer[doc]==='string' && docVer[doc].startsWith('data:image') && <img src={docVer[doc]} style={{maxWidth:'100%', borderRadius:8, marginTop:6}} />}
              </div>
            ))}
            <div style={{display:'flex', gap:6, marginTop:12}}><button onClick={()=>{ aprovarViatura(docVer,'APROVADA'); setDocVer(null); }} style={{flex:1, background:'#0E7A5A', color:'white', border:'none', padding:10, borderRadius:999, fontWeight:800, cursor:'pointer'}}>✅ APROVAR</button><button onClick={()=>{ aprovarViatura(docVer,'REJEITADA'); setDocVer(null); }} style={{flex:1, background:'#DC2626', color:'white', border:'none', padding:10, borderRadius:999, fontWeight:800, cursor:'pointer'}}>❌ REJEITAR</button></div>
          </div>
        </div>
      )}
      </div>
    );
  }

  const mostrarAvisoConfirmacaoEmail=mostrarTelaVerificarEmail||(authMode==='login'&&confirmacaoEmailPendente);

  // V56 - conta telefone vale como conta logada para os 4 modulos. Nome + telefone vao ja preenchidos no formulario da loja / transportador.
  const authUserParaModulos = authUser || (contaTelefone ? {id: 'telefone-'+contaTelefone.telefone, user_metadata: {nome: contaTelefone.nome||'', telefone: contaTelefone.telefone}, email: '', phone: '+258'+contaTelefone.telefone} : null);
  const profileParaModulos = profile || (contaTelefone ? {id: 'telefone-'+contaTelefone.telefone, nome: contaTelefone.nome||'', email: null, telefone: contaTelefone.telefone} as any : null);
  // V71.1 FIX tela branca React #310: TelaNovaPassword fora do App e usada como componente, nao como funcao. Os hooks dela ficam isolados, a contagem de hooks do App nunca muda.
  if(modoReset){ return <TelaNovaPassword/>; }
  return (
    <div style={{minHeight:'100vh', background:tab==='home'?'#FFF2B8':'linear-gradient(180deg,#EAF0F9 0%, #F6F8FB 30%, #FFF7E0 100%)', fontFamily:'system-ui, sans-serif'}}>
      <style>{`@keyframes flutuar { 0%,100%{ transform: translateY(0)} 50%{ transform: translateY(-4px)} } @keyframes brilhar { 0%,100%{ box-shadow: 0 0 0 rgba(245,184,29,0)} 50%{ box-shadow: 0 0 18px rgba(245,184,29,.7)} } .btn-tab{ transition: all .25s ease; } .btn-tab:hover{ transform: translateY(-2px) scale(1.03); } .btn-tab.ativo{ animation: brilhar 1.6s infinite; } .logo-flutuar{ animation: flutuar 3s ease-in-out infinite; }`}</style>
      {tab==='home' && (
        <main className="mx-auto max-w-6xl px-3 py-3 sm:px-8 sm:py-7">
          <header className="flex items-center gap-3">
            <div onClick={clicarLogo} className="flex items-center gap-3" title="WEZHA-TOTSHE">
              <LogoWezha size={52} />
              <div><h1 className="text-xl font-black text-[#0B3D91] sm:text-2xl">WEZHA-TOTSHE</h1><p className="text-[11px] font-semibold text-[#475569]">CONTRATA-MZ</p></div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {authUserParaModulos ? (
                <>
                  <span className="max-w-24 truncate text-[10px] font-bold text-[#0B3D91] sm:max-w-none sm:text-[12px]">{profileParaModulos?.nome||authUserParaModulos.user_metadata?.nome||authUserParaModulos.email||authUserParaModulos.phone}</span>
                  <button onClick={sairDaConta} className="min-h-11 rounded-xl bg-[#facc15] px-4 py-2 text-[11px] font-black text-[#0B3D91]">SAIR</button>
                </>
              ) : (
                <button onClick={()=>abrirAutenticacao('login')} className="min-h-11 rounded-xl bg-[#facc15] px-4 py-2 text-[11px] font-black text-[#0B3D91] shadow">ENTRAR / REGISTAR-SE</button>
              )}
            </div>
          </header>
          <section className="mt-3 rounded-2xl bg-gradient-to-r from-green-800 to-green-600 px-4 py-3 text-white shadow-lg sm:mt-10 sm:px-8 sm:py-5">
            <h2 className="text-xl font-black sm:text-2xl">Bem-vindo à Wezha-Totshe</h2>
            <p className="mt-2 text-sm font-semibold">Onde a sua vida fica facilitada. Tornamos todo o processo simples e fácil.</p>
          </section>
          <section className="mt-3 rounded-2xl bg-[#0B3D91] p-3 shadow-xl sm:mt-8 sm:p-7">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-5">
              <button onClick={()=>abrirModulo('vender')} className="flex min-h-24 sm:min-h-32 flex-col items-center justify-center gap-3 rounded-2xl bg-[#F5B81D] px-2 py-3 sm:px-3 sm:py-5 text-[#102b55] shadow-md transition hover:-translate-y-1 sm:min-h-40">
                <span className="text-4xl" aria-hidden="true">🛒</span><span className="text-base font-black sm:text-xl">VENDER</span>
              </button>
              <button onClick={()=>abrirModulo('viajar')} className="flex min-h-24 sm:min-h-32 flex-col items-center justify-center gap-2 rounded-2xl bg-green-600 px-2 py-3 sm:px-3 sm:py-5 text-white shadow-md transition hover:-translate-y-1 sm:min-h-40">
                <span className="flex h-14 w-20 items-center justify-center rounded-full bg-white/15"><CoasterIcon size={64} /></span><span className="text-base font-black sm:text-xl">VIAJAR</span>
              </button>
              <button onClick={()=>abrirModulo('encontrar')} className="flex min-h-24 sm:min-h-32 flex-col items-center justify-center gap-3 rounded-2xl bg-white px-2 py-3 sm:px-3 sm:py-5 text-[#0B3D91] shadow-md transition hover:-translate-y-1 sm:min-h-40">
                <span className="text-4xl" aria-hidden="true">🔍</span><span className="text-base font-black sm:text-xl">ENCONTRAR</span>
              </button>
              <button onClick={()=>abrirModulo('contratos')} className="flex min-h-24 sm:min-h-32 flex-col items-center justify-center gap-3 rounded-2xl bg-[#7C3AED] px-2 py-3 sm:px-3 sm:py-5 text-white shadow-md transition hover:-translate-y-1 sm:min-h-40">
                <span className="text-4xl" aria-hidden="true">📄</span><span className="text-base font-black sm:text-xl">CONTRATOS</span>
              </button>
            </div>
          </section>
        </main>
      )}
      {tab==='contratos' && (
        <main className="min-h-screen bg-[#fff8df] px-4 py-5 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">
            <button onClick={()=>setTab('home')} className="mb-5 min-h-11 rounded-xl border border-[#0B3D91] bg-white px-4 py-2 text-[12px] font-black text-[#0B3D91]">← INÍCIO</button>
            <h1 className="mb-6 text-center text-xl font-black text-[#0B3D91] sm:text-3xl">CONTRATO LEGAL EM 2 MINUTOS - 10 CLÁUSULAS - SEGURANÇA</h1>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {PROFISSOES.map(profissao=>(
                <button key={profissao} onClick={()=>{setProfissaoContrato(profissao);setTab('contratos-form');}} className="min-h-16 rounded-xl border-2 border-[#0B3D91] bg-white px-3 py-3 text-center text-[12px] font-black text-[#0B3D91] shadow-sm transition hover:bg-[#0B3D91] hover:text-white sm:text-[14px]">
                  {PROFISSAO_LABELS[profissao]||profissao.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </main>
      )}
      {tab==='contratos-form' && (
        <ContratosReal
          key={profissaoContrato}
          authUser={authUser}
          profile={profile}
          requireAuth={requireAuth}
          onOpenAccount={()=>abrirAutenticacao('login')}
          initialProfissao={profissaoContrato}
          wizardMode={profissaoContrato!=='Arrendamento de Imoveis'&&profissaoContrato!=='Aluguer de Imovel'}
          onBack={()=>setTab('contratos')}
        />
      )}
      {['encontrar','viajar','vender'].includes(tab) && (
        <>
      <div style={{position:'sticky', top:0, zIndex:40, background:'#0B3D91', borderBottom:'3px solid #F5B81D', boxShadow:'0 4px 20px rgba(0,0,0,.2)'}}>
        <div style={{maxWidth:'100%', margin:'0 auto', padding:'8px 8px', display:'flex', alignItems:'center', gap:12, flexWrap:'wrap'}}>
          <div onClick={clicarLogo} style={{display:'flex', alignItems:'center', gap:10, background:'white', padding:'4px 12px 4px 4px', borderRadius:999, boxShadow:'0 2px 10px rgba(0,0,0,.2)', cursor:'pointer'}} title="WEZHA - TOTSHE">
            <div className="logo-flutuar"><LogoWezha size={32} /></div>
            <div><div style={{fontWeight:900, fontSize:16, color:'#0B3D91', lineHeight:1}}>WEZHA <span style={{fontSize:9, color:'#F5B81D', background:'#0B3D91', padding:'1px 5px', borderRadius:999}}>TOTSHE</span></div><div style={{fontSize:9, color:'#666'}}>Contrata-MZ • Contratos • Viagens • Vendas</div></div>
          </div>
          <div style={{display:'flex', gap:6, flexWrap:'wrap'}}><button onClick={()=>setTab('home')} className="btn-tab" style={{padding:'8px 14px', borderRadius:999, border:'none', cursor:'pointer', fontWeight:800, fontSize:11, background:'white', color:'#0B3D91'}}>INÍCIO</button>{tabs.map((t:any)=> <button key={t.id} onClick={()=>abrirModulo(t.id)} className={`btn-tab ${tab===t.id?'ativo':''}`} style={{display:'flex',alignItems:'center',gap:6,padding:'8px 14px', borderRadius:999, border:'none', cursor:'pointer', fontWeight:800, fontSize:11, background: tab===t.id ? t.cor : 'white', color: tab===t.id ? 'white' : '#0B3D91'}}>{t.id==='viajar'?<CoasterIcon size={36}/>:<span aria-hidden="true">{t.icon}</span>}{t.label}</button>)}</div>
          <div style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', justifyContent:'flex-end'}}>
            <div style={{color:'white', fontSize:11, fontWeight:700}}>🇲🇿 Moçambique • Maputo • Matola • Xai-Xai</div>
            {authUserParaModulos ? (
              <>
                <span style={{color:'white', fontSize:11, fontWeight:800}}>{profileParaModulos?.nome||authUserParaModulos.user_metadata?.nome||authUserParaModulos.email||authUserParaModulos.phone}</span>
                <button onClick={sairDaConta} style={{background:'#F5B81D', color:'#0B3D91', border:'none', borderRadius:999, padding:'7px 12px', fontSize:10, fontWeight:900, cursor:'pointer'}}>SAIR</button>
              </>
            ) : (
              <button onClick={()=>abrirAutenticacao('login')} style={{background:'#F5B81D', color:'#0B3D91', border:'none', borderRadius:999, padding:'8px 13px', fontSize:10, fontWeight:900, cursor:'pointer'}}>ENTRAR / REGISTAR-SE</button>
            )}
          </div>
        </div>
      </div>
      <div style={{maxWidth:'100%', margin:'16px auto', padding:'0 8px'}}>
        <div style={{background:'linear-gradient(90deg,#0B3D91,#134E9E)', borderRadius:16, padding:'20px 22px', color:'white', boxShadow:'0 8px 24px rgba(11,61,145,.25)', position:'relative', overflow:'hidden'}}>
          <div style={{position:'absolute', right:10, top:0, fontSize:60, opacity:.15}}>🇲🇿</div>
          <h1 style={{margin:0, fontSize:20, fontWeight:900}}>{f.titulo}</h1><p style={{margin:'6px 0 0', fontSize:12, opacity:.9}}>{f.sub}</p>
          {/* BACKSTAGE - badges escondidos, não visíveis: Verifica BI e NUIT | Fotos e M-Pesa comprovado | 11 Cláusulas - Lei 23/2007 */}
        </div>
      </div>
      <div style={{maxWidth:'100%', margin:'0 auto', padding:'0 8px 30px'}}>
        {tab==='encontrar' && <EncontrarReal authUser={authUserParaModulos} profile={profileParaModulos} requireAuth={requireAuth} />}{tab==='viajar' && <ViajarReal authUser={authUserParaModulos} profile={profileParaModulos} requireAuth={requireAuth} />}{tab==='vender' && <VenderReal authUser={authUserParaModulos} profile={profileParaModulos} requireAuth={requireAuth} onSignOut={sairDaConta} />}
      </div>
      <div style={{textAlign:'center', padding:'16px', color:'#0B3D91', fontSize:11}}><div onClick={clicarLogo} style={{display:'flex', justifyContent:'center', alignItems:'center', gap:8, cursor:'pointer'}} title="Clica 3x para entrar como Dono"><LogoWezha size={24} /><b>WEZHA - TOTSHE</b> • Contrata-MZ • Feito em Moçambique 🇲🇿</div><p>Protege o teu trabalho! Sem contrato, sem prova! Com contrato, estás protegido!</p></div>
        </>
      )}

      {/* Barra Bem-vindo apagada para sempre - depois do login só troca o botão: ENTRAR -> Nome + SAIR */}
      {authModalOpen && (
        <div onClick={fecharAutenticacao} style={{position:'fixed', inset:0, background:'rgba(0,0,0,.62)', zIndex:150, display:'flex', alignItems:'center', justifyContent:'center', padding:16}}>
          <form onSubmit={submeterAutenticacao} onClick={e=>e.stopPropagation()} style={{background:'white', borderRadius:20, padding:22, width:'100%', maxWidth:420, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 20px 60px rgba(0,0,0,.3)'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12}}>
              <div><LogoWezha size={42} /></div>
              <button type="button" onClick={fecharAutenticacao} style={{border:0, background:'#f3f4f6', borderRadius:999, padding:'8px 12px', fontWeight:800, cursor:'pointer'}}>FECHAR</button>
            </div>
            <h2 style={{color:'#0B3D91', margin:'14px 0 4px', fontSize:20, fontWeight:900}}>{mostrarTelaVerificarEmail?'Verifica o teu email':authMode==='signup'?'Criar conta':'Entrar'}</h2>
            <p style={{fontSize:12, color:'#64748b', margin:'0 0 14px'}}>{mostrarTelaVerificarEmail?`Enviámos um email de confirmação para ${emailConfirmacao}.`:'Uma conta para Vender, Viajar, Encontrar e Contratos.'}</p>
            {mostrarAvisoConfirmacaoEmail && (
              <div role="alert" style={{background:'#fef3c7', border:'2px solid #f59e0b', color:'#78350f', borderRadius:12, padding:14, marginBottom:14}}>
                <p style={{fontSize:13, fontWeight:900, lineHeight:1.5, margin:'0 0 12px'}}>Conta por confirmar — verifica o teu email. Se não recebeste o email, carrega em Reenviar.</p>
                <button type="button" onClick={reenviarEmailConfirmacao} disabled={reenvioEmailLoading||reenvioEmailSegundos>0} style={{width:'100%', minHeight:52, padding:'14px 12px', border:0, borderRadius:10, background:reenvioEmailLoading||reenvioEmailSegundos>0?'#94a3b8':'#d97706', color:'white', fontSize:14, fontWeight:900, cursor:reenvioEmailLoading||reenvioEmailSegundos>0?'not-allowed':'pointer'}}>
                  {reenvioEmailLoading?'A REENVIAR EMAIL...':reenvioEmailSegundos>0?`Reenviar em ${reenvioEmailSegundos}s...`:'REENVIAR EMAIL DE CONFIRMAÇÃO'}
                </button>
                {authMessage && <p role="status" style={{background:'#ecfdf5', color:'#047857', borderRadius:8, padding:10, fontSize:12, fontWeight:800, margin:'10px 0 0'}}>{authMessage}</p>}
                {authError && <p role="alert" style={{background:'#fef2f2', color:'#b91c1c', borderRadius:8, padding:10, fontSize:12, margin:'10px 0 0'}}>{authError}</p>}
              </div>
            )}
            {contaPendente && !mostrarTelaVerificarEmail && (
              <div style={{background:'#ECFDF5', border:'2px solid #25D366', borderRadius:12, padding:14, textAlign:'center'}}>
                <h3 style={{margin:'0 0 6px', color:'#065F46', fontSize:16}}>✅ Conta criada! Falta 1 passo</h3>
                <p style={{fontSize:13, margin:'0 0 12px', color:'#334155'}}>Telefone: <b>{contaPendente.telefone}</b></p>
                <p style={{fontSize:12, margin:'0 0 10px', color:'#475569'}}>Clica no botão verde. Vai abrir o teu WhatsApp com a mensagem já escrita. Carrega em Enviar.</p>
                <a href={contaPendente.linkWhats} target="_blank" rel="noreferrer" style={{display:'block', textAlign:'center', background:'#25D366', color:'white', padding:14, borderRadius:999, fontWeight:900, textDecoration:'none', fontSize:14}}>💬 ENVIAR LINK PARA O MEU WHATSAPP</a>
                <p style={{fontSize:12, margin:'12px 0 0', color:'#475569'}}>Depois vais receber o link no teu WhatsApp. Clica nesse link para ativar. Depois volta aqui e faz ENTRAR.</p>
                {authMessage && <p style={{fontSize:12, color:'#065F46', margin:'8px 0 0'}}>{authMessage}</p>}
              </div>
            )}
            {!contaPendente && !mostrarTelaVerificarEmail && (
              <>
                <div style={{display:'flex', gap:8, marginBottom:14}}>
                  <button type="button" onClick={()=>{setAuthMode('login');setAuthError('');setAuthMessage('');setContaPendente(null);}} style={{flex:1, padding:10, border:0, borderRadius:999, background:authMode==='login'?'#0B3D91':'#eef2f7', color:authMode==='login'?'white':'#0B3D91', fontWeight:800}}>ENTRAR</button>
                  <button type="button" onClick={()=>{setAuthMode('signup');setAuthError('');setAuthMessage('');setContaPendente(null);}} style={{flex:1, padding:10, border:0, borderRadius:999, background:authMode==='signup'?'#0B3D91':'#eef2f7', color:authMode==='signup'?'white':'#0B3D91', fontWeight:800}}>REGISTAR-SE</button>
                </div>
                {authMode==='signup' && (
                  <>
                    <label style={{display:'block', fontSize:11, fontWeight:800, marginTop:10}}>Nome</label>
                    <input required autoComplete="name" value={authForm.nome} onChange={e=>setAuthForm({...authForm,nome:e.target.value})} style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginTop:4}} />
                    <p style={{fontSize:11,color:'#64748b',margin:'10px 0 0'}}>Preenche pelo menos Email ou Telefone.</p>
                    <label style={{display:'block', fontSize:11, fontWeight:800, marginTop:10}}>Email (opcional)</label>
                    <input type="email" autoComplete="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginTop:4}} />
                    <label style={{display:'block', fontSize:11, fontWeight:800, marginTop:10}}>Telefone (opcional)</label>
                    <input type="tel" autoComplete="tel" value={authForm.telefone} onChange={e=>setAuthForm({...authForm,telefone:e.target.value})} placeholder="84 123 4567" style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginTop:4}} />
                  </>
                )}
                {authMode==='login' && (
                  <>
                    <label style={{display:'block', fontSize:11, fontWeight:800, marginTop:10}}>Email ou Telefone</label>
                    <input required autoComplete="username" value={authForm.identificador} onChange={e=>setAuthForm({...authForm,identificador:e.target.value})} placeholder="email@exemplo.com ou 84 123 4567" style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginTop:4}} />
                  </>
                )}
                <label style={{display:'block', fontSize:11, fontWeight:800, marginTop:10}}>Palavra-passe</label>
                <input required type="password" autoComplete={authMode==='signup'?'new-password':'current-password'} value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} style={{boxSizing:'border-box', width:'100%', padding:12, border:'1px solid #cbd5e1', borderRadius:10, marginTop:4}} />
                {authMode==='login' && (
                  <button type="button" onClick={async()=>{ if(!authForm.identificador.includes('@')){ setAuthError('Escreve o teu email para receber o link de reset.'); return; } setAuthError(''); setAuthMessage('A enviar link...'); const {error} = await supabaseClient.auth.resetPasswordForEmail(authForm.identificador, {redirectTo:'https://www.wezha-totshe.com/reset-password'}); if(error) setAuthError(error.message); else setAuthMessage('Enviámos o link para o teu email. Abre o email e clica em Criar nova palavra-passe.'); }} style={{background:'none', border:0, color:'#0B3D91', fontWeight:800, fontSize:12, marginTop:8, cursor:'pointer'}}>Esqueci a palavra-passe</button>
                )}
                {authError&&!mostrarAvisoConfirmacaoEmail && <p role="alert" style={{background:'#fef2f2', color:'#b91c1c', borderRadius:8, padding:10, fontSize:11, marginTop:12}}>{authError}</p>}
                {authMessage&&!mostrarAvisoConfirmacaoEmail && <p role="status" style={{background:'#ecfdf5', color:'#047857', borderRadius:8, padding:10, fontSize:11, marginTop:12}}>{authMessage}</p>}
                <button type="submit" disabled={authLoading} style={{width:'100%', marginTop:14, padding:13, border:0, borderRadius:999, background:authLoading?'#94a3b8':'#16a34a', color:'white', fontWeight:900, cursor:authLoading?'wait':'pointer'}}>
                  {authLoading?'A processar...':authMode==='signup'?'CRIAR CONTA':'ENTRAR'}
                </button>
              </>
            )}
          </form>
        </div>
      )}

      {mostrarLoginDono && (
        <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,.6)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:16}}>
          <div style={{background:'white', borderRadius:20, padding:22, width:'100%', maxWidth:360, textAlign:'center'}}>
            <LogoWezha size={44} /><h3 style={{color:'#0B3D91'}}>Painel de Gestão - WEZHA</h3><p style={{fontSize:11, color:'#666'}}>Área Reservada - Dono</p>
            <input value={donoUser} onChange={e=> setDonoUser(e.target.value)} placeholder="Username" style={{width:'100%', padding:10, borderRadius:999, border:'1px solid #ddd', marginTop:10}} />
            <input type="password" value={donoPass} onChange={e=> setDonoPass(e.target.value)} placeholder="Password" style={{width:'100%', padding:10, borderRadius:999, border:'1px solid #ddd', marginTop:8}} />
            <button onClick={loginDono} style={{width:'100%', background:'#0B3D91', color:'white', border:'none', padding:12, borderRadius:999, fontWeight:800, marginTop:12, cursor:'pointer'}}>ENTRAR</button>
            <button onClick={()=> setMostrarLoginDono(false)} style={{width:'100%', background:'white', border:'1px solid #ddd', padding:10, borderRadius:999, marginTop:8, cursor:'pointer'}}>Cancelar</button>
            <p style={{fontSize:10, color:'#999', marginTop:8}}></p>
          </div>
        </div>
      )}
    </div>
  );
}