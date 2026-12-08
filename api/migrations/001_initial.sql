CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('employee', 'agent', 'admin')),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 120),
  description text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 4000),
  category text NOT NULL CHECK (category IN ('IT', 'HR', 'Facilities')),
  priority text NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  requester_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assignee_id uuid REFERENCES users(id) ON DELETE SET NULL,
  sla_due_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX service_requests_created_at_idx ON service_requests (created_at DESC);
CREATE INDEX service_requests_status_sla_idx ON service_requests (status, sla_due_at);
CREATE INDEX service_requests_requester_idx ON service_requests (requester_id, created_at DESC);

CREATE TABLE request_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('created', 'status_changed', 'priority_changed', 'assigned', 'comment')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX request_activities_request_idx ON request_activities (request_id, created_at);
