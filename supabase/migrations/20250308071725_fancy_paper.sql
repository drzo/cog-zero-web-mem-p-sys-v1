/*
  # Create Membrane Computing System Schema

  1. New Tables
    - `membranes`
      - `id` (uuid, primary key)
      - `name` (text)
      - `type` (text) - membrane type (agent, arena, etc)
      - `properties` (jsonb) - membrane properties
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `user_id` (uuid) - reference to auth.users

    - `membrane_relations`
      - `id` (uuid, primary key) 
      - `source_id` (uuid) - reference to membranes
      - `target_id` (uuid) - reference to membranes
      - `type` (text) - relation type
      - `properties` (jsonb) - relation properties
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `user_id` (uuid) - reference to auth.users

    - `membrane_states`
      - `id` (uuid, primary key)
      - `membrane_id` (uuid) - reference to membranes
      - `state` (jsonb) - membrane state data
      - `created_at` (timestamptz)
      - `user_id` (uuid) - reference to auth.users

    - `membrane_rules`
      - `id` (uuid, primary key)
      - `membrane_id` (uuid) - reference to membranes
      - `rule_type` (text) - type of rule
      - `pattern` (text) - rule pattern
      - `action` (text) - rule action
      - `priority` (integer) - rule priority
      - `created_at` (timestamptz)
      - `user_id` (uuid) - reference to auth.users

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for reading shared data

  3. Changes
    - Initial schema creation
*/

-- Create membranes table
CREATE TABLE IF NOT EXISTS membranes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL,
  properties jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create membrane_relations table
CREATE TABLE IF NOT EXISTS membrane_relations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  target_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  type text NOT NULL,
  properties jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create membrane_states table
CREATE TABLE IF NOT EXISTS membrane_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membrane_id uuid REFERENCES membranes(id) ON DELETE CASCADE,
  state jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Create membrane_rules table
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

-- Enable RLS
ALTER TABLE membranes ENABLE ROW LEVEL SECURITY;
ALTER TABLE membrane_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE membrane_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE membrane_rules ENABLE ROW LEVEL SECURITY;

-- Policies for membranes
CREATE POLICY "Users can create membranes" ON membranes
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own membranes" ON membranes
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own membranes" ON membranes
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own membranes" ON membranes
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Policies for membrane_relations
CREATE POLICY "Users can create relations" ON membrane_relations
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own relations" ON membrane_relations
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own relations" ON membrane_relations
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own relations" ON membrane_relations
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Policies for membrane_states
CREATE POLICY "Users can create states" ON membrane_states
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own states" ON membrane_states
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own states" ON membrane_states
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Policies for membrane_rules
CREATE POLICY "Users can create rules" ON membrane_rules
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own rules" ON membrane_rules
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own rules" ON membrane_rules
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own rules" ON membrane_rules
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_membranes_user_id ON membranes(user_id);
CREATE INDEX IF NOT EXISTS idx_membrane_relations_user_id ON membrane_relations(user_id);
CREATE INDEX IF NOT EXISTS idx_membrane_states_user_id ON membrane_states(user_id);
CREATE INDEX IF NOT EXISTS idx_membrane_rules_user_id ON membrane_rules(user_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_membranes_updated_at
  BEFORE UPDATE ON membranes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_membrane_relations_updated_at
  BEFORE UPDATE ON membrane_relations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();