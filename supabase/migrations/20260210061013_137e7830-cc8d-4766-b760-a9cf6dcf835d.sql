-- Create a public storage bucket for flyer images
INSERT INTO storage.buckets (id, name, public) VALUES ('flyer-images', 'flyer-images', true);

-- Allow anyone to read flyer images (public bucket)
CREATE POLICY "Flyer images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'flyer-images');

-- Allow authenticated users to upload flyer images
CREATE POLICY "Authenticated users can upload flyer images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'flyer-images' AND auth.role() = 'authenticated');

-- Allow service role to upload (for edge functions)
CREATE POLICY "Service role can upload flyer images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'flyer-images' AND auth.role() = 'service_role');
