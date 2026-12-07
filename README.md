# deneyenesor — Sade Forum Kurulumu

1. Bu klasörün içindeki tüm dosyaları GitHub depona yükle.
2. Supabase panelinde SQL Editor'e girip `supabase-kurulum.sql` dosyasının içeriğini yapıştır ve **Run** butonuna bas.
3. Supabase -> Project Settings -> API bölümünden `Project URL` ve `anon public` anahtarını kopyala.
4. Vercel'de projeyi seçip Environment Variables kısmına:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   değerlerini ekle ve **Deploy** butonuna bas.
