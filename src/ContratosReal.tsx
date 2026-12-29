// @ts-nocheck
// CONTRATOS - FASE 1 REAL - 100% REAL - Sem Mock
// Base: ContratosReal.tsx 19KB - Melhorias:
// 1) PDF com 11 CLAUSULAS COMPLETAS (texto legal)
// 2) ASSINATURA REAL - desenhar com dedo/mouse + nome + BI + data (nao so checkbox)
// 3) CONTA REAL - sem conta_Date.now() - sem login nao cria nem ve contratos
// 4) PDF direto + WhatsApp para o contratado ao criar
// 5) VALIDACAO - Tel 9 digitos (82-89), Valor > 0, Data inicio
// 6) SEGURANCA - sem login lista = [] (nao mostra contratos dos outros)
// 7) EDITAR / APAGAR / PESQUISAR
import React, { useState, useEffect, useRef } from 'react';
import { supabase, type UserProfile } from './supabase';

const normTel = (t:any) => String(t||'').replace(/\D/g,'').replace(/^258/,'');
const isTelMZ = (t:any) => { const n=normTel(t); return n.length===9 && /^8[2-9]/.test(n); };
const PAISES = [
  { codigo:'MZ', nome:'Moçambique', telefone:'258' },
  { codigo:'ZA', nome:'África do Sul', telefone:'27' },
  { codigo:'AO', nome:'Angola', telefone:'244' },
  { codigo:'BW', nome:'Botswana', telefone:'267' },
  { codigo:'ZW', nome:'Zimbabwe', telefone:'263' },
  { codigo:'MW', nome:'Malawi', telefone:'265' },
  { codigo:'ZM', nome:'Zâmbia', telefone:'260' },
  { codigo:'TZ', nome:'Tanzânia', telefone:'255' },
  { codigo:'KE', nome:'Quénia', telefone:'254' },
  { codigo:'UG', nome:'Uganda', telefone:'256' },
  { codigo:'RW', nome:'Ruanda', telefone:'250' },
  { codigo:'BI', nome:'Burundi', telefone:'257' },
  { codigo:'LS', nome:'Lesoto', telefone:'266' },
  { codigo:'SZ', nome:'Eswatini', telefone:'268' },
  { codigo:'NA', nome:'Namíbia', telefone:'264' },
  { codigo:'NG', nome:'Nigéria', telefone:'234' },
  { codigo:'GH', nome:'Gana', telefone:'233' },
  { codigo:'SN', nome:'Senegal', telefone:'221' },
  { codigo:'CV', nome:'Cabo Verde', telefone:'238' },
  { codigo:'GW', nome:'Guiné-Bissau', telefone:'245' },
  { codigo:'ST', nome:'São Tomé e Príncipe', telefone:'239' },
  { codigo:'PT', nome:'Portugal', telefone:'351' },
  { codigo:'BR', nome:'Brasil', telefone:'55' },
  { codigo:'US', nome:'Estados Unidos', telefone:'1' },
  { codigo:'CA', nome:'Canadá', telefone:'1' },
  { codigo:'GB', nome:'Reino Unido', telefone:'44' },
  { codigo:'FR', nome:'França', telefone:'33' },
  { codigo:'DE', nome:'Alemanha', telefone:'49' },
  { codigo:'ES', nome:'Espanha', telefone:'34' },
  { codigo:'IT', nome:'Itália', telefone:'39' },
  { codigo:'IN', nome:'Índia', telefone:'91' },
  { codigo:'CN', nome:'China', telefone:'86' },
  { codigo:'AE', nome:'Emirados Árabes Unidos', telefone:'971' },
  { codigo:'AU', nome:'Austrália', telefone:'61' },
  { codigo:'JP', nome:'Japão', telefone:'81' }
];
const obterPaisSelecionado = (codigo:any) => PAISES.find(p=>p.codigo===codigo)||PAISES[0];
const codigoPaisContrato = (contrato:any) => contrato?.pais_codigo||PAISES.find(p=>p.nome===contrato?.pais)?.codigo||'MZ';
const MOEDAS_PAIS:Record<string,string> = {
  MZ:'MZN', ZA:'ZAR', AO:'AOA', BW:'BWP', ZW:'ZWG', MW:'MWK', ZM:'ZMW', TZ:'TZS',
  KE:'KES', UG:'UGX', RW:'RWF', BI:'BIF', LS:'LSL', SZ:'SZL', NA:'NAD', NG:'NGN',
  GH:'GHS', SN:'XOF', CV:'CVE', GW:'XOF', ST:'STN', PT:'EUR', BR:'BRL', US:'USD',
  CA:'CAD', GB:'GBP', FR:'EUR', DE:'EUR', ES:'EUR', IT:'EUR', IN:'INR', CN:'CNY',
  AE:'AED', AU:'AUD', JP:'JPY'
};
const obterMoedaPais = (codigo:any) => MOEDAS_PAIS[codigo]||codigo;
const obterCamposPais = (codigo:any) => {
  const campos:any = {
    MZ: { documento:'BI', fiscal:'NUIT', registo:'NUEL', endereco:'Rua / Bairro / Cidade / Província' },
    PT: { documento:'Cartão de Cidadão', fiscal:'NIF', registo:'NIF', endereco:'Rua / Localidade / Código Postal' },
    BR: { documento:'CPF', fiscal:'', registo:'CNPJ', endereco:'Rua / Bairro / Cidade / Estado' },
    AO: { documento:'BI', fiscal:'NIF', registo:'NIF', endereco:'Rua / Bairro / Cidade / Província' },
  };
  return campos[codigo]||{documento:'Documento de identificação',fiscal:'Nº de identificação fiscal',registo:'Nº de registo',endereco:'Rua / Bairro / Cidade / Província / Região'};
};
const rotuloTipoAnexo = (tipo:string,codigo:any) => {
  const campos=obterCamposPais(codigo);
  if(tipo==='Foto BI Contratante') return `Foto ${campos.documento} Contratante`;
  if(tipo==='Foto BI Contratado') return `Foto ${campos.documento} Contratado`;
  if(tipo==='NUIT Contratante (opcional)') return `${campos.fiscal||campos.registo} Contratante (opcional)`;
  if(tipo==='NUIT Contratado (opcional)') return `${campos.fiscal||campos.documento} Contratado (opcional)`;
  return tipo;
};
const nuitContratadoPais = (codigo:any,valor:any) => {
  const campos=obterCamposPais(codigo);
  return campos.fiscal&&campos.fiscal!==campos.documento ? valor : '';
};
const validarTelefonePais = (telefone:any,pais:any) => {
  const {codigo,telefone:indicativo}=obterPaisSelecionado(pais);
  const digits=String(telefone||'').replace(/\D/g,'').replace(/^00/,'');
  const local=digits.startsWith(indicativo) && digits.length>indicativo.length+6
    ? digits.slice(indicativo.length)
    : digits.replace(/^0/,'');
  return codigo==='MZ' ? isTelMZ(local) : local.length>=7 && local.length<=12;
};
const telefoneWhatsApp = (telefone:any,pais:any) => {
  const indicativo=obterPaisSelecionado(pais).telefone;
  const digits=String(telefone||'').replace(/\D/g,'').replace(/^00/,'');
  if(digits.startsWith(indicativo) && digits.length>indicativo.length+6) return digits;
  return indicativo+digits.replace(/^0/,'');
};
const CLAUSULAS = [
  { id:1, titulo:"País e partes", short:"Quem contrata e quem presta o serviço" },
  { id:2, titulo:"Objeto e tarefas", short:"O que será feito" },
  { id:3, titulo:"Horario e local", short:"Quando e onde" },
  { id:4, titulo:"Salario e pagamento", short:"Quanto e como paga" },
  { id:5, titulo:"Alimentacao e alojamento", short:"Beneficios" },
  { id:6, titulo:"Folgas e ferias", short:"Descanso legal" },
  { id:7, titulo:"Periodo experimental", short:"Teste inicial" },
  { id:8, titulo:"Deveres do contratado", short:"Obrigações" },
  { id:9, titulo:"Deveres do contratante", short:"Obrigações" },
  { id:10, titulo:"Rescisão e multas", short:"Fim do contrato" },
  { id:11, titulo:"Disposições finais", short:"Assinaturas" },
];

export const PROFISSOES = ["Pedreiro","Carpinteiro","Domestica","Motorista","Eletricista","Jardineiro","Seguranca","Canalizador","Pintor","Mecanico","Babysitter","Serralheiro","Servicos/Consultorias","Aluguer de Imovel","Arrendamento de Imoveis","Outros/Particular"];
const formatarProfissao=(profissao:string)=>({
  Domestica:'Doméstica',
  Seguranca:'Segurança',
  Mecanico:'Mecânico',
  'Servicos/Consultorias':'Serviços/Consultorias',
  'Aluguer de Imovel':'Aluguer de Imóvel',
  'Arrendamento de Imoveis':'Arrendamento de Imóveis',
  'Outros/Particular':'Outros/Particular'
}[profissao]||profissao);
const PASSOS_TRABALHO = [
  'CONTRATANTE',
  'CONTRATADO',
  'CLÁUSULA 1 - OBJECTO E TAREFAS',
  'CLÁUSULA 2 - HORÁRIO E LOCAL',
  'CLÁUSULA 3 - SALÁRIO E PAGAMENTO',
  'CLÁUSULAS 4 E 5 - ALIMENTAÇÃO E FOLGAS',
  'CLÁUSULA 6 - PERÍODO EXPERIMENTAL',
  'CLÁUSULAS 7 E 8 - DEVERES DAS PARTES',
  'CLÁUSULA 9 - ANEXOS',
  'CLÁUSULA 10 - ASSINATURAS'
];
const MODELO_TAREFAS: any = {
  "Pedreiro": ["1. Medir e marcar fundações com nível e prumo","2. Fazer fundações e alicerces com betão","3. Levantar paredes com blocos / tijolos","4. Fazer reboco interior e exterior","5. Fazer betonilha e pavimento","6. Colocar azulejos e mosaicos","7. Fazer caixas de esgoto e drenagem","8. Reparar fissuras e infiltrações","9. Garantir obra limpa e organizada","10. Entregar obra com acabamento e fotografia"],
  "Carpinteiro": ["1. Medir, cortar e montar madeira com precisão milimétrica","2. Fabricar portas, janelas, armários e prateleiras","3. Instalar forro de madeira, lambril e deck com acabamento","4. Fazer estrutura de telhado, caibros e ripas","5. Instalar fechaduras, dobradiças e puxadores","6. Lixar, envernizar e pintar madeira","7. Reparar móveis, portas e estruturas de madeira","8. Construir escadas, corrimão e guarda-corpo de madeira","9. Fazer cofragem para betão","10. Entregar com acabamento e fotografado"],
  "Domestica": ["1. Limpeza geral da casa - chão, janelas, casa de banho","2. Lavar, passar e organizar roupa","3. Cozinhar refeições quando necessário","4. Organizar quartos, cozinha e despensa","5. Cuidar de crianças / idosos se combinado","6. Fazer compras da casa com lista","7. Lavar loiça e manter cozinha limpa","8. Regar plantas e cuidar do quintal","9. Receber encomendas e atender porta","10. Deixar casa limpa e organizada no fim do dia"],
  "Motorista": ["1. Conduzir viatura com segurança e pontualidade","2. Verificar óleo, água, pneus e combustível diariamente","3. Transportar passageiros / carga conforme rota","4. Manter viatura limpa por dentro e por fora","5. Registar viagens, combustível e despesas","6. Comunicar avarias e acidentes de imediato","7. Cumprir regras de trânsito e limites de velocidade","8. Ajudar a carregar e descarregar","9. Ter carta, seguro e livrete sempre na viatura","10. Entregar relatório de viagem no fim do dia"],
  "Eletricista": ["1. Instalar fiação, tomadas e interruptores","2. Montar quadro elétrico e disjuntores","3. Instalar candeeiros, ventiladores e AC","4. Fazer testes de segurança e curto-circuito","5. Instalar sistema de terra e proteção","6. Reparar avarias elétricas e quadros","7. Instalar gerador / inversor / painel solar","8. Passar cabos e tubos em paredes","9. Ler planta elétrica e seguir normas","10. Entregar com garantia e testes"],
  "Jardineiro": ["1. Cortar relva e aparar arbustos","2. Podar árvores e plantas","3. Regar plantas e jardim","4. Plantar flores, árvores e relva nova","5. Adubar e tratar pragas","6. Limpar folhas e manter jardim limpo","7. Fazer canteiros e caminhos","8. Instalar sistema de rega","9. Cuidar de vasos e plantas de interior","10. Entregar jardim limpo e fotografado"],
  "Seguranca": ["1. Vigiar entrada, saída e perímetro","2. Controlar quem entra e sai com registo","3. Fazer rondas de 2 em 2 horas","4. Comunicar qualquer suspeita de imediato","5. Não dormir nem sair do posto sem autorização","6. Manter uniforme e identificação","7. Guardar chaves e equipamentos","8. Escrever relatório de turno","9. Ajudar em emergências - fogo, acidente","10. Cumprir regras da empresa e do cliente"],
  "Canalizador": ["1. Instalar canos de água fria e quente","2. Instalar sanitas, lavatórios, chuveiros e torneiras","3. Reparar fugas e entupimentos","4. Instalar tanque, bomba de água e autoclismo","5. Fazer drenagem e esgoto","6. Testar pressão e fugas","7. Instalar esquentador / termoacumulador","8. Desentupir canos e caixas de esgoto","9. Substituir canos velhos e ferrugentos","10. Entregar com testes e garantia"],
  "Pintor": ["1. Preparar paredes - lixar, tapar buracos, primário","2. Pintar paredes interiores e exteriores","3. Pintar tetos, portas e janelas","4. Fazer textura, massa corrida e acabamento","5. Proteger chão e móveis antes de pintar","6. Escolher cores com o cliente","7. Pintar com 2 demãos para cobertura total","8. Limpar respingos e deixar local limpo","9. Pintar grade, portão e estruturas metálicas","10. Entregar com fotografia e garantia"],
  "Mecanico": ["1. Diagnosticar avaria com scanner / teste","2. Fazer revisão - óleo, filtros, velas, correia","3. Reparar motor, caixa e travões","4. Reparar suspensão, direção e pneus","5. Instalar peças novas com garantia","6. Testar viatura depois da reparação","7. Explicar avaria ao cliente antes de reparar","8. Manter oficina limpa e ferramentas organizadas","9. Registar peças usadas e valor","10. Entregar com teste e recibo"],
  "Babysitter": ["1. Cuidar de crianças com atenção e carinho","2. Dar banho, comida e pôr a dormir","3. Ajudar nos trabalhos de casa","4. Brincar e estimular a criança","5. Manter crianças seguras - sem sair sem autorização","6. Comunicar qualquer febre / acidente aos pais","7. Manter quarto e brinquedos organizados","8. Não dar medicamentos sem autorização dos pais","9. Registar refeições e horas de sono","10. Entregar relatório do dia aos pais"],
  "Serralheiro": ["1. Medir, cortar e soldar ferro / alumínio","2. Fabricar portões, grades, janelas e portas","3. Instalar estruturas metálicas e telhados","4. Fazer escadas e corrimão metálicos","5. Reparar portões, fechaduras e dobradiças","6. Pintar estruturas com anti-ferrugem","7. Soldar com segurança e EPI","8. Fazer caixas e suportes metálicos","9. Instalar rede e chapa","10. Entregar com acabamento e fotografia"],
  "Servicos/Consultorias": ["1. Reunir com cliente e entender necessidade","2. Fazer proposta com valor, prazo e entregas","3. Executar serviço conforme combinado","4. Enviar relatório / documento final","5. Fazer 1 revisão incluída","6. Cumprir prazo e comunicar atrasos","7. Guardar sigilo das informações do cliente","8. Emitir recibo / factura","9. Dar garantia do serviço","10. Fazer acompanhamento pós-entrega"],
  "Aluguer de Imovel": ["1. Entregar imovel limpo, com chaves e em bom estado","2. Pagar renda mensal ate ao dia combinado","3. Nao subalugar sem autorizacao escrita do dono","4. Manter imovel limpo e cuidar de portas, janelas e canalizacao","5. Pagar agua, luz e despesas do imovel durante o aluguer","6. Nao fazer obras / alteracoes sem autorizacao do dono","7. Permitir visita do dono com aviso de 24h","8. Devolver imovel no fim do prazo, limpo e com chaves","9. Pagar caucao / deposito e receber de volta se nao houver danos","10. Entregar com inventario e fotografias do estado do imovel"],
  "Arrendamento de Imoveis": ["1. Entregar casa / loja / escritorio com contrato e chaves","2. Pagar renda mensal ate ao dia combinado - M-Pesa / Banco","3. Usar o imovel so para o fim combinado (casa / loja / escritorio)","4. Nao subarrendar nem ceder a terceiros sem autorizacao","5. Manter imovel em bom estado - reparar danos que causar","6. Pagar agua, luz, seguranca e condominio","7. Nao fazer obras estruturais sem autorizacao escrita","8. Avisar 30 dias antes se quiser sair antes do fim","9. Devolver chaves e imovel limpo no fim do arrendamento","10. Fazer vistoria de entrada e saida com fotografias"],
  "Outros/Particular": ["1. Tarefas conforme combinado com o cliente","2. Cumprir horário e prazo","3. Deixar local limpo e organizado","4. Comunicar qualquer problema de imediato","5. Entregar com recibo e fotografia","6. Cumprir regras de segurança","7. Cuidar das ferramentas e material","8. Não desviar material","9. Respeitar a casa / obra do cliente","10. Entregar com qualidade"]
};
const TIPOS_ANEXO = ["Foto BI Contratante","Foto BI Contratado","Foto do local","NUIT Contratante (opcional)","NUIT Contratado (opcional)","Comprovativo M-Pesa","Foto obra / local","CV / Certificado","Logo Tipo / Empresa","Outro documento"];


function textoPessoaContrato(nome:any,pai:any,mae:any,naturalDe:any,documento:any,numero:any,dataEmissao:any,localEmissao:any){
  const v=(x:any)=>String(x??'').trim();
  const partes=[`O ${v(nome)||'________________'}`];
  if(v(pai)||v(mae)) partes.push(`filho de ${v(pai)||'________________'} e de ${v(mae)||'________________'}`);
  if(v(naturalDe)) partes.push(`natural de ${v(naturalDe)}`);
  if(v(numero)) partes.push(`titular do ${v(documento)||'BI'} número ${v(numero)}`);
  if(v(dataEmissao)) partes.push(`emitido em ${v(dataEmissao)}`);
  if(v(localEmissao)) partes.push(`com local de emissão ${v(localEmissao)}`);
  return partes.join(', ');
}

