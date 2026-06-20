-- Migração v2: adiciona campos de trabalho rural, professor e novos campos de triagem
-- Execute este SQL no editor do Supabase (SQL Editor)

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS trabalhou_rural boolean,
  ADD COLUMN IF NOT EXISTS professor boolean,
  ADD COLUMN IF NOT EXISTS professor_rede text,
  ADD COLUMN IF NOT EXISTS professor_regime text,
  ADD COLUMN IF NOT EXISTS professor_tempo_magisterio numeric,
  ADD COLUMN IF NOT EXISTS professor_tempo_outro numeric,
  ADD COLUMN IF NOT EXISTS seguro_desemprego boolean,
  ADD COLUMN IF NOT EXISTS acidente_natureza boolean,
  ADD COLUMN IF NOT EXISTS incapacidade_desde text,
  ADD COLUMN IF NOT EXISTS deficiencia_parentesco text,
  ADD COLUMN IF NOT EXISTS beneficio_negado_tipo text,
  ADD COLUMN IF NOT EXISTS beneficio_negado_desde text,
  ADD COLUMN IF NOT EXISTS motivo_visita_outro text,
  ADD COLUMN IF NOT EXISTS servidor_tempo_rpps numeric,
  ADD COLUMN IF NOT EXISTS servidor_tempo_inss numeric,
  ADD COLUMN IF NOT EXISTS atestado_data text,
  ADD COLUMN IF NOT EXISTS trabalhou_sem_registro boolean,
  ADD COLUMN IF NOT EXISTS tempo_sem_registro numeric,
  ADD COLUMN IF NOT EXISTS sem_registro_detalhes text,
  ADD COLUMN IF NOT EXISTS rural_detalhes text;
