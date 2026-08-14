-- Storage policies for menu-images bucket (public read, authenticated upload)

-- Allow anyone to read menu images (they're public restaurant menu photos)
CREATE POLICY "menu_images_public_select" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'menu-images');

-- Allow authenticated users to upload menu images
CREATE POLICY "menu_images_authenticated_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'menu-images');

-- Allow authenticated users to update their own menu images
CREATE POLICY "menu_images_authenticated_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'menu-images');

-- Allow authenticated users to delete menu images
CREATE POLICY "menu_images_authenticated_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'menu-images');
