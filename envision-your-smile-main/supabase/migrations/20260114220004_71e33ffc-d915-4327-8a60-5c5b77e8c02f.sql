-- Add implant_type column to leads table
ALTER TABLE public.leads 
ADD COLUMN implant_type text;

-- Add a check constraint for valid implant types
ALTER TABLE public.leads 
ADD CONSTRAINT valid_implant_type CHECK (
  implant_type IS NULL OR 
  implant_type IN ('all-on-4', 'all-on-6', 'single-tooth', 'multiple-individual', 'not-sure')
);