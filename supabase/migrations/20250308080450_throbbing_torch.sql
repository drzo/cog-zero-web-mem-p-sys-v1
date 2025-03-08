/*
  # Create membrane computing schema

  1. New Tables
    - `membranes` - Stores membrane configurations
      - `id` (uuid, primary key)
      - `name` (text) - Membrane name
      - `type` (text) - Membrane type (agent, arena, etc)
      - `properties` (jsonb) - Membrane properties
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `user_id` (uuid) - Owner reference

    - `membrane_relations` - Stores relations between membranes
      - `id` (uuid, primary key) 
      - `source_id` (uuid) - Source membrane reference
      - `target_id` (uuid) - Target membrane reference
      - `type` (text) - Relation type
      - `properties` (jsonb) - Relation properties
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `user_id` (uuid) - Owner reference

    - `membrane_states` - Stores membrane state history
      - `id` (uuid, primary key)
      - `membrane_id` (uuid) - Membrane reference
      - `state` (jsonb) - State data
      - `created_at` (timestamptz)
      - `user_id` (uuid) - Owner reference

    - `membrane_rules` - Stores evolution rules
      - `id` (uuid, primary key)
      - `membrane_id` (uuid) - Membrane reference
      - `rule_type` (text) - Rule type
      - `pattern` (text) - Match pattern
      - `action` (text) - Action to perform
      - `priority` (integer) - Rule priority
      - `created_at` (timestamptz)
      - `user_id` (uuid) - Owner reference

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data

  3. Indices
    - Add indices for foreign keys and common query patterns
*/

-- Create tables if they don't exist
CREATE TABLE IF NOT EXISTS membranes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL,
  properties jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS membrane_relations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  target_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  type text NOT NULL,
  properties jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS membrane_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membrane_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  state jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS membrane_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membrane_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  rule_type text NOT NULL,
  pattern text NOT NULL,
  action text NOT NULL,
  priority integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create indices if they don't exist
CREATE INDEX IF NOT EXISTS idx_membranes_user_id ON membranes(user_id);
CREATE INDEX IF NOT EXISTS idx_membrane_relations_user_id ON membrane_relations(user_id);
CREATE INDEX IF NOT EXISTS idx_membrane_states_user_id ON membrane_states(user_id);
CREATE INDEX IF NOT EXISTS idx_membrane_rules_user_id ON membrane_rules(user_id);

-- Enable RLS
ALTER TABLE membranes ENABLE ROW LEVEL SECURITY;
ALTER TABLE membrane_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE membrane_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE membrane_rules ENABLE ROW LEVEL SECURITY;

-- Create or replace trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create or replace triggers
DROP TRIGGER IF EXISTS update_membranes_updated_at ON membranes;
CREATE TRIGGER update_membranes_updated_at
  BEFORE UPDATE ON membranes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_membrane_relations_updated_at ON membrane_relations;
CREATE TRIGGER update_membrane_relations_updated_at
  BEFORE UPDATE ON membrane_relations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can create membranes" ON membranes;
DROP POLICY IF EXISTS "Users can view their own membranes" ON membranes;
DROP POLICY IF EXISTS "Users can update their own membranes" ON membranes;
DROP POLICY IF EXISTS "Users can delete their own membranes" ON membranes;

DROP POLICY IF EXISTS "Users can create relations" ON membrane_relations;
DROP POLICY IF EXISTS "Users can view their own relations" ON membrane_relations;
DROP POLICY IF EXISTS "Users can update their own relations" ON membrane_relations;
DROP POLICY IF EXISTS "Users can delete their own relations" ON membrane_relations;

DROP POLICY IF EXISTS "Users can create states" ON membrane_states;
DROP POLICY IF EXISTS "Users can view their own states" ON membrane_states;
DROP POLICY IF EXISTS "Users can delete their own states" ON membrane_states;

DROP POLICY IF EXISTS "Users can create rules" ON membrane_rules;
DROP POLICY IF EXISTS "Users can view their own rules" ON membrane_rules;
DROP POLICY IF EXISTS "Users can update their own rules" ON membrane_rules;
DROP POLICY IF EXISTS "Users can delete their own rules" ON membrane_rules;

-- Create policies
CREATE POLICY "Users can create membranes"
  ON membranes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own membranes"
  ON membranes FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own membranes"
  ON membranes FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own membranes"
  ON membranes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Relations policies
CREATE POLICY "Users can create relations"
  ON membrane_relations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own relations"
  ON membrane_relations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own relations"
  ON membrane_relations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own relations"
  ON membrane_relations FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- States policies
CREATE POLICY "Users can create states"
  ON membrane_states FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own states"
  ON membrane_states FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own states"
  ON membrane_states FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Rules policies
CREATE POLICY "Users can create rules"
  ON membrane_rules FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own rules"
  ON membrane_rules FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own rules"
  ON membrane_rules FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own rules"
  ON membrane_rules FOR DELETE TO authenticated
  USING (auth.uid() = user_id);