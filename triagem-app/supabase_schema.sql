-- Schema para o sistema de triagem previdenciária
-- Execute este SQL no editor do seu projeto Supabase

create table if not exists clientes (
  id uuid default gen_random_uuid() primary key,
  nome text not null,
  cpf text,
  telefone text,
  sexo text,
  data_nascimento date,
  idade_calculada integer,
  servidor_publico boolean,
  tipo_previdencia text,
  tempo_contribuicao numeric,
  situacao_contributiva text,
  tempo_parado text,
  quer_aposentar_agora boolean,
  professor boolean,
  professor_rede text,
  professor_regime text,
  professor_tempo_magisterio numeric,
  professor_tempo_outro numeric,
  trabalhou_rural boolean,
  rural_atual boolean,
  tempo_rural_total numeric,
  trabalhou_insalubre boolean,
  profissao_risco boolean,
  atestado_afastamento boolean,
  problema_saude_capacidade boolean,
  faixa_renda text,
  num_pessoas_casa integer,
  renda_familiar_total numeric,
  renda_per_capita numeric,
  deficiencia_familiar boolean,
  cadunico boolean,
  recebe_beneficio_inss boolean,
  beneficio_tipo text,
  beneficio_desde text,
  beneficio_negado boolean,
  motivo_visita text,
  resultado_triagem text,
  tipo_resultado text,
  motivo_resultado text,
  planejamento_pago_potencial boolean default false,
  projecoes_datas jsonb,
  created_at timestamp with time zone default now()
);

-- Índices para buscas frequentes
create index if not exists idx_clientes_resultado on clientes(resultado_triagem);
create index if not exists idx_clientes_created_at on clientes(created_at);
create index if not exists idx_clientes_sexo on clientes(sexo);
create index if not exists idx_clientes_cpf on clientes(cpf);

-- Habilitar Row Level Security (RLS) - deixar aberto por enquanto
alter table clientes enable row level security;

-- Política permissiva para acesso total (ajustar quando adicionar autenticação)
create policy "Acesso total temporário" on clientes
  for all using (true) with check (true);