// TEXTO LEGAL COMPLETO - 11 CLAUSULAS - usado no PDF e na vista
function textoClausulas(c:any){
  const tarefas = Array.isArray(c.tarefas)? c.tarefas.join(', ') : (c.tarefas||'');
  const codigoPais=codigoPaisContrato(c);
  const pais=obterPaisSelecionado(codigoPais).nome;
  const profissao=String(c.trab_prof||'serviços contratados').trim();
  const area=profissao.toLowerCase().includes('pedreiro') || ['carpinteiro','eletricista','canalizador','pintor','jardineiro'].some(p=>profissao.toLowerCase().includes(p))
    ? 'serviços de construção civil'
    : profissao.toLowerCase().includes('mecanic') ? 'serviços de mecânica'
    : profissao.toLowerCase().includes('serralh') ? 'serviços de serralharia'
    : `serviços de ${profissao.toLowerCase()}`;
  return [
    (()=>{ const doc=obterCamposPais(codigoPais).documento; const empresa=c.tipo_contratante==='empresa'||(!c.tipo_contratante&&c.nome_empresa); const contratante=empresa?`A empresa ${c.nome_empresa||c.emp_nome||'________________'}${c.nuel?`, titular do ${obterCamposPais(codigoPais).registo} número ${c.nuel}`:''}${c.nome_representante?`, representada por ${c.nome_representante}`:''}`:textoPessoaContrato(c.nome_contratante||c.emp_nome,c.contratante_pai,c.contratante_mae,c.contratante_natural_de,doc,c.bi||c.emp_bi,c.contratante_bi_emissao_data,c.contratante_bi_emissao_local); const contratado=textoPessoaContrato(c.trab_nome,c.contratado_pai,c.contratado_mae,c.contratado_natural_de,doc,c.trab_bi,c.contratado_bi_emissao_data,c.contratado_bi_emissao_local); return `Entre: ${contratante}, doravante designado por contratante e, ${contratado}, doravante designado por contratado, celebram o seguinte contrato, que se rege pela lei em vigor em ${pais}, país selecionado. As partes declaram que os dados fornecidos são verdadeiros e assumem responsabilidade pela sua veracidade.`; })(),
    `CLAUSULA 1 - OBJETO E TAREFAS: O presente contrato tem por objeto a prestação de ${area} pelo Contratado, incluindo as tarefas acordadas: ${tarefas}. Qualquer tarefa fora desta lista só será realizada mediante acordo escrito das partes, com ajuste de valor e prazo.`,
    `CLAUSULA 2 - HORARIO E LOCAL: Horario: ${c.horario_inicio} as ${c.horario_fim} - Dias: ${c.dias} - Data de inicio: ${c.data_inicio||'-'} - Local de trabalho: ${c.local_trab||c.emp_end||'-'} (casa do contratante se vazio). Atrasos superiores a 30 minutos sem aviso devem ser comunicados por telefone/WhatsApp. Horas extra so com acordo previo.`,
    `CLAUSULA 3 - SALARIO E PAGAMENTO: Valor total: ${c.valor} ${obterMoedaPais(codigoPais)} - Dia de pagamento: dia ${c.dia_pag} - Forma: ${c.forma_pag} - Prazo: ${c.prazo}. O pagamento sera feito na forma combinada, com recibo / comprovativo M-Pesa / e-Mola. Em caso de atraso superior a 5 dias, o contratado pode suspender o trabalho ate receber, sem perda de direito ao valor.`,
    `CLAUSULA 4 - ALIMENTACAO E ALOJAMENTO: Alimentacao: ${c.alimentacao||'Conforme combinado'}. Alojamento e transporte: ${c.aloj_transp||c.alojTransp||'Se o trabalho for longe, o contratante garante transporte ou alojamento, ou paga subsidio de transporte.'}. Se o contratante fornecer alimentacao, a mesma deve ser digna e em condicoes de higiene. Se nao fornecer, o contratado organiza a sua propria alimentacao, sem desconto no salario, salvo acordo escrito.`,
    `CLAUSULA 5 - FOLGAS E FERIAS: O contratado tem direito a 1 dia de folga por semana, salvo acordo diferente. Feriados nacionais sao pagos. Ferias: apos 12 meses de trabalho continuo, o contratado tem direito a 30 dias de ferias pagas, ou compensacao proporcional se o contrato for menor.`,
    `CLAUSULA 6 - PERIODO EXPERIMENTAL: Os primeiros 15 dias sao periodo experimental. Durante este periodo, qualquer das partes pode terminar o contrato sem multa, pagando apenas os dias ja trabalhados. Apos este periodo, aplicam-se as regras da Clausula 9.`,
    `CLAUSULA 7 - DEVERES DO CONTRATADO: Cumprir horario, executar tarefas com qualidade, cuidar das ferramentas e materiais, manter o local limpo, respeitar as regras de seguranca, nao faltar sem aviso, nao desviar material, guardar sigilo sobre informacoes da casa / obra.`,
    `CLAUSULA 8 - DEVERES DO CONTRATANTE: Pagar no dia combinado, fornecer material e ferramentas necessarias, garantir condicoes de seguranca e higiene, tratar o contratado com respeito e dignidade, nao exigir tarefas perigosas sem protecao, fornecer recibo de cada pagamento.`,
    `CLAUSULA 9 - RESCISAO E MULTAS: Se o contratante rescindir sem justa causa, paga os dias trabalhados + 7 dias de aviso. Se o contratado abandonar sem aviso, perde o valor dos ultimos 3 dias. Em caso de roubo, dano intencional ou violencia, o contrato termina de imediato e o caso pode ser levado as autoridades. Qualquer rescisao deve ser comunicada por escrito / WhatsApp com motivo.`,
    `CLAUSULA 10 - DISPOSICOES FINAIS: Este contrato foi lido e aceite pelas partes, que o assinam abaixo. Este contrato rege-se pela lei em vigor na República de ${pais}. Em caso de conflito, as partes tentam resolver por conversa. Se nao resolverem, recorrem à entidade ou tribunal competente em ${pais}. Este contrato tem 2 vias - uma para cada parte. Assinado em ${c.local_trab||pais} em ${new Date().toLocaleDateString('pt-MZ')}.`
  ];
}

function textoArrendamento(c:any){
  const a=c.arrendamento||{};
  const valor=(value:any)=>String(value??'').trim()||'—';
  return [
    `ARTIGO 1 - OBJECTO: O Locador ${valor(a.locadorNome)}, com endereço físico no Bairro ${valor(a.locadorEnderecoBairro)}, Cidade ${valor(a.locadorCidade)}, natural de ${valor(a.locadorNaturalDe)}, titular do BI n.º ${valor(a.locadorBiNumero)}, emitido em ${valor(a.locadorBiEmissaoData)} no local ${valor(a.locadorBiEmissaoLocal)}, casa n.º ${valor(a.locadorCasaNumero)}, localizada no Bairro ${valor(a.locadorLocalizadaBairro)}, Quarteirão ${valor(a.locadorQuarteirao)}; e o Locatário ${valor(a.locatarioNome)}, residente no Bairro ${valor(a.locatarioResidenteBairro)}, Quarteirão ${valor(a.locatarioResidenteQuarteirao)}, Casa n.º ${valor(a.locatarioResidenteCasaNumero)}, Província ${valor(a.locatarioProvincia)}, filho de ${valor(a.locatarioPai)} e de ${valor(a.locatarioMae)}, natural de ${valor(a.locatarioNaturalDe)}, titular do BI n.º ${valor(a.locatarioBiNumero)}, emitido em ${valor(a.locatarioBiEmissaoData)} no local ${valor(a.locatarioBiEmissaoLocal)}, válido até ${valor(a.locatarioValidade)}, acordam o arrendamento do imóvel: ${valor(a.imovelDescricao)}, situado na Casa n.º ${valor(a.imovelCasaNumero)}, Bairro ${valor(a.imovelBairro)}, Quarteirão ${valor(a.imovelQuarteirao)}, Cidade ${valor(a.imovelCidade)}, para ${valor(a.imovelFinalidade)}.`,
    `ARTIGO 2 - OBRIGAÇÕES DO LOCADOR: O Locador obriga-se a entregar o imóvel em condições de servir à finalidade acordada, garantir o uso pacífico durante o prazo, informar o Locatário de limitações relevantes e realizar as reparações que legalmente lhe competirem.`,
    `ARTIGO 3 - OBRIGAÇÕES DO LOCATÁRIO: O Locatário obriga-se a usar o imóvel exclusivamente para ${valor(a.imovelFinalidade)}, pagar pontualmente a renda, conservar o imóvel, comunicar danos que exijam reparação e não ceder ou alterar o uso do imóvel sem autorização do Locador.`,
    `ARTIGO 4 - PRAZO E FORMAS DE PAGAMENTO: O arrendamento tem o prazo de ${valor(a.prazoMeses)} meses, com início em ${valor(a.dataInicio)}. A renda mensal é de ${valor(a.rendaMensal)} MT, pagável no dia ${valor(a.diaPagamento)} de cada mês, por meio de ${valor(a.banco)}, conta bancária ${valor(a.contaBancaria)}, NIB ${valor(a.nib)}.`,
    `ARTIGO 5 - CAUSA DE INCUMPRIMENTO: ${a.artigo5Texto??'Constitui incumprimento a falta de pagamento da renda no prazo acordado, o uso do imóvel para finalidade diferente da acordada, a cedência não autorizada, ou a violação das obrigações assumidas neste contrato. A parte em falta deve ser notificada para corrigir o incumprimento nos termos aplicáveis.'}`,
    `ARTIGO 6 - RESCISÃO: ${a.artigo6Texto??'O contrato pode cessar por acordo escrito das partes, pelo fim do prazo ou nos demais casos previstos na lei. A parte que pretenda rescindir deve comunicar a outra por escrito, respeitando os prazos legais e as obrigações vencidas.'}`,
    `ARTIGO 7 - LITÍGIOS: ${a.artigo7Texto??'As partes procurarão resolver amigavelmente qualquer divergência. Não sendo possível, será competente a entidade ou tribunal legalmente competente na República de Moçambique.'}`
  ];
}

function separarPontosArrendamento(texto:any):string[]{
  const conteudo=String(texto??'').trim();
  if(!conteudo) return ['—'];
  return conteudo
    .replace(/([.!?])\s+/g,'$1\n')
    .split(/\r?\n/)
    .map((ponto:string)=>ponto.trim())
    .filter(Boolean);
}

function dadosContratante(c:any){
  const campo=(label:string,value:any)=>value!==undefined && value!==null && String(value).trim() ? `${label}: ${String(value).trim()}` : '';
  const campos=obterCamposPais(codigoPaisContrato(c));
  if(c.tipo_contratante==='empresa' || (!c.tipo_contratante && c.nome_empresa)){
    const identificadorRegisto=c.nuel||(campos.registo===campos.fiscal&&(c.nuit||c.emp_nuit||c.empNUIT));
    return [campo('Empresa',c.nome_empresa||c.emp_nome),campo(campos.registo,identificadorRegisto),campos.fiscal&&campos.fiscal!==campos.registo&&campo(campos.fiscal,c.nuit||c.emp_nuit||c.empNUIT),campo(`Endereço físico (${campos.endereco})`,c.endereco_fisico||c.emp_end),campo('Endereço eletrónico',c.endereco_eletronico),campo('Telefone',c.telefone_empresa||c.emp_tel),campo('Representante',c.nome_representante)].filter(Boolean).join(' - ');
  }
  return ['Nome '+(c.nome_contratante||c.emp_nome),campo('Nome do Pai',c.contratante_pai),campo('Nome da Mãe',c.contratante_mae),campo(campos.documento,c.bi||c.emp_bi),campo('Data de Emissão do BI',c.contratante_bi_emissao_data),campo('Local de Emissão',c.contratante_bi_emissao_local),campos.fiscal&&campo(campos.fiscal,c.nuit||c.emp_nuit||c.empNUIT),campo('Telefone',c.telefone||c.emp_tel),campo(`Endereço (${campos.endereco})`,c.endereco||c.emp_end),campo('Email',c.email)].filter(Boolean).join(' - ');
}

function dadosContratanteDoFormulario(form:any,pais:any){
  const empresa=form.tipoContratante==='empresa';
  const campos=obterCamposPais(pais.codigo);
  const temCampoFiscalSeparado=campos.fiscal&&campos.fiscal!==(empresa?campos.registo:campos.documento);
  return {
    pais:pais.nome,
    pais_codigo:pais.codigo,
    codigo_telefone:pais.telefone,
    tipo_contratante:form.tipoContratante,
    nome_contratante:empresa ? '' : form.nomeContratante,
    bi:empresa ? '' : form.bi,
    contratante_pai:form.contratantePai, contratante_natural_de:form.contratanteNaturalDe,
    contratante_mae:form.contratanteMae,
    contratante_bi_emissao_data:form.contratanteBiEmissaoData,
    contratante_bi_emissao_local:form.contratanteBiEmissaoLocal,
    nuel:empresa ? form.nuel : '',
    nuit:temCampoFiscalSeparado ? form.nuit : '',
    telefone:empresa ? '' : normTel(form.telefone),
    endereco:empresa ? '' : form.endereco,
    email:empresa ? '' : form.email,
    nome_empresa:empresa ? form.nomeEmpresa : '',
    endereco_fisico:empresa ? form.enderecoFisico : '',
    endereco_eletronico:empresa ? form.enderecoEletronico : '',
    telefone_empresa:empresa ? normTel(form.telefoneEmpresa) : '',
    nome_representante:empresa ? form.nomeRepresentante : ''
  };
}

function lerDadosContrato(registro:any){
  let dados=registro?.dados;
  if(typeof dados==='string') dados=JSON.parse(dados);
  if(dados===undefined || dados===null) dados=registro;
  if(!dados || typeof dados!=='object' || Array.isArray(dados)) throw new Error('O campo dados do contrato não contém um objeto JSON válido.');
  const nome=dados.nome_empresa||dados.nome_contratante||dados.emp_nome||'';
  const telefone=dados.telefone_empresa||dados.telefone||dados.emp_tel||'';
  const endereco=dados.endereco_fisico||dados.endereco||dados.emp_end||'';
  return {
    ...dados,
    emp_nome:dados.emp_nome||nome,
    emp_bi:dados.emp_bi||dados.bi||dados.nuel||'',
    emp_nuit:dados.emp_nuit||dados.nuit||'',
    empNUIT:dados.empNUIT||dados.nuit||'',
    emp_tel:dados.emp_tel||telefone,
    emp_end:dados.emp_end||endereco,
    emp_email:dados.emp_email||dados.endereco_eletronico||dados.email||'',
    id:registro.id,
    tipo:registro.tipo,
    titulo:registro.titulo,
    created_at:registro.created_at
  };
}

function empacotarContrato(contrato:any){
  const {id:_id,tipo:_tipo,titulo:_titulo,created_at:_createdAt,...dados}=contrato;
  return {dados};
}

// Canvas de assinatura
function AssinaturaPad({ label, nome, onChange }: any){
  const ref = useRef<any>(null);
  const desenhando = useRef(false);
  const [tem, setTem] = useState(false);
  const iniciar = (e:any) => {
    const cv = ref.current; if(!cv) return;
    const r = cv.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
    const ctx = cv.getContext('2d'); ctx.beginPath(); ctx.moveTo(x,y); desenhando.current = true;
  };
  const mover = (e:any) => {
    if(!desenhando.current) return;
    const cv = ref.current; const r = cv.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
    const ctx = cv.getContext('2d'); ctx.lineWidth=2; ctx.strokeStyle='#1e2f4a'; ctx.lineTo(x,y); ctx.stroke(); setTem(true);
    if(onChange) onChange(cv.toDataURL());
  };
  const fim = () => { desenhando.current=false; if(ref.current && onChange) onChange(ref.current.toDataURL()); };
  const limpar = () => { const cv=ref.current; const ctx=cv.getContext('2d'); ctx.clearRect(0,0,cv.width,cv.height); setTem(false); if(onChange) onChange(''); };
  return (
    <div className="border rounded-xl p-3 bg-gray-50">
      <p className="text-[12px] font-bold">{label} - {nome||''}</p>
      <p className="text-[10px] text-gray-500">Desenha com o dedo / mouse aqui 👇</p>
      <canvas ref={ref} width={320} height={110} style={{width:'100%',background:'#fff',border:'1px solid #ddd',borderRadius:8,touchAction:'none'}}
        onMouseDown={iniciar} onMouseMove={mover} onMouseUp={fim} onMouseLeave={fim}
        onTouchStart={iniciar} onTouchMove={mover} onTouchEnd={fim} />
      <div className="flex justify-between mt-1"><span className="text-[10px]">{tem?'✅ Assinatura desenhada':'⚠️ Ainda sem assinatura'}</span><button onClick={limpar} className="text-[11px] bg-white border px-2 py-1 rounded-full">Limpar</button></div>
    </div>
  );
}

