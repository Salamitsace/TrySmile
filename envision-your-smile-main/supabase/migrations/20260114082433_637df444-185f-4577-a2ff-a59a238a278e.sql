-- Block all SELECT on leads table (no public read access needed)
CREATE POLICY "No public select on leads"
ON public.leads
FOR SELECT
USING (false);

-- Block all UPDATE on leads table (leads should be immutable from client)
CREATE POLICY "No public update on leads"
ON public.leads
FOR UPDATE
USING (false);

-- Block all DELETE on leads table (leads should not be deleted from client)
CREATE POLICY "No public delete on leads"
ON public.leads
FOR DELETE
USING (false);