export default function ContratosReal({ authUser, profile, requireAuth, onOpenAccount, initialProfissao, wizardMode = false, onBack }: { authUser?: any; profile?: UserProfile | null; requireAuth?: () => void; onOpenAccount?: () => void; initialProfissao?: string; wizardMode?: boolean; onBack?: () => void } = {}){
  const contaId=authUser?.id||null;
  const [lista, setLista] = useState<any[]>([]);
  const [passoAtivo, setClausulaAtiva] = useState(wizardMode ? 1 : 2);
  const previewRef = useRef<HTMLDivElement|null>(null);
  const acoesRef = useRef<HTMLDivElement|null>(null);
  const editorRef = useRef<HTMLDivElement|null>(null);
  const primeiroRenderWizard = useRef(true);
  const [carregando, setCarregando] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(true); // FASE 5: Primeira pagina JA e o criador! Sem 2 paineis!
  const [contratoVer, setContratoVer] = useState<any>(null);
  const [pesquisa, setPesquisa] = useState('');
  const [modoAssinatura, setModoAssinatura] = useState<'presencial'|'distancia'>('presencial');
  const [linkAssinatura, setLinkAssinatura] = useState('');
  const [assinaturaDistancia, setAssinaturaDistancia] = useState<any>(null); // Contrato a assinar via link ?assinar=ID // Página livre: sem lista Meus Contratos.
  const [editId, setEditId] = useState<any>(null);
  const [contratoSalvo, setContratoSalvo] = useState<any>(null);
  const [contratoWhatsAppArrendamento, setContratoWhatsAppArrendamento] = useState<any>(null);
  const [telefoneWhatsAppArrendamento, setTelefoneWhatsAppArrendamento] = useState('');
  const [sigEmp, setSigEmp] = useState('');
  const [sigTrab, setSigTrab] = useState('');
  const [anexos, setAnexos] = useState<any>({});
  const [anexoAtivo, setAnexoAtivo] = useState('Foto BI Contratante');
  const [logoTipo, setLogoTipo] = useState('');
  const [tarefasSel, setTarefasSel] = useState<string[]>(MODELO_TAREFAS['Pedreiro'] || []);
  const [campoExtra, setCampoExtra] = useState('');
  const [mostrarPreview, setMostrarPreview] = useState(false);
  const [paisSelecionado, setPaisSelecionado] = useState(PAISES[0]);
  const [arrendamento, setArrendamento] = useState<any>({
    locadorNome:'', locadorEnderecoBairro:'', locadorCidade:'', locadorNaturalDe:'', locadorBiNumero:'',
    locadorBiEmissaoData:'', locadorBiEmissaoLocal:'', locadorLogotipo:null, locadorBiFrente:null, locadorBiVerso:null, locadorDocumento:null, locadorCasaNumero:'',
    locadorLocalizadaBairro:'', locadorQuarteirao:'',
    locatarioNome:'', locatarioTelefone:'', locatarioResidenteBairro:'', locatarioResidenteQuarteirao:'', locatarioResidenteCasaNumero:'',
    locatarioProvincia:'', locatarioPai:'', locatarioMae:'', locatarioNaturalDe:'', locatarioBiNumero:'',
    locatarioBiEmissaoData:'', locatarioBiEmissaoLocal:'', locatarioBiFrente:null, locatarioBiVerso:null, locatarioDocumento:null, locatarioValidade:'',
    imovelDescricao:'', imovelCasaNumero:'', imovelBairro:'', imovelQuarteirao:'', imovelCidade:'', imovelFinalidade:'Moradia / Residência',
    prazoMeses:'', dataInicio:'', rendaMensal:'', diaPagamento:'', banco:'', contaBancaria:'', nib:'',
    fotosImovel:[],
    artigo5Texto:'Constitui incumprimento a falta de pagamento da renda no prazo acordado, o uso do imóvel para finalidade diferente da acordada, a cedência não autorizada, ou a violação das obrigações assumidas neste contrato. A parte em falta deve ser notificada para corrigir o incumprimento nos termos aplicáveis.',
    artigo6Texto:'O contrato pode cessar por acordo escrito das partes, pelo fim do prazo ou nos demais casos previstos na lei. A parte que pretenda rescindir deve comunicar a outra por escrito, respeitando os prazos legais e as obrigações vencidas.',
    artigo7Texto:'As partes procurarão resolver amigavelmente qualquer divergência. Não sendo possível, será competente a entidade ou tribunal legalmente competente na República de Moçambique.'
  });

  const [form, setForm] = useState({
    tipoContratante:'pessoal',
    nomeContratante:'', bi:'', nuel:'', nuit:'', telefone:'', endereco:'', email:'',
    contratantePai:'', contratanteMae:'', contratanteNaturalDe:'', contratanteBiEmissaoData:'', contratanteBiEmissaoLocal:'',
    nomeEmpresa:'', enderecoFisico:'', enderecoEletronico:'', telefoneEmpresa:'', nomeRepresentante:'',
    empNome:'', empBI:'', empNUIT:'', empTel:'', empEnd:'',
    trabNome:'', trabPai:'', trabMae:'', trabNaturalDe:'', trabBI:'', trabBiEmissaoData:'', trabBiEmissaoLocal:'', trabNUIT:'', trabTel:'', trabEnd:'', trabProf:'Pedreiro',
    tarefas: MODELO_TAREFAS["Pedreiro"],
    horarioInicio:'06:00', horarioFim:'17:00', dias:'Segunda a Sabado', dataInicio:'', localTrab:'',
    valor:'', diaPag:'05', formaPag:'M-Pesa', prazo:'30 dias',
    alimentacao:'Sim - almoço fornecido no local', alojTransp:'Se o trabalho for longe, o contratante garante transporte ou alojamento, ou paga subsidio de transporte.',
  });

  const [textoEdit, setTextoEdit] = useState<any>({});
  const textoComEdicoes = (c:any) => textoClausulas(c).map((txt:string,i:number)=> textoEdit[i]!==undefined ? textoEdit[i] : txt);
  const carregarReais = async (isCurrent:()=>boolean=()=>true) => {
    setCarregando(true);
    const cid=authUser?.id||null;
    if(!cid){ setLista([]); setCarregando(false); return; }
    const {data,error} = await supabase.rpc('meus_contratos');
    if(!isCurrent()) return;
    if(error){ alert('Erro a carregar contratos: '+error.message); setLista([]); setCarregando(false); return; }
    try{ setLista((Array.isArray(data)?data:[]).map((registro:any)=>lerDadosContrato(registro))); }
    catch(e:any){ alert('Erro a ler os dados dos contratos: '+String(e?.message||e)); setLista([]); }
    setCarregando(false);
  };

  useEffect(()=>{
    let active=true;
    setLista([]);
    void carregarReais(()=>active);
    // FASE 6: Se abriu via link ?assinar=ID, carrega esse contrato para assinar à distância!
    try{
      const params = new URLSearchParams(window.location.search);
      const idAssinar = params.get('assinar') || params.get('contrato');
      if(idAssinar){
        (async()=>{
          try{
            const { data, error } = await supabase.rpc('meus_contratos');
            if(error) throw error;
            if(!active) return;
            const contrato=(Array.isArray(data)?data:[]).find((item:any)=>String(item.id)===String(idAssinar));
            if(!contrato) throw new Error('Este contrato não pertence à conta autenticada.');
            setAssinaturaDistancia(lerDadosContrato(contrato)); setModoAssinatura('distancia'); setMostrarForm(true); setClausulaAtiva(11);
          }catch(error:any){
            if(active) alert('Erro ao carregar contrato para assinatura: '+String(error?.message||error));
          }
        })();
      }
    }catch(e:any){ alert('Erro ao carregar contrato para assinatura: '+String(e?.message||e)); }
    const profSel = localStorage.getItem('prof_selecionado_contrato');
    if(profSel){ try{ const p=JSON.parse(profSel); const profissao=p.profissao||'Pedreiro'; setForm(f=>({...f, trabNome:p.nome, trabTel:p.telefone||p.whatsapp, trabProf:profissao, tarefas: MODELO_TAREFAS[profissao]||MODELO_TAREFAS["Outros/Particular"]})); setClausulaAtiva(profissao==='Arrendamento de Imoveis'?1:2); }catch(e){} }
    return ()=>{active=false;};
  },[authUser?.id]);

  useEffect(()=>{
    if(!profile) return;
    setForm(current=>({
      ...current,
      nomeContratante:current.nomeContratante||profile.nome,
      telefone:current.telefone||profile.telefone||'',
      email:current.email||profile.email||'',
      nomeEmpresa:current.nomeEmpresa||profile.nome,
      telefoneEmpresa:current.telefoneEmpresa||profile.telefone||'',
      enderecoEletronico:current.enderecoEletronico||profile.email||'',
      empNome:current.empNome||profile.nome,
      empTel:current.empTel||profile.telefone||''
    }));
    setArrendamento(current=>({
      ...current,
      locadorNome:current.locadorNome||profile.nome
    }));
  },[profile?.id]);

  const limparDadosContratante = (tipoContratante:string) => {
    setForm(f=>({
      ...f,
      tipoContratante,
      nomeContratante:'', bi:'', nuel:'', nuit:'', telefone:'', endereco:'', email:'',
      contratantePai:'', contratanteMae:'', contratanteNaturalDe:'', contratanteBiEmissaoData:'', contratanteBiEmissaoLocal:'',
      nomeEmpresa:'', enderecoFisico:'', enderecoEletronico:'', telefoneEmpresa:'', nomeRepresentante:'',
      empNome:'', empBI:'', empNUIT:'', empTel:'', empEnd:''
    }));
    setSigEmp('');
    setLinkAssinatura('');
  };
  const atualizarCampoContratante = (campo:string, valor:string) => setForm(f=>{
    const atualizado={...f,[campo]:valor};
    if(campo==='nomeContratante' || campo==='nomeEmpresa') atualizado.empNome=valor;
    if(campo==='bi' || campo==='nuel') atualizado.empBI=valor;
    if(campo==='nuit') atualizado.empNUIT=valor;
    if(campo==='telefone' || campo==='telefoneEmpresa') atualizado.empTel=valor;
    if(campo==='endereco' || campo==='enderecoFisico') atualizado.empEnd=valor;
    return atualizado;
  });

  const lerFicheiro = (file:any, cb:any) => { const r=new FileReader(); r.onload=()=>cb(String(r.result)); r.readAsDataURL(file); };
  const atualizarArrendamento = (campo:string, valor:any) => setArrendamento((anterior:any)=>({...anterior,[campo]:valor}));
  const lerImagemArrendamento = (ficheiro:File) => new Promise<string>((resolve,reject)=>{
    const leitor=new FileReader();
    leitor.onload=()=>resolve(String(leitor.result||''));
    leitor.onerror=()=>reject(leitor.error||new Error('Não foi possível ler a imagem selecionada.'));
    leitor.readAsDataURL(ficheiro);
  });
  const carregarDocumentoArrendamento = (campo:string, ficheiro:any) => {
    if(!ficheiro) return;
    if(!String(ficheiro.type||'').startsWith('image/')) { alert('Seleciona um ficheiro de imagem.'); return; }
    void lerImagemArrendamento(ficheiro)
      .then(data=>atualizarArrendamento(campo,{nome:ficheiro.name,data}))
      .catch(error=>alert('Não foi possível carregar a imagem: '+String(error?.message||error)));
  };
  const carregarFotosImovel = (ficheiros:FileList|null) => {
    if(!ficheiros?.length) return;
    const ficheirosImagem=Array.from(ficheiros).filter(ficheiro=>ficheiro.type.startsWith('image/'));
    if(ficheirosImagem.length!==ficheiros.length) alert('Só são permitidas imagens nas fotos do imóvel.');
    const atuais=Array.isArray(arrendamento.fotosImovel)?arrendamento.fotosImovel.length:0;
    const disponiveis=Math.max(0,6-atuais);
    if(ficheirosImagem.length>disponiveis) alert('Podes anexar no máximo 6 fotos do imóvel.');
    const selecionados=ficheirosImagem.slice(0,disponiveis);
    if(!selecionados.length) return;
    void Promise.all(selecionados.map(async ficheiro=>({nome:ficheiro.name,data:await lerImagemArrendamento(ficheiro)})))
      .then(fotos=>setArrendamento((anterior:any)=>{
        const existentes=Array.isArray(anterior.fotosImovel)?anterior.fotosImovel:[];
        return {...anterior,fotosImovel:[...existentes,...fotos].slice(0,6)};
      }))
      .catch(error=>alert('Não foi possível carregar as fotos do imóvel: '+String(error?.message||error)));
  };
  const previewTexto = () => {
    const nuitContratado=nuitContratadoPais(paisSelecionado.codigo,form.trabNUIT);
    const c:any = { ...dadosContratanteDoFormulario(form,paisSelecionado), trab_nome:form.trabNome, contratado_pai:form.trabPai, contratado_mae:form.trabMae, contratado_natural_de:form.trabNaturalDe, trab_bi:form.trabBI, contratado_bi_emissao_data:form.trabBiEmissaoData, contratado_bi_emissao_local:form.trabBiEmissaoLocal, trab_nuit:nuitContratado, trabNUIT:nuitContratado, trab_tel:form.trabTel, trab_end:form.trabEnd, trab_prof:form.trabProf, tarefas: [...tarefasSel, ...(campoExtra.trim()? [`EXTRA: ${campoExtra.trim()}`]:[])], horario_inicio:form.horarioInicio, horario_fim:form.horarioFim, dias:form.dias, data_inicio:form.dataInicio, local_trab:form.localTrab, aloj_transp:form.alojTransp, alojTransp:form.alojTransp, valor:form.valor, dia_pag:form.diaPag, forma_pag:form.formaPag, prazo:form.prazo, alimentacao:form.alimentacao };
    return textoComEdicoes(c);
  };

  // FASE 4 - Algoritmo: Logo vai para TOPO ESQUERDO, outros para BAIXO
  const getLogo = (c:any) => c?.logotipo || (c?.anexos?.["Logo Tipo / Empresa"]?.data) || (c?.anexos?.["Logo Tipo"]?.data) || '';
  const getAnexosBaixo = (c:any) => {
    const out:any[] = [];
    const an = c?.anexos || {};
    Object.keys(an).forEach(k=>{
      if(k.includes("Logo")) return; // Logo NAO vai para baixo, vai para topo!
      out.push({ tipo:rotuloTipoAnexo(k,codigoPaisContrato(c)), nome: an[k]?.nome||'anexado', data: an[k]?.data||'' });
    });
    return out;
  };
  // FASE 7: DOWNLOAD só PDF + WhatsApp! SEM EXCEL! Contrato só em PDF!
  const baixarContratoFaturar = async (c:any, enviarWhatsApp=true) => {
    if(!c.id){ alert('O contrato ainda não tem um ID real do Supabase. Guarda-o antes de gerar o PDF.'); return false; }
    const isArrendamentoContrato=c.tipo_contrato==='ARRENDAMENTO';
    const id = String(c.id).substring(0,8);
    const pais = obterPaisSelecionado(codigoPaisContrato(c)).nome;
    const dadosArrendamento=c.arrendamento||{};
    const logo = isArrendamentoContrato ? dadosArrendamento.locadorLogotipo?.data||'' : getLogo(c);
    const anexosBaixo = getAnexosBaixo(c);
    const anexosArrendamento=isArrendamentoContrato ? [
      {key:'arrBiLocadorFrente',label:'BI do Locador Frente',ficheiro:dadosArrendamento.locadorBiFrente||dadosArrendamento.locadorDocumento},
      {key:'arrBiLocadorVerso',label:'BI do Locador Verso',ficheiro:dadosArrendamento.locadorBiVerso},
      {key:'arrBiLocatarioFrente',label:'BI do Locatário Frente',ficheiro:dadosArrendamento.locatarioBiFrente||dadosArrendamento.locatarioDocumento},
      {key:'arrBiLocatarioVerso',label:'BI do Locatário Verso',ficheiro:dadosArrendamento.locatarioBiVerso},
      ...Array.from({length:6},(_,index)=>({
        key:`arrFotoImovel${index+1}`,
        label:`Foto do Imóvel ${index+1}`,
        ficheiro:Array.isArray(dadosArrendamento.fotosImovel)?dadosArrendamento.fotosImovel[index]:null
      }))
    ].filter((anexo:any)=>String(anexo.ficheiro?.data||'').startsWith('data:image')) : [];
    const prepararImagem = (src:string, maxWidth:number, maxHeight:number) => new Promise<any>((resolve,reject)=>{
      const image = new Image();
      image.onload = () => {
        try{
          const factor = Math.min(1, maxWidth/(image.naturalWidth||maxWidth), maxHeight/(image.naturalHeight||maxHeight));
          const width = Math.max(1, Math.round((image.naturalWidth||maxWidth)*factor));
          const height = Math.max(1, Math.round((image.naturalHeight||maxHeight)*factor));
          const canvas = document.createElement('canvas'); canvas.width=width; canvas.height=height;
          const context = canvas.getContext('2d'); if(!context) throw new Error('Nao foi possivel preparar uma imagem do contrato.');
          context.fillStyle='#fff'; context.fillRect(0,0,width,height); context.drawImage(image,0,0,width,height);
          const base64 = canvas.toDataURL('image/jpeg',0.9).split(',')[1]||'';
          resolve({width,height,binary:atob(base64)});
        }catch(error){ reject(error); }
      };
      image.onerror = () => reject(new Error('Nao foi possivel carregar uma imagem do contrato.'));
      image.src = src;
    });
    const imagensPdf:any[] = [];
    if(String(logo||'').startsWith('data:image')) imagensPdf.push({key:'logo',src:logo,maxWidth:isArrendamentoContrato?120:180,maxHeight:isArrendamentoContrato?80:70});
    const assinaturaLocador=c.assinatura_locador?.assinatura;
    const assinaturaLocatario=c.assinatura_locatario?.assinatura;
    if(isArrendamentoContrato){
      if(String(assinaturaLocador||'').startsWith('data:image')) imagensPdf.push({key:'assinaturaLocador',src:assinaturaLocador,maxWidth:210,maxHeight:55});
      if(String(assinaturaLocatario||'').startsWith('data:image')) imagensPdf.push({key:'assinaturaLocatario',src:assinaturaLocatario,maxWidth:210,maxHeight:55});
    }else{
      if(String(c.assinatura_contratante?.assinatura||'').startsWith('data:image')) imagensPdf.push({key:'assinaturaEmp',src:c.assinatura_contratante.assinatura,maxWidth:210,maxHeight:55});
      if(String(c.assinatura_contratado?.assinatura||'').startsWith('data:image')) imagensPdf.push({key:'assinaturaTrab',src:c.assinatura_contratado.assinatura,maxWidth:210,maxHeight:55});
    }
    if(isArrendamentoContrato){
      anexosArrendamento.forEach((anexo:any)=>{
        imagensPdf.push({key:anexo.key,src:anexo.ficheiro.data,maxWidth:230,maxHeight:90});
      });
    }else{
      anexosBaixo.forEach((anexo:any,index:number)=>{ if(String(anexo.data||'').startsWith('data:image')) imagensPdf.push({key:`anexo${index}`,src:anexo.data,maxWidth:300,maxHeight:180}); });
    }
    const imagens = new Map<string,any>();
    try{ for(const imagem of imagensPdf) imagens.set(imagem.key,await prepararImagem(imagem.src,imagem.maxWidth,imagem.maxHeight)); }
    catch(error:any){ alert('Nao foi possivel gerar o PDF: '+String(error?.message||error)); return false; }

    const paginas:any[] = [{content:'',images:{}}];
    let paginaAtual=0;
    let y=800;
    const novaPagina = () => { paginas.push({content:'',images:{}}); paginaAtual++; y=800; };
    const escapePdf = (value:any) => {
      const winAnsi:Record<string,string> = {'€':'\x80','‚':'\x82','ƒ':'\x83','„':'\x84','…':'\x85','†':'\x86','‡':'\x87','ˆ':'\x88','‰':'\x89','Š':'\x8A','‹':'\x8B','Œ':'\x8C','Ž':'\x8E','‘':'\x91','’':'\x92','“':'\x93','”':'\x94','•':'\x95','–':'\x96','—':'\x97','˜':'\x98','™':'\x99','š':'\x9A','›':'\x9B','œ':'\x9C','ž':'\x9E','Ÿ':'\x9F'};
      return String(value??'').replace(/\s+/g,' ').replace(/[€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g,char=>winAnsi[char]).replace(/[^\x20-\x7E\u00A0-\u00FF\x80-\x9F]/g,' ').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
    };
    const escreverLinha = (value:any, bold=false, size=10, x=40, wordSpacing=0) => {
      if(y-size<42) novaPagina();
      paginas[paginaAtual].content += `0 0 0 rg BT /${bold?'F2':'F1'} ${size} Tf 1 0 0 1 ${x} ${y} Tm ${wordSpacing.toFixed(3)} Tw (${escapePdf(value)}) Tj 0 Tw ET\n`;
      y -= size+4;
    };
    const quebrarTexto = (value:any, maxChars:number) => {
      const words=String(value??'').replace(/\s+/g,' ').trim().split(' ');
      const lines:string[]=[]; let line='';
      words.forEach((word:string)=>{
        if(line && (line+' '+word).length>maxChars){ lines.push(line); line=word; }
        else line=line ? line+' '+word : word;
      });
      if(line) lines.push(line);
      return lines;
    };
    const escreverParagrafo = (value:any, bold=false, size=10, x=40, largura=555-x) => {
      const text=String(value??'').replace(/\s+/g,' ').trim();
      if(!text){ y-=4; return; }
      const maxChars=Math.max(20,Math.floor(largura/(size*0.52)));
      const lines=quebrarTexto(text,maxChars);
      lines.forEach((line:string,index:number)=>{
        const spaces=(line.match(/ /g)||[]).length;
        const wordSpacing=index<lines.length-1 && spaces
          ? Math.max(0,(largura-(line.length*size*0.52))/spaces)
          : 0;
        escreverLinha(line,bold,size,x,wordSpacing);
      });
    };
    const desenharImagem = (key:string,x:number,yBase:number) => {
      const image=imagens.get(key); if(!image) return;
      const name=`Im${Object.keys(paginas[paginaAtual].images).length}`;
      paginas[paginaAtual].images[name]=key;
      paginas[paginaAtual].content += `q ${image.width} 0 0 ${image.height} ${x} ${yBase} cm /${name} Do Q\n`;
    };
    if(isArrendamentoContrato){
      const a=c.arrendamento||{};
      const valorPdf=(value:any)=>String(value??'').trim()||'—';
      const artigos=[
        {titulo:'ARTIGO 1 - OBJECTO',pontos:[
          `O imóvel é composto por ${valorPdf(a.imovelDescricao)}.`,
          `Está situado na Casa n.º ${valorPdf(a.imovelCasaNumero)}, Bairro ${valorPdf(a.imovelBairro)}, Quarteirão ${valorPdf(a.imovelQuarteirao)}, Cidade ${valorPdf(a.imovelCidade)}.`,
          `A finalidade do imóvel é ${valorPdf(a.imovelFinalidade)}.`
        ]},
        {titulo:'ARTIGO 2 - OBRIGAÇÕES DO LOCADOR',pontos:[
          'O Locador obriga-se a entregar o imóvel em condições de servir à finalidade acordada.',
          'O Locador deve garantir ao Locatário o uso pacífico do imóvel durante o prazo do contrato.',
          'O Locador deve informar limitações relevantes e realizar as reparações que legalmente lhe competirem.'
        ]},
        {titulo:'ARTIGO 3 - OBRIGAÇÕES DO LOCATÁRIO',pontos:[
          `O Locatário obriga-se a usar o imóvel exclusivamente para ${valorPdf(a.imovelFinalidade)}.`,
          'O Locatário deve pagar pontualmente a renda e conservar o imóvel.',
          'O Locatário deve comunicar danos e não ceder nem alterar o uso do imóvel sem autorização do Locador.'
        ]},
        {titulo:'ARTIGO 4 - PRAZO E FORMAS DE PAGAMENTO',pontos:[
          `O prazo do arrendamento é de ${valorPdf(a.prazoMeses)} meses, com início em ${valorPdf(a.dataInicio)}.`,
          `A renda mensal é de ${valorPdf(a.rendaMensal)} MT e deve ser paga no dia ${valorPdf(a.diaPagamento)} de cada mês.`,
          `O pagamento será feito por ${valorPdf(a.banco)}, Conta Bancária ${valorPdf(a.contaBancaria)}, NIB ${valorPdf(a.nib)}.`
        ]},
        {titulo:'ARTIGO 5 - CAUSA DE INCUMPRIMENTO',pontos:separarPontosArrendamento(a.artigo5Texto)},
        {titulo:'ARTIGO 6 - RESCISÃO',pontos:separarPontosArrendamento(a.artigo6Texto)},
        {titulo:'ARTIGO 7 - LITÍGIOS',pontos:separarPontosArrendamento(a.artigo7Texto)}
      ];
      const locador=`Entre: O Locador ${valorPdf(a.locadorNome)}, com endereço físico no Bairro ${valorPdf(a.locadorEnderecoBairro)}, Cidade ${valorPdf(a.locadorCidade)}, natural de ${valorPdf(a.locadorNaturalDe)}, titular do BI número ${valorPdf(a.locadorBiNumero)}, emitido em ${valorPdf(a.locadorBiEmissaoData)}, com local de emissão ${valorPdf(a.locadorBiEmissaoLocal)}, residente na Casa n.º ${valorPdf(a.locadorCasaNumero)}, Bairro ${valorPdf(a.locadorLocalizadaBairro)}, Quarteirão ${valorPdf(a.locadorQuarteirao)}.`;
      const locatario=`E: O Locatário ${valorPdf(a.locatarioNome)}, residente no Bairro ${valorPdf(a.locatarioResidenteBairro)}, Quarteirão ${valorPdf(a.locatarioResidenteQuarteirao)}, Casa n.º ${valorPdf(a.locatarioResidenteCasaNumero)}, Província ${valorPdf(a.locatarioProvincia)}, filho de ${valorPdf(a.locatarioPai)} e de ${valorPdf(a.locatarioMae)}, natural de ${valorPdf(a.locatarioNaturalDe)}, titular do BI número ${valorPdf(a.locatarioBiNumero)}, emitido em ${valorPdf(a.locatarioBiEmissaoData)}, com local de emissão ${valorPdf(a.locatarioBiEmissaoLocal)}, válido até ${valorPdf(a.locatarioValidade)}.`;

      y=822;
      escreverParagrafo('CONTRATO DE ARRENDAMENTO DE IMÓVEL',true,14,40,515);
      if(imagens.has('logo')) desenharImagem('logo',40,720);
      const cabecalhoLocador=[
        `Locador: ${valorPdf(a.locadorNome)}`,
        `Endereço físico: Bairro ${valorPdf(a.locadorEnderecoBairro)}, Cidade ${valorPdf(a.locadorCidade)}`,
        `Natural de: ${valorPdf(a.locadorNaturalDe)}`,
        `BI número: ${valorPdf(a.locadorBiNumero)}`,
        `Data de Emissão: ${valorPdf(a.locadorBiEmissaoData)}`,
        `Local de Emissão (Arquivo de Identificação Civil de): ${valorPdf(a.locadorBiEmissaoLocal)}`
      ];
      y=790;
      cabecalhoLocador.forEach((linha:string)=>{
        escreverParagrafo(linha,false,8,225,330);
        y-=2;
      });
      y-=12;
      paginas[paginaAtual].content+=`0.5 0.5 0.5 RG 40 ${y} m 555 ${y} l S\n`;
      y-=18;
      escreverParagrafo(locador,false,10);
      y-=12;
      escreverParagrafo(locatario,false,10);
      y-=12;
      escreverParagrafo('É celebrado o presente contrato de arrendamento, que será regido pelas cláusulas seguintes.',false,10);
      y-=18;
      artigos.forEach((artigo:any)=>{
        escreverParagrafo(artigo.titulo,true,11);
        y-=5;
        artigo.pontos.forEach((ponto:string,index:number)=>{
          escreverParagrafo(`${index+1}. ${ponto}`,false,10);
          y-=4;
        });
        y-=10;
      });
      if(anexosArrendamento.length){
        if(y<200) novaPagina();
        escreverParagrafo('ARTIGO 8 - ANEXOS / FOTOS DO IMÓVEL',true,11);
        y-=8;
        const larguraCelula=247;
        for(let indice=0;indice<anexosArrendamento.length;indice+=2){
          if(y<170) novaPagina();
          const topoLinha=y;
          anexosArrendamento.slice(indice,indice+2).forEach((anexo:any,coluna:number)=>{
            const x=coluna===0?40:308;
            const imagem=imagens.get(anexo.key);
            if(!imagem) return;
            desenharImagem(anexo.key,x+(larguraCelula-imagem.width)/2,topoLinha-94);
            y=topoLinha-101;
            escreverParagrafo(anexo.label,false,8,x,larguraCelula);
          });
          y=topoLinha-112;
        }
        y-=8;
      }
      if(y<130) novaPagina();
      escreverParagrafo('ASSINATURAS',true,11);
      const topoAssinaturas=y-4;
      if(imagens.has('assinaturaLocador')) desenharImagem('assinaturaLocador',55,topoAssinaturas-58);
      if(imagens.has('assinaturaLocatario')) desenharImagem('assinaturaLocatario',325,topoAssinaturas-58);
      paginas[paginaAtual].content+=`0.3 0.3 0.3 RG 40 ${topoAssinaturas-60} m 275 ${topoAssinaturas-60} l S 310 ${topoAssinaturas-60} m 555 ${topoAssinaturas-60} l S\n`;
      const yAssinatura=topoAssinaturas-75;
      y=yAssinatura;
      escreverParagrafo('O Locador ___________',false,10,50,230);
      y=yAssinatura;
      escreverParagrafo('O Locatário ___________',false,10,315,230);
      y=yAssinatura-18;
    }else{
      if(imagens.has('logo')) desenharImagem('logo',40,755);
      const preenchido=(value:any) => {
        const text=String(value??'').trim();
        return text && text!=='-' ? text : '';
      };
      const contratanteEmpresa=c.tipo_contratante==='empresa'||(!c.tipo_contratante&&c.nome_empresa);
      const camposCabecalhoContratante=[
        `Nome: ${preenchido(c.nome_empresa||c.nome_contratante||c.emp_nome)}`,
        `Telefone: ${preenchido(c.telefone_empresa||c.telefone||c.emp_tel)}`,
        `Email: ${preenchido(c.endereco_eletronico||c.email||c.emp_email)}`,
        `Endereço: ${preenchido(c.endereco_fisico||c.endereco||c.emp_end)}`,
        contratanteEmpresa
          ? `NUEL: ${preenchido(c.nuel)}`
          : `BI: ${preenchido(c.bi||c.emp_bi)}`
      ].filter((campo:string)=>campo.split(': ')[1]);
      camposCabecalhoContratante.forEach((texto:string,index:number)=>{
        paginas[paginaAtual].content+=`0 0 0 rg BT /F1 7 Tf 1 0 0 1 225 ${810-index*12} Tm (${escapePdf(texto)}) Tj ET\n`;
      });
      const yInicioCabecalho=812;
      y=yInicioCabecalho;
      y=imagens.has('logo')?738:yInicioCabecalho;
      escreverParagrafo(`CONTRATO DE PRESTAÇÃO DE SERVIÇOS - ${c.trab_prof}`,true,10,40,515);
      escreverParagrafo(`Gerado em ${new Date().toLocaleString('pt-MZ')} - Wezha-Totshe - ID ${id}`,false,7,40,515);
      y-=14;
      paginas[paginaAtual].content += `0.5 0.5 0.5 RG 40 ${y} m 555 ${y} l S\n`; y-=14;
      const textosPdf=textoComEdicoes(c);
      escreverParagrafo(textosPdf[0],false,10);
      y-=14;
      textosPdf.slice(1).forEach((texto:string)=>{
        const separador=texto.indexOf(':');
        if(separador<0){ escreverParagrafo(texto,true,10); }
        else { escreverParagrafo(texto.slice(0,separador+1),true,10); escreverParagrafo(texto.slice(separador+1),false,10); }
        y-=7;
      });
      if(y<190) novaPagina();
      escreverParagrafo('ASSINATURAS',true,11);
      const topoAssinaturas=y+3;
      if(imagens.has('assinaturaEmp')) desenharImagem('assinaturaEmp',55,topoAssinaturas-62);
      if(imagens.has('assinaturaTrab')) desenharImagem('assinaturaTrab',325,topoAssinaturas-62);
      paginas[paginaAtual].content += `0.3 0.3 0.3 RG 40 ${topoAssinaturas-68} m 275 ${topoAssinaturas-68} l S 310 ${topoAssinaturas-68} m 555 ${topoAssinaturas-68} l S\n`;
      const camposPais=obterCamposPais(codigoPaisContrato(c));
      const identificacaoContratante=c.tipo_contratante==='empresa' ? `${camposPais.registo} ${c.nuel||c.nuit||'-'}` : `${camposPais.documento} ${c.bi||c.emp_bi||'-'}`;
      y=topoAssinaturas-82;
      escreverParagrafo(`CONTRATANTE: ${c.emp_nome||''} - ${identificacaoContratante} - ${c.assinatura_contratante?.data||''}`,false,8);
      escreverParagrafo(`CONTRATADO: ${c.trab_nome||''} - ${camposPais.documento} ${c.trab_bi||'-'} - ${c.assinatura_contratado?.data||''}`,false,8);
      y-=10;
      escreverParagrafo('ANEXOS - EM BAIXO',true,11);
      if(!anexosBaixo.length) escreverParagrafo('Sem anexos',false,10);
      anexosBaixo.forEach((anexo:any,index:number)=>{
        escreverParagrafo(`ANEXO ${anexo.tipo}: ${anexo.nome}`,false,10);
        const imageKey=`anexo${index}`; const image=imagens.get(imageKey);
        if(image){
          if(y-image.height<42) novaPagina();
          desenharImagem(imageKey,40,y-image.height);
          y-=image.height+10;
        }else y-=5;
      });
    }
    const rodape=`Elaborado pela Wezha-Totshe. Conforme a lei de ${pais}.`;
    const xRodape=(595-(rodape.length*8*0.52))/2;
    paginas.forEach((pagina:any)=>{
      pagina.content+=`0.5 0.5 0.5 RG 40 38 m 555 38 l S\n0 0 0 rg BT /F1 8 Tf 1 0 0 1 ${xRodape.toFixed(2)} 22 Tm (${escapePdf(rodape)}) Tj ET\n`;
    });

    const objetos:string[]=[];
    const adicionarObjeto=(value:string)=>{ objetos.push(value); return objetos.length; };
    const catalogoId=adicionarObjeto('');
    const paginasId=adicionarObjeto('');
    const fonteId=adicionarObjeto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fonteNegritoId=adicionarObjeto('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const idsImagem=new Map<string,number>();
    imagens.forEach((image:any,key:string)=>{
      idsImagem.set(key,adicionarObjeto(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.binary.length} >>\nstream\n${image.binary}\nendstream`));
    });
    const idsPagina:number[]=[];
    paginas.forEach((pagina:any)=>{
      const conteudoId=adicionarObjeto(`<< /Length ${pagina.content.length} >>\nstream\n${pagina.content}endstream`);
      const imagensPagina=Object.keys(pagina.images).map(name=>`/${name} ${idsImagem.get(pagina.images[name])} 0 R`).join(' ');
      const recursos=`/Font << /F1 ${fonteId} 0 R /F2 ${fonteNegritoId} 0 R >>${imagensPagina?` /XObject << ${imagensPagina} >>`:''}`;
      idsPagina.push(adicionarObjeto(`<< /Type /Page /Parent ${paginasId} 0 R /MediaBox [0 0 595 842] /Resources << ${recursos} >> /Contents ${conteudoId} 0 R >>`));
    });
    objetos[catalogoId-1]=`<< /Type /Catalog /Pages ${paginasId} 0 R >>`;
    objetos[paginasId-1]=`<< /Type /Pages /Kids [${idsPagina.map(pageId=>`${pageId} 0 R`).join(' ')}] /Count ${idsPagina.length} >>`;
    let pdf='%PDF-1.4\n';
    const offsets:number[]=[0];
    for(let i=1;i<=objetos.length;i++){ offsets[i]=pdf.length; pdf+=`${i} 0 obj\n${objetos[i-1]}\nendobj\n`; }
    const xref=pdf.length;
    pdf+=`xref\n0 ${objetos.length+1}\n0000000000 65535 f \n`;
    for(let i=1;i<=objetos.length;i++) pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
    pdf+=`trailer\n<< /Size ${objetos.length+1} /Root ${catalogoId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const bytes=new Uint8Array(pdf.length); for(let i=0;i<pdf.length;i++) bytes[i]=pdf.charCodeAt(i)&0xFF;
    const blob=new Blob([bytes],{type:'application/pdf'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=`Contrato ${c.trab_prof} - ${pais} - ID ${id} - ${c.trab_nome} - ASSINADO.pdf`; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    if(enviarWhatsApp && !isArrendamentoContrato){
      const msg=`Ola ${c.trab_nome}, segue em anexo o contrato ${c.trab_prof} - ${c.valor} ${obterMoedaPais(codigoPaisContrato(c))}. Confirma por favor se estas de acordo.`;
      setTimeout(()=>window.open(`https://wa.me/${telefoneWhatsApp(c.trab_tel,c.pais_codigo)}?text=${encodeURIComponent(msg)}`,'_blank'),700);
    }
    return true;
  };

  const gerarLinkDistancia = async () => {
    if(!sigEmp){ alert('⚠️ Primeiro assina a TUA parte (Contratante) com o dedo! Depois envias o link!'); return; }
    if(!validarTelefonePais(form.trabTel,paisSelecionado.codigo)){ alert('⚠️ Telefone do Contratado inválido para o país selecionado.'); return; }
    // Cria contrato como PENDENTE - falta assinatura do Contratado
    const novo:any = {
      conta_id: contaId,
      ...dadosContratanteDoFormulario(form,paisSelecionado), emp_tel: normTel(form.empTel),
      trab_nome: form.trabNome, contratado_pai: form.trabPai, contratado_mae: form.trabMae, trab_bi: form.trabBI, contratado_bi_emissao_data: form.trabBiEmissaoData, contratado_bi_emissao_local: form.trabBiEmissaoLocal, trab_nuit: nuitContratadoPais(paisSelecionado.codigo,form.trabNUIT), trab_tel: normTel(form.trabTel), trab_end: form.trabEnd, trab_prof: form.trabProf,
      tarefas: tarefasFinais, horario_inicio: form.horarioInicio, horario_fim: form.horarioFim, dias: form.dias, data_inicio: form.dataInicio, local_trab: form.localTrab, aloj_transp: form.alojTransp,
      valor: form.valor, dia_pag: form.diaPag, forma_pag: form.formaPag, prazo: form.prazo, alimentacao: form.alimentacao,
      clausulas: CLAUSULAS, anexos: anexos, logotipo: logoTipo,
      assinatura_contratante: { concordo:true, data: new Date().toLocaleString('pt-MZ'), assinatura: sigEmp },
      assinatura_contratado: { concordo:false, data: '', assinatura: '' },
      status: 'PENDENTE - Falta Contratado'
    };
    const { data, error } = await supabase.from('contratos_contratos').insert([empacotarContrato(novo)]).select('id').single();
    if(error){ const message=String(error.message||error); const missing=message.match(/Could not find the '([^']+)' column/i)||message.match(/column ['\"]?([a-zA-Z0-9_]+)['\"]? does not exist/i); alert(missing ? `Coluna em falta "${missing[1]}": ${message}` : 'Erro: '+message); return; }
    const id = data?.id; if(!id){ alert('Erro: Supabase nao devolveu ID!'); return; }
    const link = `${window.location.origin}/?assinar=${id}`;
    // Se estiver no localhost, usa o link do Vercel para o distante conseguir abrir!
    const linkFinal = window.location.hostname.includes('localhost') ? `https://www.wezha-totshe.com/?assinar=${id}` : link;
    setLinkAssinatura(linkFinal);
    const msg = `Ola ${form.trabNome}, segue o contrato ${form.trabProf} - ${form.valor} ${obterMoedaPais(paisSelecionado.codigo)}. Confirma por favor se estas de acordo: ${linkFinal}`;
    window.open(`https://wa.me/${telefoneWhatsApp(form.trabTel,paisSelecionado.codigo)}?text=${encodeURIComponent(msg)}`,'_blank');
    alert('✅ Link gerado! WhatsApp aberto para o Contratado! Quando ele assinar, o contrato fica ASSINADO!');
    carregarReais();
  };
  const confirmarAssinaturaDistancia = async () => {
    if(!sigTrab){ alert('⚠️ Desenha a tua assinatura primeiro!'); return; }
    const id = assinaturaDistancia?.id;
    if(!id){ alert('Sem contrato para assinar!'); return; }
    const {id:_id, tipo:_tipo, titulo:_titulo, created_at:_createdAt, ...dadosContrato}=assinaturaDistancia;
    const atualizado={...dadosContrato, assinatura_contratado:{...dadosContrato.assinatura_contratado, concordo:true, data:new Date().toLocaleString('pt-MZ'), assinatura:sigTrab}, status:'ASSINADO'};
    const { error } = await supabase.from('contratos_contratos').update({dados:empacotarContrato(atualizado).dados}).eq('id', id);
    if(error){ alert('Erro: '+error.message); return; }
    alert('✅ Assinatura confirmada! Contrato ASSINADO pelos 2! O Contratante vai receber WhatsApp!');
    const msgEmp = `✅ ${assinaturaDistancia.trab_nome} assinou o CONTRATO ${assinaturaDistancia.trab_prof} - ID ${String(id).substring(0,8)}! Contrato ASSINADO pelos 2! Baixa o PDF!`;
    window.open(`https://wa.me/${telefoneWhatsApp(assinaturaDistancia.emp_tel,assinaturaDistancia.pais_codigo)}?text=${encodeURIComponent(msgEmp)}`, '_blank');
    setAssinaturaDistancia(null);
  };
  const validar = () => {
    if(!form.empNome.trim() || !form.trabNome.trim()) return 'Preenche Contratante e Contratado.';
    if(!validarTelefonePais(form.empTel,paisSelecionado.codigo)) return 'Telefone do Contratante inválido para o país selecionado.';
    if(!validarTelefonePais(form.trabTel,paisSelecionado.codigo)) return 'Telefone do Contratado inválido para o país selecionado.';
    if(!form.valor || Number(form.valor) <= 0) return 'Valor tem de ser maior que 0. Ex: 7500';
    if(!form.dataInicio) return 'Escolhe a Data de Inicio.';
    if(!sigEmp) return 'Falta ASSINATURA do Contratante - desenha com o dedo!';
    if(!sigTrab) return 'Falta ASSINATURA do Contratado - desenha com o dedo!';
    return null;
  };

  const toggleTarefa = (task:string) => { setTarefasSel(prev => prev.includes(task) ? prev.filter(x=>x!==task) : [...prev, task]); };
  const tarefasFinais = [...tarefasSel, ...(campoExtra.trim()? [`EXTRA: ${campoExtra.trim()}`]:[])];
  const handleCriarContrato = async () => {
    if(!authUser){ requireAuth?.(); return; }
    if(!contaId){ alert('Não foi possível identificar a conta Supabase. Volta a entrar e tenta novamente.'); return; }
    if(isArrendamento){
      if(!arrendamento.locadorNome.trim() || !arrendamento.locatarioNome.trim()) { alert('Preenche o nome do Locador e do Locatário.'); return; }
      if(!arrendamento.imovelDescricao.trim()) { alert('Preenche a descrição do imóvel.'); return; }
      if(!arrendamento.prazoMeses || Number(arrendamento.prazoMeses)<=0) { alert('Preenche o prazo do arrendamento em meses.'); return; }
      if(!arrendamento.dataInicio) { alert('Escolhe a data de início do arrendamento.'); return; }
      if(!arrendamento.rendaMensal || Number(arrendamento.rendaMensal)<=0) { alert('A renda mensal deve ser maior que zero.'); return; }
      if(!sigEmp || !sigTrab) { alert('Faltam as assinaturas do Locador e do Locatário.'); return; }
      setContratoSalvo(null);
      setCarregando(true);
      const dataAssinatura=new Date().toLocaleString('pt-MZ');
      const novo:any={
        conta_id:contaId,
        tipo_contrato:'ARRENDAMENTO',
        trab_prof:'Arrendamento de Imoveis',
        emp_nome:arrendamento.locadorNome,
        trab_nome:arrendamento.locatarioNome,
        data_inicio:arrendamento.dataInicio,
        valor:arrendamento.rendaMensal,
        prazo:`${arrendamento.prazoMeses} meses`,
        local_trab:[arrendamento.imovelBairro,arrendamento.imovelQuarteirao,arrendamento.imovelCidade].filter(Boolean).join(', '),
        pais:'Moçambique',
        pais_codigo:'MZ',
        arrendamento:{...arrendamento},
        assinatura_locador:{concordo:true,data:dataAssinatura,assinatura:sigEmp},
        assinatura_locatario:{concordo:true,data:dataAssinatura,assinatura:sigTrab},
        status:'ASSINADO'
      };
      let res;
      try{
        if(editId){
          res=await supabase.from('contratos_contratos').update({dados:empacotarContrato(novo).dados}).eq('id',editId).eq('dados->>conta_id',contaId).select().single();
        }else{
          res=await supabase.from('contratos_contratos').insert([empacotarContrato(novo)]).select().single();
        }
      }catch(error:any){
        alert('Erro ao guardar arrendamento no Supabase: '+String(error?.message||error));
        setCarregando(false);
        return;
      }
      if(res.error){ alert('Erro ao guardar arrendamento no Supabase: '+String(res.error.message||res.error)); setCarregando(false); return; }
      const contratoId=res.data?.id;
      if(!contratoId){ alert('O Supabase não devolveu o ID real do arrendamento.'); setCarregando(false); return; }
      const contratoPersistido={...novo,id:contratoId};
      setContratoSalvo({id:contratoId,contrato:contratoPersistido});
      setLista(prev=>editId
        ? prev.map(contrato=>contrato.id===contratoId?contratoPersistido:contrato)
        : [contratoPersistido,...prev]);
      alert(`✅ Arrendamento guardado no Supabase. ID real: ${contratoId}. Agora podes gerar o PDF FINAL.`);
      setCarregando(false);
      return;
    }
    if(!normTel(form.trabTel)){ alert('Preenche o telefone do Contratado para enviar pelo WhatsApp'); return; }
    // Usa tarefasFinais (selecionadas com TICK/X) - NAO muta o form! Mutar o form deixava a pagina branca!
    const err = validar();
    if(err){ alert('⚠️ '+err); return; }
    setContratoSalvo(null);
    setCarregando(true);
    const novo:any = {
      conta_id: contaId,
      ...dadosContratanteDoFormulario(form,paisSelecionado), emp_tel: normTel(form.empTel),
      trab_nome: form.trabNome, contratado_pai: form.trabPai, contratado_mae: form.trabMae, trab_bi: form.trabBI, contratado_bi_emissao_data: form.trabBiEmissaoData, contratado_bi_emissao_local: form.trabBiEmissaoLocal, trab_nuit: nuitContratadoPais(paisSelecionado.codigo,form.trabNUIT), trab_tel: normTel(form.trabTel), trab_end: form.trabEnd, trab_prof: form.trabProf,
      tarefas: tarefasFinais,
      horario_inicio: form.horarioInicio, horario_fim: form.horarioFim, dias: form.dias, data_inicio: form.dataInicio, local_trab: form.localTrab, aloj_transp: form.alojTransp,
      valor: form.valor, dia_pag: form.diaPag, forma_pag: form.formaPag, prazo: form.prazo, alimentacao: form.alimentacao,
      clausulas: CLAUSULAS,
      anexos: anexos, logotipo: logoTipo,
      assinatura_contratante: { concordo:true, data: new Date().toLocaleString('pt-MZ'), assinatura: sigEmp },
      assinatura_contratado: { concordo:true, data: new Date().toLocaleString('pt-MZ'), assinatura: sigTrab },
      status: 'ASSINADO'
    };
    let res;
    try{
      if(editId){
        res = await supabase.from('contratos_contratos').update({dados:empacotarContrato(novo).dados}).eq('id', editId).eq('dados->>conta_id', contaId).select().single();
      }else{
        res = await supabase.from('contratos_contratos').insert([empacotarContrato(novo)]).select().single();
      }
    }catch(error:any){
      alert('Erro ao guardar contrato no Supabase: '+String(error?.message||error));
      setCarregando(false);
      return;
    }
    if(res.error){ const message=String(res.error.message||res.error); const missing=message.match(/Could not find the '([^']+)' column/i)||message.match(/column ['\"]?([a-zA-Z0-9_]+)['\"]? does not exist/i); if(missing) alert(`Coluna em falta "${missing[1]}": ${message}`); else alert('Erro: '+message); setCarregando(false); return; }
    const contratoId=res.data?.id;
    if(!contratoId){ alert('O Supabase não devolveu o ID real do contrato. O PDF continua bloqueado.'); setCarregando(false); return; }
    const contratoPersistido={...novo,id:contratoId};
    setContratoSalvo({id:contratoId,contrato:contratoPersistido});
    setLista(prev=>editId
      ? prev.map(contrato=>contrato.id===contratoId?contratoPersistido:contrato)
      : [contratoPersistido,...prev]);
    alert(`✅ Contrato guardado no Supabase. ID real: ${contratoId}. Agora podes gerar o PDF FINAL.`);
    setCarregando(false);
  };

  const mensagemWhatsAppArrendamento=(contrato:any)=>{
    const a=contrato.arrendamento||{};
    const nome=String(a.locatarioNome||contrato.trab_nome||'').trim();
    const imovel=[a.imovelDescricao,a.imovelBairro,a.imovelCidade].map((valor:any)=>String(valor||'').trim()).filter(Boolean).join(', ');
    const renda=String(a.rendaMensal||contrato.valor||'').trim();
    return `Olá, segue o Contrato de Arrendamento de Imóvel para ${nome}. Imóvel: ${imovel}. Renda: ${renda} MT por mês.`;
  };
  const abrirWhatsAppArrendamento=(contrato:any)=>{
    const telefone=String(contrato.arrendamento?.locatarioTelefone||'').trim();
    if(!validarTelefonePais(telefone,'MZ')){
      setTelefoneWhatsAppArrendamento(telefone);
      setContratoWhatsAppArrendamento(contrato);
      return;
    }
    const url=`https://wa.me/${telefoneWhatsApp(telefone,'MZ')}?text=${encodeURIComponent(mensagemWhatsAppArrendamento(contrato))}`;
    setTimeout(()=>{
      if(!window.open(url,'_blank')) alert('O navegador bloqueou a abertura automática do WhatsApp. Permite pop-ups e tenta novamente.');
    },700);
  };
  const enviarWhatsAppArrendamento=async()=>{
    const contrato=contratoWhatsAppArrendamento;
    if(!contrato) return;
    const telefone=telefoneWhatsAppArrendamento.trim();
    if(!validarTelefonePais(telefone,'MZ')) { alert('Preenche um número de WhatsApp válido de Moçambique.'); return; }
    const id=contrato.id||contratoSalvo?.id;
    if(!id) { alert('Não foi possível identificar o Arrendamento para guardar o telefone.'); return; }
    const atualizado={...contrato,arrendamento:{...(contrato.arrendamento||{}),locatarioTelefone:telefone}};
    const url=`https://wa.me/${telefoneWhatsApp(telefone,'MZ')}?text=${encodeURIComponent(mensagemWhatsAppArrendamento(atualizado))}`;
    const janela=window.open(url,'_blank');
    if(!janela) { alert('O navegador bloqueou a abertura do WhatsApp. Permite pop-ups e tenta novamente.'); return; }
    setContratoWhatsAppArrendamento(null);
    setTelefoneWhatsAppArrendamento('');
    setLista(prev=>prev.map(item=>String(item.id)===String(id)?atualizado:item));
    if(String(contratoSalvo?.id)===String(id)){
      setContratoSalvo({id,contrato:atualizado});
      setArrendamento((anterior:any)=>({...anterior,locatarioTelefone:telefone}));
    }
    try{
      const dadosAtualizados={...atualizado};
      delete dadosAtualizados.id;
      const {data,error}=await supabase.from('contratos_contratos')
        .update({dados:empacotarContrato(dadosAtualizados).dados})
        .eq('id',id)
        .eq('dados->>conta_id',contaId)
        .select('id')
        .single();
      if(error) throw error;
      if(!data?.id) throw new Error('O Supabase não confirmou a atualização do telefone.');
    }catch(error:any){
      alert('O WhatsApp foi aberto, mas não foi possível guardar o telefone do Locatário: '+String(error?.message||error));
    }
  };

  const gerarPdfContratoSalvo = async () => {
    if(!contratoSalvo?.id){ alert('Guarda o contrato no Supabase antes de gerar o PDF FINAL.'); return; }
    const pdfGerado=await baixarContratoFaturar({...contratoSalvo.contrato,id:contratoSalvo.id},false);
    if(!pdfGerado) return;
    if(contratoSalvo.contrato.tipo_contrato==='ARRENDAMENTO'){
      abrirWhatsAppArrendamento({...contratoSalvo.contrato,id:contratoSalvo.id});
      return;
    }else{
      const msgTrab='Olá, segue o contrato em PDF. Podes confirmar, por favor?';
      window.open(`https://wa.me/${telefoneWhatsApp(contratoSalvo.contrato.trab_tel,contratoSalvo.contrato.pais_codigo)}?text=${encodeURIComponent(msgTrab)}`,'_blank');
    }
    alert('✅ PDF FINAL gerado para o contrato com ID '+contratoSalvo.id+'.');
  };

  const apagar = async (id:any) => {
    if(!confirm('Apagar este contrato? Nao da para desfazer.')) return;
    const { error } = await supabase.from('contratos_contratos').delete().eq('id', id).eq('dados->>conta_id', contaId);
    if(error) alert('Erro: '+error.message); else carregarReais();
  };

  const editar = (c:any) => {
    setEditId(c.id);
    setContratoSalvo(null);
    setClausulaAtiva(c.tipo_contrato==='ARRENDAMENTO'?1:2);
    setPaisSelecionado(obterPaisSelecionado(c.pais_codigo||PAISES.find(p=>p.nome===c.pais)?.codigo||'MZ'));
    setForm({
      tipoContratante:c.tipo_contratante||'pessoal',
      nomeContratante:c.nome_contratante||c.emp_nome||'', bi:c.bi||c.emp_bi||'', nuel:c.nuel||'', nuit:c.nuit||c.emp_nuit||c.empNUIT||'',
      contratantePai:c.contratante_pai||'', contratanteMae:c.contratante_mae||'', contratanteNaturalDe:c.contratante_natural_de||'', contratanteBiEmissaoData:c.contratante_bi_emissao_data||'', contratanteBiEmissaoLocal:c.contratante_bi_emissao_local||'',
      telefone:c.telefone||c.emp_tel||'', endereco:c.endereco||c.emp_end||'', email:c.email||'',
      nomeEmpresa:c.nome_empresa||'', enderecoFisico:c.endereco_fisico||'', enderecoEletronico:c.endereco_eletronico||'',
      telefoneEmpresa:c.telefone_empresa||'', nomeRepresentante:c.nome_representante||'',
      empNome:c.emp_nome||'', empBI:c.emp_bi||'', empNUIT:c.emp_nuit||c.empNUIT||'', empTel:c.emp_tel||'', empEnd:c.emp_end||'',
      trabNome:c.trab_nome||'', trabPai:c.contratado_pai||'', trabMae:c.contratado_mae||'', trabNaturalDe:c.contratado_natural_de||'', trabBI:c.trab_bi||'', trabBiEmissaoData:c.contratado_bi_emissao_data||'', trabBiEmissaoLocal:c.contratado_bi_emissao_local||'', trabTel:c.trab_tel||'', trabEnd:c.trab_end||'', trabProf:c.trab_prof||'Pedreiro',
      tarefas: c.tarefas||[], horarioInicio:c.horario_inicio||'06:00', horarioFim:c.horario_fim||'17:00', dias:c.dias||'', dataInicio:c.data_inicio||'', localTrab:c.local_trab||'',
      valor:c.valor||'', diaPag:c.dia_pag||'05', formaPag:c.forma_pag||'M-Pesa', prazo:c.prazo||'', alimentacao:c.alimentacao||'', alojTransp:c.aloj_transp||c.alojTransp||'',
    });
    const dadosArrendamento=c.arrendamento||{};
    setArrendamento({
      ...arrendamento,
      ...dadosArrendamento,
      locatarioTelefone:dadosArrendamento.locatarioTelefone||'',
      locadorLogotipo:dadosArrendamento.locadorLogotipo||null,
      locadorBiFrente:dadosArrendamento.locadorBiFrente||null,
      locadorBiVerso:dadosArrendamento.locadorBiVerso||null,
      locadorDocumento:dadosArrendamento.locadorDocumento||null,
      locatarioBiFrente:dadosArrendamento.locatarioBiFrente||null,
      locatarioBiVerso:dadosArrendamento.locatarioBiVerso||null,
      locatarioDocumento:dadosArrendamento.locatarioDocumento||null,
      fotosImovel:Array.isArray(dadosArrendamento.fotosImovel)?dadosArrendamento.fotosImovel.slice(0,6):[]
    });
    setSigEmp(c.assinatura_locador?.assinatura||c.assinatura_contratante?.assinatura||''); setSigTrab(c.assinatura_locatario?.assinatura||c.assinatura_contratado?.assinatura||''); setAnexos(c.anexos||{}); setLogoTipo(c.logotipo||''); setTarefasSel(Array.isArray(c.tarefas)? c.tarefas : []); setCampoExtra('');
    setMostrarForm(true);
  };

  const gerarPDF = (c:any) => {
    void (async()=>{
      const isArrendamentoContrato=c.tipo_contrato==='ARRENDAMENTO';
      const pdfGerado=await baixarContratoFaturar(c,!isArrendamentoContrato);
      if(pdfGerado && isArrendamentoContrato) abrirWhatsAppArrendamento(c);
    })();
  };

  const filtrados = lista.filter(c => !pesquisa || (c.trab_nome||'').toLowerCase().includes(pesquisa.toLowerCase()) || (c.emp_nome||'').toLowerCase().includes(pesquisa.toLowerCase()) || (c.trab_prof||'').toLowerCase().includes(pesquisa.toLowerCase()));
  const textosPreview=previewTexto();
  const camposPaisFormulario=obterCamposPais(paisSelecionado.codigo);
  const moedaPaisFormulario=obterMoedaPais(paisSelecionado.codigo);
  const isArrendamento=form.trabProf==='Arrendamento de Imoveis';
  const isAluguer=form.trabProf==='Aluguer de Imovel';
  const modoContrato=isArrendamento?'arrendamento':isAluguer?'aluguer':'trabalho';
  const totalPassos=isArrendamento?8:10;
  const passoAtual=wizardMode
    ? Math.max(1,Math.min(10,passoAtivo))
    : isArrendamento
    ? Math.max(1,Math.min(8,passoAtivo))
    : passoAtivo===1 ? 0 : Math.max(1,Math.min(10,passoAtivo-1));
  const artigosArrendamento=[
    'ARTIGO 1 - OBJECTO',
    'ARTIGO 2 - OBRIGAÇÕES DO LOCADOR',
    'ARTIGO 3 - OBRIGAÇÕES DO LOCATÁRIO',
    'ARTIGO 4 - PRAZO E FORMAS DE PAGAMENTO',
    'ARTIGO 5 - CAUSA DE INCUMPRIMENTO',
    'ARTIGO 6 - RESCISÃO',
    'ARTIGO 7 - LITÍGIOS',
    'ARTIGO 8 - ANEXOS / FOTOS DO IMÓVEL'
  ];
  const passosWizard=wizardMode
    ? PASSOS_TRABALHO.map((titulo,index)=>({id:index+1,titulo}))
    : isArrendamento
    ? artigosArrendamento.map((titulo,index)=>({id:index+1,titulo}))
    : CLAUSULAS.filter(cl=>cl.id>1).map(cl=>({id:cl.id,titulo:`CLÁUSULA ${cl.id-1} - ${cl.titulo.toUpperCase()}`}));
  const clausulaAtiva=wizardMode
    ? ({1:1,2:1,3:2,4:3,5:4,6:5,7:7,8:8,9:10,10:11} as Record<number,number>)[passoAtivo]
    : passoAtivo;
  const idFormulario=clausulaAtiva;
  const progressoTotal=wizardMode?10:totalPassos;
  const camposPreenchidos=(valores:any[])=>valores.every(valor=>String(valor??'').trim().length>0);
  const passoPreenchido=(id:number)=>{
    if(wizardMode){
      if(id===1) return form.tipoContratante==='pessoal'
        ? camposPreenchidos([form.nomeContratante,form.bi,form.telefone,form.endereco])
        : camposPreenchidos([form.nomeEmpresa,form.nuel,form.telefoneEmpresa,form.enderecoFisico]);
      if(id===2) return camposPreenchidos([form.trabNome,form.trabBI,form.trabTel,form.trabEnd,form.trabProf]);
      if(id===3) return tarefasSel.length>0;
      if(id===4) return camposPreenchidos([form.dataInicio,form.localTrab]);
      if(id===5) return camposPreenchidos([form.valor,form.diaPag,form.prazo]);
      if(id===6) return camposPreenchidos([form.alimentacao,textosPreview[5]]);
      if(id===7) return camposPreenchidos([textosPreview[6]]);
      if(id===8) return camposPreenchidos([textosPreview[7],textosPreview[8]]);
      if(id===9) return Object.keys(anexos).some(tipo=>!tipo.includes('Logo'));
      return Boolean(sigEmp&&sigTrab);
    }
    if(isArrendamento){
      if(id===1) return camposPreenchidos([arrendamento.imovelDescricao,arrendamento.imovelCasaNumero,arrendamento.imovelBairro,arrendamento.imovelQuarteirao,arrendamento.imovelFinalidade]);
      if(id===2) return camposPreenchidos([arrendamento.locadorNome,arrendamento.locadorEnderecoBairro,arrendamento.locadorCidade,arrendamento.locadorNaturalDe,arrendamento.locadorBiNumero,arrendamento.locadorBiEmissaoData,arrendamento.locadorBiEmissaoLocal,arrendamento.locadorCasaNumero,arrendamento.locadorLocalizadaBairro,arrendamento.locadorQuarteirao]);
      if(id===3) return camposPreenchidos([arrendamento.locatarioNome,arrendamento.locatarioResidenteBairro,arrendamento.locatarioResidenteQuarteirao,arrendamento.locatarioResidenteCasaNumero,arrendamento.locatarioProvincia,arrendamento.locatarioPai,arrendamento.locatarioMae,arrendamento.locatarioNaturalDe,arrendamento.locatarioBiNumero,arrendamento.locatarioBiEmissaoData,arrendamento.locatarioBiEmissaoLocal,arrendamento.locatarioValidade]);
      if(id===4) return camposPreenchidos([arrendamento.prazoMeses,arrendamento.dataInicio,arrendamento.rendaMensal,arrendamento.diaPagamento,arrendamento.banco,arrendamento.contaBancaria,arrendamento.nib]);
      if(id===5) return camposPreenchidos([arrendamento.artigo5Texto]);
      if(id===6) return camposPreenchidos([arrendamento.artigo6Texto]);
      if(id===7) return camposPreenchidos([arrendamento.artigo7Texto]);
      return Array.isArray(arrendamento.fotosImovel)&&arrendamento.fotosImovel.length>0;
    }
    if(id===2) return tarefasSel.length>0;
    if(id===3) return camposPreenchidos([form.dataInicio,form.localTrab]);
    if(id===4) return camposPreenchidos([form.valor,form.diaPag,form.prazo]);
    if(id===5) return camposPreenchidos([form.alimentacao]);
    if(id>=6&&id<=9) return camposPreenchidos([textoEdit[id-1]!==undefined?textoEdit[id-1]:textosPreview[id-1]]);
    if(id===10) return Object.keys(anexos).some(tipo=>!tipo.includes('Logo'));
    return Boolean(sigEmp&&sigTrab);
  };
  const selecionarModo=(modo:string)=>{
    const profissao=modo==='arrendamento'
      ? 'Arrendamento de Imoveis'
      : modo==='aluguer'
        ? 'Aluguer de Imovel'
        : (isArrendamento||isAluguer ? 'Pedreiro' : form.trabProf);
    selecionarProfissao(profissao);
    setClausulaAtiva(modo==='arrendamento'?1:2);
    setMostrarPreview(false);
  };
  const ultimoPasso=wizardMode?10:isArrendamento?8:11;
  const navegarPasso=(direcao:number)=>{
    if(direcao>0&&passoAtivo>=ultimoPasso){ setMostrarPreview(true); return; }
    if(wizardMode&&passoAtivo===1&&direcao<0){ onBack?.(); return; }
    const maximo=wizardMode?10:isArrendamento?8:11;
    setMostrarPreview(false);
    setClausulaAtiva(atual=>{
      if(!isArrendamento&&atual===1&&direcao>0) return 2;
      return Math.max(1,Math.min(maximo,atual+direcao));
    });
  };
  const campoArrendamento=(label:string,campo:string,type='text')=>(
    <div key={campo}>
      <label className="text-[11px] font-bold">{label}</label>
      <input type={type} value={arrendamento[campo]||''} onChange={e=>atualizarArrendamento(campo,e.target.value)} placeholder={campo==='locatarioTelefone'?'84xxxxxxx ou +258 84xxxxxxx':undefined} className="w-full border rounded px-3 py-2 text-[12px]" />
    </div>
  );
  const campoTextoClausula=(indice:number,titulo:string)=>(
    <div key={indice} className="text-[12px] rounded border border-green-200 bg-green-50 p-3">
      <b>{titulo} - EDITÁVEL</b>
      <textarea value={textoEdit[indice]!==undefined?textoEdit[indice]:textosPreview[indice]} onChange={e=>setTextoEdit({...textoEdit,[indice]:e.target.value})} className="mt-2 w-full rounded border bg-white px-3 py-2 text-[12px]" rows={5} />
    </div>
  );
  const ficheiroArrendamento=(label:string,campo:string)=>(
    <div key={campo}>
      <label className="text-[11px] font-bold">{label}</label>
      <input type="file" accept="image/*" onChange={e=>carregarDocumentoArrendamento(campo,e.target.files?.[0])} className="w-full text-[11px] mt-1" />
      {arrendamento[campo]?.data?.startsWith('data:image')
        ? <img src={arrendamento[campo].data} alt={label} className="mt-2 max-h-24 max-w-full object-contain border rounded p-1" />
        : <p className="text-[10px] text-gray-500 mt-1">Nenhuma imagem selecionada</p>}
    </div>
  );
  const selecionarProfissao=(profissao:string)=>{
    if((profissao==='Arrendamento de Imoveis')!==isArrendamento){
      setContratoSalvo(null);
      setEditId(null);
      setSigEmp('');
      setSigTrab('');
    }
    if(profissao==='Arrendamento de Imoveis' && !isArrendamento) setClausulaAtiva(1);
    const tarefas=MODELO_TAREFAS[profissao]||MODELO_TAREFAS["Outros/Particular"];
    setForm({...form,trabProf:profissao,tarefas});
    setTarefasSel(tarefas);
    setMostrarPreview(false);
  };
  useEffect(()=>{
    if(!initialProfissao || !PROFISSOES.includes(initialProfissao)) return;
    const tarefas=MODELO_TAREFAS[initialProfissao]||MODELO_TAREFAS["Outros/Particular"];
    setForm(anterior=>({...anterior,trabProf:initialProfissao,tarefas}));
    setTarefasSel(tarefas);
    setClausulaAtiva(initialProfissao==='Arrendamento de Imoveis'?1:wizardMode?1:2);
  },[initialProfissao,wizardMode]);
  useEffect(()=>{
    if(primeiroRenderWizard.current){ primeiroRenderWizard.current=false; return; }
    if(mostrarPreview || typeof window==='undefined' || window.innerWidth>=768) return;
    editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'});
  },[passoAtivo,mostrarPreview]);
  useEffect(()=>{ if(mostrarPreview) setTimeout(()=>previewRef.current?.scrollIntoView({behavior:'smooth',block:'start'}),80); },[mostrarPreview]);

  return (
    <div className="min-h-screen bg-[#f8f9fb] px-3 pt-3 pb-36 font-sans sm:p-4 sm:pb-36">
      <div className="max-w-6xl mx-auto min-w-0">
        {mostrarForm && (
          <div className="mt-4">
            <div className="bg-white rounded-2xl w-full max-w-6xl">
              {wizardMode ? (
                <div className="border-b p-4">
                  <button type="button" onClick={onBack} className="mb-3 min-h-11 rounded-xl border px-4 py-2 text-[12px] font-black text-[#0B3D91]">← VOLTAR ÀS PROFISSÕES</button>
                  <h1 className="text-center text-[16px] font-black text-[#0B3D91] sm:text-xl">CONTRATO DE PRESTAÇÃO DE SERVIÇOS - {formatarProfissao(form.trabProf).toUpperCase()}</h1>
                </div>
              ) : (
              <div className="border-b p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img src="/logo-wezha.jpg" alt="WEZHA-TOTSHE" className="h-12 w-12 shrink-0 rounded-full bg-white object-contain p-1 shadow" />
                    <div className="min-w-0">
                      <p className="font-black text-[15px] leading-tight text-[#0B3D91]">WEZHA-TOTSHE</p>
                      <p className="text-[10px] text-gray-500">Contratos reais</p>
                    </div>
                  </div>
                  <button type="button" onClick={onOpenAccount} className="min-h-11 shrink-0 rounded-xl bg-[#facc15] px-4 py-2 text-[11px] font-black text-gray-900 shadow-sm">
                    ENTRAR / REGISTAR-SE
                  </button>
                </div>
                <div className="mt-4 rounded-2xl bg-gradient-to-r from-green-800 to-green-700 p-4 text-white">
                  <h1 className="text-[16px] font-black">Olá, bem-vindo</h1>
                  <p className="mt-1 text-[11px] font-medium">Uma conta para tudo - Vender, Viajar, Encontrar, Contratos.</p>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    {id:'trabalho',label:'Trabalho'},
                    {id:'arrendamento',label:'Arrendamento'},
                    {id:'aluguer',label:'Aluguer'}
                  ].map(opcao=><button type="button" key={opcao.id} onClick={()=>selecionarModo(opcao.id)} className={`min-h-11 rounded-xl border-2 px-2 py-2 text-[11px] font-black sm:text-[13px] ${modoContrato===opcao.id?'border-green-700 bg-green-600 text-white':'border-gray-200 bg-white text-gray-700'}`}>{opcao.label}</button>)}
                </div>
                {modoContrato==='trabalho' && (
                  <div className="mt-3">
                    <label className="text-[11px] font-bold text-gray-700">Profissão / serviço</label>
                    <select value={form.trabProf} onChange={e=>selecionarProfissao(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-3 text-[13px] font-semibold">
                      {PROFISSOES.filter(p=>p!=='Arrendamento de Imoveis'&&p!=='Aluguer de Imovel').map(profissao=><option key={profissao} value={profissao}>{profissao}</option>)}
                    </select>
                  </div>
                )}
              </div>
              )}
              <div className="px-4 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-black text-gray-900">{!wizardMode&&!isArrendamento&&passoAtivo===1?'Dados iniciais (fora dos passos)':`Passo ${passoAtual} de ${progressoTotal}`}</p>
                    <p className="text-[10px] text-gray-500">{isArrendamento?'Arrendamento':'Contrato'} - acompanhe o preenchimento</p>
                  </div>
                  <span className="text-[11px] font-bold text-green-700">{!wizardMode&&!isArrendamento&&passoAtivo===1?'0':passoAtual}/{progressoTotal}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-green-600 transition-all" style={{width:`${(passoAtual/progressoTotal)*100}%`}} />
                </div>
              </div>
              <div className={`grid grid-cols-1 gap-3 p-3 ${mostrarPreview?'xl:grid-cols-1':'xl:grid-cols-12'}`}>
                {/* COL 1 - Edita sua escolha */}
                <div className={`min-w-0 rounded-xl bg-gray-50 p-3 ${mostrarPreview?'hidden':'xl:col-span-4'}`}>
                  <h4 className="font-bold text-[13px]">Edita a sua escolha</h4>
                  {!isArrendamento && !wizardMode && (
                    <section className="mt-3 mb-3 rounded-xl border-2 border-yellow-400 bg-yellow-50 p-3">
                      <label className="block text-[12px] font-bold">PAÍS *</label>
                      <select value={paisSelecionado.codigo} onChange={e=>setPaisSelecionado(obterPaisSelecionado(e.target.value))} className="mt-1 w-full rounded-lg border-2 border-yellow-400 bg-yellow-50 px-3 py-3 text-[14px] font-bold">
                        {PAISES.map(p=><option key={p.codigo} value={p.codigo}>{p.nome} (+{p.telefone})</option>)}
                      </select>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {['pessoal','empresa'].map(tipo=><button key={tipo} type="button" onClick={()=>{ if(form.tipoContratante!==tipo) limparDadosContratante(tipo); }} className={`min-h-12 rounded-lg border-2 px-2 py-3 text-[13px] font-bold ${form.tipoContratante===tipo?'border-green-700 bg-green-600 text-white':'border-gray-300 bg-white text-gray-800'}`}>{tipo.toUpperCase()}</button>)}
                      </div>
                    </section>
                  )}
                  {!isArrendamento && !wizardMode && <button type="button" onClick={()=>setClausulaAtiva(1)} className={`mb-3 flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border-2 px-3 py-3 text-left ${passoAtivo===1?'border-[#1e2f4a] bg-[#1e2f4a] text-white':'border-yellow-300 bg-white text-gray-900'}`}>
                    <span><b className="block text-[12px]">PAÍS E PARTES</b><span className="text-[10px] opacity-75">Dados iniciais - fora dos 10 passos</span></span><span className="text-xl" aria-hidden="true">›</span>
                  </button>}
                  <p className="text-[10px] font-semibold text-gray-500">{isArrendamento?'Artigos do contrato de arrendamento':`Passos do contrato - ${form.trabProf}`}</p>
                  <div className="mt-2 space-y-2">
                    {passosWizard.map(passo=>{
                      const selecionado=passoAtivo===passo.id;
                      const preenchido=passoPreenchido(passo.id);
                      return <button type="button" key={passo.id} onClick={()=>setClausulaAtiva(passo.id)} className={`flex min-h-[76px] w-full items-center justify-between gap-3 rounded-xl border-2 px-3 py-3 text-left shadow-sm transition-colors ${selecionado?'border-[#1e2f4a] bg-[#1e2f4a] text-white':'border-gray-200 bg-white text-gray-900 hover:border-green-500'}`}>
                        <span className="min-w-0">
                          <b className="block text-[11px] leading-snug sm:text-[12px]">{passo.titulo}</b>
                          <span className={`mt-1 block text-[10px] font-bold ${selecionado?'text-white/80':preenchido?'text-green-700':'text-amber-700'}`}>{preenchido?'Preenchido':'Falta preencher'}</span>
                        </span>
                        <span className="shrink-0 text-2xl leading-none" aria-hidden="true">›</span>
                      </button>;
                    })}
                  </div>
                </div>
                {/* COL 2 - Edita */}
                <div ref={editorRef} className={`scroll-mt-24 min-w-0 rounded-xl border bg-white p-3 ${mostrarPreview?'hidden':'xl:col-span-8'}`}>
                  <h4 className="font-bold text-[13px]">{isArrendamento?'DADOS DO ARRENDAMENTO':wizardMode?passosWizard.find(passo=>passo.id===passoAtivo)?.titulo:`${clausulaAtiva===1?'PAÍS E PARTES':`CLÁUSULA ${clausulaAtiva-1}: ${CLAUSULAS[clausulaAtiva-1]?.titulo.toUpperCase()}`} - ${form.trabProf.toUpperCase()}`}</h4>
                  <div className="mt-3">
                    {isArrendamento ? (
                      <div className="space-y-4">
                        {clausulaAtiva===2 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">LOCADOR</h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {campoArrendamento('Nome','locadorNome')}
                            {campoArrendamento('Endereço físico - Bairro','locadorEnderecoBairro')}
                            {campoArrendamento('Cidade','locadorCidade')}
                            {campoArrendamento('Natural de','locadorNaturalDe')}
                            {campoArrendamento('BI número','locadorBiNumero')}
                            {campoArrendamento('Data de Emissão do BI','locadorBiEmissaoData','date')}
                            {campoArrendamento('Local de Emissão','locadorBiEmissaoLocal')}
                            {ficheiroArrendamento('Logotipo do Locador - 1 ficheiro','locadorLogotipo')}
                            {ficheiroArrendamento('BI Frente - 1 ficheiro','locadorBiFrente')}
                            {ficheiroArrendamento('BI Verso - 1 ficheiro','locadorBiVerso')}
                            {campoArrendamento('Casa nº','locadorCasaNumero')}
                            {campoArrendamento('Localizada em Bairro','locadorLocalizadaBairro')}
                            {campoArrendamento('Quarteirão','locadorQuarteirao')}
                          </div>
                        </section>)}
                        {clausulaAtiva===3 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">LOCATÁRIO</h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {campoArrendamento('Nome','locatarioNome')}
                            {campoArrendamento('Telefone / WhatsApp do Locatário','locatarioTelefone','tel')}
                            {campoArrendamento('Residente em Bairro','locatarioResidenteBairro')}
                            {campoArrendamento('Quarteirão','locatarioResidenteQuarteirao')}
                            {campoArrendamento('Casa nº','locatarioResidenteCasaNumero')}
                            {campoArrendamento('Província','locatarioProvincia')}
                            {campoArrendamento('Filho de (Pai)','locatarioPai')}
                            {campoArrendamento('e de (Mãe)','locatarioMae')}
                            {campoArrendamento('Natural de','locatarioNaturalDe')}
                            {campoArrendamento('BI número','locatarioBiNumero')}
                            {campoArrendamento('Data de Emissão','locatarioBiEmissaoData','date')}
                            {campoArrendamento('Local de Emissão','locatarioBiEmissaoLocal')}
                            {ficheiroArrendamento('BI Frente - 1 ficheiro','locatarioBiFrente')}
                            {ficheiroArrendamento('BI Verso - 1 ficheiro','locatarioBiVerso')}
                            {campoArrendamento('Validade','locatarioValidade','date')}
                          </div>
                        </section>)}
                        {clausulaAtiva===1 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">IMÓVEL</h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="sm:col-span-2">
                              <label className="text-[11px] font-bold">Imóvel</label>
                              <textarea value={arrendamento.imovelDescricao} onChange={e=>atualizarArrendamento('imovelDescricao',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" rows={3} placeholder="Sala, cozinha, quarto, casa de banho..." />
                            </div>
                            {campoArrendamento('Casa nº','imovelCasaNumero')}
                            {campoArrendamento('Bairro','imovelBairro')}
                            {campoArrendamento('Quarteirão','imovelQuarteirao')}
                            {campoArrendamento('Cidade','imovelCidade')}
                            <div>
                              <label className="text-[11px] font-bold">Finalidade</label>
                              <select value={arrendamento.imovelFinalidade} onChange={e=>atualizarArrendamento('imovelFinalidade',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]">
                                <option>Moradia / Residência</option>
                              </select>
                            </div>
                          </div>
                        </section>)}
                        {clausulaAtiva===4 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">PAGAMENTO</h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {campoArrendamento('Prazo em meses','prazoMeses','number')}
                            {campoArrendamento('Data de Início','dataInicio','date')}
                            {campoArrendamento('Renda Mensal em MT','rendaMensal','number')}
                            {campoArrendamento('Dia de Pagamento','diaPagamento','number')}
                            {campoArrendamento('Banco','banco')}
                            {campoArrendamento('Conta Bancária','contaBancaria')}
                            {campoArrendamento('NIB','nib')}
                          </div>
                        </section>)}
                        {clausulaAtiva===5 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">ARTIGO 5 - CAUSA DE INCUMPRIMENTO</h5>
                          <textarea value={arrendamento.artigo5Texto} onChange={e=>atualizarArrendamento('artigo5Texto',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" rows={6} />
                        </section>)}
                        {clausulaAtiva===6 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">ARTIGO 6 - RESCISÃO</h5>
                          <textarea value={arrendamento.artigo6Texto} onChange={e=>atualizarArrendamento('artigo6Texto',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" rows={6} />
                        </section>)}
                        {clausulaAtiva===7 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">ARTIGO 7 - LITÍGIOS</h5>
                          <textarea value={arrendamento.artigo7Texto} onChange={e=>atualizarArrendamento('artigo7Texto',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" rows={6} />
                          <h5 className="font-bold text-[12px] my-3">ASSINATURAS</h5>
                          <div className="space-y-3">
                            <AssinaturaPad label="O LOCADOR" nome={arrendamento.locadorNome} onChange={setSigEmp} />
                            <AssinaturaPad label="O LOCATÁRIO" nome={arrendamento.locatarioNome} onChange={setSigTrab} />
                          </div>
                        </section>)}
                        {clausulaAtiva===8 && (<section className="rounded-xl border p-3">
                          <h5 className="font-bold text-[12px] mb-2">ARTIGO 8 - ANEXOS / FOTOS DO IMÓVEL</h5>
                          <label className="text-[11px] font-bold">Fotos do imóvel - até 6 ficheiros</label>
                          <input type="file" accept="image/*" multiple onChange={e=>{carregarFotosImovel(e.currentTarget.files);e.currentTarget.value='';}} className="w-full text-[11px] mt-1" />
                          <p className="text-[10px] text-gray-500 mt-1">{(arrendamento.fotosImovel||[]).length} de 6 fotos anexadas</p>
                          {!!arrendamento.fotosImovel?.length && <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
                            {arrendamento.fotosImovel.map((foto:any,index:number)=><div key={`${foto.nome||'foto'}-${index}`} className="border rounded-lg p-2 min-w-0">
                              <img src={foto.data} alt={`Foto do Imóvel ${index+1}`} className="w-full h-20 object-contain" />
                              <p className="text-[10px] mt-1">Foto do Imóvel {index+1}</p>
                              <button type="button" onClick={()=>setArrendamento((anterior:any)=>({...anterior,fotosImovel:anterior.fotosImovel.filter((_:any,i:number)=>i!==index)}))} className="text-[10px] text-red-600 mt-1">Remover</button>
                            </div>)}
                          </div>}
                        </section>)}
                      </div>
                    ) : (
                      <>
                    {(wizardMode?(passoAtivo===1||passoAtivo===2):clausulaAtiva===1) && (
                      <div>
                        {wizardMode&&passoAtivo===1&&(
                          <section className="mb-3 rounded-xl border-2 border-yellow-400 bg-yellow-50 p-3">
                            <label className="block text-[12px] font-bold">PAÍS *</label>
                            <select value={paisSelecionado.codigo} onChange={e=>setPaisSelecionado(obterPaisSelecionado(e.target.value))} className="mt-1 w-full rounded-lg border-2 border-yellow-400 bg-yellow-50 px-3 py-3 text-[14px] font-bold">
                              {PAISES.map(p=><option key={p.codigo} value={p.codigo}>{p.nome} (+{p.telefone})</option>)}
                            </select>
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              {['pessoal','empresa'].map(tipo=><button key={tipo} type="button" onClick={()=>{if(form.tipoContratante!==tipo)limparDadosContratante(tipo);}} className={`min-h-12 rounded-lg border-2 px-2 py-3 text-[13px] font-bold ${form.tipoContratante===tipo?'border-green-700 bg-green-600 text-white':'border-gray-300 bg-white text-gray-800'}`}>{tipo.toUpperCase()}</button>)}
                            </div>
                          </section>
                        )}
                        {(!wizardMode||passoAtivo===1)&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {form.tipoContratante==='pessoal' ? (
                            <>
                              <div><label className="text-[11px] font-bold">Nome do Contratante *</label><input value={form.nomeContratante} onChange={e=>atualizarCampoContratante('nomeContratante',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome completo" /></div>
                              <div><label className="text-[11px] font-bold">Nome do Pai</label><input value={form.contratantePai} onChange={e=>setForm({...form, contratantePai:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome do pai" /></div>
                              <div><label className="text-[11px] font-bold">Nome da Mãe</label><input value={form.contratanteMae} onChange={e=>setForm({...form, contratanteMae:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome da mãe" /></div><div><label className="text-[11px] font-bold">Natural de</label><input value={form.contratanteNaturalDe} onChange={e=>setForm({...form, contratanteNaturalDe:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Ex.: Xai-Xai" /></div>
                              <div><label className="text-[11px] font-bold">{camposPaisFormulario.documento}</label><input value={form.bi} onChange={e=>atualizarCampoContratante('bi',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.documento} /></div>
                              <div><label className="text-[11px] font-bold">Data de Emissão do BI</label><input type="date" value={form.contratanteBiEmissaoData} onChange={e=>setForm({...form, contratanteBiEmissaoData:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div>
                              <div><label className="text-[11px] font-bold">Local de Emissão</label><input value={form.contratanteBiEmissaoLocal} onChange={e=>setForm({...form, contratanteBiEmissaoLocal:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Local de emissão" /></div>
                              {camposPaisFormulario.fiscal && camposPaisFormulario.fiscal!==camposPaisFormulario.documento && <div><label className="text-[11px] font-bold">{camposPaisFormulario.fiscal}</label><input value={form.nuit} onChange={e=>atualizarCampoContratante('nuit',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.fiscal} /></div>}
                              <div><label className="text-[11px] font-bold">Telefone (+{paisSelecionado.telefone}) *</label><input value={form.telefone} onChange={e=>atualizarCampoContratante('telefone',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={`+${paisSelecionado.telefone}`} /></div>
                              <div><label className="text-[11px] font-bold">Endereço ({camposPaisFormulario.endereco})</label><input value={form.endereco} onChange={e=>atualizarCampoContratante('endereco',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.endereco} /></div>
                              <div><label className="text-[11px] font-bold">Email</label><input type="email" value={form.email} onChange={e=>atualizarCampoContratante('email',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Email" /></div>
                            </>
                          ) : (
                            <>
                              <div><label className="text-[11px] font-bold">Nome da Empresa *</label><input value={form.nomeEmpresa} onChange={e=>atualizarCampoContratante('nomeEmpresa',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome da empresa" /></div>
                              <div><label className="text-[11px] font-bold">{camposPaisFormulario.registo}</label><input value={form.nuel} onChange={e=>atualizarCampoContratante('nuel',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.registo} /></div>
                              {camposPaisFormulario.fiscal && camposPaisFormulario.fiscal!==camposPaisFormulario.registo && <div><label className="text-[11px] font-bold">{camposPaisFormulario.fiscal}</label><input value={form.nuit} onChange={e=>atualizarCampoContratante('nuit',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.fiscal} /></div>}
                              <div><label className="text-[11px] font-bold">Telefone da empresa (+{paisSelecionado.telefone}) *</label><input value={form.telefoneEmpresa} onChange={e=>atualizarCampoContratante('telefoneEmpresa',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={`+${paisSelecionado.telefone}`} /></div>
                              <div className="sm:col-span-2"><label className="text-[11px] font-bold">Endereço físico - {camposPaisFormulario.endereco}</label><input value={form.enderecoFisico} onChange={e=>atualizarCampoContratante('enderecoFisico',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.endereco} /></div>
                              <div><label className="text-[11px] font-bold">Endereço eletrónico - email da empresa</label><input type="email" value={form.enderecoEletronico} onChange={e=>atualizarCampoContratante('enderecoEletronico',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Email da empresa" /></div>
                              <div><label className="text-[11px] font-bold">Nome do Representante / quem assina</label><input value={form.nomeRepresentante} onChange={e=>atualizarCampoContratante('nomeRepresentante',e.target.value)} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome de quem assina" /></div>
                            </>
                          )}
                        </div>
                        }
                        {(!wizardMode||passoAtivo===2)&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
                        <div><label className="text-[11px] font-bold">Contratado Nome *</label><input value={form.trabNome} onChange={e=>setForm({...form, trabNome:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome real" /></div>
                        <div><label className="text-[11px] font-bold">Nome do Pai</label><input value={form.trabPai} onChange={e=>setForm({...form, trabPai:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome do pai" /></div>
                        <div><label className="text-[11px] font-bold">Nome da Mãe</label><input value={form.trabMae} onChange={e=>setForm({...form, trabMae:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Nome da mãe" /></div><div><label className="text-[11px] font-bold">Natural de</label><input value={form.trabNaturalDe} onChange={e=>setForm({...form, trabNaturalDe:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Ex.: Xai-Xai" /></div>
                        <div><label className="text-[11px] font-bold">{camposPaisFormulario.documento} Contratado</label><input value={form.trabBI} onChange={e=>setForm({...form, trabBI:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.documento} /></div>
                        <div><label className="text-[11px] font-bold">Data de Emissão do BI</label><input type="date" value={form.trabBiEmissaoData} onChange={e=>setForm({...form, trabBiEmissaoData:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div>
                        <div><label className="text-[11px] font-bold">Local de Emissão</label><input value={form.trabBiEmissaoLocal} onChange={e=>setForm({...form, trabBiEmissaoLocal:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Local de emissão" /></div>
                        {camposPaisFormulario.fiscal && camposPaisFormulario.fiscal!==camposPaisFormulario.documento && <div><label className="text-[11px] font-bold">{camposPaisFormulario.fiscal} Contratado (opcional)</label><input value={form.trabNUIT} onChange={e=>setForm({...form, trabNUIT:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={camposPaisFormulario.fiscal} /></div>}
                        <div><label className="text-[11px] font-bold">Telefone Contratado (+{paisSelecionado.telefone}) *</label><input value={form.trabTel} onChange={e=>setForm({...form, trabTel:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder={`+${paisSelecionado.telefone}`} /></div>
                        <div><label className="text-[11px] font-bold">Endereço do Contratado</label><input value={form.trabEnd} onChange={e=>setForm({...form, trabEnd:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Rua / Bairro / Cidade / Província" /></div>
                        <div><label className="text-[11px] font-bold">Função</label><select value={form.trabProf} onChange={e=>selecionarProfissao(e.target.value)} className="w-full border rounded bg-white px-3 py-2 text-[12px]">{PROFISSOES.filter(profissao=>profissao!=='Arrendamento de Imoveis'&&profissao!=='Aluguer de Imovel').map(profissao=><option key={profissao} value={profissao}>{formatarProfissao(profissao)}</option>)}</select></div>
                        </div>
                        }
                      </div>
                    )}
                    {idFormulario===2 && (<div><p className="font-bold text-[12px]">Objeto e tarefas - {form.trabProf} - {tarefasSel.length} tarefas selecionadas - TICK PARA SELECIONAR</p><p className="text-[10px] text-gray-500">Clica no TICK para pôr no contrato. Clica no X para tirar! Só as selecionadas vão para o preview e para o PDF!</p><div className="mt-2 space-y-1 max-h-[280px] overflow-auto border rounded-lg p-2 bg-gray-50">{(MODELO_TAREFAS[form.trabProf]||[]).map((task:string)=> (<button key={task} onClick={()=>toggleTarefa(task)} className={tarefasSel.includes(task) ? 'w-full text-left px-3 py-2 rounded-lg text-[11px] flex gap-2 items-start bg-[#1e2f4a] text-white' : 'w-full text-left px-3 py-2 rounded-lg text-[11px] flex gap-2 items-start bg-white border'}><span className={tarefasSel.includes(task) ? 'w-4 h-4 flex items-center justify-center rounded border text-[10px] shrink-0 bg-[#c9a227] text-white border-yellow-500' : 'w-4 h-4 flex items-center justify-center rounded border text-[10px] shrink-0 bg-white'}>{tarefasSel.includes(task) ? '✓' : ''}</span><span>{task}</span></button>))}</div><div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-2"><p className="font-bold text-[11px]">Tarefas selecionadas ({tarefasSel.length}) - aparecem no preview do contrato:</p><div className="flex flex-wrap gap-1 mt-2">{tarefasSel.map((task:string)=> <span key={task} className="bg-[#1e2f4a] text-white text-[10px] px-2 py-1 rounded-full flex items-center gap-1">{task}<button onClick={()=>toggleTarefa(task)} className="bg-red-500 text-white w-4 h-4 rounded-full text-[9px] flex items-center justify-center">X</button></span>)}{tarefasSel.length===0 && <span className="text-[11px] text-gray-500">Nenhuma tarefa selecionada - clica nas de cima!</span>}</div></div><div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-2"><label className="text-[11px] font-bold">Campo extra - Mais descrição a precisar *</label><textarea value={campoExtra} onChange={e=>setCampoExtra(e.target.value)} placeholder="Ex: Detalhes extras do serviço, material especial, observações importantes..." className="w-full border rounded px-3 py-2 text-[12px] mt-1" rows={2} /><p className="text-[10px] text-gray-500">Campo opcional - se escreveres, aparece no contrato como EXTRA!</p></div></div>)}
                    {clausulaAtiva===3 && (<div className="grid grid-cols-2 gap-2"><div><label className="text-[11px] font-bold">Horário Início</label><input value={form.horarioInicio} onChange={e=>setForm({...form, horarioInicio:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div><div><label className="text-[11px] font-bold">Horário Fim</label><input value={form.horarioFim} onChange={e=>setForm({...form, horarioFim:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div><div><label className="text-[11px] font-bold">Dias</label><input value={form.dias} onChange={e=>setForm({...form, dias:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div><div><label className="text-[11px] font-bold">Data Início *</label><input type="date" value={form.dataInicio} onChange={e=>setForm({...form, dataInicio:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div><div className="col-span-2"><label className="text-[11px] font-bold">Local Trabalho ({camposPaisFormulario.endereco}) - puxa endereço do contratante, mas podes editar</label><input value={form.localTrab} onChange={e=>setForm({...form, localTrab:e.target.value})} placeholder={form.empEnd?`Ex: Casa do contratante - ${form.empEnd}`:`Ex: ${camposPaisFormulario.endereco}`} className="w-full border rounded px-3 py-2 text-[12px]" />{form.empEnd && form.localTrab!==form.empEnd && (<button onClick={()=>setForm({...form, localTrab: form.empEnd})} className="mt-1 bg-yellow-100 border px-2 py-1 rounded-full text-[11px]">Usar endereço do contratante: {form.empEnd}</button>)}<p className="text-[10px] text-gray-500 mt-1">Se deixares vazio, no contrato vai a casa do contratante: {form.empEnd||'-'}</p></div><div className="col-span-2"><label className="text-[11px] font-bold">Alojamento e transporte</label><input value={form.alojTransp} onChange={e=>setForm({...form, alojTransp:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="Ex: Contratante garante transporte ou alojamento" /></div></div>)}
                    {clausulaAtiva===4 && (<div className="grid grid-cols-2 gap-2"><div><label className="text-[11px] font-bold">Valor Salário ({moedaPaisFormulario}) *</label><input value={form.valor} onChange={e=>setForm({...form, valor:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="7500" /></div><div><label className="text-[11px] font-bold">Dia Pagamento *</label><input value={form.diaPag} onChange={e=>setForm({...form, diaPag:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" placeholder="05" /></div><div><label className="text-[11px] font-bold">Forma Pagamento *</label><select value={form.formaPag} onChange={e=>setForm({...form, formaPag:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]"><option>M-Pesa</option><option>Emola</option><option>Banco</option><option>Numerário</option></select></div><div><label className="text-[11px] font-bold">Prazo Contrato *</label><input value={form.prazo} onChange={e=>setForm({...form, prazo:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div></div>)}
                    {clausulaAtiva===5 && (<div><label className="text-[11px] font-bold">Alimentação e alojamento</label><input value={form.alimentacao} onChange={e=>setForm({...form, alimentacao:e.target.value})} className="w-full border rounded px-3 py-2 text-[12px]" /></div>)}
                    {clausulaAtiva>=6 && clausulaAtiva<=9 && (<div className="text-[12px] bg-green-50 border border-green-200 rounded p-3"><b>{`Cláusula ${clausulaAtiva-1} - ${CLAUSULAS[clausulaAtiva-1]?.titulo}`} - EDITAVEL ✅</b><p className="text-[10px] text-gray-500 mt-1">Texto ja preenchido - podes editar. O que escreveres vai para o Preview e para o PDF.</p><textarea value={textoEdit[clausulaAtiva-1]!==undefined?textoEdit[clausulaAtiva-1]:textosPreview[clausulaAtiva-1]} onChange={e=>setTextoEdit({...textoEdit, [clausulaAtiva-1]: e.target.value})} className="w-full border rounded px-3 py-2 text-[12px] mt-2 bg-white" rows={6} /></div>)}
                    {wizardMode&&passoAtivo===6&&campoTextoClausula(5,'Cláusula 5 - Folgas e férias')}
                    {wizardMode&&passoAtivo===8&&campoTextoClausula(8,'Cláusula 8 - Deveres do Contratante')}
                    {wizardMode&&passoAtivo===9&&campoTextoClausula(9,'Cláusula 9 - Rescisão e multas')}
                    {wizardMode&&passoAtivo===10&&campoTextoClausula(10,'Disposições finais')}
                    {clausulaAtiva===10 && (
                      <div>
                        <p className="font-bold text-[12px]">CLÁUSULA 9: ANEXOS - Prova legal</p>
                        <p className="text-[10px] text-gray-500">Escolhe na lista e anexa à direita!</p>
                        <div className="mt-2 space-y-1">{TIPOS_ANEXO.map(tipo=> <button key={tipo} onClick={()=>setAnexoAtivo(tipo)} className={`w-full text-left px-3 py-2 rounded-lg text-[11px] border ${anexoAtivo===tipo?'bg-[#1e2f4a] text-white':'bg-gray-50'}`}>{rotuloTipoAnexo(tipo,paisSelecionado.codigo)} {anexos[tipo]?'✅':''}</button>)}</div>
                        <div className="mt-3 border rounded-xl p-3 bg-yellow-50"><p className="font-bold text-[11px]">DIREITA - ANEXAR: {rotuloTipoAnexo(anexoAtivo,paisSelecionado.codigo)}</p><p className="text-[10px]">Selecionado: {anexos[anexoAtivo]?.nome||'Nenhum'}</p><input type="file" onChange={e=>{ const f=e.target.files?.[0]; if(f) lerFicheiro(f,(d)=>{ setAnexos({...anexos, [anexoAtivo]:{nome:f.name, data:d}}); if(anexoAtivo.includes('Logo')) setLogoTipo(d); }); }} className="mt-2 text-[11px] w-full" /><p className="text-[10px] text-gray-500 mt-1">Total: {Object.keys(anexos).length} ficheiros - {Object.keys(anexos).length} de 10 - 1 opcional permitido</p>{anexos[anexoAtivo]?.data?.startsWith('data:image') && <img src={anexos[anexoAtivo].data} style={{maxWidth:200,marginTop:8,border:'1px solid #ddd'}} alt="anexo" />}</div>
                      </div>
                    )}
                    {clausulaAtiva===11 && (
                      <div>
                        <p className="font-bold text-[12px]">CLÁUSULA 10: Validade e assinaturas - Escolhe como assinar!</p>
                        <div className="flex gap-2 mt-2">
                          <button onClick={()=>setModoAssinatura('presencial')} className={`flex-1 py-2.5 rounded-full text-[11px] font-bold ${modoAssinatura==='presencial'?'bg-[#1e2f4a] text-white':'bg-gray-100 border'}`}>✍️ PRESENCIAL - Desenho no telefone único - Os 2 juntos!</button>
                          <button onClick={()=>setModoAssinatura('distancia')} className={`flex-1 py-2.5 rounded-full text-[11px] font-bold ${modoAssinatura==='distancia'?'bg-[#c9a227] text-white':'bg-gray-100 border'}`}>📱 À DISTÂNCIA - Enviar Link - Cada um no seu telefone!</button>
                        </div>
                        {modoAssinatura==='presencial' && (
                          <div className="mt-3">
                            <p className="text-[10px] text-gray-500">Os 2 estão juntos, no mesmo telefone! Cada um desenha a sua assinatura!</p>
                            <div className="mt-2 space-y-3"><AssinaturaPad key={form.tipoContratante} label="CONTRATANTE" nome={form.tipoContratante==='empresa'?(form.nomeRepresentante||form.empNome):form.empNome} onChange={setSigEmp} /><AssinaturaPad label="CONTRATADO" nome={form.trabNome} onChange={setSigTrab} /></div>
                          </div>
                        )}
                        {modoAssinatura==='distancia' && (
                          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                            <p className="font-bold text-[12px]">📱 À DISTÂNCIA - Como funciona:</p>
                            <p className="text-[11px] mt-1">1. Tu (Contratante) assinas a tua parte aqui em baixo!<br/>2. Clicas <b>Gerar Link + Enviar WhatsApp</b>!<br/>3. O Contratado, lá longe, clica no link, vê o contrato e desenha a assinatura dele no telefone dele!<br/>4. Quando ele assinar, o contrato fica <b>ASSINADO</b> e tu recebes WhatsApp!</p>
                            {assinaturaDistancia ? (
                              <div className="mt-3 bg-white border rounded-xl p-3"><p className="font-bold text-[12px]">📄 Assinar este contrato - {assinaturaDistancia.trab_prof} - {assinaturaDistancia.trab_nome}</p><p className="text-[11px]">Contratante: {assinaturaDistancia.emp_nome} - Valor: {assinaturaDistancia.valor} {obterMoedaPais(codigoPaisContrato(assinaturaDistancia))} - Inicio: {assinaturaDistancia.data_inicio}</p><p className="text-[11px]">Contratante já assinou ✅ - Falta a tua assinatura!</p><div className="mt-2"><AssinaturaPad label="CONTRATADO - Desenha a tua assinatura aqui!" nome={assinaturaDistancia.trab_nome} onChange={setSigTrab} /></div><button onClick={confirmarAssinaturaDistancia} className="w-full bg-green-600 text-white py-3 rounded-full text-[12px] font-bold mt-3">✅ CONFIRMAR MINHA ASSINATURA - ASSINAR CONTRATO!</button></div>
                            ) : (
                              <div className="mt-3">
                                <AssinaturaPad key={form.tipoContratante} label="CONTRATANTE - Assina a tua parte aqui!" nome={form.tipoContratante==='empresa'?(form.nomeRepresentante||form.empNome):form.empNome} onChange={setSigEmp} />
                                <p className="text-[11px] mt-2">Contratado: <b>{form.trabNome||'-'} - {form.trabTel||'-'}</b> - Vai receber o link no WhatsApp!</p>
                                <button onClick={gerarLinkDistancia} className="w-full bg-[#c9a227] text-white py-3 rounded-full text-[12px] font-bold mt-2">📱 GERAR LINK + ENVIAR WHATSAPP PARA O CONTRATADO!</button>
                                {linkAssinatura && <div className="mt-2 bg-white border rounded-lg p-2"><p className="text-[11px] font-bold">Link gerado - Copia e envia:</p><p className="text-[10px] break-all">{linkAssinatura}</p><button onClick={()=>{ navigator.clipboard.writeText(linkAssinatura); alert('Link copiado!'); }} className="text-[11px] bg-gray-100 border px-3 py-1 rounded-full mt-1">📋 Copiar Link</button></div>}
                                <p className="text-[10px] text-gray-500 mt-2">Status: <b>PENDENTE - Falta Contratado</b> - Quando ele assinar, fica ASSINADO!</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                      </>
                    )}
                  </div>
                </div>
                {/* COL 3 - PREVIEW AO VIVO */}
                <div ref={previewRef} className={`min-w-0 scroll-mt-4 rounded-xl border bg-white p-3 ${mostrarPreview?'xl:col-span-12':'hidden'}`}>
                  <h4 className="font-bold text-[12px]">{isArrendamento?'PREVIEW DO ARRENDAMENTO':'3 - PREVIEW DO CONTRATO - '+form.trabProf.toUpperCase()+' - '+(Array.isArray(form.tarefas)?form.tarefas.length:0)+' TAREFAS - VENDO O QUE ESTÁ A SER EDITADO'}</h4>
                  <div className="mt-2 text-[11px] leading-relaxed max-h-[520px] overflow-auto" style={{textAlign:'justify'}}>
                    {isArrendamento ? (
                      <div>
                        <p className="font-bold text-[13px] border-b pb-2">CONTRATO DE ARRENDAMENTO DE IMÓVEL</p>
                        {textoArrendamento({arrendamento}).map((artigo,index)=>{const sep=artigo.indexOf(':');return <p key={index} className="mt-3"><b>{artigo.slice(0,sep+1)}</b>{artigo.slice(sep+1)}</p>;})}
                        <div className="mt-3"><b>ASSINATURAS:</b><p>O Locador: {sigEmp?'✅ Desenhada':'⚠️ Falta'}</p><p>O Locatário: {sigTrab?'✅ Desenhada':'⚠️ Falta'}</p></div>
                      </div>
                    ) : (
                      <>
                    {(anexos['Logo Tipo / Empresa']?.data || logoTipo) ? <div style={{display:'flex',alignItems:'center',gap:10}}><img src={anexos['Logo Tipo / Empresa']?.data || logoTipo} style={{maxHeight:70,maxWidth:180}} alt="logo" /><div><b style={{fontSize:13}}>CONTRATO {form.trabProf.toUpperCase()}</b><p style={{fontSize:10,margin:0,color:'#666'}}>{form.empNome||''} - {form.trabNome||''}</p></div></div> : <div style={{fontSize:10,color:'#999'}}>— Sem logo — Logo fica no topo superior esquerdo!</div>}
                    <p className="font-bold text-[13px] mt-1 border-b pb-2">CONTRATO {form.trabProf.toUpperCase()} - 10 CLÁUSULAS</p>
                    <p className="mt-2">{textosPreview[0]} {textosPreview[1]}</p>
                    <p className="mt-2"><b>1. TAREFAS ({tarefasSel.length}):</b></p>
                    <ol className="ml-4 list-decimal">{tarefasSel.map((task:string,i:number)=> <li key={i} className="mt-1">{task}</li>)}{campoExtra.trim() && <li className="mt-1"><b>EXTRA:</b> {campoExtra}</li>}{tarefasSel.length===0 && <li>Nenhuma tarefa - seleciona em cima!</li>}</ol>
                    <p className="mt-2"><b>2. HORÁRIO:</b> {form.horarioInicio} às {form.horarioFim} - {form.dias} - {form.dataInicio||'-'} - {form.localTrab||'-'}</p>
                    <p className="mt-2"><b>3. SALÁRIO:</b> {form.valor||'0'} {moedaPaisFormulario} - Dia {form.diaPag} - {form.formaPag} - Prazo {form.prazo}</p>
                    <p className="mt-2"><b>4. ALIMENTAÇÃO:</b> {form.alimentacao}</p>
                    <p className="mt-2"><b>5. FOLGAS:</b> Domingo e feriados nacionais. 12 dias férias após 1 ano completo. Se trabalhar domingo, paga dobrado.</p>
                    <p className="mt-2"><b>6. PERÍODO EXPERIMENTAL:</b> 15 dias - qualquer parte pode terminar sem multa, pagando dias trabalhados.</p>
                    <p className="mt-2"><b>7. DEVERES DO CONTRATADO:</b> Cumprir horário, executar com qualidade, cuidar de ferramentas, manter local limpo.</p>
                    <p className="mt-2"><b>8. DEVERES DO CONTRATANTE:</b> Pagar no dia, fornecer material, garantir segurança, tratar com respeito.</p>
                    <p className="mt-2"><b>9. ANEXOS - EM BAIXO:</b> {Object.keys(anexos).filter(k=>!k.includes('Logo')).length} ficheiros - {Object.keys(anexos).filter(k=>!k.includes('Logo')).map(k=>rotuloTipoAnexo(k,paisSelecionado.codigo)).join(', ')||'Sem anexos'}</p><div className="mt-2 border-t pt-2"><b>📎 Documentos em baixo:</b>{Object.keys(anexos).filter(k=>!k.includes('Logo')).map(k=> <p key={k}>📎 {rotuloTipoAnexo(k,paisSelecionado.codigo)}: {anexos[k].nome}</p>)}{Object.keys(anexos).filter(k=>!k.includes('Logo')).length===0 && <p>Sem documentos - Logo vai para o topo, não para aqui!</p>}</div>
                    <p className="mt-2"><b>10. ASSINATURAS:</b> Contratante {sigEmp?'✅':'⚠️'} | Contratado {sigTrab?'✅':'⚠️'}</p>
                    <div className="mt-3 border-t pt-2"><b>ANEXOS:</b>{Object.keys(anexos).length===0 ? <span> Sem anexos</span> : Object.keys(anexos).map(k=> <p key={k}>📎 {rotuloTipoAnexo(k,paisSelecionado.codigo)}: {anexos[k].nome}</p>)}</div>
                    <div className="mt-3"><b>ASSINATURAS:</b><p>Contratante: {sigEmp?'✅ Desenhada':'⚠️ Falta'}</p><p>Contratado: {sigTrab?'✅ Desenhada':'⚠️ Falta'}</p></div>
                      </>
                    )}
                  </div>
                  {contratoSalvo?.id && (
                    <div className="mt-3 rounded-lg border border-green-300 bg-green-50 p-3 text-[11px]">
                      <p className="font-bold">Contrato guardado no Supabase</p>
                      <p className="mt-1 break-all">ID real: {contratoSalvo.id}</p>
                    </div>
                  )}
                  <button onClick={gerarPdfContratoSalvo} disabled={!contratoSalvo?.id || carregando} className="w-full bg-[#c9a227] text-white py-2.5 rounded-full text-[12px] font-bold mt-3 disabled:cursor-not-allowed disabled:opacity-50">PDF FINAL</button>
                </div>
              </div>
            </div>
          </div>
        )}
        {mostrarForm && <div aria-hidden="true" className="h-24" />}
        {mostrarForm && (
          <nav aria-label="Navegação do contrato" className="fixed bottom-0 left-0 right-0 z-40 border-t bg-white/95 px-3 py-2 shadow-[0_-4px_18px_rgba(0,0,0,0.12)] backdrop-blur" style={{paddingBottom:'calc(0.5rem + env(safe-area-inset-bottom))'}}>
            <div className="mx-auto grid max-w-6xl grid-cols-4 gap-1.5 sm:gap-2">
              <button type="button" onClick={()=>navegarPasso(-1)} className="min-h-12 rounded-xl bg-gray-200 px-1 text-[10px] sm:text-[12px] font-black text-gray-800">VOLTAR</button>
              <button type="button" onClick={()=>setMostrarPreview(atual=>!atual)} className={`min-h-12 rounded-xl px-1 text-[10px] sm:text-[12px] font-black ${mostrarPreview?'bg-amber-300 text-gray-900':'bg-[#facc15] text-gray-900'}`}>PREVIEW</button>
              <button type="button" onClick={()=>navegarPasso(1)} className="min-h-12 rounded-xl bg-green-600 px-1 text-[10px] sm:text-[12px] font-black text-white">{passoAtivo>=ultimoPasso?'FINALIZAR':'SEGUINTE'}</button>
              <button type="button" onClick={contratoSalvo?.id?gerarPdfContratoSalvo:handleCriarContrato} disabled={carregando} className={`min-h-12 rounded-xl px-1 text-[10px] font-black text-white disabled:opacity-50 sm:text-[12px] ${contratoSalvo?.id?'bg-[#c9a227]':'bg-[#1e2f4a]'}`}>{carregando?'SALVANDO...':contratoSalvo?.id?'PDF FINAL':(editId?'GUARDAR':isArrendamento?'GUARDAR':'CRIAR CONTRATO')}</button>
            </div>
          </nav>
        )}

{contratoVer && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-auto p-6">
              <div className="flex justify-between"><h3 className="font-bold">{contratoVer.tipo_contrato==='ARRENDAMENTO'?'Arrendamento de Imóvel - '+(contratoVer.arrendamento?.imovelBairro||''): 'Contrato '+contratoVer.trab_prof+' - '+contratoVer.trab_nome+' - 10 Cláusulas'}</h3><button onClick={()=>setContratoVer(null)} className="text-2xl">×</button></div>
              <div className="mt-4 space-y-3 text-[12px]" style={{textAlign:'justify'}}>
                {contratoVer.tipo_contrato==='ARRENDAMENTO' ? (
                  <>
                    {textoArrendamento(contratoVer).map((t,i)=>{const sep=t.indexOf(':');return <p key={i} className="mt-3"><b>{t.slice(0,sep+1)}</b>{t.slice(sep+1)}</p>;})}
                    <div><b>Assinaturas:</b><div className="flex gap-4 mt-2">{contratoVer.assinatura_locador?.assinatura && <div><img src={contratoVer.assinatura_locador.assinatura} style={{maxWidth:180,border:'1px solid #ddd'}}/><p>O Locador - {contratoVer.assinatura_locador?.data}</p></div>}{contratoVer.assinatura_locatario?.assinatura && <div><img src={contratoVer.assinatura_locatario.assinatura} style={{maxWidth:180,border:'1px solid #ddd'}}/><p>O Locatário - {contratoVer.assinatura_locatario?.data}</p></div>}</div></div>
                  </>
                ) : (
                  <>
                <p><b>{dadosContratante(contratoVer)}</b></p>
                <p><b>Contratado:</b> {contratoVer.trab_nome} - {contratoVer.trab_tel} - {contratoVer.trab_prof}</p>
                <p><b>Tarefas:</b> {Array.isArray(contratoVer.tarefas)?contratoVer.tarefas.join(', '):contratoVer.tarefas}</p>
                <p><b>Horário:</b> {contratoVer.horario_inicio} às {contratoVer.horario_fim} - {contratoVer.dias} - Início {contratoVer.data_inicio} - Local {contratoVer.local_trab}</p>
                <p><b>Pagamento:</b> {contratoVer.valor} {obterMoedaPais(codigoPaisContrato(contratoVer))} - Dia {contratoVer.dia_pag} - {contratoVer.forma_pag} - Prazo {contratoVer.prazo}</p>
                <p><b>Alimentação:</b> {contratoVer.alimentacao}</p>
                <div><b>11 Cláusulas Completas:</b>{textoClausulas(contratoVer).map((t,i)=>{ const sep=t.indexOf(':'); return <p key={i} className="mt-3"><b>{sep<0?t:t.slice(0,sep+1)}</b>{sep<0?'':' '+t.slice(sep+1)}</p>; })}</div>
                <div><b>Assinaturas:</b><div className="flex gap-4 mt-2">{contratoVer.assinatura_contratante?.assinatura && <div><img src={contratoVer.assinatura_contratante.assinatura} style={{maxWidth:180,border:'1px solid #ddd'}}/><p>Contratante - {contratoVer.assinatura_contratante?.data}</p></div>}{contratoVer.assinatura_contratado?.assinatura && <div><img src={contratoVer.assinatura_contratado.assinatura} style={{maxWidth:180,border:'1px solid #ddd'}}/><p>Contratado - {contratoVer.assinatura_contratado?.data}</p></div>}</div></div>
                  </>
                )}
              </div>
              <div className="flex gap-2 mt-4"><button onClick={()=>gerarPDF(contratoVer)} className="flex-1 bg-[#1e2f4a] text-white py-2 rounded-full text-[12px] font-bold">{contratoVer.tipo_contrato==='ARRENDAMENTO'?'GERAR PDF DO ARRENDAMENTO':'GERAR PDF 11 CLÁUSULAS + WHATSAPP'}</button><button onClick={()=>setContratoVer(null)} className="flex-1 border py-2 rounded-full text-[12px]">Fechar</button></div>
            </div>
          </div>
        )}
        {contratoWhatsAppArrendamento && (
          <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-md p-5">
              <h3 className="font-bold text-[15px]">WhatsApp do Locatário</h3>
              <p className="text-[12px] text-gray-600 mt-2">O PDF foi descarregado. Escreve o número do Locatário para abrir o WhatsApp.</p>
              <label className="block text-[11px] font-bold mt-4">Telefone / WhatsApp do Locatário</label>
              <input type="tel" value={telefoneWhatsAppArrendamento} onChange={e=>setTelefoneWhatsAppArrendamento(e.target.value)} placeholder="84xxxxxxx ou +258 84xxxxxxx" className="w-full border rounded px-3 py-2 text-[12px] mt-1" />
              <div className="flex gap-2 mt-4">
                <button type="button" onClick={()=>{setContratoWhatsAppArrendamento(null);setTelefoneWhatsAppArrendamento('');}} className="flex-1 border py-2 rounded-full text-[12px]">Cancelar</button>
                <button type="button" onClick={enviarWhatsAppArrendamento} className="flex-1 bg-[#1e2f4a] text-white py-2 rounded-full text-[12px] font-bold">Abrir WhatsApp</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
